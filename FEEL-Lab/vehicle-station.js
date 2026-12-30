// Station 24. Forward is +X, the axles run along Z and the deck is at Y=0.
import {T,black,steel,gold,clamp,tau,group,box,cyl,mesh,mat,flat,haze} from './rig.js'
import {brass,champagne,gunmetal} from './palette.js'
import {pulse,smooth} from './stations.js'
import {rollingRoad} from './vehicle-road.js'
import {pickupEngine,pickupGravel,pickupLanding} from './truck-audio.js'
import {boostMotor,driftMotor,exhaust,tireSqueal,brakeSkid} from './car-audio.js'
import {drive,driftAngle,boostEffects,driftEffects} from './car-effects.js'
import {outfitPickup,trailSpray} from './truck-trail.js'
import {boostRun,boostMotion,truckRun,truckMotion,runUp,slideTime,driftTravel} from './vehicle-timing.js'
const {PI,sin,cos,max,min,exp,abs}=Math
const pair=[-1,1],ink=0x111419
const spring=(t,hz,damp)=>t<0?0:sin(t*hz*tau)*exp(-damp*t)
// Step response of an underdamped spring, starting from zero velocity.
// Combine changes in acceleration so each release inherits the momentum
// of the previous maneuver, even if the preview skips a frame.
function step(t,hz,damping){
 if(t<=0)return 0
 const w=hz*tau
 return 1-exp(-damping*t)*(cos(w*t)+damping/w*sin(w*t))
}
function pitchLoad(t){
 const {shifts,boost,brake,stop}=boostRun
 const gas=at=>step(t-at,2.03,6.5)
 let load=.79*gas(.11)
 for(const at of shifts)load+=.4*gas(at+.135)-.5*gas(at)
 load+=.30*gas(boost)-.45*gas(boost+.73)
 // Pitch into the front springs, hold the load while sliding, then
 // release it as the car comes to rest. Let the first rebound show.
 load+=.71*gas(stop)-1.05*gas(brake)
 return load*(1-smooth((t-stop-.49)/.39))
}
function lateralLoad(t){
 const turn=at=>step(t-at,1.67,5.44)
 return .81*turn(.377)-.99*turn(1.72)+.18*turn(2.057)
}
const axleDisc=(p,r,w,m,x,y,z,n=32)=>{
 const o=cyl(p,r,w,m,x,y,z,n);o.rotation.x=PI/2;return o
}
const pipe=(p,r,w,m,x,y,z)=>{
 const o=cyl(p,r,w,m,x,y,z,18);o.rotation.z=PI/2;return o
}
const roadCar={radius:.50,width:.362,axle:1.115,track:.813,arch:.623,center:.593,lip:.052,sill:.319,half:.846,flare:.976,hood:1.295,base:.756}
const pickup={radius:.638,width:.488,axle:1.15,track:.948,arch:.755,center:.817,lip:.074,sill:.43,half:.915,flare:1.166,hood:1.684,base:1.08}

// Sweep the cross section from the inner bead across the tread to the
// outer bead. The raised tread blocks turn with the wheel. Both surfaces
// share the same deflection in ground space, independent of rim rotation.
function tireSurface(hub,spec,truck){
 const {width,radius}=spec
 const bead=truck?.534:.646,crown=truck?.944:.982
 const middle=truck?.775:.825
 const side=[[bead,.892],[bead+.051,.974],[middle-.032,.995],[middle,1.016],[middle+.023,.998],
  [crown-.064,.951],[crown-.012,.814],[crown,.66]]
 const profile=side.map(([r,z])=>[r,-z]).concat(side.slice().reverse())
 const vertices=[],indices=[]
 function strip(a,b){
  indices.push(a,b,b+1,b+1,a+1,a)
 }
 function vertex(theta,r,z){
  vertices.push(radius*r*cos(theta),radius*r*sin(theta),width*z*.5)
 }
 const count=72
 for(let i=0;i<count;i++){
  for(const [r,z] of profile)vertex(tau*i/count,r,z)
  for(let j=0;j<profile.length-1;j++)strip(i*profile.length+j,((i+1)%count)*profile.length+j)
 }
 const wallCount=vertices.length,wallIndices=indices.length
 // Each block tapers into the shoulder. Gaps expose the darker carcass.
 const blocks=truck?23:38
 for(let i=0;i<blocks;i++){
  const start=vertices.length/3
  const tread=[[-.932,crown-.057],[-.81,.986],[-.592,1],[.592,1],[.81,.986],[.932,crown-.057]]
  // Sample the middle of every lug too. At minimum load a complete
  // contact patch can fit between the leading and trailing edges.
  const end=truck?.72:.817
  const slices=[[0,-.085],[.095,0],[(.095+end)/2,0],[end,0],[truck?.8:.9,-.085]]
  for(const [frac,height] of slices){
   for(const [z,r] of tread)vertex(tau*(i+frac+.149*abs(z))/blocks,r+height,z)
  }
  const n=tread.length
  for(let j=0;j<slices.length-1;j++)for(let k=0;k<n-1;k++)strip(start+j*n+k,start+(j+1)*n+k)
 }
 const geo=new T.BufferGeometry(),rest=Float32Array.from(vertices)
 const attr=new T.BufferAttribute(rest.slice(),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attr);geo.setIndex(indices)
 geo.addGroup(0,wallIndices,0);geo.addGroup(wallIndices,indices.length-wallIndices,1)
 geo.boundingSphere=new T.Sphere(new T.Vector3(),radius*1.42)
 const rubber=mesh(hub,geo,[mat(0x303137,.035,.776),mat(0x191b20,.01,.87)])
 rubber.name='Flexible tire'
 // Follow a radial section from its fixed bead to the tread. A point
 // halfway down the rubber takes half of the tread's displacement.
 const curve=new Float32Array(rest.length)
 for(let i=0;i<rest.length;i+=3){
  const r=Math.hypot(rest[i],rest[i+1])
  const w=r/radius<=bead+.0001?0:clamp((r/radius-bead)/(1-bead))
  curve[i]=1/r
  curve[i+1]=w
  curve[i+2]=4*w*(1-w)*clamp((abs(rest[i+2])/width-.27)*5)
 }
 let oldTurn,oldLoad,oldSlip,oldContact,oldRise
 return (turn,load,slip,bump)=>{
  // A flattened tread can reach the foot of a cushion before a rigid
  // wheel would start climbing. Sample the entire contact span.
  const contact=bump.surface&&abs(bump.d)<bump.surface.half+radius?bump.d:null
  if(turn===oldTurn&&load===oldLoad&&slip===oldSlip&&oldContact===contact&&oldRise===bump.rise)return
  oldTurn=turn;oldLoad=load;oldSlip=slip;oldContact=contact;oldRise=bump.rise
  const c=cos(turn),s=sin(turn),edge=load*.19
  const hubHeight=radius*(1-load)+bump.rise
  const v=attr.array
  for(let i=0;i<v.length;i+=3){
   const rx=rest[i],ry=rest[i+1],z=rest[i+2]
   const x=i<wallCount?rx:rx*c-ry*s,y=i<wallCount?ry:rx*s+ry*c
   // Project the tread at this angle onto the road. Ease only the edge
   // of the footprint so the middle stays flat and the upper tire round.
   // This field stays in road space while each tread block rolls through.
   const road=contact!==null&&y<0?bump.surface.height(contact+x*curve[i]*radius):0
   const depth=-y*curve[i]+(road-hubHeight)/radius
   if(!load||depth<=-edge){
    v[i]=x;v[i+1]=y;v[i+2]=z
    continue
   }
   const pressure=depth>=edge?depth:(depth+edge)*(depth+edge)/(4*edge)
   // A tall truck sidewall runs well up the rim even on the bottom
   // spoke. Fade the pressure out before it reaches that upper rubber.
   const crush=pressure*smooth((-y/radius-.55)/.19)
   const w=curve[i+1]
   v[i]=x*(1+crush*w*.34*(1-clamp(bump.rise/.035)))
   v[i+1]=y+radius*crush*w
   if(contact!==null)v[i+1]=max(v[i+1],bump.surface.height(contact+v[i])-hubHeight)
   v[i+2]=z*(1+crush*curve[i+2]*1.54)+slip*w*clamp(crush/load)
  }
  attr.needsUpdate=true
  geo.computeVertexNormals()
 }
}

function wheelAssembly(chassis,spec,x,z,truck,drift){
 const {axle,track,radius,width}=spec
 const hub=group(chassis,x*axle,radius,z*track),rim=group(hub)
 hub.name=(x>0?'Front':'Rear')+(z>0?' left':' right')
 rim.name='Alloy'
 const deform=tireSurface(hub,spec,truck)
 const r=radius*(truck?.543:.652)
 const lip=mat(truck?steel:drift?champagne:brass,.56,.284)
 axleDisc(rim,r,width*.913,gunmetal,0,0,0)
 const face=group(rim,0,0,z*width*.471)
 // Mirror the wheel face on the far side without reversing its winding.
 if(z<0)face.rotation.y=PI
 axleDisc(face,r,.026,lip,0,0,0)
 axleDisc(face,r*.963,.021,ink,0,0,.013)
 axleDisc(face,r*.85,.01,gunmetal,0,0,.02)
 axleDisc(face,r*.777,.018,mat(0x32373e,.42),0,0,.026)
 axleDisc(face,r*.54,.012,ink,0,0,.036,24)
 const spokes=truck?8:5
 for(let i=0;i<spokes;i++){
  const spoke=group(face);spoke.rotation.z=i*tau/spokes
  if(truck){
   box(spoke,r*.724,.087,.028,0x262a2f,r*.561,0,.054,.009)
   box(spoke,r*.581,.038,.026,brass,r*.607,0,.068,.006)
  }else{
   for(const dir of pair)box(spoke,r*.734,.035,.037,drift?steel:brass,r*.585,.031*dir,.055,.007).rotation.z=.224*dir
  }
  axleDisc(spoke,.014,.018,champagne,r*.347,0,.074,8)
 }
 axleDisc(face,r*.303,.056,ink,0,0,.062,14)
 axleDisc(face,r*.176,.017,lip,0,0,.094,16)
 axleDisc(face,r*.105,.014,gunmetal,0,0,.105,8)
 return {x,z,hub,rim,deform}
}

// Change pitch along a helix without squashing the wire itself. Only
// the axial coordinates move, so the cross section stays round even at
// full compression. Use the same mesh for the WebGL and Canvas views.
function coilSpring(parent,truck){
 const radius=truck?.098:.082,wire=truck?.018:.015,turns=truck?7:6
 const steps=turns*16,sides=8,points=[],indices=[],normals=[]
 for(let i=0;i<=steps;i++){
  const angle=tau*i/16,c=cos(angle),s=sin(angle)
  for(let j=0;j<sides;j++){
   const v=tau*j/sides,r=radius+wire*cos(v)
   points.push(r*c,wire*sin(v),r*s)
   normals.push(c*cos(v),sin(v),s*cos(v))
   if(i<steps){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    indices.push(a,b,a+sides,b,b+sides,a+sides)
   }
  }
 }
 const geo=new T.BufferGeometry()
 const pos=new T.Float32BufferAttribute(points,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setIndex(indices)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),.75)
 const coil=mesh(parent,geo,mat(gold,.28,.28,{emissive:brass,emissiveIntensity:.55}))
 coil.name='Coil spring'
 let last
 return length=>{
  if(length===last)return
  last=length
  for(let i=0;i<=steps;i++){
   const y=length*i/steps
   for(let j=0;j<sides;j++){
    const k=(i*sides+j)*3+1
    pos.array[k]=points[k]+y
   }
  }
  pos.needsUpdate=true
 }
}

// The lower eye sits on the inboard end of the wheel carrier. Steering
// pivots the wheel outboard of this joint, without winding up the spring.
// The upper seat follows the roof of the arch as the body pitches and rolls.
function suspension(chassis,body,wheel,spec,truck){
 const {hub,x,z}=wheel,{axle,arch,center,base,track}=spec
 const inner=truck?.448:.349
 const top=group(body,x*(axle-.015),center+arch-.034-base,z*(truck?.566:.46))
 const pin=group(chassis,x*axle,0,z*inner)
 wheel.pin=pin
 top.name='Upper mount';pin.name='Axle pin'
 cyl(top,truck?.137:.117,.053,ink,0,.012,0,16)
 axleDisc(pin,.058,track-inner,gunmetal,0,0,z*(track-inner)/2,12)
 axleDisc(pin,.078,.093,ink,0,0,0,16)
 const leg=group(chassis),upper=group(leg)
 leg.name='Coilover';upper.name='Damper head'
 const bottomSeat=truck?.365:.283,topSeat=.029
 const barrel=bottomSeat+.047
 cyl(leg,.051,barrel,gunmetal,0,barrel/2,0,12)
 cyl(leg,.056,.032,ink,0,barrel,0,12)
 const piston=cyl(leg,.028,1,steel,0,0,0,12)
 const seatRadius=truck?.122:.1
 cyl(leg,seatRadius,.041,ink,0,bottomSeat-.015,0,16)
 cyl(leg,seatRadius,.022,steel,0,bottomSeat-.035,0,16)
 cyl(upper,.052,topSeat,gunmetal,0,-topSeat/2,0,12)
 cyl(upper,seatRadius,.04,ink,0,.013-topSeat,0,16)
 cyl(upper,seatRadius,.022,steel,0,.036-topSeat,0,16)
 const coil=coilSpring(group(leg,0,bottomSeat,0),truck)
 const axis=new T.Vector3(),up=new T.Vector3(0,1,0)
 return ()=>{
  pin.position.y=hub.position.y
  leg.position.copy(pin.position)
  axis.copy(top.position).applyQuaternion(body.quaternion).add(body.position).sub(leg.position)
  const span=axis.length()
  leg.quaternion.setFromUnitVectors(up,axis.normalize())
  upper.position.y=span
  piston.scale.y=span-barrel
  piston.position.y=(barrel+span)/2
  coil(span-bottomSeat-topSeat)
 }
}

// Make a closed side profile with real openings through the body. The
// matching fender follows the same arc and leaves the whole arch hollow.
function extrusion(p,points,depth,z,m,bevel=0){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 const obj=mesh(p,new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,
  bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),m,0,0,z-depth*.5)
 return obj
}
function archPath(x,spec,r){
 // Continue the arch around the lower quarters of the wheel, tightening
 // gently into the rocker instead of ending in two vertical cuts.
 const points=[]
 const lower=(side,v)=>[x+side*(r-.041*v*v),spec.center+(spec.sill-spec.center)*v]
 for(let i=5;i>0;i--)points.push(lower(-1,i/5))
 for(let i=0;i<=24;i++){
  const a=PI*i/24
  points.push([x-r*cos(a),spec.center+r*sin(a)])
 }
 for(let i=1;i<=5;i++)points.push(lower(1,i/5))
 return points
}
function strut(p,x1,y1,x2,y2,z,w,d,material){
 const obj=box(p,Math.hypot(x2-x1,y2-y1),w,d,material,(x1+x2)/2,(y1+y2)/2,z,min(.012,w*.3))
 obj.rotation.z=Math.atan2(y2-y1,x2-x1)
 return obj
}
function coachwork(body,spec,truck,drift){
 const {half,axle,arch,lip,sill,hood,flare,base}=spec
 const b=group(body,0,-base,0)
 const painted=mat(truck?0x424853:drift?0xe8a43b:0x343b47,.42,.315)
 const trim=mat(drift?ink:gold,.42,.314),glass=mat(0x152330,.43,.163)
 const end=truck?2.085:1.986
 const silhouette=[[-end+.08,sill],...archPath(-axle,spec,arch),...archPath(axle,spec,arch),
  [end-.119,sill],[end+.031,sill+.131],[end,hood-.227],
  [end-.166,hood-.109],[1.374,hood],[.652,hood+.021],[-1.457,hood+.021],[-end+.12,hood-.046],[-end,hood-.147],[-end,sill+.14]]
 extrusion(b,silhouette,half*2,0,painted,.018).name='Body with wheel wells'
 // The narrow underbody carries the suspension inside the swept tire volume.
 box(b,3.6,truck?.441:.35,.32,ink,0,truck?.79:.589,0,.055)
 for(const s of pair){
  // Close the inside of each wheel well behind the steering envelope.
  for(const x of pair){
   const contour=archPath(x*axle,spec,arch)
   const outline=archPath(x*axle,spec,arch+lip)
   const lining=extrusion(b,contour,.034,s*.179,mat(0x101216,.03,.97))
   lining.name='Wheel well liner'
   // The body bevel projects .018 into the opening. Keep the graphite
   // liner just inside it, so the curved well stays dark behind the coil.
   const innerArch=archPath(x*axle,spec,arch-.022)
   const rim=innerArch.concat(archPath(x*axle,spec,arch+.009).reverse())
   extrusion(b,rim,flare-.21,s*(flare+.176)/2,lining.material).name='Fender liner'
   const archFace=contour.concat(outline.slice().reverse())
   extrusion(b,archFace,flare-half+.034,s*((half+flare)/2-.008),truck?ink:painted,.008)
   const pinstripe=archPath(x*axle,spec,arch+.011).concat(archPath(x*axle,spec,arch+.026).reverse())
   extrusion(b,pinstripe,.008,s*(flare+.018),truck?gunmetal:trim)
   if(truck)for(const i of [5,11,17,23,29]){
    const [u,v]=outline[i]
    axleDisc(b,.018,.012,steel,u-.029*(u-x*axle)/(arch+lip),v-.029*(v-spec.center)/(arch+lip),s*(flare+.021),8)
   }
  }
  const z=s*(half+.024),span=2*(axle-arch+.015)
  box(b,span,.095,.121,ink,0,sill+.027,z,.024)
  box(b,span,.029,.128,trim,0,sill+.113,z,.01)
  box(b,.192,.044,.043,steel,-.247,hood-.142,z,.013)
  box(b,.016,hood-sill-.184,.014,ink,-span*.38,(hood+sill+.106)/2,z,0)
  for(let j=0;j<3;j++)box(b,.049,.159,.014,trim,.099+.088*j,sill+.276,z,.005).rotation.z=-.39
  box(b,.121,.063,.213,painted,.468,hood+.12,z)
  box(b,.211,.117,.139,truck?ink:trim,.446,hood+.168,z+s*.135,.037)
  // Bonnet stripes follow the slope down to the headlamps.
  strut(b,.612,hood+.043,1.381,hood+.022,.216*s,.012,.118,trim)
  strut(b,1.376,hood+.022,end-.166,hood-.089,.216*s,.012,.118,trim)
  box(b,.092,.166,.434,ink,end-.015,hood-.243,.548*s,.037)
  box(b,.073,.073,.368,flat(champagne),end+.018,hood-.239,.548*s,.019)
  const ventY=sill+(truck?.456:.306)
  box(b,.061,truck?.241:.149,.339,ink,end+.018,ventY,.554*s,.021)
  for(const d of pair)box(b,.032,.021,.273,gunmetal,end+.057,ventY+.029*d,.554*s,.006)
  box(b,.039,.041,.24,flat(gold),end+.044,ventY-(truck?.096:.073),.554*s,.01)
  box(b,.089,.158,.496,ink,-end,hood-.204,.496*s,.036)
  box(b,.071,.065,.445,flat(0xff4651),-end-.026,hood-.195,.496*s,.019)
  pipe(b,.076,.19,gunmetal,-end+.012,sill+.12,.446*s)
  pipe(b,.054,.019,ink,-end-.084,sill+.12,.446*s)
 }
 box(b,.064,.166,1.26,ink,-end+.012,sill+.096,0,.025)
 box(b,.042,.037,1.16,trim,-end-.022,sill+.021,0,.011)
 box(b,.04,.143,.483,gunmetal,-end-.009,sill+.309,0,.02)
 for(const d of pair)box(b,.031,.029,.141,flat(champagne),-end-.027,sill+.312,d*.083,.004).rotation.x=d*.53
 box(b,.098,truck?.584:.317,.7,ink,end-.003,hood-(truck?.551:.349),0,.036)
 for(let j=0;j<(truck?6:3);j++)box(b,.02,.02,.634,steel,end+.052,hood-.246-.095*j,0,.004)
 box(b,.142,.132,half*2+.074,truck?steel:ink,end+.031,sill+.101,0,.039)
 box(b,.119,.045,half*2+.055,trim,end+.038,sill+.033,0,.011)
 // Tapered glass cabin, framed pillars and separate roof.
 const roof=hood+(truck?.745:.475)
 const cabin=truck?[[-1.078,hood],[-1.047,roof],[.379,roof],[.761,hood]]:
  [[-1.464,hood],[-.746,roof],[.124,roof],[.942,hood]]
 const width=truck?.737:.697
 extrusion(b,cabin,width*2,0,glass,.023)
 const [[r],[a],[c],[f]]=cabin
 box(b,c-a+.113,.111,width*2+.133,painted,(a+c)/2,roof+.011,0,.052)
 for(const s of pair){
  const z=(width+.019)*s
  strut(b,r,hood+.017,a,roof,z,.084,.075,painted)
  strut(b,c,roof,f,hood+.017,z,.084,.075,painted)
  box(b,truck?.081:.071,roof-hood,.041,ink,truck?-.44:-.508,(hood+roof)/2,z,.01)
  box(b,c-a+.07,.012,.114,trim,(a+c)/2,roof+.072,s*.216,.003)
  box(b,1.336,.029,.036,trim,-.074,hood+.029,(half+.015)*s,.007)
 }
 if(truck){
  box(b,.74,.09,1.179,ink,-1.508,hood+.073)
  for(const s of pair)box(b,.895,.169,.093,painted,-1.478,hood+.112,.776*s)
  box(b,.199,.147,1.151,black,.328,roof+.133)
  for(let j=-3;j<=3;j++)box(b,.071,.084,.126,flat(champagne),.424,roof+.136,.156*j,.016)
  outfitPickup(b,hood,roof,end)
 }else{
  const height=drift?.427:.25
  for(const s of pair){
   box(b,.095,height,.083,gunmetal,-1.567,hood+height/2,.501*s)
   box(b,.353,.177,.051,trim,-1.596,hood+height,.818*s)
  }
  box(b,.342,.071,1.657,ink,-1.599,hood+height).rotation.z=.098
 }
 return end
}

// All responses are sampled from the station clock. Replaying, scrubbing
// a slider or switching FEEL at contact never leaves an old pose behind.
export function vehicles(p,overlay,k,view,triggerFrom){
 const truck=k===1,drift=k===2,spec=truck?pickup:roadCar
 const {radius,base,axle,track}=spec
 const road=group(p,0,.071,0),chassis=group(road),body=group(chassis)
 // Show the springs through the arches, including the far end of the car.
 road.rotation.y=truck?.24:drift?.272:.898
 if(overlay&&view&&triggerFrom){
  const tools=document.createElement('div')
  tools.className='road-tools'
  const shortcut=drift?['Start slide',()=>triggerFrom(runUp)]:truck?['Run bumps',()=>triggerFrom(2.4)]:
   ['Brake test',()=>triggerFrom(boostRun.brake-.4)]
  for(const [label,action] of [shortcut,['Flip view',()=>view.flipSide()]]){
   const button=document.createElement('button')
   button.type='button';button.textContent=label;button.onclick=action
   tools.append(button)
  }
  overlay.append(tools)
 }
 body.name='Sprung body';chassis.name='Vehicle'
 const rear=coachwork(body,spec,truck,drift)
 const floor=haze(road,1,.009,0,.98,true)
 floor.scale.set(2.54,1.55,1)
 const wheels=[]
 for(const x of pair){
  for(const z of pair){
   const wheel=wheelAssembly(chassis,spec,x,z,truck,drift)
   wheel.suspend=suspension(chassis,body,wheel,spec,truck)
   wheel.shadow=haze(road,1,.013,0,.96,true)
   wheel.shadow.scale.set(.57,.338,1)
   wheels.push(wheel)
  }
 }
 // The two half shafts pitch as their contact patches carry different loads.
 const shafts=wheels.map(()=>axleDisc(chassis,.067,1,black,0,0,0,12))
 const sampleRoad=rollingRoad(road,spec,wheels,truck,drift)
 const effects=truck?null:drift?driftEffects(road,spec):boostEffects(road,body,rear,spec)
 const contact=truckRun.landing,spray=truck?trailSpray(road,wheels,spec,contact):null
 const duration=truck?truckRun.duration:drift?5.65:boostRun.duration
 return {duration,scale:truck?1.08:drift?1.095:.962,draw({t,elapsed,p:[input,response,amount],fx,reduce,play,audio,feel}){
  // Start low enough to look through the fender opening. Dragging to
  // orbit still has the full range of the station camera.
  fx.homePitch=truck?.19:drift?.425:.211
  const u=elapsed>=duration?duration:max(0,t)
  const power=input*.01,f=fx.motion?response*.01:0,trail=fx.motion?amount*.01:0
  const phase=drift?slideTime(u):u
  const age=u-contact,speed=drift?drive(phase)*power:0
  const motion=truck?truckMotion(u,axle):drift?null:boostMotion(u,power)
  const responseGain=power*f*(1-smooth(((truck?age:phase)-2.5)/.32))
  const pitch=!truck&&!drift?power*f*pitchLoad(u):0
  const roll=drift?responseGain*lateralLoad(phase):0
  const landing=truck?responseGain*(1-smooth((age-1.12)/.31)):0
  const land=landing*spring(age,2.23,4.13)
  const droop=truck?responseGain*smooth((u-truckRun.front)/.42)*(1-smooth((age+.095)/.115)):0
  const rock=landing*spring(age,1.96,3.61)
  const brake=truck?f*smooth((u-truckRun.brake)/.4)*(1-smooth((u-truckRun.stop+.25)/.46)):0
  const steer=drift&&!reduce?-.387*speed:0
  const travel=reduce?0:drift?driftTravel(u,power):motion.travel
  const roadPose=sampleRoad({t,travel,gain:f,reduce,play,motion,power})
  chassis.position.x=reduce?0:.116*speed
  // Present the tail at an angle so both the lean and the side springs read.
  chassis.rotation.y=drift&&!reduce?driftAngle(phase,speed):0
  body.position.y=base+.142*droop-.437*land-.018*abs(roll)+roadPose.heave
  body.rotation.z=.142*pitch-.003*roll-.031*rock+roadPose.pitch-.053*brake
  body.rotation.x=.201*roll+roadPose.roll
  if(truck){
   // Pitch the cab about the axle line. Droop increases the lever arm
   // between the hubs and the body origin while clearing the ramp.
   body.position.x=(radius*.949-base-.142*droop)*sin(roadPose.pitch)
   const rough=f*smooth(u/.68)*(1-smooth((u-1.93)/.52))
   body.rotation.x+=rough*(.039*sin(travel*2.69)+.016*sin(travel*5.76))
   body.rotation.z+=rough*.019*sin(travel*3.22)
   body.position.y+=rough*(.029*sin(travel*3.74)+.012*sin(travel*6.33))
  }
  floor.position.x=chassis.position.x
  floor.rotation.z=chassis.rotation.y
  floor.material.opacity=.99/(1+(truck?max(0,roadPose.heave)*2.31:0))
  if(drift)effects(u,power,trail,travel)
  else if(!truck)effects(u,power,trail,motion,fx.motion)
  const yaw=chassis.rotation.y
  wheels.forEach(({hub,rim,pin,x,z,deform,suspend,shadow,bump},i)=>{
   // Rearward load transfer at launch, asymmetric side load in a drift
   // and a fast tire impact followed by the slower suspension rebound.
   const staticLoad=truck?.051:.043
   const weight=drift?z*roll:-x*pitch
   const transfer=truck?.166*landing*spring(age,4.26,9.1)+.094*land+.019*x*rock+.032*x*brake:
    weight*(weight>0?(drift?.115:x>0?.116:.135):.037)
   const load=clamp(staticLoad+transfer+bump.deflection,.01,truck?.225:.187)*(1-(bump.unload||0))
   const slip=drift?roll*(x<0?.054:.033):0
   const height=radius*(1-load)+bump.rise
   hub.position.y=height
   hub.rotation.y=x>0?steer:0
   const rolling=truck||drift||reduce?travel:x>0?motion.front:motion.rear
   const turn=-rolling/radius
   rim.rotation.z=turn
   deform(turn,load,slip,bump)
   suspend()
   const shaft=shafts[i],dy=height-radius*(1-staticLoad)-(truck&&u>=5.34?bump.rise:0)
   const inner=abs(pin.position.z)
   shaft.position.set(axle*x,height-dy*.5,pin.position.z*.5)
   shaft.rotation.x=PI/2-z*Math.atan2(dy,inner)
   shaft.scale.y=Math.hypot(inner,dy)
   const px=chassis.position.x+x*axle*cos(yaw)+z*track*sin(yaw)
   const pz=z*track*cos(yaw)-x*axle*sin(yaw)
   shadow.position.set(px+slip*sin(yaw+hub.rotation.y),.006,pz+slip*cos(yaw+hub.rotation.y))
   shadow.scale.x=radius*(.78+1.48*Math.sqrt(load))
   shadow.rotation.z=yaw+hub.rotation.y
   shadow.material.opacity=.87*(1-smooth(bump.rise/.467))
  })
  if(truck)spray(t,trail,power,motion.velocity/truckRun.speed)
  fx.shake=f*(truck?.138*power*pulse(age,.15):drift?.033*speed:
   power*(.052*pulse(u-boostRun.boost,.36)+.076*pulse(u-boostRun.brake,.22)))
  if(truck){
   if(feel){
    audio?.layer?.(pickupEngine,t,.63+.26*power,.08)
    audio?.layer?.(pickupGravel,t,.78,-.1)
    play('contact',contact,pickupLanding,1.1*power,0,1.08-.12*power)
   }
  }else if(feel){
   audio?.layer?.(drift?driftMotor:boostMotor,t,.51+.52*power,.09)
   if(drift)audio?.layer?.(tireSqueal,t-runUp,.94*power,-.22)
   else{
    audio?.layer?.(exhaust,t,(.32+.68*power)*amount*.01,-.37)
    audio?.layer?.(brakeSkid,t-boostRun.brake,.95*power,.16)
   }
  }
 }}
}
