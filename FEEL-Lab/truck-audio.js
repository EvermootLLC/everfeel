// Original procedural pickup sounds for the offline lab. Render each source
// once, then play it through AudioLab's existing master gain and mute gate.
import {hz,source,ramp,lowpass} from './audio-synthesis.js'
import {truckRun} from './vehicle-timing.js'
const {PI,exp,sin,tanh}=Math

// An uneven series of exhaust pulses through the muffler and intake.
// Settle into a low gear over the ridges, accelerate up the ramp and
// let the motor spin free until touchdown. Wind down to idle on braking.
export function pickupEngine(ctx){
 const muffler=lowpass(137),bass=lowpass(31),intake=lowpass(430),air=lowpass(1350)
 const throat=lowpass(223),body=lowpass(126)
 const cylinders=[1,.32,.84,.74,.61,.23,1,.43]
 let phase=1,index=0,fire=0,drift=0
 const {front,landing,brake,stop}=truckRun
 return source(ctx,stop+.29,941,(t,random,noise)=>{
  const spin=ramp(t,0,1.21),cruise=ramp(t,1.34,2.2),pull=ramp(t,4.95,front)
  const airTime=ramp(t,front+.19,front+.48),grip=ramp(t,landing,landing+.14)
  const coast=ramp(t,brake,stop),fade=ramp(t,stop-.16,stop+.29)
  const load=.45+.35*spin-.26*cruise+.42*pull-.57*airTime+.28*grip-.33*coast
  const rate=43+43*spin-23*cruise+38*pull+15*airTime-35*grip-39*coast
  phase+=(rate+drift+2*sin(12.6*t)+1.4*sin(32*t))/hz
  if(phase>=1){
   phase--
   drift=(random()-.5)*16
   fire=cylinders[index++%8]*(.7+.55*random())
  }
  const pulse=fire*exp(-5.2*phase)*(1+noise)
  const exhaust=muffler(pulse+.61*noise)
  const bark=intake(pulse)-exhaust
  const rumble=body(tanh(5*(exhaust-bass(exhaust))+1.4*bark))
  const wind=throat(noise)
  const roar=wind+(air(noise)-wind)*(.13+.4*fire*exp(-3*phase))
  return (.62*rumble+.47*roar)*load*ramp(t,0,.068)*(1-fade)
 })
}

// Slow tire scrub underneath a sparse bed of irregular granular impulses.
export function pickupGravel(ctx){
 const roll=lowpass(335),air=lowpass(2100),grit=lowpass(5300)
 let energy=0,decay=.96
 const {front,landing,brake,stop}=truckRun
 return source(ctx,stop,391,(t,random,noise)=>{
  const contact=1-ramp(t,front+.19,front+.38)+ramp(t,landing,landing+.038)
  const speed=(.63*ramp(t,0,1.11)+.37*ramp(t,4.95,front))*contact*(1-ramp(t,brake,stop))
  if(random()<.004*speed){
   energy+=.07+.43*random()**3
   decay=.979+.017*random()
  }
  energy*=decay
  const low=roll(noise),mid=air(noise)
  const crush=.88+.18*sin(18*t)+.11*sin(68*t)
  return (.61*low+.148*(mid-low)+energy*(grit(noise)-low))*speed*crush*ramp(t,0,.083)
 })
}

function dirtImpact(ctx,hard){
 const lo=lowpass(162),mid=lowpass(870),hi=lowpass(3800)
 let grain=0
 return source(ctx,hard?.72:.36,hard?723:435,(t,random,noise)=>{
  const body=lo(noise),rubber=mid(noise)-body,rock=hi(noise)-rubber-body
  // Rubber hitting earth, then a short hydraulic exhale as the shock
  // takes the load. The low tail loses energy before the rebound.
  const drop=hard?1:.72,age=t/drop
  const knock=sin(2*PI*(46*age+.97*(1-exp(-46*age))))*exp(-15*age)
  const strut=ramp(age,.012,.064)*exp(-9*age)
  if(random()<.012*exp(-6*t))grain+=.08+.34*random()
  grain*=.978
  const thump=1.12*knock+2.9*body*exp(-8*age)
  const scuff=rubber*(1.32*exp(-22*age)+1.17*strut)+rock*grain
  return tanh(thump+scuff)*.97
 })
}
export const pickupLanding=ctx=>dirtImpact(ctx,true)
export const pickupRut=ctx=>dirtImpact(ctx,false)
