// Local deterministic PCM generation shared by the vehicle and firearm stations.
import {rng,clamp} from './rig.js'

export const hz=24000
const {PI,exp}=Math
export const ramp=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
export function source(ctx,seconds,seed,draw){
 const buffer=ctx.createBuffer(1,Math.ceil(seconds*hz),hz)
 const samples=buffer.getChannelData(0),random=rng(seed)
 for(let i=0;i<samples.length;i++){
  const t=i/hz
  samples[i]=draw(t,random,random()*2-1)*ramp(t,0,.002)*ramp(t,seconds,seconds-.023)
 }
 return buffer
}

// One pole per band, keeping the same cutoff on every audio device.
export function lowpass(cutoff){
 const mix=1-exp(-2*PI*cutoff/hz)
 let state=0
 return x=>state+=mix*(x-state)
}

// A short damped resonance excited by the source, with no free-running tone.
export function resonator(frequency,seconds){
 const d=exp(-1/(hz*seconds)),a=2*d*Math.cos(2*PI*frequency/hz),b=d*d
 const gain=Math.sin(2*PI*frequency/hz)*Math.sqrt(1-b)
 let last=0,previous=0
 return x=>{
  const y=x*gain+a*last-b*previous
  previous=last;last=y
  return y
 }
}

