// Station 24 pickup. All moving details use the same distance as the tread.
import {T,box,clamp,cyl,flat,gold,gradient,group,mat,mesh,paint,place,rng,tau} from './rig.js'
import {smooth} from './stations.js'

const {abs,sin,cos,PI,max,min}=Math
const dirt=[0xb48052,0x77533c,0x996c49,0x59483d,0xd09b66,0x8c6241]
const pick=(random,palette)=>palette[Math.floor(random()*palette.length)]

function trailMap(track,width){
 // Two copies of one tile let the Canvas and GPU renderers scroll the same UVs.
 return paint(512,(ctx,n)=>{
  const r=rng(424),tile=n/2
  function stroke(x,y,w,h,color){
   ctx.fillStyle=color
   for(const start of [-tile,0,tile])ctx.fillRect(start+x,y,w,h)
  }
  ctx.fillStyle='#97613f';ctx.fillRect(0,0,n,n)
  for(const sign of [-1,1]){
   const y=n*(.5+sign*track/width)
   for(let i=0;i<200;i++)stroke(r()*tile,y+96*r()-48,6+38*r(),2+9*r(),'#4b2b1c3e')
   for(let j=0;j<32;j++){
    for(let i=0;i<15;i++){
     const x=j*8+i*.26
     for(const d of [-1,1])stroke(x,y+i*2*d,4,2,'#43291f89')
    }
   }
  }
  const soil=['#21181945','#53372155','#e5a76d73','#e8c5904e','#60382163']
  for(let i=0;i<22000;i++)stroke(r()*tile,r()*n,.45+r()**4*4,1+r()**3*8,pick(r,soil))
 })
}

function batch(p,geo,count){
 const m=mat(0xffffff,0,.98,{flatShading:true})
 const obj=place(p,new T.InstancedMesh(geo,m,count))
 obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
 obj.frustumCulled=false
 return obj
}

export function trailSurface(p,track,edge){
 const r=rng(441)
 const width=2*edge+.16
 box(p,6.03,.145,width,mat(0x674431,0,.95),0,-.078,0,.044)
 const map=trailMap(track,width)
 const surface=mesh(p,new T.PlaneGeometry(6,width),mat(0xffffff,0,.99,{map}))
 surface.rotation.x=-PI/2
 const uv=surface.geometry.attributes.uv
 const rocks=[],grass=[]
 for(const s of [-1,1]){
  // Break up the edge of the cutaway. Keep the tall rocks beyond the tire paths.
  for(let j=0;j<31;j++){
   const x=(j+r())*6/31-3
   const size=.043+r()**1.6*.178
   rocks.push({x,z:s*(1.408+.13*r()),w:size,h:size*(.42+r()*.57),d:size*.67,y:-.011})
   if(r()<.21){
    for(let k=0;k<7;k++){
     grass.push({x:x+.092*r(),z:s*(1.46+.09*r()),w:.017+r()*.012,h:.17+r()*.27,d:.034,y:.054})
    }
   }
  }
  for(let j=0;j<112;j++){
   const size=.018+.068*r()**3
   rocks.push({x:r()*6-3,z:s*(j%3===0?.39*r():1.31+.21*r()),w:size,h:size*.65,d:size*.87,y:.006})
  }
 }
 const chunks=batch(p,new T.DodecahedronGeometry(1,0),rocks.length)
 const leaves=batch(p,new T.ConeGeometry(1,1,4),grass.length)
 const dummy=new T.Object3D()
 function seed(objs,items,colors,angle){
  items.forEach((o,i)=>{
   objs.setColorAt(i,new T.Color(pick(r,colors)))
   o.rot=new T.Euler(angle*(r()-.5),tau*r(),angle*(r()-.5))
  })
 }
 seed(chunks,rocks,dirt,.69)
 seed(leaves,grass,[0xdfad5e,0x98803d,0x99804f,0xb49653],1.88)
 let last
 function scroll(travel){
  if(travel===last)return
  last=travel
  const u=(travel%6)/12
  for(let i=0;i<4;i++)uv.setX(i,u+.5*(i%2))
  uv.needsUpdate=true
  function move(obj,items){
   items.forEach(({x,y,z,w,h,d,rot},i)=>{
    const px=3-((3-x+travel)%6),fade=smooth((3-abs(px))/.22)
    dummy.position.set(px,y*fade,z)
    dummy.rotation.copy(rot)
    dummy.scale.set(w*fade,h*fade,d*fade)
    dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix)
   })
   obj.instanceMatrix.needsUpdate=true
  }
  move(chunks,rocks)
  move(leaves,grass)
 }
 return {scroll,map,width}
}

// Persistent particle pools sampled at the station clock. A hard landing
// throws dirt out on both sides. Rolling tires leave a lower trailing plume.
export function trailSpray(road,wheels,spec,contact){
 const p=group(road),r=rng(140)
 // Bake the tint into the soft mask so the Canvas compositor retains
 // transparent edges even where several overlapping clouds cross.
 const maps=['#d69867','#c68851','#c6a277','#e6b980'].map(c=>
  gradient([[0,c+'ed'],[.24,c+'af'],[.6,c+'48'],[1,c+'00']]))
 const dust=[],shale=[]
 for(const wheel of wheels){
  const {x,z,bump}=wheel
  for(const event of ['land','roll','rut']){
   const roll=event==='roll',land=event==='land'
   const start=land?contact:roll?.036:bump.time-.138
   const count=roll?(x<0?11:4):land?6:4
   for(let j=0;j<count;j++){
    const sprite=place(p,new T.Sprite(new T.SpriteMaterial({map:pick(r,maps),depthWrite:false,transparent:true})))
    dust.push({sprite,x,z,bump,roll,land,start:start+(roll?j/count:r()*.058),size:.63+.81*r(),
     dx:.52+r()*.84,dz:.11+.36*r(),dy:.25+.68*r()})
   }
   for(let j=0;j<(land?14:7);j++){
    shale.push({x,z,bump,roll,land,start:start+(roll?r():r()*.092),size:.014+.029*r(),
     dx:.37+.84*r(),dz:.04+.51*r(),dy:.09+.36*r()})
   }
  }
 }
 const bits=batch(p,new T.IcosahedronGeometry(1),shale.length),dummy=new T.Object3D()
 shale.forEach((_,i)=>bits.setColorAt(i,new T.Color(pick(r,dirt))))
 return (t,trail,power,speed)=>{
  p.visible=t>0&&trail>0&&speed>0
  if(!p.visible)return
  const run=Math.sqrt(speed)
  function phase(o){
   if(o.roll)return (t*1.63+o.start)%1
   return clamp((t-o.start)/(o.land?(o.x>0?.48:.75):.48))
  }
  for(const o of dust){
   const v=phase(o),{sprite,x,z,roll,land}=o
   const force=roll?run*(1-o.bump.unload):land?power:.67
   const plume=force*(x>0&&roll?.58:1)
   const back=land&&x>0?1:-1
   const drift=land&&x>0?.83*v*v:0
   sprite.position.set(x*spec.axle+back*(.21+v*o.dx*1.37)-drift,
    .055+o.dy*v*plume+(roll?o.bump.rise*(1-v):0),z*(spec.track+.11+o.dz*v))
   sprite.scale.setScalar((.24+v*1.74)*o.size*(.51+.85*plume))
   sprite.material.opacity=trail*plume*(roll?.49:land&&x>0?.54:.74)*sin(PI*v)**.76
   sprite.visible=sprite.material.opacity>.003
  }
  let n=0
  for(const [i,o] of shale.entries()){
   const v=phase(o),{x,z,roll,land}=o
   const force=roll?run*(1-o.bump.unload):land?power:.79
   const size=o.size*trail*force*min(1,(1-v)*6,v*14)
   if(size<.003)continue
   dummy.position.set(x*spec.axle+(land&&x>0?1:-1)*(.226+o.dx*v),
    .012+4*v*(1-v)*o.dy*force+(roll?o.bump.rise*(1-v):0),z*(spec.track+.21+v*o.dz))
   dummy.rotation.set(v*6+i,v*4,v*9)
   dummy.scale.set(size*1.38,size*.78,size)
   dummy.updateMatrix();bits.setMatrixAt(n++,dummy.matrix)
  }
  bits.count=n;bits.instanceMatrix.needsUpdate=true
 }
}

export function outfitPickup(b,hood,roof,end){
 const tube=mat(0x282d32,.55,.45),trim=mat(gold,.57,.38),rubber=mat(0x1b1a19,.015,.92)
 function rail(x1,y1,z1,x2,y2,z2,r=.04){
  const v=new T.Vector3(x2-x1,y2-y1,z2-z1)
  const bar=cyl(b,r,v.length(),tube,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,10)
  bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 // Hoop, twin braces, a spare strapped into the bed and a front recovery bar.
 for(const s of [-1,1]){
  rail(-1.19,hood+.105,s*.644,-1.19,roof-.021,s*.644,.053)
  rail(-1.971,hood+.088,s*.666,-1.19,roof-.124,s*.644,.051)
  rail(end+.11,.535,s*.313,end+.205,1.19,s*.313,.048)
  rail(end+.194,1.16,s*.313,end+.137,.934,s*.854,.032)
  rail(end+.139,.934,s*.854,end+.094,.581,s*.854,.031)
  box(b,.115,.133,.074,trim,end+.135,.513,s*.578,.024)
  box(b,.044,.064,.082,tube,end+.182,.526,s*.578,.012)
  rail(-.31,.484,s*1.072,.31,.484,s*1.072,.047)
  for(const d of [-1,1])rail(d*.22,.48,s*.91,d*.22,.48,s*1.08,.036)
 }
 rail(-1.19,roof-.054,-.69,-1.19,roof-.054,.69,.051)
 rail(end+.199,1.159,-.362,end+.199,1.159,.362,.046)
 box(b,.14,.17,.59,tube,end+.127,.72,0,.022)
 box(b,.039,.052,.31,trim,end+.207,.733,0,.008)
 const spare=group(b,-1.657,hood+.323,0)
 spare.rotation.z=.265
 mesh(spare,new T.TorusGeometry(.322,.107,9,26),rubber).rotation.x=PI/2
 cyl(spare,.259,.145,tube,0,0,0,24)
 for(let i=0;i<22;i++){
  const a=i*tau/22
  box(spare,.052,.201,.089,rubber,.417*cos(a),0,.417*sin(a),0).rotation.y=-a
 }
 for(const s of [-1,1])box(spare,.058,.019,.875,trim,0,.119,0,.006).rotation.y=s*.62
 // Capped raised air intake by the passenger pillar.
 rail(.828,hood-.037,-.843,.792,hood+.24,-.843,.058)
 rail(.798,hood+.21,-.843,.48,roof-.048,-.843,.057)
 box(b,.19,.124,.174,tube,.499,roof-.035,-.84,.03)
 box(b,.018,.051,.102,flat(gold),.594,roof-.031,-.84,.003)
}
