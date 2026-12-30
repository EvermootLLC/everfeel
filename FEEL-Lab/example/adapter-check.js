import {connect,createAdapters,profile} from '../../everfeel/game-adapters.mjs'
import {catalog,compile} from '../../everfeel/author.mjs'
import {fixture} from './fixture.js'
import {graphite,gold} from '../palette.js'
import * as T from 'three'
function check(test,name){if(!test)throw Error('Adapter check failed · '+name)}
export async function verifyAdapters(){
 const scope=fixture(),{hero,world,gl,cam,fxOverlay,scoreLabel,events,pulses,levelGroup}=scope
 check(profile.bindings.target==='hero'&&Object.keys(createAdapters(scope)).length===71,'generated profile')
 const fx=connect(scope),material=hero.material
 const tested=[]
 let longestDrawMs=0
 for(const {id,key} of catalog.filter(e=>e.mode==='game')){
  const fail=msg=>key+' '+msg
  const clip={effect:key,duration:1000}
  if([49,50].includes(id))clip.value='Trigger'
  if([179,202].includes(id))clip.text='Collected'
  if(id===128)world.add(levelGroup)
  const childCount=world.children.length
  fx.bind('collect',compile({name:key,clips:[clip]}))
  events.length=0;pulses.length=0
  const run=fx.play('collect',{eventId:key})
  check(!fx.play('collect',{eventId:key}),fail('duplicate'))
  const samples=[]
  for(const t of [.03,.21,.5,.76,.94]){
   if([38,52,149,150,126].includes(id)){hero.position.x=t;hero.rotation.y=t}
   const delta=t-(samples.at(-1)?.t??0)
   const start=performance.now()
   fx.render(delta,()=>{
    const video=fxOverlay.querySelector('video')
    if(t===.5&&[5,121,124,125].includes(id)){
     const map=hero.material.map,colors=new Set()
     check(map?.isDataTexture&&map.colorSpace===T.SRGBColorSpace,fail('fallback texture'))
     const data=map.image.data
     for(let i=0;i<data.length;i+=4)colors.add(data[i]<<16|data[i+1]<<8|data[i+2])
     check(colors.size===2&&colors.has(graphite)&&colors.has(gold),fail('graphite and gold'))
    }
    samples.push({t,x:hero.position.x,y:hero.position.y,z:hero.position.z,angle:hero.rotation.y,
     moved:cam.position.x!==0,visible:hero.visible,mask:hero.layers.mask,
     swapped:hero.material!==material,texture:!!hero.material.map,opacity:hero.material.opacity,
     count:world.children.length,layer:!!levelGroup.parent,removed:!hero.parent,
     overlay:fxOverlay.textContent,copy:scoreLabel.textContent,style:scoreLabel.style.cssText,
     fog:!!world.fog,sky:!!world.background,video:!!video})
    gl.render(world,cam)
   })
   longestDrawMs=Math.max(longestDrawMs,performance.now()-start)
   if(id===205&&t===.21){
    const v=fxOverlay.querySelector('video')
    if(v.readyState<2)await new Promise((resolve,reject)=>{
     v.onloadeddata=resolve;v.onerror=()=>reject(Error('video decode failed'))
     setTimeout(()=>reject(Error('video timed out')),2500)
    })
    check(v.videoWidth>0,'decoded video')
   }
   check(hero.material===material&&cam.position.x===0&&!world.fog&&!world.background,fail('render restore'))
  }
  const s=samples[2]
  if(id<=4)check(s.y!==0,fail('sample action'))
  else if([5,121,124,125].includes(id))check(s.texture,fail('texture applied'))
  else if([30,32].includes(id))check(samples[1].moved,fail('camera'))
  else if([38,52,149,150].includes(id))check(events.some(e=>e[1]==='clock')&&samples.some(p=>Math.abs(p.angle-p.t)>.001),fail('pose timing'))
  else if(id===39)check(s.overlay.length,fail('annotation'))
  else if(id===40)check(events.length===1,fail('one debug message'))
  else if([49,50].includes(id))check(events.some(e=>e[1]==='enter'),fail('trigger overlap'))
  else if(id===48||id===56)check(events.length===10&&events[2][3]>0,fail('two receivers'))
  else if(id>=41&&id<=47||[67,68,73,74].includes(id)){
   const sequence=events.filter(e=>e[1]==='start').map(e=>e[2]).join('')
   const expected={41:'A',43:'ABC',44:'ABC',45:'ABC',46:'ABC',47:'B',67:'ABCABCABC',68:'ABCBCBC',73:'ABC',74:'ABC'}
   check(id===42?sequence.length===1:sequence===expected[id],fail('sequence '+sequence))
   if(id===73||id===74)check((events.findIndex(e=>e[1]==='end'&&e[2]==='A')<events.findIndex(e=>e[1]==='start'&&e[2]==='B'))===(id===73),fail('pause order'))
  }
  else if(id===51)check(s.removed,fail('detach'))
  else if([54,114,126].includes(id))check(s.count>childCount,fail('transient shape'))
  else if(id===55)check(!s.mask,fail('layers'))
  else if(id===58)check(!s.visible,fail('hidden'))
  else if(id>=59&&id<=64)check(pulses.some(p=>p[0]>0),fail('motor output'))
  else if(id>=75&&id<=79)check((s.x!==0||s.y!==0)&&(![76,79].includes(id)||s.z===0),fail('impulse'))
  else if(id===113)check(s.fog,fail('fog'))
  else if(id===120)check(s.sky,fail('sky'))
  else if([57,115,116,118,119,122,123].includes(id))check(s.swapped,fail('surface'))
  else if(id===127||id===128)check(s.layer===(id===127),fail('layer'))
  else if(id===151||id===163)check(s.x>0,fail('move'))
  else if(id===152)check(s.angle!==0,fail('look at'))
  else if([179,202].includes(id))check(s.copy==='Collected',fail('text'))
  else if(id===205)check(s.video,fail('video'))
  else check(s.style,fail('HUD style'))
  run.stop()
  check(hero.parent===world&&hero.visible&&world.children.length===childCount&&hero.layers.mask===1,fail('object cleanup'))
  check(!fxOverlay.children.length&&!scoreLabel.style.cssText&&scoreLabel.textContent==='Test',fail('UI cleanup'))
  hero.position.set(0,0,0);hero.rotation.set(0,0,0)
  if(id===128)levelGroup.removeFromParent()
  tested.push(id)
 }
 const inline=window.EverFeel(T).connectGame(window.EverFeel.profile,scope)
 inline.bind('move',compile({name:'Move',clips:[{effect:'destination'}]}))
 inline.play('move');inline.render(.4,()=>check(hero.position.x>0,'inline bindings'))
 inline.dispose()
 fx.bind('overlap',compile({name:'Overlapping UI',clips:[{effect:'change-label',value:0,text:'FX'}]}))
 const a=fx.play('overlap'),b=fx.play('overlap')
 fx.render(.05);a.stop();check(scoreLabel.textContent==='FX','late HUD owner')
 b.stop();check(scoreLabel.textContent==='Test','original HUD nodes')
 fx.bind('camera',compile({name:'stop',clips:[{effect:26,duration:1000},{effect:30,duration:1000}]}))
 fx.play('camera')
 fx.render(.2,()=>check(cam.position.x!==0,'impulse active'))
 fx.render(.3,()=>check(cam.position.x===0,'impulse cancelled'))
 fx.stop()
 fx.bind('remove',compile({name:'Hide',clips:[{effect:51,duration:1000}]}))
 const first=fx.play('remove'),other=fx.play('remove')
 fx.render(.4,()=>check(!hero.parent,'two temporary hides'))
 first.stop()
 fx.render(.1,()=>check(!hero.parent,'second temporary hide'))
 other.stop()
 check(hero.parent===world,'membership restored')
 const routed=window.EverFeel(T).connectGame({...profile,routes:{destination:{destination:'platform'}}},scope)
 routed.bind('route',compile({name:'route',clips:[{effect:151}]}));routed.play('route')
 routed.render(.4,()=>check(hero.position.y>0,'per-effect routing'))
 routed.dispose()
 fx.dispose();hero.geometry.dispose();material.dispose();gl.dispose()
 return {tested,longestDrawMs}
}
