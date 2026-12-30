import {responseAt,impulse,sampleSpring} from './game-response.js'
import {rig,T,group,cube,haze,gold,free,clamp,rng} from './rig.js'
import {feedbacks} from './library.js'
import {AudioLab} from './sound.js'
const isSound=id=>id>=6&&id<=25
const isMotor=id=>id>=59&&id<=64
const isText=id=>id>=134&&id<=148||id>=167
const isPose=id=>id>=129&&id<=133||id>=149&&id<=166
const isModel=id=>id<=5||id>=41&&id<=58||id>=67&&id<=68||id>=73&&id<=79||id>=112&&id<=128
const isExternal=id=>isSound(id)||isMotor(id)||id===205||id===40
import {curves,compositor,burst} from './shared.js'
export {curves}
export function makePreview(host,layers,signal,presentation,surface){
 const view=rig(host,signal,surface),audio=new AudioLab(),post=compositor()
 const world=group(view.scene),subject=group(world),body=cube(subject,1.55,presentation?.drawFace)
 const decorate=presentation?.setup(view)
 body.position.y=0
 const shadow=haze(world,1.7,.015,0,.95,true)
 const reflection=haze(world,1.73,.019,gold,.24)
 const entries=new Map()
 const vec=new T.Vector3(),quat=new T.Quaternion(),initial=body.material.map(m=>m.emissive.clone())
 let last=-1
 function destroy(key){
  const e=entries.get(key);if(!e)return
  e.target.dispose?.();e.layer.remove();free(e.root);entries.delete(key)
 }
 function clear(){
  for(const key of [...entries.keys()])destroy(key)
  view.scene.fog=null;audio.stop();last=-1
 }
 function build(c,index,haptics){
  const root=group(world),layer=document.createElement('div')
  if(c.text)layer.dataset.copy=c.text
  root.userData.studio=true;root.userData.random=rng(157+index*17)
  layer.className='layer'
  if(isSound(c.id)||isMotor(c.id))layer.classList.add('meter')
  if(haptics&&isMotor(c.id))layer.dataset.armed='1'
  layers.append(layer)
  const p=[c.value,c.duration,0],reading=document.createElement('span')
  const target=c.id===69?burst(root,index):feedbacks[c.id-1][5](root,layer,p,view,reading)
  const e={root,layer,target,p,reading,source:c.id,lastU:-1}
  entries.set(c,e);return e
 }
 function suspend(){
  if(audio.ctx?.state==='running')audio.ctx.suspend().catch(()=>{})
  for(const [c,e] of entries){
   if(isMotor(c.id))destroy(c)
   else e.layer.querySelector('video')?.pause()
  }
 }
 function resume(){
  audio.unlock()
  for(const e of entries.values())e.layer.querySelector('video')?.play().catch(()=>{})
 }
 function render(clips,ms,opts){
  const {playing,feel,mute,reduce,selected,haptics,scrub}=opts
  audio.muted=mute||!feel
  if(ms<last)clear()
  const effects={studio:true,motion:feel&&!reduce,shake:0,light:1,passes:[]}
  const cameras=[],models=[],panels=[],meters=[]
  let tint
  subject.position.set(0,1.96,0);subject.rotation.set(0,0,0);subject.scale.setScalar(1)
  body.material.forEach((m,i)=>{m.color.set(0xffffff);m.emissive.copy(initial[i]);m.emissiveIntensity=.12})
  const inputs=opts.inputs??{intensity:1,distance:0}, samples=new Map()
  let reason=''
  const active=clips.filter(c=>{
   if(!feel||c.muted)return false
   const r=c.response??{},at=r.wait?inputs.signals?.get(r.wait)??0:0
   if(r.wait&&at>=(r.timeout??5000)){if(c===selected)reason='Signal timed out';return false}
   const period=c.duration+(r.gap??0),elapsed=ms-at-c.start
   if(elapsed<0)return false
   const cycle=Math.min(r.repeat??0,Math.floor(elapsed/period))
   const start=at+c.start+cycle*period
   let age=ms-start
   if(age>=c.duration){
    if(!(playing&&!scrub&&last>=0&&last<=start&&ms-last<=250&&age-c.duration<=96&&!entries.has(c))){
     if(c===selected)reason=cycle<(r.repeat??0)?'Between repeats':'Clip ended'
     return false
    }
    age=c.duration*.25
   }
   const {intensity}=responseAt(inputs,r)
   if(!intensity){if(c===selected)reason='Below response threshold';return false}
   samples.set(c,{age,cycle,intensity})
   return true
  })
  const set=new Set(active)
  for(const c of entries.keys())if(!set.has(c))destroy(c)
  const elapsed=ms/1000
  let status=reason
  for(const c of active){
   const id=c.id,{age,cycle,intensity}=samples.get(c),rate=c.response?.reverse?1-age/c.duration:age/c.duration
   let u=isExternal(id)?rate:curves[c.ease](rate)
   const idx=clips.indexOf(c)
   let e=entries.get(c)
   if(e&&(e.cycle!==cycle||(!c.response?.reverse&&e.lastU>u+.0001&&[43,67,68].includes(id)))){destroy(c);e=null}
   if(!e)e=build(c,idx,haptics)
   e.cycle=cycle;e.lastU=u;e.p[0]=c.value;e.p[1]=c.duration
   e.layer.style.zIndex=idx+1
   const fx={motion:!reduce,light:1,shake:0,passes:effects.passes}
   const oldCue=[19,25,40,62].includes(id)&&age>100&&(last<0||last>c.start)
   let spring
   if(c.response?.spring&&!reduce){
    const strength=(Array.isArray(feedbacks[id-1][4][0][2])?1:c.value/100)*intensity*(c.response.reverse?-1:1)
    let state
    if(!c.response.gap)for(let i=0;i<cycle;i++)state=impulse(c.response.spring,i*c.duration,strength,state)
    state=impulse(c.response.spring,cycle*c.duration,strength,state)
    spring=sampleSpring(state,cycle*c.duration+age).spring
   }
   audio.volume=intensity
   e.target.draw({fx,spring,intensity,t:u*c.duration/1000,elapsed:u*c.duration/1000,dt:last<0?0:clamp((ms-last)/1000,0,.08),time:elapsed,
     feel:true,reduce,view,audio,p:e.p,scrub:!playing||scrub||oldCue,studio:true,rate:opts.rate})
   if(c===selected)status=e.reading.textContent
   if(fx.camera)cameras.push(fx.camera)
   effects.shake+=fx.shake;effects.light*=fx.light
   if(fx.freq)effects.freq=fx.freq
   if(isPose(id)||id>=38&&id<=40){
    const {g,base,body:proxy}=e.root.userData.pose
    base.updateMatrixWorld()
    g.getWorldPosition(vec);vec.y-=1.45
    subject.position.add(vec)
    g.getWorldQuaternion(quat)
    quat.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.605))
    subject.quaternion.multiply(quat);subject.scale.multiply(g.scale)
    if(id===129){
     tint=proxy.material[0]
     body.material.forEach(m=>{m.color.copy(tint.color);m.emissive.copy(tint.emissive);m.emissiveIntensity=.85})
    }
   }
   if(isModel(id))models.push(e.root)
   if(isText(id))panels.push(e.layer)
   if(isSound(id)||isMotor(id)){
    e.layer.hidden=(!playing||mute)&&isSound(id)
    meters.push(e.layer)
   }
  }
  if(!reduce)subject.position.y+=.04*Math.sin(elapsed*2.6)
  subject.position.y=Math.max(subject.position.y,.78*subject.scale.y)
  subject.visible=models.length===0
  shadow.visible=reflection.visible=subject.visible
  shadow.position.x=reflection.position.x=subject.position.x
  shadow.position.z=reflection.position.z=subject.position.z
  const cols=Math.ceil(Math.sqrt(models.length))
  models.forEach((o,i)=>{
    const k=1/cols,x=i%cols-(cols-1)/2,z=Math.floor(i/cols)-(Math.ceil(models.length/cols)-1)/2
    const delta=vec.set(0,1.45,0).applyQuaternion(subject.quaternion).multiply(subject.scale)
    o.scale.copy(subject.scale).multiplyScalar(k)
    o.quaternion.copy(subject.quaternion)
    o.position.set(3.2*k*x,1.45*k,2.7*k*z).applyAxisAngle(new T.Vector3(0,1,0),.605).addScaledVector(delta,-k)
    o.position.x+=subject.position.x;o.position.y+=subject.position.y-1.96;o.position.z+=subject.position.z
  })
  const layout=(items,compact)=>{
    const cols=Math.ceil(Math.sqrt(items.length)),rows=Math.ceil(items.length/cols)
    items.forEach((item,i)=>{
      const x=((i%cols+.5)/cols-.5),y=((Math.floor(i/cols)+.5)/rows-.5)
      const k=compact?.43:1
      item.style.transform='translate('+(x*88)+'%,'+(compact?33+y*20:y*67)+'%) scale('+(k/cols)+')'
    })
  }
  layout(panels,false);layout(meters,true)
  decorate?.({effects,subject,cameras,opts})
  effects.shake=clamp(effects.shake,0,.74)
  effects.camera=(cam,...args)=>{
    let active=cam
    for(const fn of cameras)active=fn(active,...args)||active
    return active
  }
  if(effects.passes.length)effects.post=(renderer,scene,cam)=>post.draw(renderer,scene,cam,effects.passes)
  // Apply the spring to the visible models for this draw only. A material can
  // be shared by several meshes or animated by its own feedback on the next frame.
  if(tint&&models.length){
   const originals=new Map()
   for(const model of models)model.traverseVisible(node=>{
    for(const m of Array.isArray(node.material)?node.material:[node.material]){
     if(!m?.color||originals.has(m))continue
     originals.set(m,[m.color.clone(),m.emissive?.clone()])
     m.color.multiply(tint.color)
     m.emissive?.add(tint.emissive)
    }
   })
   try{view.render(elapsed,effects)}
   finally{
    for(const [m,[color,emissive]] of originals){
     m.color.copy(color)
     if(emissive)m.emissive.copy(emissive)
    }
   }
  }else view.render(elapsed,effects)
  last=ms
  return {status,active:active.length,passes:effects.passes.length}
 }
 return {render,clear,home:view.home,suspend,resume,dispose(){
   clear();audio.dispose();post.dispose();view.dispose()
 }}
}
