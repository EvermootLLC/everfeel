// Local demo clocks in seconds. Integrate the speed ramps analytically so
// the rolling surface and tires stay together when seeking or dropping frames.
import {clamp} from './rig.js'
export function ease(t,start,length){
 const v=clamp((t-start)/length)
 return v*v*(3-2*v)
}
function distance(t,start,length){
 const v=clamp((t-start)/length)
 return length*v*v*v*(1-.5*v)+Math.max(0,t-start-length)
}

export const boostRun={shifts:[.86,1.68,2.51],boost:3.08,brake:4.58,stop:5.7,duration:6.6}
// Each gear adds speed after a brief torque cut. Keep rolling through
// the cut even though the engine drops back down the rev range.
const {shifts,boost}=boostRun
const pulls=[[.11,.71,2.8],[shifts[0]+.1,.68,2.25],[shifts[1]+.1,.69,1.8],
 [shifts[2]+.1,.45,1.2],[boost,.81,4.9]]
const topSpeed=pulls.reduce((v,[,,gain])=>v+gain,0)
export function boostMotion(t,power){
 const {brake,stop}=boostRun
 const at=Math.min(t,brake)
 let approach=0,velocity=0
 for(const [start,length,gain] of pulls){
  approach+=gain*distance(at,start,length)
  velocity+=gain*ease(at,start,length)
 }
 // Constant deceleration on the asphalt. Unloaded rears lock first,
 // then the fronts. Integrate each axle separately up to lockup.
 const age=clamp(t-brake,0,stop-brake)
 const coast=length=>{
  const dt=Math.min(age,length)
  return power*(approach+topSpeed*dt*(1-.5*dt/length))
 }
 return {travel:coast(stop-brake),front:coast(.23),rear:coast(.14),
  velocity:power*velocity*(1-age/(stop-brake))}
}

export const truckRun={front:6.16,speed:6.2,landing:7.17,brake:7.38,stop:8.6,duration:9.1}
export function truckMotion(t,axle){
 const {front,speed,brake,stop}=truckRun
 const cruise=axle/.52
 const travel=cruise*distance(t,0,1.21)+(speed-cruise)*distance(t,4.99,.48)-speed*distance(t,brake,stop-brake)
 const velocity=cruise*ease(t,0,1.21)+(speed-cruise)*ease(t,4.99,.48)-speed*ease(t,brake,stop-brake)
 return {travel,velocity,lip:axle+(front-t)*speed}
}

export const runUp=1.5,driftEnd=5.28
export const slideTime=t=>t-runUp+.176
export const driftTravel=(t,power)=>6.54*power*(distance(t,0,runUp)-distance(t,3.49,driftEnd-3.49))
export const curvature=t=>.283*ease(t,1.18,.94)*(1-ease(t,3.35,1.38))
