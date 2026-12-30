// Sample one event at contact. The host owns the moving objects and simulation.
import * as T from 'three'

const smooth=x=>x*x*(3-2*x)
export function responseAt(input,r,target,listener){
 let distance=input.distance??0
 if(r.range&&input.distance==null){
  const point=input.position||target?.getWorldPosition?.(new T.Vector3())
  const ear=listener?.getWorldPosition?.(new T.Vector3())??listener
  if(point&&ear)distance=Math.hypot(point.x-ear.x,point.y-ear.y,point.z-ear.z)
 }
 if(!Number.isFinite(distance)||distance<0)throw Error('Expected a nonnegative distance')
 const x=input.intensity*(r.range?Math.max(0,1-distance/r.range):1)
 const y=r.curve==='ease-in'?x*x:r.curve==='ease-out'?x*(2-x):r.curve==='smooth'?smooth(x):x
 return {distance,intensity:x<(r.threshold??0)?0:y*(r.ceiling??1)}
}

// Exact damped oscillator solution relative to the original host pose. Sampling
// at the new contact instant transfers momentum even across irregular frames.
export function impulse(config,at,power,previous){
 const w=2*Math.PI*config.frequency
 const {spring=0,velocity=0}=previous?sampleSpring(previous,at):{}
 const bound=w*config.limit
 return {at,w,x:spring,v:Math.max(-bound,Math.min(bound,velocity+w*power)),...config}
}
export function sampleSpring(state,now){
 const {w,x,v,damping:z,limit}=state,t=Math.max(0,now-state.at)/1000
 const a=w*z,b=w*Math.sqrt(Math.abs(1-z*z))
 let c,s
 if(z>1){
  const lo=Math.exp((-a+b)*t),hi=Math.exp((-a-b)*t)
  c=(lo+hi)/2;s=(lo-hi)/(2*b)
 }else{
  const e=Math.exp(-a*t)
  c=e*Math.cos(b*t);s=b?e*Math.sin(b*t)/b:e*t
 }
 const raw=x*c+(v+a*x)*s,velocity=v*c-(a*v+w*w*x)*s
 return {spring:Math.min(limit,Math.max(-limit,raw)),velocity:Math.abs(raw)>limit?0:velocity}
}

// A mixer owns only the nodes it creates. A supplied game bus is never modified.
export function channelMixer(config){
 const strips=new Map()
 function refresh(){
  for(const [name,strip] of strips){
   const ch=config(name)
   let level=ch.muted?0:ch.gain??1
   for(const [source,v] of strips){
    if(!v.voices.size||source===name)continue
    const side=config(source)
    if(side.duck===name||Array.isArray(side.duck)&&side.duck.includes(name))level*=side.duckGain??.3
   }
   if(strip.level!==level){
    const gain=strip.node.gain
    if(strip.level===undefined||!level||!gain.setTargetAtTime)gain.value=level
    else gain.setTargetAtTime(level,strip.node.context.currentTime,.025)
    strip.level=level
   }
  }
 }
 function acquire(name,ctx,bus,priority,stop){
  const ch=config(name)
  if(ch.muted||ch.gain===0||ch.maxVoices===0)return
  let strip=strips.get(name)
  if(!strip){
   // A changing pool of per-actor channels must not pin unused audio nodes.
   if(strips.size>=64)for(const [old,s] of strips)if(!s.voices.size){
    s.node.disconnect();strips.delete(old)
   }
   const node=ctx.createGain()
   node.connect(bus)
   strips.set(name,strip={node,voices:new Set()})
  }
  const cap=ch.maxVoices??12
  while(strip.voices.size>=cap){
   const next=[...strip.voices].reduce((a,b)=>b.priority<a.priority?b:a)
   if(next.priority>priority)return
   next.stop?.()
   if(strip.voices.has(next))return
  }
  const token={priority,stop}
  strip.voices.add(token)
  refresh()
  return {bus:strip.node,release(){
   strip.voices.delete(token)
   refresh()
  }}
 }
 function dispose(){
  for(const {node} of strips.values())node.disconnect()
  strips.clear()
 }
 return {acquire,refresh,dispose}
}
