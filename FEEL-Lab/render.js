import {T,group,place,mesh,box,ring,cyl,mat,flat,paint,gold,black,white,glow,free,rng,tau} from './rig.js'
import {exhibit} from './motion.js'
import {goldInk,lightInk,champagne,gunmetal} from './palette.js'
const {sin,cos,PI}=Math
function tile(symbol){
 return paint(256,(c,n)=>{
  c.fillStyle=symbol?'#423126':'#1c1d21';c.fillRect(0,0,n,n)
  c.fillStyle=symbol?lightInk:goldInk
  c.translate(128,128)
  if(symbol){
   c.rotate(PI/4);c.fillRect(-72,-72,144,144);c.clearRect(-39,-39,78,78)
  }else for(let i=-1;i<=1;i++){c.beginPath();c.arc(i*61,0,21,0,tau);c.fill()}
 })
}
function sprite({root,id,say}){
 const maps=[tile(false),tile(true)]
 maps.forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping})
 const sprite=place(root,new T.Sprite(new T.SpriteMaterial({map:maps[0]})),0,1.62,0)
 sprite.scale.setScalar(2.28)
 if(id===124||id===125)maps[0].repeat.set(2,2)
 return {draw({active,m,u,value}){
   const s=sprite.material
   if(id===121)s.map=maps[Number(active&&u>=value/100)]
   if(id===122)s.color.set(white).lerp(new T.Color(0xff7144),m)
   if(id===123)s.opacity=1-m
   if(id===124)s.map.offset.x=m*1.7
   if(id===125)s.map.repeat.setScalar(2+4*m)
   say(id===121?'Sprite '+(s.map===maps[1]?'B':'A'):Math.round(m*100)+'% applied')
 },dispose(){maps.forEach(t=>t.dispose())}}
}
function renderer({root,id,say,view}){
 const stage=group(root);stage.rotation.y=.605
 const a=mat(gold,.26,.28),b=mat(gunmetal,.43,.22)
 const body=mesh(stage,new T.IcosahedronGeometry(.965,1),a,0,1.48)
 for(const x of [-1.5,1.5])box(stage,.41,1.55,.41,b,x,.78,-.18)
 const geometry=new T.BufferGeometry()
 const line=new T.Line(geometry,new T.LineBasicMaterial({color:gold}))
 const positions=new T.BufferAttribute(new Float32Array(70*3),3)
 geometry.setAttribute('position',positions)
 stage.add(line);line.frustumCulled=false;line.visible=id===114||id===126
 const original=view.scene.background
 const sky=id===120?mesh(root,new T.SphereGeometry(76,36,24),new T.ShaderMaterial({
  side:T.BackSide,uniforms:{amount:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p; uniform float amount; void main(){float v=clamp(normalize(p).y+.66,0.,1.);gl_FragColor=vec4(mix(vec3(.067,.082,.106),mix(vec3(1.,.54,.15),vec3(.085,.085,.12),v),amount),1.);}'
 })):null
 const shared={value:0}
 if(id===118||id===119)for(const m of id===118?[a,b]:[a]){
  m.userData.previewGain=shared
  m.onBeforeCompile=shader=>{
    shader.uniforms.gain=shared
    shader.fragmentShader='uniform float gain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vec3(1.,.59,.12)*(.74+.26*sin(gl_FragCoord.y*.66)),gain);\n#include <opaque_fragment>')
  }
 }
 const path=(x)=>new T.Vector3((x-.5)*3.2,1.38+sin(x*tau)*.81,.4*cos(x*tau))
 if(id===126)body.scale.setScalar(.18)
 if(id===114)body.visible=false
 return {draw({u,m,power,age,active,reduce,fx,value}){
   if(id===112)a.emissive.set(0xff5516).multiplyScalar(!active?0:reduce?m:power*(.5+.46*sin(u*29)*cos(u*8)))
   if(id===113)view.scene.fog=m>0?new T.FogExp2(0xc5b294,m*.113):null
   if(id===114||id===126){
    for(let j=0;j<70;j++){
      const x=j/69
      if(id===114)positions.setXYZ(j,(x-.5)*3.7,1.5+sin(PI*x*5)*m,.28*cos(x*8))
      else{
       const point=path(Math.max(0,u-(1-x)*power*.72))
       positions.setXYZ(j,point.x,point.y,point.z)
      }
    }
    if(id===126)body.position.copy(path(u))
    positions.needsUpdate=true
   }
   if(id===115)body.material=active&&u>=value/100?b:a
   if(id===116){a.metalness=.08+.91*m;a.roughness=1-m*.97}
   if(id===117)body.visible=!active||reduce||u>=1||cos(u*PI*(2+power*6))>=0
   if(id===118||id===119)shared.value=m
   if(sky){
    sky.material.uniforms.amount.value=m
    fx.camera=(cam,dist,height,aim)=>{
      cam.position.y=aim+dist*.081
      cam.lookAt(0,aim,0)
      sky.position.copy(cam.position)
    }
   }
   say(id===115?(body.material===b?'Graphite':'Gold'):id===117?(body.visible?'Visible':'Hidden'):Math.round(100*m)+'% applied')
 },dispose(){a.dispose();b.dispose();view.scene.fog=null;view.scene.background=original}}
}
function lights({root,id,say}){
 const {base}=exhibit(root)
 const is2D=id===66
 const lamp=place(base,new T.PointLight(gold,0,7),1.7,2.8,.95)
 const halo=glow(base,3.3,gold,0,1.7,2.8,.95)
 if(is2D){
   box(base,3.18,2.01,.08,black,0,1.56,1.16)
   halo.position.set(0,1.56,1.25);halo.scale.set(3.19,1.98,1)
 }
 return {draw({m,fx}){
   fx.light=.3;lamp.intensity=is2D?0:14*m
   halo.material.opacity=m*1.14;say((is2D?'Additive sprite ':'Point light ')+Math.round(m*100)+'%')
 }}
}
export function particles({root,id,say}){
 const base=group(root)
 if(!root.userData.studio){
  cyl(base,.54,.48,black,0,.24,0,16)
  ring(base,.47,.05,flat(gold),.25+.24)
 }
 const dummy=new T.Object3D(),rnd=rng(129)
 const seed=Array.from({length:220},()=>[rnd()*tau,rnd(),rnd()])
 function spawn(){
  const particles=new T.InstancedMesh(new T.BoxGeometry(),flat(id>=71?champagne:gold),seed.length)
  particles.frustumCulled=false;base.add(particles);return particles
 }
 let cloud=id===69?null:spawn()
 return {reset(){if(id===69&&cloud){free(cloud);cloud=null}},fire(){if(!cloud)cloud=spawn()},
 draw({active,u,value,reduce,power}){
   if(!cloud)return
   cloud.visible=active&&u<1
   if(!cloud.visible){say('Emitter idle');return}
   const count=id===72?220:Math.round(value*2.2)
   for(let i=0;i<count;i++){
    const [angle,k,b]=seed[i]
    const t=reduce?.4:(id===69?u:(u*1.7+b)%1)
    const radius=id===72?.18+power*1.72:id===71?.34+.68*t:t*1.64*k
    const a=angle+(id>=71?t*6.8:0)
    const y=id===69?4*t*(1-t)*(1+1.61*k):2.94*t
    dummy.position.set(radius*cos(a),.49+y,radius*sin(a))
    dummy.rotation.set(angle,a,3*t)
    dummy.scale.set(.045,.051+b*.11,.048).multiplyScalar(1-t*.67);dummy.updateMatrix()
    cloud.setMatrixAt(i,dummy.matrix)
   }
   cloud.count=count;cloud.instanceMatrix.needsUpdate=true
   say(count+' particles · '+(id===69?'new emitter':'live emitter'))
 }}
}
function scene({root,id,say}){
 const scene=group(root)
 let child
 function show(on){
   if(!!child===on)return
   if(!on){free(child);child=null;return}
   child=place(scene,new T.Scene())
   for(let i=0;i<9;i++){
     const x=(i%3-1)*.98,z=(Math.floor(i/3)-1)*.98,h=.91+(i*7%5)*.41
     box(child,.78,h,.78,black,x,h/2,z)
     box(child,.8,.06,.8,gold,x,h,z)
     for(let j=.28;j<h-.11;j+=.32)box(child,.49,.091,.036,flat(champagne),x,j,z+.41)
   }
 }
 return {draw({active,u,value}){
   show((active&&u>=value/100)===(id===127));say(child?'Sector 04 loaded':'Sector 04 unloaded')
 }}
}
export function registerRender(d){
 d(65,'Illuminate the cube with a gold point light.',lights,['Intensity',88])
 d(66,'Project a soft radial glow onto a flat panel.',lights,['Intensity',91],1800,'Sprite light')
 ;['Create a fresh emitter for each burst.','Restart the same fountain emitter.','Run a swirling instanced particle field.','Expand the active vortex radius.'].forEach((desc,i)=>d(69+i,desc,particles,[i===3?'Radius':'Density',81]))
 const labels=['Modulate the material’s emissive intensity.','Add distance fog to the 3D objects.','Shape a polyline with a sine wave.','Swap the gold surface for graphite.','Change roughness and metalness together.','Toggle visibility at a low blink rate.','Send one scanline uniform to both materials.','Apply a scanline uniform to the central mesh only.','Blend a sky gradient into the horizon.','Swap the sprite’s texture.','Tint the sprite.','Fade the sprite to transparent.','Scroll the texture horizontally.','Increase the texture repeat count.','Trace the moving target’s recent path.']
 labels.forEach((desc,i)=>{
  const id=112+i
  const choice=id===115||id===121
  d(id,desc,id>=121&&id<=125?sprite:renderer,choice?['Swap at',20]:[id===126?'Trail length':'Strength',82])
 })
 d(127,'Mount a second scene with nine towers.',scene,['Load at',18])
 d(128,'Remove the city scene and release its resources.',scene,['Unload at',28])
}
