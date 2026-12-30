import * as T from 'three'
import {validate,describe,resolveGame} from './author.mjs'
import {createGameAdapters} from './game-adapters.js'
export {createGameAdapters}
export {createMeter,createAudioSignal} from './reactive.js'
export {attachInspector,gameDirector} from './live-tools.js'
import {responseAt,impulse,sampleSpring,channelMixer} from './game-response.js'
export function connectGame(profile,scope,options={}){
 const resolved=resolveGame(profile,scope)
 return createEverFeel({...resolved,...options,game:{...resolved,...options.game}})
}
import {burst,curves,compositor} from './shared.js'
import {free,clamp,gold,tau} from './rig.js'
import {makePass} from './post.js'
import {audioPlayer} from './audio-effects.js'
import {particles} from './render.js'
import {type} from './interface.js'
import {tint,panelFill,goldInk} from './palette.js'
const {sin,cos,exp,PI}=Math
const noop=()=>{}

// Revert even if the game's renderer throws. Record each property once per frame.
function preserve(object,undo){
 if(undo.has(object))return
 if(object.isMaterial){
  const color=object.color?.clone(),emissive=object.emissive?.clone(),intensity=object.emissiveIntensity
  undo.set(object,()=>{
   if(color)object.color.copy(color)
   if(emissive){object.emissive.copy(emissive);object.emissiveIntensity=intensity}
  })
  return
 }
 const pos=object.position.clone(),rot=object.quaternion.clone(),scale=object.scale.clone()
 const {visible,near,fov,zoom}=object
 const projection=object.projectionMatrix?.clone(),inverse=object.projectionMatrixInverse?.clone()
 undo.set(object,()=>{
  object.position.copy(pos);object.quaternion.copy(rot);object.scale.copy(scale);object.visible=visible
  if(projection){
   object.near=near;object.zoom=zoom
   if(fov!==undefined)object.fov=fov
   object.projectionMatrix.copy(projection);object.projectionMatrixInverse.copy(inverse)
  }

 })
}
function animate(o,id,{power,u,m,env,phase,unit,spring}){
 // Offset the host pose. Keep scale positive even with a full-strength impulse.
 const r=spring??power*(1-exp(-5*u)*cos(17*u)),w=spring??sin(phase*61)*env
 if(spring!==undefined&&id>=53)m=env=spring
 const kick=power*exp(-u*4)*sin(phase*43)
 switch(id){
  case 26:o.translateX(sin(phase*81)*env*.12*unit);o.translateY(cos(phase*63)*env*.078*unit);break
  case 27:o.zoom*=1+m*1.12;break
  case 28:o.rotateZ(m*.72);break
  case 29:o.translateY(kick*.62*unit);o.rotateX(kick*.042);break
  case 31:o.translateX(kick*.72*unit);o.rotateZ(kick*.104);break
  case 33:o.near=Math.min(o.far*.99,o.near+m*4*unit);break
  case 35:o.fov=Math.min(170,o.fov+36*m);break
  case 37:o.zoom/=1-.53*m;break
  case 53:o.position.y+=env*unit;break
  case 117:if(sin(u*PI*6)*power>.25)o.visible=false;break
  case 130:o.position.y+=r*1.08*unit;break
  case 131:o.position.x+=1.31*r*unit;o.position.y+=.69*r*unit;break
  case 132:o.position.x-=1.31*r*unit;o.position.y+=.55*r*unit;o.position.z+=.99*r*unit;break
  case 133:o.scale.multiply(new T.Vector3(1+r*.39,1-r*.36,1+r*.26).max(new T.Vector3(.05,.05,.05)));o.rotateY(r*1.45);break
  case 153:o.position.y+=1.12*m*unit;break
  case 154:o.position.x+=.39*w*unit;o.position.y+=.19*env*cos(phase*73)*unit;break
  case 155:o.position.x+=r*1.4*unit;break
  case 156:o.position.x+=1.28*(cos(tau*m)-1)*unit;o.position.z+=1.28*sin(tau*m)*unit;break
  case 157:o.rotateY(PI*1.43*m);break
  case 158:o.rotateZ(w*.37);o.rotateX(env*.26*sin(phase*42));break
  case 159:o.rotateZ(r*1.66);break
  case 160:o.scale.multiplyScalar(Math.max(.05,1+m*.64));break
  case 161:o.scale.multiplyScalar(Math.max(.05,1+w*.29));break
  case 162:o.scale.multiplyScalar(Math.max(.05,1+r*.55));break
  case 164:case 165:{
   const y=spring!==undefined?Math.max(.1,1-spring*.67):id===164?1-sin(u*tau)*env*.67:1+sin(u*24)*exp(-3.4*u)*power*.83
   o.scale.multiply(new T.Vector3(1/Math.sqrt(y),y,1/Math.sqrt(y)));break
  }
  case 166:o.rotateZ(.36*sin(u*PI*7)*env);o.rotateX(.24*sin(u*17)*env);o.position.x+=.28*cos(u*21)*env*unit;break
 }
 if([27,33,35,37].includes(id))o.updateProjectionMatrix()
}
// Convert the game's sRGB token once. Never interpolate untrusted CSS.
function accentColor(value){
 if(value===undefined)return
 if(Number.isInteger(value)&&value>=0&&value<=0xffffff)return value
 if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))return parseInt(value.slice(1),16)
 throw Error('Use a #RRGGBB or numeric RGB accentColor')
}
const ink=color=>color===undefined?undefined:'#'+color.toString(16).padStart(6,'0')
function overlayEffect(overlay,clip,context){
 const el=overlay.ownerDocument.createElement('div'),style=el.style
 const text=clip.text??context.text??(clip.id===187?'+10 XP':'Checkpoint')
 style.cssText='position:absolute;inset:0;pointer-events:none;display:grid;place-items:center;color:'+(ink(context.accentColor)??goldInk)+';font:bold 24px system-ui;text-shadow:0 2px 8px black;white-space:pre-wrap'
 if(clip.id===34||clip.id===36)style.background=clip.id===34?'black':'white'
 overlay.append(el)
 if(clip.id>=134&&clip.id<=148){
  if(text)el.dataset.copy=text
  const label=type({overlay:el,say:noop,id:clip.id})
  return {draw(f){
   label.draw({...f,u:f.reduce?1:f.u,active:true,value:clip.value})
  },dispose(){el.remove()}}
 }
 return {draw({u,power,env,reduce,intensity}){
  if(clip.id===34)style.opacity=env
  if(clip.id===36)style.opacity=reduce?0:.65*power*exp(-9*u)
  if(clip.id===187){
   el.textContent=text
   style.opacity=(1-u*u)*intensity
   if(!reduce)style.transform='translateY('+(-90*u*power)+'px)'
  }
 },dispose(){el.remove()}}
}
// Use a paused animation on the actual HUD element. Cancelling it reveals the
// host's latest styles, even when other animations overlap the same property.
function elementEffect(el,id,accent){
 const css=getComputedStyle(el),width=parseFloat(css.width)||el.clientWidth,height=parseFloat(css.height)||el.clientHeight
 const font=parseFloat(css.fontSize),size=m=>width*(1+.4*m)+'px'
 const animation=el.animate([],{duration:1,fill:'both'})
 animation.pause();animation.currentTime=0
 return {draw({m,u,power,reduce}){
  if(reduce&&[175,176,177,181,182,190,196,197,198,199,200,201].includes(id)){animation.effect.setKeyframes([]);return}
  const tone=accent??tint(m)
  let frame
  switch(id){
   case 167:case 189:frame={backgroundColor:panelFill(id===167?m:1-m)};break
   case 168:frame={borderColor:tone};break
   case 169:frame={borderRadius:40*m+'px'};break
   case 170:frame={borderWidth:1+8*m+'px'};break
   case 172:case 204:frame={fontSize:font*(1+.65*m)+'px'};break
   case 173:case 180:case 203:frame={color:tone,fill:tone};break
   case 174:case 184:case 191:frame={opacity:1-m};break
   case 175:frame={rotate:m*180+'deg'};break
   case 176:frame={scale:String(1+.5*m)};break
   case 177:frame={width:size(m),height:height*(1+.4*m)+'px'};break
   case 181:case 200:frame={transformOrigin:m*100+'% 50%',rotate:m*65+'deg'};break
   case 182:case 199:frame={translate:m*55+'px '+(-25*m)+'px'};break
   case 183:frame={visibility:u>=power?'hidden':'visible'};break
   case 188:frame={borderRadius:50*m+'%',backgroundColor:tone,fill:tone};break
   case 190:frame={rotate:m*180+'deg',color:tone,fill:tone,filter:'brightness('+(1+.35*m)+')'};break
   case 192:frame={clipPath:'inset('+100*(1-m)+'% 0 0 0)'};break
   case 193:frame={filter:u>=power?'drop-shadow(0 0 8px '+(accent??'#ffc557')+')':'none'};break
   case 196:frame={backgroundPosition:m*80+'px 0'};break
   case 197:frame={backgroundSize:10+32*m+'px'};break
   case 198:frame={left:m*70+'%',top:m*35+'%'};break
   case 201:frame={width:size(m)};break
  }
  animation.effect.setKeyframes([frame,frame])
 },dispose(){animation.cancel()}}
}
function worldEffect(scene,clip,context,index){
 const root=new T.Group()
 root.userData.studio=true
 const accent=context.accentColor
 const palette=accent===undefined?undefined:{accent,halo:accent,hot:accent,spark:accent,base:accent}
 const light=clip.id===65?new T.PointLight(accent??gold,0):null
 const field=light?null:clip.id===69?burst(root,index,palette):particles({root,id:clip.id,say:noop})
 if(light){root.add(light);light.position.set(.35,.95,.6)}
 root.scale.setScalar(context.unit)
 scene.add(root)
 return {draw({u,power,env,reduce}){
   if(context.position)root.position.copy(context.position)
   else context.target.getWorldPosition(root.position)
   scene.worldToLocal(root.position)
   if(light)light.intensity=env*16*context.unit**2
   else field.draw({p:[100*power,clip.duration],value:100*power,power,u,active:true,reduce,elapsed:u*clip.duration/1000})
 },dispose(){free(root)}}
}
function colorEffect(o,id,frame,undo,accent=gold){
 const {u,env,power,phase,reduce}=frame,seen=new Set()
 o.traverse(child=>{
  for(const mat of [child.material].flat()){
   if(!mat||seen.has(mat))continue
   seen.add(mat);preserve(mat,undo)
   if(id===129&&mat.color)mat.color.lerp(new T.Color(accent),clamp(frame.spring??power*(1-exp(-5*u)*cos(17*u))))
   if(mat.emissive&&id!==129){
    mat.emissive.set(accent);mat.emissiveIntensity=env*(id===112&&!reduce?.6+.4*sin(phase*29):1)
   }
  }
 })
}

export function createEverFeel({scene,camera,renderer,overlay,game={},adapters={},audioBus,channels=game.channels??{},
 reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,
 muted=false,maxActive=12,onWarning=console.warn,accentColor:defaultColor}={}){
 const accent=accentColor(defaultColor)
 if(!scene?.isScene||!camera?.isCamera||!renderer?.render)throw Error('Pass the game scene, camera and renderer')
 if(!Number.isInteger(maxActive)||maxActive<1)throw Error('maxActive must be a positive integer')
 const presets=new Map(),active=new Set(),recent=new Set(),post=compositor(),warned=new Set()
 const warn=msg=>{if(!warned.has(msg)){warned.add(msg);onWarning(msg)}}
 let enabled=true,disposed=false,bus=audioBus,ctx=bus?.context,ownsAudio=false,clock=0,serial=0
 const custom=key=>Object.hasOwn(adapters,key)&&typeof adapters[key]==='function'
 const generated=createGameAdapters(game)
 overlay??=game.overlay??renderer.domElement?.parentElement??globalThis.document?.body
 const trace=[],cooldowns=new Map(),springs=new Map(),routes=new Map(),targets=new WeakMap()
 const channel=name=>routes.get(name)??{}
 const mixer=channelMixer(channel)
 function targetID(target){
  if(!target||typeof target!=='object')return 0
  if(!targets.has(target))targets.set(target,++serial)
  return targets.get(target)
 }
 function record(context,reason,entry){
  const {event,eventId,priority,intensity,distance,channel}=context
  const row={event:String(event).slice(0,128),reason,ms:Math.round(clock)}
  if(eventId!=null)row.eventId=typeof eventId==='number'?eventId:String(eventId).slice(0,128)
  if(typeof channel==='string')row.channel=channel.slice(0,64)
  if(Number.isFinite(intensity))row.intensity=intensity
  if(Number.isFinite(priority))row.priority=priority
  if(Number.isFinite(distance))row.distance=distance
  if(entry){
   row.effect=entry.effect.key
   row.index=entry.index
   row.cycle=entry.cycle
   const target=context.target?.name||context.element?.id
   if(target)row.target=String(target).slice(0,96)
  }
  if(trace.length===200)trace.shift()
  trace.push(row)
 }
 function inspect(){
  return {active:active.size,enabled,muted,reducedMotion,events:[...presets.keys()],trace:trace.map(row=>({...row}))}
 }
 function discoverTargets(name,root=scene){
  if(typeof name!=='string'||!name)throw Error('Use a target name or an everfeel tag')
  const found=[]
  root.traverse(o=>{
   const tags=o.userData?.everfeel
   if(o.name===name||tags===name||(Array.isArray(tags)&&tags.includes(name)))found.push(o)
  })
  return found
 }
 const springSlot=(clip,context)=>JSON.stringify([context.channel,clip.id,targetID(context.target??context.camera)])
 function setChannel(name,patch){
  if(typeof name!=='string'||!name||!patch||typeof patch!=='object')throw Error('Expected a channel name and settings')
  const next={...channel(name),...patch}
  for(const key of ['gain','duckGain']){
   const value=next[key]
   if(value!==undefined&&(!Number.isFinite(value)||value<0||value>1))throw Error(key+' must be in 0–1')
  }
  if(next.maxVoices!==undefined&&(!Number.isInteger(next.maxVoices)||next.maxVoices<0))throw Error('Expected a nonnegative maxVoices')
  routes.set(name,next)
  for(const run of active)for(const e of run.entries){
   if(e.context.channel!==name)continue
   if(next.enabled===false){e.cancelled=true;release(e)}
   else if((next.muted||next.maxVoices===0||next.gain===0)&&e.effect.mode==='sound'&&e.life){release(e);e.skipped=true}
  }
  mixer.refresh()
 }
 for(const [name,settings] of Object.entries(channels))setChannel(name,settings)
 async function unlockAudio(){
  if(disposed||muted)return false
  if(!ctx&&globalThis.AudioContext){
   ctx=new AudioContext();ownsAudio=true
   bus=ctx.createGain();bus.gain.value=.65;bus.connect(ctx.destination)
  }
  if(ctx?.state==='suspended')await ctx.resume()
  return ctx?.state==='running'
 }
 function bind(event,preset){
  if(disposed||typeof event!=='string'||!event.trim())throw Error('Expected a live player and a nonempty event name')
  const data=validate(preset)
  const clips=data.clips.map((clip,index)=>{
   const effect=describe(clip.id),{key,mode}=effect
   if(!clip.muted&&!custom(key)){
    if(mode==='game'&&!generated[key])throw Error('Unknown game effect '+key)
    if(mode==='overlay'&&!overlay?.ownerDocument&&!channel(clip.response?.channel).overlay?.ownerDocument)throw Error(key+' needs an overlay element')
    if(mode==='post'&&!renderer.isWebGLRenderer)throw Error(key+' needs a WebGLRenderer or adapter')
   }
   return {clip,effect,index}
  }).filter(({clip})=>!clip.muted)
  presets.set(event,{clips,data})
 }
 function verify(effect,context){
  const {target,element,position,camera}=context,{key,id,mode,connections}=effect
  if(custom(key))return
  if(id===35&&!camera.isPerspectiveCamera)throw Error('Use a perspective camera')
  if(id===37&&!camera.isOrthographicCamera)throw Error('Use an orthographic camera')
  if(mode==='game'){
   const route=game.routes?.[key]
   const visual=route?.target??target
   if(connections.includes('element')&&!(route?.element??element)?.style)throw Error(key+' needs an HTML element')
   if(connections.includes('target')&&!visual?.isObject3D)throw Error(key+' needs a visual target')
   if(connections.includes('sprite')&&!(route?.sprite??context.sprite??game.sprite??visual)?.isObject3D)throw Error(key+' needs a sprite or visual target')
   if(connections.includes('layer')&&!(route?.layer??context.layer??game.layer??visual)?.isObject3D)throw Error(key+' needs a layer or visual target')
  }
  if(mode==='element'&&!element?.animate)throw Error(key+' needs a HUD element with Web Animations')
  if((['target','material'].includes(mode)||mode==='world'&&!position)&&!target?.isObject3D)throw Error('Pass a Three.js target or world position for emitters')
  if(mode==='world'&&position&&![position.x,position.y,position.z].every(Number.isFinite))throw Error('Expected a world position with x, y and z')
 }
 function release(entry){
  const life=entry.life;entry.life=null
  if(springs.get(entry.slot)===entry)springs.delete(entry.slot)
  try{life?.dispose?.()}catch(e){warn('Clip cleanup failed · '+e.message)}
 }
 function stop(run,reason='stop'){
  if(!run){for(const r of [...active])stop(r);cooldowns.clear();return}
  if(active.delete(run)){
   record(run.context,reason)
   for(const entry of run.entries)release(entry)
  }
 }
 function signal(name,{eventId}={},only){
  if(!enabled||disposed||!name)return 0
  let count=0
  for(const run of active){
   if((only&&run!==only)||(eventId!=null&&String(eventId)!==String(run.context.eventId)))continue
   for(const e of run.entries){
    if(!e.cancelled&&e.anchor===null&&e.r.wait===name){
     e.anchor=run.ms
     record(e.context,'signal',e)
     count++
    }
   }
  }
  return count
 }
 function play(event,options={}){
  const input={target:game.target,element:game.element,priority:0,intensity:1,unit:1,channel:'main',...options,event}
  if(disposed||!enabled){record(input,'off');return false}
  const preset=presets.get(event)
  if(!preset)throw Error('Unbound event '+event)
  input.accentColor=accentColor(options.accentColor)??accent
  const {eventId,intensity,unit,priority}=input
  if(!Number.isFinite(intensity)||intensity<0||intensity>1||!Number.isFinite(unit)||unit<=0)throw Error('Use intensity 0–1 and a positive unit')
  if(!Number.isInteger(priority)||priority<0||priority>100)throw Error('Priority must be an integer from 0 to 100')
  if(!intensity||!preset.clips.length){record(input,'silent');return false}
  const token=eventId==null?null:JSON.stringify([event,String(eventId)])
  if(token&&recent.has(token)){record(input,'duplicate');return false}
  const entries=[],groups=new Map()
  function prepare(item,target,targets,route,name){
   const {clip,effect,index}=item,r=clip.response??{}
   const context={...input,channel:name,priority:r.priority??priority,target,element:route.element??input.element,
     camera:route.camera??camera,overlay:route.overlay??input.overlay??overlay,
     ...responseAt(input,r,target,route.listener??input.listener??route.camera??camera)}
   if(targets)context.targets=targets
   if(route.receivers)context.receivers=route.receivers
   const entry={...item,r,context,cycle:-1,anchor:r.wait?null:0}
   if(!context.intensity){record(context,r.range&&context.distance>=r.range?'range':'threshold',entry);return}
   if(r.cooldown){
    entry.group=JSON.stringify([event,index,name,targetID(effect.mode==='element'?context.element:target)])
    if((cooldowns.get(entry.group)??0)>clock){record(context,'cooldown',entry);return}
   }
   verify(effect,context)
   entries.push(entry)
  }
  for(const item of preset.clips){
   const name=item.clip.response?.channel??input.channel
   if(typeof name!=='string'||!name)throw Error('Expected a named channel')
   const route=channel(name)
   if(route.enabled===false){record({...input,channel:name},'disabled',item);continue}
   if(route.discover&&!groups.has(name)){
    const found=discoverTargets(route.discover)
    if(found.length>64)warn('Target group '+name+' limited to the first 64 scene matches')
    groups.set(name,found.slice(0,64))
   }
   const targets=groups.get(name)??route.targets??input.targets
   if(route.discover&&!targets.length){record({...input,channel:name},'missing',item);continue}
   // Direct object effects follow the discovered group. Shared cues such as
   // camera shake and sound still fire once, regardless of group size.
   if(route.discover&&!route.target&&['target','material','world'].includes(item.effect.mode)){
    for(const target of targets)prepare(item,target,targets,route,name)
   }else prepare(item,route.target??(route.discover?targets[0]:input.target)??targets?.[0],targets,route,name)
  }
  if(!entries.length)return false
  const context={...input,priority:Math.max(...entries.map(e=>e.context.priority))}
  let victim
  if(active.size>=maxActive){
   // Preserve authored priority first. Prefer the stronger contact on a tie.
   const rank=c=>2*c.priority+c.intensity
   victim=[...active].reduce((a,b)=>rank(a.context)<=rank(b.context)?a:b)
   if(rank(victim.context)>rank(context)){record(context,'priority');return false}
   for(const e of entries)if(e.r.spring&&!e.r.wait&&!e.clip.start){
    e.inherited=springs.get(springSlot(e.clip,e.context))?.motion
   }
  }
  if(token){
   recent.add(token)
   if(recent.size>512)recent.delete(recent.values().next().value)
  }
  for(const e of entries)if(e.group)cooldowns.set(e.group,clock+e.r.cooldown)
  const run={ms:0,length:preset.data.length,context,entries}
  active.add(run)
  record(context,'start')
  // Remove the old owner before notifying listeners. A callback may play again.
  if(victim)stop(victim,'priority')
  return {stop:()=>stop(run),signal:name=>signal(name,{},run)}
 }
 function spawn(entry,frame){
  const {clip,effect,context,index}=entry,{key,mode}=effect,id=clip.id,{camera,overlay}=context
  if(custom(key)||mode==='game'){
   const factory=custom(key)?adapters[key]:generated[key]
   return factory({clip:{...clip},effect,context,scene,camera,overlay,reducedMotion,warn,preserve})??{}
  }
  switch(mode){
   case 'post':return {pass:makePass(id),dispose(){this.pass.dispose()}}
   case 'world':return worldEffect(scene,clip,context,index)
   case 'overlay':return overlayEffect(overlay,clip,context)
   case 'element':return elementEffect(context.element,id,ink(context.accentColor))
   case 'sound':{
    if(ctx?.state!=='running'){warn('Call unlockAudio() from a user gesture to enable EverFeel audio');return}
    const voice=mixer.acquire(context.channel,ctx,bus,context.priority,()=>{release(entry);entry.skipped=true})
    if(!voice)return
    const sound=audioPlayer({id})
    const dispose=()=>{sound.dispose();voice.release()}
    try{
     sound.fire({audio:{ctx,bus:voice.bus,volume:context.intensity},duration:clip.duration/1000,power:clip.value/100,
      value:clip.value,age:frame.age,studio:true,rate:1})
     return {dispose}
    }catch(error){dispose();throw error}
   }
   case 'material':return {draw:(f,undo)=>colorEffect(context.target,id,f,undo,context.accentColor)}
   case 'camera':case 'target':return {draw(f,undo){
    if(f.reduce)return
    const o=mode==='camera'?camera:context.target
    preserve(o,undo);animate(o,id,f)
   }}
  }
 }
 function beginSpring(e,start,power){
  const {context:c,clip,r}=e
  const slot=e.slot=springSlot(clip,c)
  const prior=springs.get(slot)
  e.motion=impulse(r.spring,start,r.reverse?-power:power,prior?.motion??e.inherited)
  e.inherited=null
  if(prior&&prior!==e){
   release(prior)
   prior.skipped=true
   record(prior.context,'retarget',prior)
  }
  springs.set(slot,e)
 }
 // Each entry samples only the latest repetition. A suspension or seek cannot
 // replay every missed beat. Only recent short cues get one catch-up sample.
 function sample(run,e){
  if(e.cancelled)return
  const {clip,effect,context,r}=e,{duration}=clip
  if(e.anchor===null){
   if(run.ms>=(r.timeout??5000)){
    e.cancelled=true;record(context,'timeout',e)
   }else run.pending=true
   return
  }
  const elapsed=run.ms-e.anchor-clip.start
  if(elapsed<0){run.pending=true;return}
  const last=r.repeat??0,period=duration+(r.gap??0)
  const cycle=Math.min(last,Math.floor(elapsed/period))
  let age=elapsed-period*cycle
  const first=cycle!==e.cycle
  if(first){
   if(e.motion&&!r.gap&&!e.skipped&&cycle===e.cycle+1)e.inherited=e.motion
   if(e.life)release(e)
   e.cycle=cycle;e.skipped=false;e.delay=0
   if(age>=duration){
    if(age-duration>96||age>250){
     e.skipped=true
     record(context,'expired',e)
    }else if([40,41,42,44,47].includes(clip.id)){
     // Deliver a crossed discrete event once and close it on the same draw.
     e.once=true;age=0
    }else{
     const sampleAge=effect.mode==='sound'?0:duration*.25
     e.delay=age-sampleAge
    }
   }
  }
  age-=e.delay
  if(cycle<last)run.pending=true
  if(age>=duration){release(e);return}
  if(e.skipped)return
  const {unit,intensity}=context
  const t=r.reverse?1-age/duration:age/duration,u=curves[clip.ease](t)
  const power=intensity*(effect.choices?1:clip.value/100)
  const frame={unit,intensity,t,u,power,phase:u*duration/1000,time:run.ms/1000,age:age/1000,
   m:u*u*(3-2*u)*power,env:sin(PI*u)*power,reduce:reducedMotion,cycle}
  if(first){
   const ch=channel(context.channel)
   if(effect.mode==='sound'&&(muted||ch.muted||ch.gain===0||ch.maxVoices===0)){
    e.skipped=true;record(context,'mute',e);return
   }
   if(r.spring)beginSpring(e,clock-age,power)
  }
  if(e.motion)Object.assign(frame,sampleSpring(e.motion,clock))
  if(!e.once)run.pending=true
  return frame
 }
 function render(deltaSeconds,draw){
  if(disposed)throw Error('EverFeel is disposed')
  if(!Number.isFinite(deltaSeconds)||deltaSeconds<0)throw Error('Expected elapsed seconds')
  clock+=deltaSeconds*1000
  for(const [key,time] of cooldowns)if(time<=clock)cooldowns.delete(key)
  const undo=new Map(),passes=[],queue=[]
  try{
   const runs=[...active]
   for(const run of runs){
    const {entries}=run
    run.ms+=deltaSeconds*1000;run.pending=false
    for(const cancel of entries){
     if(cancel.clip.id!==30||cancel.anchor===null||cancel.cancelled||custom(cancel.effect.key))continue
     const cutoff=cancel.anchor+cancel.clip.start+cancel.clip.duration*.36
     if(run.ms<cutoff||cancel.fired)continue
     cancel.fired=true
     for(const e of entries)if([26,29,31].includes(e.clip.id)&&e.context.channel===cancel.context.channel&&
       e.anchor!==null&&e.anchor+e.clip.start<=cutoff&&!custom(e.effect.key)){e.cancelled=true;release(e)}
    }
    for(const e of entries){
     if(!active.has(run))break
     const frame=sample(run,e)
     if(frame)queue.push({run,e,frame})
    }
   }
   for(const {run,e,frame} of queue){
    if(!active.has(run)||e.cancelled||e.skipped)continue
    try{
     if(!e.life){
      e.life=spawn(e,frame)
      if(!active.has(run)){release(e);continue}
      if(!e.life){e.skipped=true;record(e.context,'unavailable',e);continue}
      record(e.context,'clip',e)
     }
     if(e.life.pass&&!custom(e.effect.key)){
      if(reducedMotion&&[85,86,87,95,96,99,100,101,102,103,104,105,106].includes(e.clip.id))continue
      e.life.pass.update({...frame,active:true});passes.push(e.life.pass)
     }else e.life.draw?.(frame,undo)
     if(e.once){release(e);e.skipped=true;e.once=false}
    }catch(err){stop(run,'error');throw err}
   }
   for(const run of runs)if(!run.pending&&(run.ms>=run.length||run.entries.every(e=>e.cancelled||e.skipped)))stop(run,'complete')
   if(passes.length){
    if(draw||renderer.getRenderTarget()||renderer.xr?.isPresenting)throw Error('Use a game adapter for post effects with a custom draw, render target or XR')
    try{post.draw(renderer,scene,camera,passes)}finally{renderer.setRenderTarget(null)}
   }else if(draw)draw()
   else renderer.render(scene,camera)
  }finally{
   for(const restore of [...undo.values()].reverse())restore()
   for(const obj of undo.keys())if(obj.isObject3D)obj.updateWorldMatrix(true,true)
  }
 }
 return {bind,play,render,signal,inspect,discoverTargets,setChannel,unlockAudio,stop:()=>stop(),
  getPreset:name=>structuredClone(presets.get(name)?.data),
  get activeCount(){return active.size},
  setEnabled(value){enabled=!!value;if(!enabled)stop()},
  setReducedMotion(value){reducedMotion=!!value},
  setMuted(value){
   muted=!!value
   if(muted)for(const r of active)for(const e of r.entries)if(e.effect.mode==='sound'&&e.life){
    release(e);e.skipped=true
   }
  },
  dispose(){
   if(disposed)return
   disposed=true;stop();presets.clear();recent.clear();post.dispose();mixer.dispose();routes.clear()
   if(ownsAudio){bus.disconnect();ctx.close().catch(noop)}
  }}
}

