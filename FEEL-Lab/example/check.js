import * as T from 'three'
import {verifyAdapters} from './adapter-check.js'
import {createEverFeel} from '../../everfeel/runtime.mjs'
import {compile,catalog} from '../../everfeel/author.mjs'
function assert(ok,label){if(!ok)throw Error(label)}
function checkDirection(options,target,element){
 const {scene,camera,renderer,overlay}=options
 const fx=createEverFeel({...options,muted:true,accentColor:'#244a96'})
 const direction={cases:0},initial=target.material.emissive.getHex()
 const base=element.getAttribute('style')
 element.style.border='2px solid black'
 element.style.color='black'
 const quiet=()=>target.scale.y===1&&target.rotation.z===0&&target.position.x===0&&camera.position.x===0
 for(const {event,style,mode,recipe} of window.directionCases){
  const label=[style,event,mode].join(' ')
  fx.setEnabled(mode!=='off');fx.setReducedMotion(mode==='reduced')
  fx.bind(label,compile(recipe))
  const context={target,element,accentColor:style==='toony'?0xbc2255:'#244a96',eventId:label}
  assert(!!fx.play(label,context)===(mode!=='off'),label+' acceptance')
  assert(!fx.play(label,context),label+' duplicate')
  let visible=false
  for(const dt of [.045,.031,.041]){
   fx.render(dt,()=>{
    const css=getComputedStyle(element)
    const change=!quiet()||scene.children.length>1||css.color!=='rgb(0, 0, 0)'||
     css.borderTopColor!=='rgb(0, 0, 0)'||css.opacity!=='1'||css.scale!=='none'
    if(change)visible=true
    if(mode==='reduced'){
     assert(quiet()&&scene.children.length===1,label+' static')
     assert(css.color===(style==='toony'?'rgb(188, 34, 85)':'rgb(36, 74, 150)'),label+' foreground')
    }
    if(mode==='on'&&event==='landing'&&dt===.045){
     direction[style]={scaleY:target.scale.y,rotationZ:target.rotation.z}
     if(style==='toony'){
      assert(target.scale.y<1&&scene.children.length===2,label+' compress on contact')
      const mesh=scene.children[1].children.find(o=>o.isInstancedMesh)
      const color=new T.Color()
      assert(mesh?.count>0,label+' active particles')
      for(let i=0;i<mesh.count;i++){
       mesh.getColorAt(i,color)
       assert(color.getHex()===0xbc2255,label+' particle palette')
      }
     }else assert(target.scale.y===1&&target.rotation.z!==0&&scene.children.length===1,label+' rigid response')
    }
    renderer.render(scene,camera)
   })
   assert(quiet(),label+' restore')
  }
  assert(visible===(mode!=='off'),label+' observed response')
  fx.render(.6)
  assert(!fx.activeCount&&!element.getAnimations().length&&scene.children.length===1,label+' cleanup')
  direction.cases++
 }
 fx.setEnabled(true);fx.setReducedMotion(false)
 fx.bind('palette',compile({name:'Palette',clips:['point-light','surface-glow','floating-text'].map(effect=>({effect,duration:200}))}))
 for(const [accentColor,expected] of [[undefined,0x244a96],[0,0],['#02bbd5',0x02bbd5]]){
  fx.play('palette',{target,accentColor})
  fx.render(.08,()=>{
   assert(target.material.emissive.getHex()===expected,'host emission')
   assert(scene.children[1].children[0].color.getHex()===expected,'host light')
   assert(new T.Color(overlay.lastChild.style.color).getHex()===expected,'host label')
  })
  fx.render(.3)
  assert(target.material.emissive.getHex()===initial&&scene.children.length===1&&!overlay.children.length,'host restore')
 }
 let rejected=false
 try{fx.play('palette',{target,accentColor:'red;opacity:0'})}catch(e){rejected=e.message.includes('accentColor')}
 assert(rejected&&!fx.activeCount,'invalid color rejected')
 fx.dispose()
 if(base===null)element.removeAttribute('style')
 else element.setAttribute('style',base)
 return direction
}
async function check(){
 const scene=new T.Scene(),renderer=new T.WebGLRenderer()
 renderer.setSize(94,64)
 const camera=new T.PerspectiveCamera(42,1.5,.1,100),ortho=new T.OrthographicCamera(-2,2,2,-2,.1,100)
 camera.position.z=ortho.position.z=6
 const target=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x123456}))
 scene.add(target)
 const overlay=document.querySelector('#host'),element=document.querySelector('button')
 const options={scene,camera,renderer,overlay}
 const standalone=window.EverFeel(T)
 const single=standalone.createEverFeel({...options,muted:true})
 single.bind('land',window.EverFeel.preset)
 single.play('land',{target});single.render(.085)
 assert(scene.children.length>1,'standalone burst')
 single.dispose();assert(scene.children.length===1,'standalone cleanup')
 const direction=checkDirection(options,target,element)
 const engine=createEverFeel(options),second=createEverFeel({...options,camera:ortho})
 assert(await engine.unlockAudio(),'audio gesture')
 const warnings=[]
 const delayed=createEverFeel({...options,onWarning:s=>warnings.push(s)})
 delayed.bind('test',compile({name:'Delayed hit',clips:[{effect:'sound-hit',at:200}]}))
 delayed.play('test');delayed.render(.04)
 delayed.setMuted(true);delayed.setMuted(false);delayed.render(.2)
 assert(warnings.length===1&&warnings[0].includes('unlockAudio'),'mute must preserve future cues')
 delayed.dispose()
 let direct=0
 for(const e of catalog){
  if(e.mode==='game')continue
  const fx=e.id===37?second:engine
  fx.bind('test',compile({name:e.key,clips:[{effect:e.key,duration:300}]}))
  fx.play('test',{target,element})
  fx.render(.045)
  fx.render(.26)
  assert(!fx.activeCount&&scene.children.length===1&&!overlay.children.length&&!element.getAnimations().length,'cleanup '+e.key)
  direct++
 }
 const {tested,longestDrawMs}=await verifyAdapters()
 const fx=createEverFeel({...options,maxActive:2}),preset=compile({name:'Test',clips:[
  {effect:'scale-spring',duration:800},{effect:'camera-shake',duration:800},{effect:'color-spring',duration:800}
 ]})
 fx.bind('test',compile({name:'Bind',clips:[{effect:'remove-object'}]}))
 fx.bind('hit',preset)
 const play=eventId=>fx.play('hit',{target,eventId})
 assert(play(1)&&!play(1),'deduplication')
 function baseline(){return target.scale.x===1&&target.material.color.getHex()===0x123456&&camera.position.x===0}
 let moved=false
 try{fx.render(.1,()=>{moved=target.scale.x>1&&camera.position.x!==0;throw Error('host failure')})}catch(err){assert(err.message==='host failure','render error')}
 assert(moved&&baseline(),'pose restoration')
 fx.setReducedMotion(true)
 fx.render(.1,()=>assert(target.scale.x===1&&camera.position.x===0,'motion suppression'))
 play(2);play(3);assert(fx.activeCount===2,'bounded')
 fx.setEnabled(false);assert(!play(4)&&fx.activeCount===0,'bypass')
 engine.dispose();second.dispose();fx.dispose()
 renderer.dispose();target.material.dispose();target.geometry.dispose()
 return {passed:direct+tested.length,direction,direct,adapters:tested.length,restored:baseline(),longestDrawMs,ids:tested}
}
document.querySelector('button').onclick=()=>window.checked=check()
