// Time-sampled tire contact and exhaust effects on Station 24's rolling road.
import {T,flat,glow,gradient,group,mesh,paint,place,rng,tau} from './rig.js'
import {smooth} from './stations.js'
import {boostRun,boostMotion,runUp,slideTime,curvature,driftTravel} from './vehicle-timing.js'
import {skidPoint} from './drift-road.js'
const {cos,sin,PI,exp,min,max}=Math
const pair=[-1,1]
export const drive=t=>smooth((t-.176)/.44)*(1-smooth((t-1.62)/.81))

// Swing out, catch with countersteer and load the rear tires once more.
export function driftAngle(t,speed){
 return speed*(1.066-.308*smooth((t-.751)/.35)+.257*smooth((t-1.105)/.479)-.25*smooth((t-1.69)/.394))
}

function ribbon(road,map){
 const samples=55,geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(samples*6),3).setUsage(T.DynamicDrawUsage)
 const uv=[],indices=[]
 for(let j=0;j<samples;j++){
  const a=j*2,v=j/(samples-1)
  uv.push(0,v,1,v)
  if(j)indices.push(a-2,a-1,a,a,a-1,a+1)
 }
 geo.setAttribute('position',xyz);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 const strip=mesh(road,geo,flat(0xffffff,{map,transparent:true,depthWrite:false,side:T.DoubleSide}))
 strip.name='Rubber trail';strip.frustumCulled=false
 return (t,amount,contact)=>{
  strip.visible=amount>0&&t>runUp&&t<4.72
  if(!strip.visible)return
  strip.material.opacity=min(.98,1.55*amount)
  for(let j=0;j<samples;j++){
   const age=j/(samples-1)*1.28
   const {x,z,slip,room}=contact(t-age)
   // Taper the width at breakaway, grip recovery and the end of the deck.
   const w=.177*slip*smooth(room/.24)
   xyz.setXYZ(j*2,x,.006,z-w)
   xyz.setXYZ(j*2+1,x,.006,z+w)
  }
  xyz.needsUpdate=true
 }
}

function tireMaterials(){
 const r=rng(698),rubber=paint(128,(c,n)=>{
  c.fillStyle='#080809df';c.fillRect(0,0,n,n)
  for(let i=0;i<148;i++){
   c.fillStyle=i%4?'#02020698':'#58585d59'
   c.fillRect(r()*n,0,1+r()*3,n)
  }
  for(let i=0;i<640;i++){
   c.fillStyle='#5b5e612d';c.fillRect(r()*n,r()*n,r()*2,2+8*r())
  }
 })
 const maps=['#aaaeb4','#e0e2e4','#878994'].map(c=>
   gradient([[0,c+'ec'],[.3,c+'b3'],[.62,c+'62'],[.87,c+'15'],[1,c+'00']]))
 return {rubber,maps,r}
}

export function driftEffects(road,{track,axle}){
 const {rubber,maps,r}=tireMaterials()
 const trails=pair.map(sign=>{
  const mark=ribbon(road,rubber)
  // Use the contact position at emission. Smoke already in the air must
  // not rotate with the vehicle as it catches the slide.
  const clouds=Array.from({length:35},(_,i)=>{
   const sprite=place(road,new T.Sprite(new T.SpriteMaterial({map:maps[i%3],transparent:true,depthWrite:false})))
   const puff=i%3===0
   return {sprite,offset:(i+r())/35,life:puff?.59:1.14,spread:.19+r()*.64,
    rise:puff?.34+r()*.34:.65+r()*.89,size:.72+.62*r(),wind:puff?.82:.37+.29*r()}
  })
  return (t,power,amount,travel)=>{
   function contact(at){
    const phase=slideTime(at),speed=drive(phase)*power,angle=driftAngle(phase,speed)
    const x=.116*speed-axle*cos(angle)+sign*track*sin(angle)
    const z=sign*track*cos(angle)+axle*sin(angle)
    const distance=travel-driftTravel(at,power)
    const slip=smooth((phase-.237)/.226)*(1-smooth((phase-1.73)/.362))
    return {...skidPoint(x,z,distance,curvature(t)),slip,distance,originX:x,originZ:z}
   }
   mark(t,amount*power,contact)
   for(const {sprite,offset,life,spread,rise,size,wind} of clouds){
    const v=(t/life+offset)%1
    const o=contact(t-life*v)
    const strength=amount*power*o.slip
    sprite.visible=strength>.008
    if(!sprite.visible)continue
    const radius=(.4+v*(life<1?1.05:1.74))*size
    sprite.scale.set(radius*1.16,radius,1)
    sprite.position.set(o.originX-o.distance*wind-.148,.067+rise*v**1.31,o.originZ+sign*(.081+spread*v))
    sprite.material.opacity=strength*(life<1?.53:.56)*sin(PI*v)**.63
   }
  }
 })
 return (...args)=>{for(const trail of trails)trail(...args)}
}

function skidEffects(road,{axle,track}){
 const {rubber,maps,r}=tireMaterials()
 const {brake,stop}=boostRun
 const traces=[],smoke=[]
 const strip=new T.PlaneGeometry(.33,1).rotateX(-PI/2).rotateY(PI/2)
 for(const side of pair)for(const sign of pair){
  const x=sign*axle,z=side*track
  const mark=mesh(road,strip,flat(0xffffff,{map:rubber,transparent:true,depthWrite:false}))
  mark.name='Brake mark'
  traces.push({mark,x,z})
  for(let j=0;j<18;j++){
   const sprite=place(road,new T.Sprite(new T.SpriteMaterial({map:maps[j%3],transparent:true,depthWrite:false})))
   sprite.name='Tire smoke'
   smoke.push({sprite,x,z,side,offset:(j+r())/18,life:.43+.38*r(),size:.56+.52*r(),rise:.23+.75*r(),wind:.31+.33*r()})
  }
 }
 return (t,power,motion)=>{
  for(const {mark,x,z} of traces){
   // Leave rubber only where road travel exceeds wheel rotation. The
   // rear tires darken the same two tracks as they slide over them.
   const slip=motion.travel-(x>0?motion.front:motion.rear)
   const length=min(3.38+x,max(0,slip))
   mark.visible=power>0&&length>.004
   if(!mark.visible)continue
   mark.scale.x=length
   mark.position.set(x-length*.5,x>0?.006:.007,z)
   mark.material.opacity=.94*power*smooth(length/.23)
  }
  for(const {sprite,x,z,side,offset,life,size,rise,wind} of smoke){
   const v=(t/life+offset)%1,at=t-v*life
   const strength=power*smooth((at-brake-.036)/.12)*smooth((stop-at)/.27)
   sprite.visible=strength>.008
   if(!sprite.visible)continue
   const behind=motion.travel-boostMotion(at,power).travel
   const radius=(.34+v*1.17)*size
   sprite.position.set(x-.095-behind*wind-v*.38,.06+rise*v**1.43,z+side*(.117+.34*v))
   sprite.scale.set(radius*1.16,radius,1)
   sprite.material.opacity=strength*(x>0?.42:.57)*sin(PI*v)**.78
  }
 }
}

export function boostEffects(road,body,rear,spec){
 const {shifts,boost,brake,stop}=boostRun
 const skid=skidEffects(road,spec)
 const jets=pair.map(sign=>{
  const lamp=glow(body,.91,0xff2218,0,-rear-.084,spec.hood-.195-spec.base,.496*sign)
  lamp.name='Brake light'
  const pipe=group(body,-rear-.085,spec.sill+.12-spec.base,.446*sign)
  const flame=group(pipe)
  for(const [r,length,color] of [[.085,1.12,0xff6b1c],[.069,.81,0xffce4a],[.055,.46,0xfff6d1]]){
   const tongue=mesh(flame,new T.ConeGeometry(r,length,9),
    flat(color,{transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending}),-length*.5,0,0)
   tongue.rotation.z=PI/2
  }
  const glowJet=glow(pipe,1.16,0xff7e26,0,-.26,0,0)
  const flare=glow(pipe,.42,0xffd68a,0,-.074,0,0)
  return (t,power,amount)=>{
   lamp.material.opacity=power*smooth((t-brake)/.04)*smooth((stop+.45-t)/.23)
   let flash=0
   for(const at of shifts){
    const age=t-at
    if(age>=0)flash+=exp(-age*18)+(age>.057?.5*exp(-(age-.057)*31):0)
   }
   const surge=smooth((t-boost)/.095)*smooth((brake-t)/.068)
   const fire=amount*power*(surge*(1.03+.13*sin(71*t+sign)+.08*sin(37*t))+.42*flash)
   pipe.visible=fire>.005
   flame.scale.set(1.17*min(1.08,fire),.75+.68*fire,.75+.68*fire)
   flame.rotation.z=-.052-.057*cos(8*tau*t+sign)
   glowJet.material.opacity=.84*fire
   flare.material.opacity=min(1,1.51*fire)
  }
 })
 return (t,power,amount,motion,enabled)=>{
  const gain=enabled?power:0
  for(const jet of jets)jet(t,gain,amount)
  skid(t,gain,motion)
 }
}
