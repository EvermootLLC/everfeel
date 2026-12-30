import * as T from 'three'
import {catalog} from './author.mjs'
import videoURL from './video.js'
import {gold,graphite,gunmetal,goldInk,darkInk,lightInk} from './palette.js'
const {sin,cos,PI,exp}=Math, tau=PI*2
const clamp=x=>Math.max(0,Math.min(1,x))
const point=o=>o?.isObject3D?o.getWorldPosition(new T.Vector3()):new T.Vector3().copy(o)
const local=(o,v)=>o.parent?o.parent.worldToLocal(v):v
function temp(undo,obj,key,value){
 const original=obj[key]
 undo.set(Symbol(),()=>{obj[key]=original})
 obj[key]=value
}
function disposable(root){
 root.removeFromParent()
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
}
function label(host,text){
 const el=host.overlay.ownerDocument.createElement('span')
 el.textContent=text
 el.style.cssText='pointer-events:none;position:absolute;top:12%;left:50%;transform:translateX(-50%);z-index:3;color:'+goldInk+';background:#17191ded;border:1px solid #e7bd7333;font:600 14px system-ui;padding:6px 12px;border-radius:6px'
 host.overlay.append(el)
 return el
}
function emit(h,data){
 const cue={key:h.key,event:h.event,eventId:h.eventId,target:h.target,...data}
 h.onCue?.(cue)
 h.scene.dispatchEvent({type:'everfeel',cue})
}
function actor(h){
 const target=h.target
 if(!target?.isObject3D)throw Error(h.key+' needs a visual target')
 return target
}
function pose(h){
 const {id,value}=h,target=actor(h)
 const actions=Object.values(h.actions??{}).map(a=>a?.getClip?.()??a).filter(a=>a?.tracks)
 const clips=actions.length?actions:target.animations?.length?target.animations:h.mixer?.getRoot?.()?.animations??[]
 // A private mixer samples the game's clips only during the draw. Stopping it
 // restores the current host pose, including skinned and morph properties.
 if(clips.length&&(id!==1||clips.length>=2)){
  const mixer=new T.AnimationMixer(target)
  const list=id===1?clips.slice(0,2):[clips[id===3?value%clips.length:0]]
  const tracks=list.map(c=>mixer.clipAction(c))
  return {draw(f,undo){
   if(f.reduce)return
   undo.set(Symbol(),()=>mixer.stopAllAction())
   tracks.forEach((a,i)=>{
    a.reset().play()
    a.time=(id===3?Math.min(.99,f.u):f.u*(id===4?1+3*f.power:1)%1)*list[i].duration
    a.setEffectiveWeight(id===1?(i?f.m:1-f.m):id===2?f.power:1)
   })
   mixer.update(0)
  },dispose(){mixer.stopAllAction();mixer.uncacheRoot(target)}}
 }
 return {draw(f,undo){
  if(f.reduce)return
  h.preserve(target,undo)
  const stride=sin(tau*f.u*(id===4?1+4*f.power:2)),m=f.m
  if(id===1){target.rotateZ(stride*.2*(1-m));target.position.y+=f.env*f.unit}
  if(id===2){target.position.x+=.32*stride*f.power*f.unit;target.rotateZ(.18*stride*f.power)}
  if(id===3){
   if(value===0)target.rotateZ(-.46*sin(PI*f.u))
   if(value===1)target.position.y+=4*f.u*(1-f.u)*f.unit
   if(value===2){target.quaternion.slerp(new T.Quaternion(),f.u);target.scale.y*=1+.12*sin(PI*f.u)}
  }
  if(id===4){target.position.y+=Math.abs(stride)*.18*f.unit;target.rotateZ(.14*stride)}
 }}
}
function motion(h){
 const {id,value,camera,unit}=h
 const o=id===30||id===32?camera:actor(h)
 const isClock=[38,52,149,150].includes(id)
 const capture=obj=>({obj,p:obj.position.clone(),q:obj.quaternion.clone(),s:obj.scale.clone()})
 const rest=[capture(o)]
 if(isClock)o.traverse(child=>{if(child.isBone&&child!==o)rest.push(capture(child))})
 let state=null
 return {draw(f,undo){
  const {u,m,power,env}=f
  if(isClock){
   const rate=id===150?1-power:id===52?Number(u<value/100):Number(u>=value/100*(id===149?.7:1))
   if(state!==rate){state=rate;emit(h,{phase:'clock',rate})}
   for(const b of rest){
    if(id===52&&rate){b.q.copy(b.obj.quaternion);continue}
    if(rate===1)continue
    h.preserve(b.obj,undo)
    b.obj.quaternion.slerp(b.q,1-rate)
    if(id!==52){b.obj.position.lerp(b.p,1-rate);b.obj.scale.lerp(b.s,1-rate)}
   }
   return
  }
  if(f.reduce)return
  h.preserve(o,undo)
  if(id===30){if(u<.36)o.translateX(.15*unit*env*sin(f.phase*70));return}
  if(id===32){
   if(h.secondCamera?.isCamera){
    const c=h.secondCamera,q=c.getWorldQuaternion(new T.Quaternion())
    if(o.parent)q.premultiply(o.parent.getWorldQuaternion(new T.Quaternion()).invert())
    o.position.lerp(local(o,point(c)),m);o.quaternion.slerp(q,m)
    o.zoom+=(c.zoom-o.zoom)*m
    if(o.isPerspectiveCamera&&c.isPerspectiveCamera)o.fov+=(c.fov-o.fov)*m
    o.updateProjectionMatrix()
   }else{o.translateX(unit*m);o.translateZ(-.65*unit*m);o.rotateY(.28*m)}
   return
  }
  if(id===163&&h.carrier?.isObject3D){
   o.position.lerp(local(o,point(h.carrier)),power)
   const q=h.carrier.getWorldQuaternion(new T.Quaternion())
   if(o.parent)q.premultiply(o.parent.getWorldQuaternion(new T.Quaternion()).invert())
   o.quaternion.slerp(q,power);return
  }
  const dest=h.destination?point(h.destination):point(o).add(new T.Vector3(unit,unit*.5,unit*.7))
  if(id===152){
   const q=o.quaternion.clone();o.lookAt(dest);o.quaternion.slerp(q,1-m)
  }else if(id===151)o.position.lerp(local(o,dest),m)
  else{o.position.x+=sin(tau*u)*unit*power;o.position.y+=env*.6*unit}
 },dispose(){if(isClock)emit(h,{phase:'clock-end',rate:1})}}
}
function relay(h){
 const {id,value}=h,plan=[],live=new Map(),targets=h.targets??[h.target]
 const add=(i,at=0,end=1)=>plan.push({i,at,end})
 if(id===41)add(value)
 if(id===42){
  const random=h.random??Math.random
  add(random()<value/100?0:random()<.5?1:2)
 }
 if(id===43)for(let i=0;i<3;i++)add(value?2-i:i,i*.31,i*.31+.28)
 if(id===44)for(let i=0;i<=value;i++)add(i)
 if(id===45)for(let i=0;i<3;i++)add(i,i*value/100,i*value/100+.27)
 if(id===46){add(0);add(1,0,value/100);add(2)}
 if(id===47)add(value,.2)
 if(id===67||id===68){
  const seq=[0,1,2]
  for(let n=1;n<value;n++)seq.push(...(id===68?[1,2]:[0,1,2]))
  seq.forEach((i,j)=>add(i,j/seq.length,(j+1)/seq.length))
 }
 if(id===73||id===74){
  const t=(id===73?.45:0)+value/100
  add(0,0,.45);add(1,t,t+.21);add(2,t+.13,t+.32)
 }
 // Mirroring just the sample time would fire the whole queue on the first frame.
 const reverse=h.clip.response?.reverse
 if(reverse){
  for(const item of plan)[item.at,item.end]=[1-item.end,1-item.at]
  plan.sort((a,b)=>a.at-b.at)
 }
 function send(i,phase,amount){
  const target=targets[i]??h.target
  const data={phase,channel:'ABC'[i],name:['ready','collect','finish'][i],target,amount}
  emit(h,data)
  return h.receivers?.[i]?.(data)
 }
 function end(i){
  if(!live.has(i))return
  const item=live.get(i);live.delete(i)
  item.handle?.stop?.();send(i,'end',0)
 }
 let cursor=0
 return {draw(f,undo){
  const u=reverse?1-f.u:f.u
  if(id===48||id===56){
   const v=id===48?f.m:f.power*(.5-.5*cos(6*PI*u))
   send(0,'value',v);send(1,'value',v)
   if(h.target?.isObject3D&&!f.reduce){h.preserve(h.target,undo);h.target.rotateY(v*PI)}
   return
  }
  while(cursor<plan.length&&plan[cursor].at<=u){
   const item=plan[cursor++]
   for(const [i,old] of live)if(old.end<=item.at)end(i)
   end(item.i)
   live.set(item.i,{...item,handle:send(item.i,'start',f.intensity)})
  }
  for(const [i,item] of live){
   if(u>=item.end){end(i);continue}
   const o=targets[i]??h.target
   if(!o?.isObject3D||f.reduce)continue
   h.preserve(o,undo)
   const t=clamp((u-item.at)/(item.end-item.at))
   o.scale.multiplyScalar(1+sin(PI*t)*.18*f.intensity)
  }
 },dispose(){for(const i of live.keys())end(i)}}
}
function physics(h){
 const {id,unit,value}=h,base=actor(h)
 if(id===49||id===50){
  const probe=h.probe?.isObject3D?h.probe:new T.Mesh(new T.BoxGeometry(.22*unit,.22*unit,.22*unit),new T.MeshBasicMaterial({color:0xffac24}))
  const own=probe!==h.probe
  if(own)h.scene.add(probe)
  let entered=false,previous
  return {draw(f,undo){
   const b=new T.Box3().setFromObject(base)
   if(b.isEmpty())b.setFromCenterAndSize(point(base),new T.Vector3(unit,unit,unit))
   const center=b.getCenter(new T.Vector3())
   if(own){
    center.x+=(f.u-.5)*(b.max.x-b.min.x+2*unit)
    probe.position.copy(local(probe,center))
   }
   const p=new T.Box3().setFromObject(probe)
   if(id===50){p.min.z=b.min.z;p.max.z=b.max.z}
   const hit=value!==0&&b.intersectsBox(p)
   if(previous===undefined||hit!==entered)emit(h,{phase:hit?'enter':entered?'exit':'gate',mode:value,planar:id===50})
   if(value===2&&(hit||previous<b.min.x&&p.min.x>b.max.x)){
    h.preserve(probe,undo)
    probe.position.x+=b.min.x-p.max.x
   }
   entered=hit;previous=p.max.x
  },dispose(){if(own)disposable(probe);emit(h,{phase:'gate-end'})}}
 }
 const blast=id===75||id===76,planar=id===76||id===79
 const bodies=blast&&Array.isArray(h.bodies)&&h.bodies.length?h.bodies:[base]
 return {draw(f,undo){
  if(f.reduce)return
  const t=f.u,velocity=f.power*unit
  bodies.forEach((o,i)=>{
   h.preserve(o,undo)
   if(id===77){o.position.y-=4.905*velocity*f.phase**2;return}
   if(blast){
    const direction=o.position.clone().sub(base.position)
    if(planar)direction.z=0
    if(direction.lengthSq()<1e-6)direction.set(cos(i*2.4),.8,planar?0:sin(i*2.4+.6))
    o.position.addScaledVector(direction.normalize(),velocity*3*(1-exp(-3*t)))
    o.position.y-=velocity*1.45*t*t
   }else{
    o.position.x+=velocity*2.6*t;o.position.y+=velocity*6*t*(1-t)
    if(!planar)o.position.z+=velocity*1.62*t
   }
   o.rotateZ(t*4*f.power);if(!planar)o.rotateX(t*6*f.power)
  })
 }}
}

function stage(h){
 const {id,scene,value,unit}=h
 if(id===113){
  const fog=new T.FogExp2(0xc5b294,0)
  return {draw(f,undo){fog.density=f.m*.2/unit;temp(undo,scene,'fog',fog)}}
 }
 if(id===120){
  const colors=[new T.Color(),new T.Color()]
  const data=new Uint8Array(4*64)
  const map=new T.DataTexture(data,1,64)
  map.magFilter=T.LinearFilter
  return {draw(f,undo){
   colors[0].set(0xf8c273);colors[1].set(0x25252f)
   const initial=scene.background?.isColor?scene.background:new T.Color(0x111726)
   for(let i=0;i<64;i++){
    const c=initial.clone().lerp(colors[0].clone().lerp(colors[1],i/63),f.m)
    data.set([c.r*255,c.g*255,c.b*255,255],4*i)
   }
   map.needsUpdate=true;temp(undo,scene,'background',map)
  },dispose(){map.dispose()}}
 }
 if(id===54){
  const o=actor(h),copies=[]
  return {draw(f){
   const n=Math.ceil(value*f.u)
   while(copies.length<n){
    const copy=o.clone(true)
    copy.scale.multiplyScalar(.32);scene.add(copy);copies.push(copy)
   }
   copies.forEach((copy,i)=>{
    const a=i*2.4,r=unit*(1+.09*i)
    copy.visible=i<n
    copy.position.copy(scene.worldToLocal(point(o))).add(new T.Vector3(cos(a)*r,.35*sin(i)*unit,sin(a)*r))
   })
  },dispose(){copies.forEach(o=>o.removeFromParent())}}
 }
 if(id===127||id===128||id===51){
  const loading=id===127
  const source=id===51?actor(h):h.layer??actor(h).clone(true)
  if(id!==51&&!h.layer)source.position.x+=1.5*unit
  if(source===scene)throw Error('Supply a presentation layer inside the scene')
  // Borrow live objects, never dispose host-owned geometry, textures or materials.
  const parent=source.parent
  let shown=!!parent
  return {draw(f,undo){
   const visible=loading?f.u>=value/100:f.u<value/100
   if(visible!==shown){
    shown=visible
    emit(h,{phase:visible?'mount':'unmount',target:source})
   }
   // Only change membership for the draw. This also handles simultaneous hides.
   if(visible&&!source.parent){
    ;(parent??scene).add(source)
    undo.set(Symbol(),()=>source.removeFromParent())
   }else if(!visible&&source.parent){
    const dest=source.parent,index=dest.children.indexOf(source)
    source.removeFromParent()
    undo.set(Symbol(),()=>{
     dest.add(source)
     const current=dest.children.indexOf(source)
     if(current>=0){dest.children.splice(current,1);dest.children.splice(index,0,source)}
    })
   }
  },dispose(){if(shown!==!!parent)emit(h,{phase:parent?'mount':'unmount',target:source})}}
 }
 const target=actor(h)
 if(id===55||id===58)return {draw(f,undo){
  if(f.u<value/100)return
  if(id===55)target.traverse(o=>temp(undo,o.layers,'mask',0))
  else temp(undo,target,'visible',false)
 }}
 if(id===114||id===126){
  const attr=new T.BufferAttribute(new Float32Array(96*3),3)
  const geo=new T.BufferGeometry();geo.setAttribute('position',attr)
  const line=new T.Line(geo,new T.LineBasicMaterial({color:gold}))
  line.frustumCulled=false;scene.add(line)
  const path=[]
  return {draw(f){
   const p=scene.worldToLocal(point(target))
   if(id===126){
    path.push(p)
    while(path.length>Math.max(2,Math.floor(96*f.power)))path.shift()
    path.forEach((v,i)=>attr.setXYZ(i,v.x,v.y,v.z));geo.setDrawRange(0,path.length)
    line.visible=!f.reduce
   }else{
    line.position.copy(p)
    for(let i=0;i<96;i++){
     const t=i/95
     attr.setXYZ(i,(t-.5)*unit*4,unit*.7*sin(5*PI*t)*f.m,0)
    }
   }
   attr.needsUpdate=true
  },dispose(){disposable(line)}}
 }
 throw Error('Unknown scene effect '+h.key)
}
function pattern(atlas){
 const size=atlas?64:16,bytes=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  // Generated fallback only. An existing game texture keeps its own colors.
  const frame=Math.floor(x/16)+4*(3-Math.floor(y/16))
  const center=atlas?5+Math.round(6*sin(frame*PI/16)):7.5
  const radius=Math.abs(x%16-7.5)+Math.abs(y%16-center)
  const ink=radius>2&&radius<=(atlas?4:6)?gold:graphite
  bytes.set([ink>>16,(ink>>8)&255,ink&255,255],4*(y*size+x))
 }
 const map=new T.DataTexture(bytes,size,size)
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;return map
}
function surface(h){
 const {id,value}=h,sprite=id===5||id>=121&&id<=125
 const root=id===118?h.scene:sprite&&h.sprite?h.sprite:actor(h)
 const items=[],owned=new Set(),uniform={value:0}
 function own(o){owned.add(o);return o}
 function make(original){
  if(!original?.isMaterial)return original
  if(id===115)return h.alternateMaterial?.isMaterial?h.alternateMaterial:own(new T.MeshStandardMaterial({color:gunmetal,metalness:.71,roughness:.28}))
  const mat=own(original.clone())
  if(id===5||id===124||id===125||id===121){
   const source=id===5?h.atlas??original.map:id===121?h.alternateMap:original.map
   const map=own(source?.isTexture?source.clone():pattern(id===5))
   map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;mat.map=map
  }
  if(id===118||id===119){
   mat.onBeforeCompile=shader=>{
    shader.uniforms.everfeelLines=uniform
    const marker='#include <colorspace_fragment>'
    shader.fragmentShader='uniform float everfeelLines;\n'+shader.fragmentShader.replace(marker,
     marker+'\ngl_FragColor.rgb *= 1.0 - everfeelLines * (0.35 + 0.35 * sin(gl_FragCoord.y * 1.65));')
   }
   mat.customProgramCacheKey=()=> 'everfeel-scan-v1'
  }
  return mat
 }
 root.traverse(obj=>{
  if(!obj.material)return
  const materials=[obj.material].flat().map(make)
  items.push({obj,materials,replacement:Array.isArray(obj.material)?materials:materials[0]})
 })
 if(!items.length)throw Error(h.key+' needs a mesh or sprite with a material')
 return {draw(f,undo){
  if((id===115||id===121)&&f.u<value/100)return
  uniform.value=f.m
  for(const {obj,materials,replacement} of items){
   temp(undo,obj,'material',replacement)
   for(const mat of materials){
    if(!mat)continue
    if(id===5){
     const n=Math.floor(16*f.u*value)%16
     mat.map.repeat.set(.25,.25);mat.map.offset.set((n%4)/4,(3-Math.floor(n/4))/4)
    }
    if(id===57||id===116){
     mat.metalness=f.m;mat.roughness=1-.94*f.m
     if(!mat.isMeshStandardMaterial)mat.color?.setHSL(.1,.4,.35+f.m*.48)
     if(id===57)mat.emissive?.set(gold).multiplyScalar(f.m*.65)
    }
    if(id===122)mat.color?.setHSL(.115-.08*f.m,.87,.59)
    if(id===123){mat.transparent=true;mat.opacity=1-f.m}
    if(id===124)mat.map.offset.x=f.m
    if(id===125)mat.map.repeat.setScalar(1+5*f.m)
   }
  }
 },dispose(){for(const item of owned)item.dispose()}}
}

const uiLayers=new WeakMap()
function ui(h){
 const {id,value}=h
 if(id===40){
  console[value?'info':'log']('EverFeel · '+h.event)
  emit(h,{phase:'debug',level:value})
  return {}
 }
 if(id===39){
  const note=label(h,h.text??['Check timing','Review camera','Compare mix'][value])
  return {dispose(){note.remove()}}
 }
 if(id===205){
  const el=h.overlay.ownerDocument.createElement('video')
  el.muted=true;el.playsInline=true;el.preload='auto'
  el.style.cssText='pointer-events:none;position:absolute;inset:18%;margin:auto;width:64%;height:64%;object-fit:contain'
  el.src=h.video?.currentSrc||h.video?.src||videoURL
  h.overlay.append(el)
  const rate=[1,.5,1.5,1][value]
  el.playbackRate=rate
  el.addEventListener('error',()=>{if(el.isConnected)h.warn('Video unavailable for '+h.event)})
  return {draw(f){
   if(el.readyState<1)return
   const t=Math.min(el.duration||Infinity,(value===3?Math.min(f.age,h.clip.duration/2000):f.age)*rate)
   if(Math.abs(t-el.currentTime)>.025&&!el.seeking)el.currentTime=t
  },dispose(){el.pause();el.remove();el.removeAttribute('src');el.load()}}
 }
 const el=h.element
 if(!el?.style)throw Error(h.key+' needs a HUD element')
 let layers=uiLayers.get(el)
 if(!layers)uiLayers.set(el,layers=new Map())
 const token={},changes=[]
 // Each style or text slot is restored independently, even on out-of-order stops.
 function change(key,read,write,next){
  let slot=layers.get(key)
  if(!slot){slot={before:read(),values:new Map()};layers.set(key,slot)}
  slot.values.set(token,next);write(next)
  changes.push(()=>{
   slot.values.delete(token)
   write(slot.values.size?[...slot.values.values()].at(-1):slot.before)
   if(!slot.values.size)layers.delete(key)
  })
 }
 const style=(name,v)=>change(name,()=>el.style[name],x=>el.style[name]=x,v)
 function clear(){while(changes.length)changes.pop()()}
 function apply(){
  if(id===171){
   change('success',()=>el.classList.contains('success'),x=>el.classList.toggle('success',x),true)
   style('outline','2px solid '+goldInk)
  }
  if(id===178){style('color',darkInk);style('backgroundColor',lightInk);style('colorScheme','light')}
  if(id===179||id===202){
   const text=h.clip.text??h.text??(id===179?'Checkpoint':'Ready')
   change('copy',()=>[...el.childNodes],nodes=>el.replaceChildren(...nodes),[el.ownerDocument.createTextNode(text)])
  }
  if(id===185||id===194)style('pointerEvents','none')
  if(id===186)style('cursor',['crosshair','wait','grab','help'][value])
  if(id===195){style('clipPath','polygon(50% 0,100% 50%,50% 100%,0 50%)');style('backgroundColor',goldInk)}
 }
 return {draw(f){
  if(id===186||f.u>=value/100){if(!changes.length)apply()}else clear()
 },dispose:clear}
}
function motor(h){
 const {id,value,haptics}=h
 const badge=label(h,'Haptics')
 const pulse=typeof haptics==='function'?haptics:haptics===true&&globalThis.navigator?.vibrate?
  (amplitude,ms)=>navigator.vibrate(Math.round(amplitude*ms)):null
 let sent=-1
 return {draw(f){
  const u=f.t,mask=id===59?u<.1||u>.22&&u<.3||u>.5&&u<.74:
   id===61?u<value/100:id===62?f.age<.055:id===63?(value===0?u<.09:value===1?u<.08||u>.24&&u<.32:u<.42):true
  const strength=mask?clamp(id===64?u*f.power:id===60?(.35+.65*sin(PI*u))*f.power:id===61?f.intensity:f.power):0
  badge.textContent='Haptics · '+Math.round(strength*100)+'%'
  badge.style.opacity=.5+.5*strength
  const tick=Math.floor(f.age*20)
  if(sent!==tick){
   sent=tick;emit(h,{phase:'pulse',amount:strength})
   pulse?.(strength,Math.min(50,Math.ceil(h.clip.duration-f.age*1000)))
  }
 },dispose(){badge.remove();pulse?.(0,0)}}
}
function handler(id){
 if(id>=1&&id<=4)return pose
 if([30,32,38,52,149,150,151,152,163].includes(id))return motion
 if(id>=41&&id<=48||[56,67,68,73,74].includes(id))return relay
 if([49,50,75,76,77,78,79].includes(id))return physics
 if([51,54,55,58,113,114,120,126,127,128].includes(id))return stage
 if([5,57,115,116,118,119,121,122,123,124,125].includes(id))return surface
 if(id>=59&&id<=64)return motor
 if([39,40,171,178,179,185,186,194,195,202,205].includes(id))return ui
 throw Error('Unregistered game adapter '+id)
}
export function createGameAdapters(game={}){
 const handlers={}
 for(const {id,key,mode} of catalog){
  if(mode!=='game')continue
  const factory=handler(id)
  handlers[key]=args=>{
   const {clip,context}=args,route=game.routes?.[key]
   const host={...game,...args,...context,...route,id,key,clip,value:clip.value}
   host.target=route?.target??context.target??game.target
   host.element=route?.element??context.element??game.element
   host.overlay=route?.overlay??context.overlay??game.overlay??args.overlay
   return factory(host)
  }
 }
 return handlers
}
