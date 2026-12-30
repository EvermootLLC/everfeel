import {brood} from './swarm-brood.js'
import {T,box,clamp,flat,glow,group,mat,mesh,paint,place,rng,tau} from './rig.js'

const {sin,cos,PI}=Math
const up=new T.Vector3(0,1,0)

// A bevel, a shadow and a metallic inlay all follow the UVs as the cube turns.
function stamp(c,cx,cy,width){
 c.save()
 c.translate(cx,cy)
 c.font='italic 900 264px "Arial Black",Arial,sans-serif'
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 const k=width/c.measureText('xQc').width
 c.scale(k,k)
 const gold=c.createLinearGradient(0,-120,18,115)
 for(const [stop,color] of [[0,'#ffc546'],[.26,'#fff9cb'],[.49,'#ffdd71'],[.54,'#ffb02f'],[1,'#ffe68e']])gold.addColorStop(stop,color)
 c.strokeStyle='#060709';c.lineWidth=22;c.strokeText('xQc',0,9)
 c.strokeStyle='#955209';c.lineWidth=9;c.strokeText('xQc',0,7)
 c.strokeStyle='#ffe68c';c.lineWidth=3;c.strokeText('xQc',0,0)
 c.fillStyle=gold;c.fillText('xQc',0,0)
 c.restore()
}
function drawFace(c,side,foil){
 c.fillStyle='#0b0d14aa'
 c.beginPath();c.roundRect(86,190,596,388,38);c.fill()
 stamp(c,384,379,536)
 c.fillStyle=foil
 for(const y of [120,627]){
  c.fillRect(120,y,148,8);c.fillRect(500,y,148,8)
  for(let j=0;j<5;j++){
   const x=304+j*33
   c.beginPath();c.moveTo(x,y+19);c.lineTo(x+16,y-12);c.lineTo(x+33,y-12);c.lineTo(x+17,y+19);c.fill()
  }
 }
}

function token(){
 const map=paint(256,c=>{
  const g=c.createLinearGradient(0,20,155,256)
  for(const [n,s] of [[0,'#fff9a5'],[.5,'#ffbd35'],[.7,'#bc6913'],[1,'#fff3a2']])g.addColorStop(n,s)
  c.fillStyle=g;c.fillRect(0,0,256,256)
  for(const [radius,color,w] of [[114,'#884209',6],[105,'#fff48e',4],[95,'#e38a0c',6]]){
   c.beginPath();c.arc(128,128,radius,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  c.fillStyle='#683509';c.beginPath();c.arc(128,128,91,0,tau);c.fill()
  stamp(c,127,126,147)
 })
 return mat(0xffffff,.25,.3,{map,emissive:0x8c4706,emissiveIntensity:.26})
}

// Shared buffers keep the cost bounded even in the final shower.
function batch(parent,geo,material,n){
 const inst=place(parent,new T.InstancedMesh(geo,material,n))
 inst.frustumCulled=false
 const helper=new T.Object3D()
 return (count,pose)=>{
  inst.count=count
  for(let i=0;i<count;i++){
   pose(helper,i)
   helper.updateMatrix();inst.setMatrixAt(i,helper.matrix)
  }
  inst.instanceMatrix.needsUpdate=true
 }
}

function scouts(parent,hot,trim){
 const shell=mat(0xe1e0da,.36,.31),carbon=mat(0x252832,.6,.3),visor=mat(0x080b13,.35,.17)
 const hull=new T.SphereGeometry(.38,16,10),iris=new T.TorusGeometry(.125,.027,6,20)
 const optic=new T.SphereGeometry(.062,10,8),wing=new T.BoxGeometry(.16,.47,.32)
 const jet=new T.ConeGeometry(.11,.48,8)
 return Array.from({length:8},()=>{
  const o=group(parent)
  mesh(o,hull,carbon).scale.set(1.12,1,.9)
  mesh(o,hull,shell,0,.13,0).scale.set(1.17,.71,.94)
  mesh(o,hull,visor,0,0,.214).scale.set(1.05,.68,.49)
  mesh(o,iris,hot,0,0,.403)
  mesh(o,optic,hot,0,0,.403)
  for(const side of [-1,1]){
   mesh(o,wing,trim,side*.446,.03,0).rotation.z=side*-.41
   mesh(o,wing,hot,side*.473,.091,0).scale.set(1.08,.1,1.08)
   mesh(o,jet,hot,side*.33,-.32,0).rotation.set(PI,0,side*.25)
  }
  return o
 })
}

function ram(parent,hot,trim){
 const arm=group(parent)
 const piston=mat(0x505567,.56,.26),steel=mat(0xb7c5d3,.68,.27),red=mat(0xb52a10,.41,.35)
 box(arm,3.4,.58,.63,piston,2.42,0,0,.05)
 for(const s of [-1,1]){
  box(arm,3.5,.105,.12,steel,2.46,s*.43,.13,0)
  box(arm,3.4,.073,.08,hot,2.48,s*.15,.32,0)
 }
 box(arm,1.16,1.37,1.29,red,.88,0,0,.115)
 box(arm,.27,1.65,1.52,steel,.14,0,0,.066)
 box(arm,.095,1.54,1.49,hot,.315,0,0,.025)
 box(arm,.82,.69,.08,piston,.87,0,.666,0)
 for(let i=0;i<4;i++)box(arm,.099,.54,.059,trim,.569+i*.194,0,.718,0).rotation.z=-.25
 for(let i=0;i<3;i++)box(arm,.09,.86,.9,i===1?hot:steel,1.54+.22*i,0,0,.025)
 glow(arm,1.95,0xff5d28,.58,.25,0,.81)
 return arm
}

function setup(view){
 const scene=view.scene,sky=scene.background.clone(),root=group(scene,0,1.91,0)
 const hot=flat(0xffc457),trim=mat(0xe6a038,.39,.36),metal=mat(0x333945,.51,.29)
 const lamp=place(root,new T.PointLight(0,1,9)),edge=place(root,new T.PointLight(0,1,9))
 const portal=group(root,0,-.32,-2.3)
 const nimbus=glow(portal,10,0xffb21a,.5,0,0,-.2)
 const gate=group(portal)
 mesh(gate,new T.TorusGeometry(2.26,.126,8,80),metal)
 mesh(gate,new T.TorusGeometry(2.22,.033,6,80),hot,0,0,.124)
 mesh(gate,new T.TorusGeometry(2.66,.021,6,80),hot)
 const lugs=batch(gate,new T.BoxGeometry(.115,.33,.15),hot,48)
 lugs(48,(o,i)=>{
  const a=i*tau/48
  o.position.set(cos(a)*2.5,sin(a)*2.5,.06)
  o.scale.set(i%4? .29:1,i%4? .35:1,1)
  o.rotation.z=a+PI/2
 })
 const rails=batch(root,new T.BoxGeometry(1,1,1),hot,16)
 const shafts=batch(root,new T.BoxGeometry(1,1,1),metal,16)
 const bots=scouts(root,hot,trim)
 const hatchlings=brood(root)
 const pods=group(portal),egg=mat(0x7212a4,.37,.32,{emissive:0x45098c,emissiveIntensity:.56})
 const bulges=batch(pods,new T.SphereGeometry(1,10,7),egg,56)
 const barbs=batch(pods,new T.ConeGeometry(.12,1,7),mat(0xbb6aff,.17,.31),32)
 const spots=batch(pods,new T.SphereGeometry(1,7,5),flat(0xf7a9ff),28)
 const spores=batch(pods,new T.SphereGeometry(1,6,4),flat(0xce77ff),74)
 mesh(pods,new T.TorusGeometry(2.35,.175,8,80),egg)
 mesh(pods,new T.TorusGeometry(2.19,.023,6,80),hot)
 function bloom(t,power){
  pods.rotation.z=.21*t
  const pod=(o,i,spot)=>{
   const a=tau*(i%28)/28+(i>=28?.096:0)
   const r=i>=28?2.6:2.31
   const k=(1+.23*sin(a*7+t*4)+power*.17)*(i>=28?.67:1)
   o.position.set(r*cos(a),r*sin(a),spot?.29*k:i>=28?-.19:.031)
   o.rotation.z=a
   if(spot)o.scale.set(.094*k,.051*k,.069*k)
   else o.scale.set(.35*k,.259,.278*k)
  }
  bulges(56,(o,i)=>pod(o,i,false))
  spots(28,(o,i)=>pod(o,i,true))
  barbs(32,(o,i)=>{
   const a=tau*i/32,r=2.81
   o.position.set(r*cos(a),r*sin(a),-.12)
   o.rotation.z=a-1.92
   o.scale.set(1.18,.67+.19*sin(i*3+t*3)+power*.14,1.12)
  })
  spores(74,(o,i)=>{
   const a=i*2.4+t*.26,r=1.92+((i*.47+t*.23)%1)*3.87
   o.position.set(r*cos(a),r*sin(a)*.64,1.1+sin(a*3)*1.78)
   o.scale.setScalar(.034+.021*cos(t*3+i))
  })
 }
 const rams=[ram(root,hot,trim),ram(root,hot,trim)]
 const coins=batch(root,new T.CylinderGeometry(1,1,.21,24).rotateX(PI/2),token(),56)
 const splinters=batch(root,new T.OctahedronGeometry(.5),trim,78)
 const plasma=batch(root,new T.OctahedronGeometry(.5),hot,78)
 const random=rng(215)
 const seeds=Array.from({length:78},()=>[random(),random(),random(),random(),random()])
 return ({subject,effects,cameras,opts})=>{
  const {stage,ms,step,accent,checkpoint,enabled,still}=opts.show
  scene.background.copy(sky)
  subject.rotation.order='YXZ'
  subject.rotation.y=.3
  root.visible=enabled
  if(!enabled)return
  const t=ms/1000,u=ms%step/step,age=u*step
  const hitTimes=[850,1260,1670,2080]
  const alien=stage===1&&!checkpoint,rage=stage===2&&!checkpoint,rich=stage===3&&!checkpoint
  const count=checkpoint?0:[2,0,4,6][stage]
  const beat=hitTimes.slice(0,stage+1).reduce((k,n)=>Math.max(k,Math.max(0,1-Math.abs(age-n)/195)),0)
  const power=still?0:beat*beat
  const yaw=still?-.23:[-.4*sin(u*PI),-.32+.42*sin(u*tau),-.54+.12*sin(u*tau),-.34+.48*sin(u*tau)][stage]
  const lift=still?0:[.62*cos(PI*u),1.06*sin(tau*u),-.7+.4*sin(PI*u),1.55*cos(tau*u)][stage]
  hot.color.set(accent)
  gate.visible=!checkpoint&&!alien
  pods.visible=alien
  if(alien)bloom(t,power)
  if(checkpoint)subject.scale.setScalar(.67)
  scene.background.set(checkpoint?0x160f0a:[0x130f1c,0x230537,0x24080b,0x1a082c][stage])
  nimbus.material.color.copy(hot.color)
  nimbus.material.opacity=.37+.1*stage+.1*power
  gate.rotation.z=t*(rage?-1.25:.7)
  gate.rotation.y=.29*sin(t*2.8)
  gate.scale.setScalar(.96+.075*sin(t*3)+power*.14)
  // The two rim lights stay present through all four acts. The editable gold lamp
  // comes from the timeline and has its own intensity envelope.
  if(alien)lamp.color.set(0x9f4eff)
  else lamp.color.copy(hot.color)
  lamp.position.set(-2.15,1.24+.8*sin(4*t),.3)
  edge.color.set(checkpoint?0xffcc66:[0x9c78ff,0xdc28ff,0xff3519,0xffb229][stage])
  edge.position.set(2.31,1.02+.7*cos(3*t),-.96)
  lamp.intensity=5.5+stage*1.6+power*4
  edge.intensity=8+stage*1.5
  effects.light=.8+.14*power
  subject.rotation.y=.29+.19*sin(t*2.5)
  // The studio squash clip is floor anchored. Keep its silhouette but let this
  // airborne prop compress between the rams instead of jumping to the floor.
  subject.position.y=1.96+(still?0:.12*sin(t*4.2)-power*.07)
  cameras.unshift((cam,dist,height,aim)=>{
   cam.position.applyAxisAngle(up,yaw)
   cam.position.y+=lift
   cam.lookAt(0,aim+.27,0)
   root.rotation.y=Math.atan2(cam.position.x,cam.position.z)
  })
  const fit=clamp(view.camera.aspect/1.56,.73,1)
  hatchlings(alien,t,fit,power)
  const row=(o,i,beam)=>{
   const side=i%2?1:-1,j=i>>1
   const x=side*(3.14+j*.58)
   o.position.set(x,-.1,-2.7-(j%3)*.72+(beam?.11:0))
   o.rotation.z=side*(-.28-.16*sin(t*2+j*.63))
   o.scale.set(beam?.052:.43,beam?6.1:8,beam?.055:.18)
  }
  const blades=checkpoint||alien?0:8+stage*2
  rails(blades,(o,i)=>row(o,i,true));shafts(blades,(o,i)=>row(o,i,false))
  bots.forEach((o,i)=>{
   o.visible=i<count
   if(!o.visible)return
   const sign=i%2?1:-1,j=i>>1
   const a=t*(1.85+stage*.34)+i*1.5
   const lane=rage?1.42+j*.29:count===2?.3:[.18,1.23,-.82,.68][j]
   const span=rage?1.68+1.25*j:count===2?2.65:[2.44,3.29,3.8,1.87][j]
   const dz=rage?-.74:.28+.9*sin(a)
   o.position.set(sign*(span+.29*cos(a))*fit,lane+.29*sin(2*a),dz)
   o.rotation.set(.12*cos(a),-sign*(.37+.22*sin(a)),sign*.31*cos(a))
   o.scale.setScalar((j===0?1.04:.72)*(rage?.75:1)*(.65+.35*fit))
  })
  rams.forEach((arm,i)=>{
   arm.visible=rage
   if(!rage)return
   const sign=i?1:-1
   const push=still?.68:Math.max(...hitTimes.slice(0,3).map(n=>clamp(1-Math.abs(age-n)/(age<n?145:238))))
   arm.position.set(sign*(1.13+1.57*(1-push)*fit),-.025-.06*push,0)
   arm.scale.x=sign
   arm.rotation.z=.05*cos(t*11)
  })
  const fragments=checkpoint?0:[12,0,76,50][stage]
  function ricochet(o,i){
   const [a,b,c,d,e]=seeds[i],sign=i%2?1:-1
   const v=(u*3.1+b)%1
   const dist=1+v*(1.1+3.7*c)
   const y=v*(3+7*d-10*v)
   o.position.set(sign*dist,y-.41,(e-.55)*3)
   o.rotation.set(a*9+v*10,b*7+3*v,sign*(1-v)*2)
   const k=(.08+c*.23)*(1-v*.8)*(rage?1.3:.76)
   o.scale.set(k,k*(.65+d),k*.74)
  }
  splinters(fragments,ricochet)
  plasma(fragments,(o,i)=>{ricochet(o,(i+19)%seeds.length);o.scale.multiplyScalar(.65)})
  coins(rich?56:0,(o,i)=>{
   const [a,b,c,d,e]=seeds[i]
   const v=(u*1.98+b)%1,sign=i%2?1:-1
   const x=sign*(1.38+c*3.85+.34*sin(t*5+i))
   o.position.set(x,3.63-v*(5.88+1.37*v),(e-.4)*4.35)
   o.rotation.set(.52*cos(t*5+a*9),t*(1.6+2.8*c)+b*10,-.46+sin(i+t)*.68)
   o.scale.setScalar(.14+.23*d)
  })
 }
}

export const swarmStage={drawFace,setup}
