import * as T from 'three'
// Different names from the studio and from the shard game.
export function fixture(){
 const world=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,80),gl=new T.WebGLRenderer()
 const hero=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xc0af32}))
 const scoreLabel=document.querySelector('button'),fxOverlay=document.querySelector('#host')
 const cutCamera=new T.PerspectiveCamera(32,1,.1,80)
 const platform=new T.Group(),waypoint=new T.Group(),levelGroup=new T.Group()
 const actions=[1,2,3].map((delta,i)=>new T.AnimationClip('movement'+i,1,[new T.NumberKeyframeTrack('.position[y]',[0,1],[0,delta])]))
 const pulses=[],events=[]
 const everfeelHaptics=(amp,ms)=>pulses.push([amp,ms])
 function onFeedback(e){events.push([e.key,e.phase,e.channel,e.amount])}
 cam.position.z=5;cutCamera.position.set(1,2,4)
 platform.position.set(1,2,0);waypoint.position.set(2,0,1)
 gl.setSize(128,96)
 world.add(hero,platform,waypoint)
 return {world,cam,gl,hero,scoreLabel,fxOverlay,cutCamera,platform,waypoint,levelGroup,actions,pulses,events,everfeelHaptics,onFeedback}
}
