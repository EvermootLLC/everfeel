import * as T from 'three'
import {connectGame} from '../../everfeel/runtime.mjs'
import {compile} from '../../everfeel/author.mjs'
import recipe from './charge.recipe.json'

const $=s=>document.querySelector(s)
const canvas=$('canvas'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.05,100)
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const scoreLabel=$('#progress')
// The build inspects this file. The hit target varies and is supplied per event.
function onFeedback({phase,channel}){
 if(phase!=='start'||reduce.matches)return
 const pad=pads['ABC'.indexOf(channel)]
 pad.aura.userData.glint=performance.now()
}
const fx=connectGame(__gameProfile__,{scene,camera,renderer,scoreLabel,onFeedback},{muted:true})
fx.bind('shard.collected',compile(recipe))
scene.background=new T.Color(0x101216)
scene.fog=new T.FogExp2(0x101216,.052)
const gold=0xffc557,unlit=0x767980
function size(){
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 const d=Math.max(10.2,14.3/camera.aspect)
 camera.position.set(0,1.18+.265*d,d);camera.lookAt(0,1.18,0)
 camera.far=d+80;camera.updateProjectionMatrix()
 scene.fog.density=.46/d
}
size();addEventListener('resize',size)
scene.add(new T.HemisphereLight(0xfff7e9,0x888891,1.1))
const key=new T.DirectionalLight(0xfff6d1,2.8)
key.position.set(4,7,2);scene.add(key)
const rim=new T.DirectionalLight(0xffdfab,4.5)
rim.position.set(-3,3,-4);scene.add(rim)
function mesh(geo,mat,x,y,z,parent=scene){
 const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);parent.add(obj);return obj
}
const solid=color=>new T.MeshStandardMaterial({color,roughness:.35,metalness:.53,flatShading:true})
const base=solid(0x25282e),edge=solid(0x52565e),dark=solid(0x101113)
mesh(new T.PlaneGeometry(200,200),dark,0,-.04,0).rotation.x=-Math.PI/2
scene.add(new T.GridHelper(140,140,0x34363b,0x292b30))
const stars=new T.BufferGeometry(),points=[]
for(let i=0;i<1800;i++)points.push(Math.random()*58-29,Math.random()*15,-Math.random()*32-3)
stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
scene.add(new T.Points(stars,new T.PointsMaterial({color:0xffda95,size:.032,transparent:true,opacity:.72})))
const texture=document.createElement('canvas');texture.width=texture.height=128
const g=texture.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'#ffffff');grad.addColorStop(.42,'#ffffff50');grad.addColorStop(1,'#ffffff00')
g.fillStyle=grad;g.fillRect(0,0,128,128)
const halo=new T.CanvasTexture(texture)
function crystal(){
 const pts=[],face=(a,b,c)=>pts.push(...a,...b,...c)
 const vertex=(i,r,h,shift=0)=>[Math.cos(i*Math.PI/3+shift)*r,h,Math.sin(i*Math.PI/3+shift)*r]
 for(let j=0;j<6;j++){
  const a=vertex(j,.47,.28),b=vertex(j+1,.47,.28),c=vertex(j,.4,-.28,.25),d=vertex(j+1,.4,-.28,.25)
  face([0,.94,0],b,a);face(a,b,c);face(b,d,c);face(c,d,[0,-.91,0])
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();return geo
}
const shard=crystal()
const pads=[-2.9,0,2.9].map((x,i)=>{
 const neon=new T.MeshBasicMaterial({color:unlit})
 for(const [r,h,y,mat] of [[1.12,.14,.07,dark],[1.05,.042,.156,neon],[1,.2,.27,base],[.91,.05,.39,edge],[.78,.04,.42,dark],[.48,.035,.44,neon]])
  mesh(new T.CylinderGeometry(r,r*1.04,h,12),mat,x,y,0)
 for(const r of [.67,1.26])mesh(new T.TorusGeometry(r,.012,6,64),neon,x,r>1?.018:.45,0).rotation.x=Math.PI/2
 const jewel=mesh(shard,new T.MeshStandardMaterial({metalness:.22,roughness:.23,flatShading:true}),x,1.72,0)
 const lines=new T.LineSegments(new T.EdgesGeometry(shard,5),new T.LineBasicMaterial({color:0xfff7e9,transparent:true,opacity:.45}))
 jewel.add(lines)
 const aura=new T.Sprite(new T.SpriteMaterial({map:halo,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 aura.position.set(x,1.65,-.24);aura.scale.setScalar(3.6);scene.add(aura)
 const lamp=new T.PointLight(unlit,2,3.8);lamp.position.set(x,.77,.56);scene.add(lamp)
 const hit=mesh(new T.CylinderGeometry(1.13,1.13,2.95,12),new T.MeshBasicMaterial({visible:false}),x,1.34,0)
 hit.userData.index=i
 return {jewel,aura,lamp,hit,neon}
})
const meter=$('#meter'),status=$('#status')
const order=[1,2,0,2,1,0,1,2]
for(const i of order)meter.append(document.createElement('i'))
let count=0,round=1
function show(){
 const done=count===order.length
 scoreLabel.textContent=String(count).padStart(2,'0')+' / 08'
 Array.from(meter.children).forEach((el,i)=>el.classList.toggle('lit',i<count))
 status.textContent=done?'Relay complete':'Shard '+(order[count]+1)+' is charged'
 $('#reset').hidden=!done
 pads.forEach(({jewel,neon,aura,lamp},i)=>{
  const lit=order[count]===i,color=lit?gold:unlit
  neon.color.set(color);lamp.color.set(color);lamp.intensity=lit?4.1:.8
  jewel.material.color.set(lit?0xeeb048:0x41444b)
  jewel.material.emissive.set(color);jewel.material.emissiveIntensity=lit?.36:.05
  aura.material.color.set(color);aura.material.opacity=lit?.87:.28
 })
}
show()
function collect(i){
 if(count>=order.length)return
 if(order[count]!==i){status.textContent='Try shard '+(order[count]+1);return}
 count++
 show()
 // The score and next target are already committed. Playback cannot award points.
 fx.play('shard.collected',{target:pads[i].jewel,position:pads[i].hit.position,
  unit:.62,eventId:round+'/'+count})
}
$('#reset').onclick=()=>{round++;count=0;fx.stop();show()}
const ray=new T.Raycaster()
canvas.onpointerdown=e=>{
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const hit=ray.intersectObjects(pads.map(p=>p.hit))[0]
 if(hit)collect(hit.object.userData.index)
}
addEventListener('keydown',e=>{if(!e.repeat&&/^[123]$/.test(e.key))collect(Number(e.key)-1)})
function toggle(button,label,enabled){
 button.setAttribute('aria-pressed',String(enabled));button.textContent=label+(enabled?' on':' off')
}
$('#feel').onclick=()=>{
 const b=$('#feel'),enabled=b.getAttribute('aria-pressed')!=='true'
 fx.setEnabled(enabled);toggle(b,'FEEL',enabled)
 if(!enabled)for(const p of pads)delete p.aura.userData.glint
}
$('#sound').onclick=async()=>{
 const b=$('#sound'),enabled=b.getAttribute('aria-pressed')!=='true'
 fx.setMuted(!enabled)
 if(enabled&&!await fx.unlockAudio()){status.textContent='Audio unavailable';fx.setMuted(true);return}
 toggle(b,'Sound',enabled)
}
reduce.onchange=()=>fx.setReducedMotion(reduce.matches)
let last=performance.now()
function frame(now){
 const dt=Math.min((now-last)/1000,.1);last=now
 pads.forEach(({jewel,aura},i)=>{
  const flash=reduce.matches?0:Math.max(0,1-(now-(aura.userData.glint??-1000))/220)
  aura.scale.setScalar(3.6+flash*1.5)
  if(!reduce.matches){jewel.rotation.y+=dt*.68;jewel.position.y=1.72+.078*Math.sin(i+now*.002)}
 })
 fx.render(Math.max(0,dt))
 canvas.dataset.active=fx.activeCount
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
