// Station 24 rolling road. Only the pickup lane has uneven terrain.
// All vertical distances are relative to the surface of the belt.
import {T,box,clamp,flat,gold,group,mat,mesh} from './rig.js'
import {smooth} from './stations.js'
import {pickupRut} from './truck-audio.js'
import {trailSurface} from './truck-trail.js'
import {truckRamp} from './truck-ramp.js'
import {pavedRoad} from './drift-road.js'

const {min,max,abs,sqrt,floor}=Math
const first=2.98,interval=.52,segments=40

function ridge(parent,z,half,peak,width,soil){
 const pad=group(parent,0,0,z)
 pad.name='Dirt ridge'
 const material=mat(0xffffff,0,.96,{map:soil.map,flatShading:true})
 const points=[],positions=[],indices=[]
 const uv=[]
 const dx=2*half/segments
 for(let i=0;i<=segments;i++){
  const u=i*2/segments-1,x=u*half
  const y=peak*(1-u*u)**2*(1+.15*z*u+.053*Math.sin(10*u*z))
  points.push(y)
  // Disturb the shoulders, leaving the contact strip on the exact profile.
  const top=width-.073+.023*Math.sin(i*1.25+z)
  const foot=width+.106+.046*Math.sin(i*2.92)
  positions.push(x,0,-foot,x,y,-top,x,y,top,x,0,foot)
  for(const offset of [-foot,-top,top,foot])uv.push(.5+x/12,.5-(z+offset)/soil.width)
  if(!i)continue
  const base=(i-1)*4
  for(let side=0;side<3;side++){
   const a=base+side,b=a+4
   indices.push(a,a+1,b,b,a+1,b+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 mesh(pad,g,material).name='Road surface'
 function height(x){
  if(abs(x)>=half)return 0
  const u=(x+half)/dx,i=min(segments-1,floor(u))
  return points[i]+(points[i+1]-points[i])*(u-i)
 }
 // Maximize surface height plus the lower circle's sagitta on each
 // segment. This also catches contact ahead of the axle on the ramp.
 function lift(d,r){
  if(abs(d)>half+sqrt(peak*(2*r-peak)))return 0
  let best=0
  for(let i=0;i<segments;i++){
   const x=i*dx-half-d,slope=(points[i+1]-points[i])/dx
   const a=clamp(r*slope/sqrt(1+slope*slope),x,x+dx)
   if(abs(a)>=r)continue
   best=max(best,points[i]+(a-x)*slope+sqrt(r*r-a*a)-r)
  }
  return best
 }
 return {pad,height,lift,half}
}

// Sample the damped response once in local crossing time. Reading this
// table makes a replay independent of frame rate and of previous inputs.
function responseCurve(lane,radius,speed){
 const hz=240,start=-.6,n=hz*2.5,curve=new Float32Array(n+1)
 let y=0,velocity=0
 for(let i=0;i<=n;i++){
  const t=start+i/hz
  const road=lane.lift(t*speed,radius)
  velocity+=(66.4*(road-y)-6.6*velocity)/hz
  y+=velocity/hz
  curve[i]=y
 }
 return age=>{
  const u=(age-start)*hz
  if(u<0||u>=n)return 0
  const i=floor(u)
  return (curve[i]+(curve[i+1]-curve[i])*(u-i))*(1-smooth((age-.84)/.255))
 }
}

export function rollingRoad(parent,spec,wheels,truck,drift){
 const {track,axle,radius}=spec
 if(!truck){
  for(const wheel of wheels)wheel.bump={rise:0,deflection:0,d:Infinity}
  return pavedRoad(parent,drift)
 }
 const half=.627,peak=.22
 const speed=axle/interval,edge=1.49
 const p=group(parent)
 p.name='Rolling road'
 box(p,6.07,.177,edge*2+.22,0x14171d,0,-.119,0,.073)
 const soil=trailSurface(p,track,edge)
 const ramp=truckRamp(p,soil,spec)
 const lanes=[]
 for(const z of [1,-1]){
  const lane=ridge(p,z*track,half,peak,.41,soil)
  lane.time=first+(z<0?interval:0)
  lane.follow=responseCurve(lane,radius,speed)
  lanes.push(lane)
  box(p,5.79,.014,.012,flat(gold),0,-.082,z*(edge+.108),.004)
 }
 for(const wheel of wheels){
  const lane=lanes[wheel.z>0?0:1]
  wheel.bump={lane,time:lane.time+(wheel.x<0?2*interval:0),rise:0,deflection:0,d:0}
 }
 return function sample({t,travel,gain,reduce,play,motion,power}){
  const u=reduce?-1:t
  soil.scroll(travel)
  ramp.position(motion,reduce?0:power)
  let heave=0,pitch=0,roll=0
  for(const lane of lanes){
   const x=axle-(u-lane.time)*speed
   lane.pad.position.x=clamp(x,-2.98+half,2.98-half)
   lane.pad.scale.y=smooth((2.98-half-abs(x))/.355)
   lane.pad.visible=lane.pad.scale.y>0
  }
  for(const wheel of wheels){
   const {bump,x,z}=wheel
   const age=u-bump.time
   bump.surface=bump.lane
   bump.unload=0
   if(u>=5.34){
    const takeoff=ramp.axle(u,x,power)
    Object.assign(bump,takeoff,{deflection:0})
    heave+=takeoff.rise
    pitch+=x*takeoff.rise
    continue
   }
   bump.d=age*speed
   bump.rise=bump.lane.lift(bump.d,radius)
   const spring=bump.lane.follow(age)
   // The tire takes the leading edge. The sprung mass lags the wheel,
   // unloading it briefly on the exit before damping out.
   bump.deflection=gain*(.113*bump.rise-.038*spring)/peak
   heave+=spring
   pitch+=x*spring
   roll-=z*spring
   if(gain>0){
    const cue='cushion'+x+':'+z
    play(cue,bump.time-.138,pickupRut,(.53+.065*x+.038*z)*gain,x*.27,.86+.061*x+.093*z)
   }
  }
  if(u>=5.34)return {heave:heave*.25,pitch:Math.atan(pitch*.25/axle),roll:0}
  return {heave:gain*.235*heave,pitch:gain*.138*pitch/axle,roll:gain*.181*roll/track}
 }
}
