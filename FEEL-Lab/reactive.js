// Host-owned signals. Sampling never modifies gameplay, audio graphs or a DOM node.
const unit=v=>Math.max(0,Math.min(1,v))
export function createMeter({initial=1,threshold=.25,hold=240,settle=320}={}){
 if(![initial,threshold,hold,settle].every(Number.isFinite)||threshold<0||threshold>1||hold<0||settle<=0)throw Error('Invalid meter settings')
 let value=unit(initial),origin=value,trail=value,age=0
 return {
  reset(next=initial){
   if(!Number.isFinite(next))throw Error('Expected a finite meter level')
   value=origin=trail=unit(next);age=0
  },
  update(next,dt,{enabled=true,reducedMotion=false}={}){
   if(!Number.isFinite(next)||!Number.isFinite(dt)||dt<0)throw Error('Expected a finite level and nonnegative elapsed seconds')
   next=unit(next)
   const crossed=next<=threshold&&value>threshold?'low':next>threshold&&value<=threshold?'recovered':null
   const edge=next!==value?(next===1?'full':next===0?'empty':null):null
   if(next!==value){origin=next<value?Math.max(value,trail):Math.min(value,trail);age=0}
   else age+=dt*1000
   value=next
   if(!enabled||reducedMotion){origin=value;age=hold+settle}
   const t=unit((age-hold)/settle)
   trail=origin+(value-origin)*t*t*(3-2*t)
   return {value,trail,low:value<=threshold,crossed:enabled?crossed:null,edge:enabled?edge:null}
  }
 }
}

export function createAudioSignal(analyser,{fromHz=40,toHz=180,attack=.015,release=.16,threshold=.5}={}){
 if(!analyser?.getByteFrequencyData||![fromHz,toHz,attack,release,threshold].every(Number.isFinite)||
    toHz<=fromHz||fromHz<0||toHz>analyser.context.sampleRate/2||attack<=0||release<=0||threshold<=0||threshold>1)throw Error('Invalid audio signal settings')
 let bytes,level=0
 return (dt,{enabled=true,muted=false}={})=>{
  if(!Number.isFinite(dt)||dt<0)throw Error('Expected elapsed seconds')
  if(!enabled||muted){level=0;return {level,pulse:false}}
  if(bytes?.length!==analyser.frequencyBinCount)bytes=new Uint8Array(analyser.frequencyBinCount)
  analyser.getByteFrequencyData(bytes)
  const hz=analyser.context.sampleRate/analyser.fftSize
  const from=Math.floor(fromHz/hz),end=Math.min(bytes.length,Math.ceil(toHz/hz))
  let sum=0
  for(let i=from;i<end;i++)sum+=bytes[i]**2
  const next=Math.sqrt(sum/(end-from))/255
  const prev=level
  level+=(next-level)*(1-Math.exp(-dt/(next>level?attack:release)))
  return {level,pulse:prev<threshold&&level>=threshold}
 }
}
