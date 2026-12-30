import {rng,clamp} from './rig.js'
import {goldInk} from './palette.js'
const {sin,PI}=Math
function scope(el,label){
 const g=document.createElement('div')
 g.className='sample monitor'
 g.innerHTML='<div><b>'+label+'</b><span></span></div><canvas width="720" height="156"></canvas>'
 el.append(g)
 const c=g.querySelector('canvas').getContext('2d')
 const text=g.querySelector('span')
 return (u,read,state,active)=>{
  text.textContent=state
  c.clearRect(0,0,720,156)
  for(let i=0;i<90;i++){
    c.fillStyle=i/90<=u&&active?goldInk:'#61646a'
    const h=4+Math.min(144,Math.abs(read(i/90,i))*141)
    c.fillRect(i*8+1,78-h/2,5,h)
  }
 }
}
function noise(c,duration,decay){
 const buffer=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),a=buffer.getChannelData(0)
 const random=rng(17)
 for(let i=0;i<a.length;i++)a[i]=(2*random()-1)*Math.exp(-i/a.length*decay)
 return buffer
}
// The source is an original synthesized tool strike with a short, noisy tail.
function tool(c,variant){
 const len=.235,buffer=noise(c,len,11),a=buffer.getChannelData(0)
 const f=[150,750,95,350][variant]
 for(let j=0;j<a.length;j++){
   const t=j/c.sampleRate
   a[j]=a[j]*.46+.52*sin(PI*2*f*t*(1-.77*t))*Math.exp(-23*t)+.21*sin(PI*2*f*3.45*t)*Math.exp(-31*t)
 }
 return buffer
}
let savedMix=.7
export function audioPlayer({overlay,id,say}){
 const meter=overlay&&scope(overlay,'WEB AUDIO'),bins=new Uint8Array(256)
 let graph,info=''
 function stop(){
   if(!graph)return
   graph.nodes.forEach(n=>{if(n.stop)try{n.stop()}catch{};n.disconnect()})
   if(graph.audio.stopEffect===stop)graph.audio.stopEffect=null
   graph=null
 }
 function fire({audio,duration,power,value,age,studio,rate}){
   stop()
   if(!audio.ctx||audio.muted){info=audio.muted?'Muted':'Audio unavailable';return}
   const c=audio.ctx,nodes=[],keep=n=>(nodes.push(n),n)
   const offset=studio?Math.max(0,age-.035)/rate:0
   duration/=rate||1
   const start=c.currentTime+.012
   const output=keep(c.createGain()),mix=keep(c.createGain()),analyser=keep(c.createAnalyser())
   graph={audio,nodes,analyser};audio.stopEffect=stop
   analyser.fftSize=512
   output.gain.value=.52*(audio.volume??1)
   output.connect(analyser).connect(audio.bus)
   const buses=[keep(c.createGain()),keep(c.createGain())]
   buses.forEach(b=>b.connect(mix))
   const fade=(node,from,to,end=1,begin=0)=>{
    node.setValueAtTime(from+(to-from)*clamp((offset/duration-begin)/(end-begin)),start+Math.max(0,duration*begin-offset))
    node.linearRampToValueAtTime(to,start+Math.max(0,duration*end-offset))
   }
   info='SFX bus'
   if(id===6){
     const shape=keep(c.createWaveShaper())
     shape.curve=Float32Array.from({length:2048},(_,i)=>Math.tanh((i/1024-1)*(1+power*45))*.52)
     mix.connect(shape).connect(output);info='Waveshaper'
   }else if(id===7||id===10){
     mix.connect(output)
     const effect=keep(id===7?c.createDelay():c.createConvolver()),wet=keep(c.createGain())
     wet.gain.value=power
     if(id===7){
       effect.delayTime.value=.136
       const fb=keep(c.createGain());fb.gain.value=.42
       effect.connect(fb).connect(effect)
     }else effect.buffer=noise(c,1.35,5)
     mix.connect(effect).connect(wet).connect(output)
     info=id===7?'136 ms echo':'Convolution'
   }else if(id===8||id===9){
     const filter=keep(c.createBiquadFilter())
     filter.type=id===8?'highpass':'lowpass'
     const hz=id===8?40+6000*power:100+12000*(1-power)**2
     filter.frequency.value=hz
     mix.connect(filter).connect(output);info=Math.round(hz)+' Hz'
   }else mix.connect(output)
   if(id===11){
     fade(buses[0].gain,1,1-power);fade(buses[1].gain,1-power,1);info='SFX → UI'
   }
   if(id===17||id===20||id===22){
     const target=id===17?mix:id===22?buses[0]:null
     if(target){target.gain.setValueAtTime(0,start+Math.max(0,duration*.32-offset));if(value===0)target.gain.setValueAtTime(1,start+Math.max(0,duration*.68-offset))}
     info=(id===17?'Master':id===22?'SFX bus':'Voice A')+(value?' · stop':' · mute / resume')
   }
   if(id===18){
    if(value===0)savedMix=.23
    if(value===3)savedMix=.94
    const gain=value===2?.7:savedMix
    mix.gain.value=gain;info=['Saved','Loaded','Reset','Saved'][value]+' · '+Math.round(gain*100)+'%'
   }
   if(id===23){fade(buses[0].gain,1,1-power);info='SFX fade'}
   const multiple=[11,17,20,21,22,23,24].includes(id)
   const clips=[0,1,2,3].map(i=>tool(c,i))
   const random=rng(97)
   const n=id===25||id===19?1:id===16?4:clamp(Math.floor(duration*5),3,128)
   const panner=keep(c.createStereoPanner())
   if(id===14){panner.connect(buses[0]);fade(panner.pan,-power,power);info='Left → right'}
   const sequence=[[2,0,3,1],[1,3,0,2],[2,1,2,1]]
   for(let j=0;j<n;j++){
     const u=j/n,when=start+Math.max(0,duration*u-offset)
     if(duration*u<offset&&n!==1)continue
     const voice=multiple?j%3:0,bus=voice===2?1:0
     if(id===20&&voice===0&&u>=.28&&(value||u<.68))continue
     const src=keep(c.createBufferSource()),gain=keep(c.createGain())
     const kind=id===16?sequence[value][j]:[12,19,25].includes(id)?value:voice
     src.buffer=clips[kind]
     if(id===12)src.playbackRate.value=.72+random()*.62
     if(id===13||id===24&&bus===0)src.playbackRate.value=.65+power*2.36*u
     if(id===15||id===21&&voice===0)gain.gain.value=1-power*u
     src.connect(gain).connect(id===14?panner:id===25?output:buses[bus])
     src.start(when)
   }
   if(id===19)info='Managed · voice A'
   if(id===25)info='Direct one-shot'
   if(id===16)info='4 clips'
   if(id===12)info='Variable pitch'
 }
 return {fire,reset:stop,dispose:stop,draw({audio,u,active,age,duration}){
  if(!active||audio.muted||age>duration+.64)stop()
  if(graph)graph.analyser.getByteFrequencyData(bins);else bins.fill(0)
  const status=!active?'Ready':audio.muted?'Muted':info
  meter(u,(_,i)=>bins[Math.floor(i*1.7)]/255,status,active)
  say(status+' · '+Math.round(u*100)+'%')
 }}
}
function haptics({overlay,id,say}){
 const meter=scope(overlay,'HAPTICS')
 const btn=document.createElement('button')
 btn.className='motor';overlay.querySelector('.monitor').append(btn)
 let enabled=false,sent=false,state='',motor=null,timers=[]
 const available=typeof navigator.vibrate==='function'
 function actuator(){
  try{return [...(navigator.getGamepads?.()||[])].find(g=>g?.connected&&g.vibrationActuator?.playEffect)?.vibrationActuator}
  catch{return null}
 }
 function silence(){
  timers.forEach(clearTimeout);timers=[]
  if(motor)try{motor.reset?.()?.catch(()=>{})}catch{}
  else if(sent&&available)navigator.vibrate(0)
  motor=null;sent=false
 }
 function update(){
   const device=actuator()?'gamepad':available?'device':''
   btn.disabled=!device
   btn.textContent=!device?'Preview only · no actuator':enabled?'Disable vibration':'Enable '+device+' vibration'
   btn.setAttribute('aria-pressed',enabled)
 }
 update()
 const disconnect=()=>{silence();enabled=false;update()}
 const visibility=()=>{if(document.hidden)silence()}
 window.addEventListener('gamepadconnected',update)
 window.addEventListener('gamepaddisconnected',disconnect)
 document.addEventListener('visibilitychange',visibility)
 btn.onclick=()=>{enabled=!enabled;silence();update()}
 const level=(x,v)=>{
   if(x>=1)return 0
   if(id===64)return x*v/100
   if(id===59)return [1,0,.22,0,.8,.65,0,.3,0][Math.floor(x*9)]*v/100
   if(id===60)return v/100*(.58+.42*sin(x*PI))
   if(id===61)return x<v/100?.8:0
   if(id===62)return x<.12?v/100:0
   return v===0?Number(x<.07):v===1?Number(x<.1||x>.23&&x<.36):Number(x<.4)
 }
 return {reset:silence,dispose(){
  silence()
  window.removeEventListener('gamepadconnected',update)
  window.removeEventListener('gamepaddisconnected',disconnect)
  document.removeEventListener('visibilitychange',visibility)
 },fire({duration,value,reduce}){
  state='Preview'
  if((!enabled&&!overlay.dataset.armed)||reduce||document.hidden)return
  motor=actuator()
  if(motor){
    const step=Math.min(2000,duration*1000)/16
    for(let i=0;i<16;i++){
      const gain=level(i/16,value)
      if(!gain)continue
      timers.push(setTimeout(()=>{
       if(!motor||document.hidden)return
       try{
         motor.playEffect('dual-rumble',{duration:step,startDelay:0,strongMagnitude:gain*.68,weakMagnitude:gain})
          .catch(()=>{state='Preview only'})
       }catch{state='Preview only'}
      },step*i))
    }
    state='Gamepad requested';sent=true;return
  }
  if(!available)return
  // The Vibration API accepts timings, so encode amplitude using duty cycle.
  const sequence=[]
  for(let i=0;i<24;i++){
    const ms=Math.round(Math.min(2000,duration*1000)/24),on=Math.round(level(i/24,value)*ms)
    sequence.push(on,ms-on)
  }
  try{sent=navigator.vibrate(sequence);state=sent?'Pattern sent':'Preview only'}catch{state='Preview only'}
 },draw({u,value,active}){
   if(!active||document.hidden||u>=1)silence()
   meter(u,x=>level(x,value),enabled?state:'Preview',active)
   say(Math.round(level(u,value)*100)+'% envelope')
 }}
}
export function registerSound(d){
 const desc=[
 'Saturate the signal with a waveshaper.','Add a delayed copy with decaying repeats.','Remove low frequencies below the cutoff.','Remove high frequencies above the cutoff.','Add a synthesized room response.','Crossfade between two mixer snapshots.',
 'Play one source with varying pitch.','Raise the playback rate of successive strikes.','Move the source across the stereo field.','Lower source gain over time.','Schedule four effects in the chosen order.',
 'Control the entire mix together.','Save a quiet mix, recall it or reset the local bank.','Route one effect through the SFX bus.','Silence voice A independently of its neighbors.','Fade voice A while the others continue.','Control the SFX bus while UI stays audible.','Fade the SFX bus separately.','Pitch the SFX bus while UI stays unchanged.','Play a single clip outside the mixer.'
 ]
 const choice=['Sample',0,['Knock','Ping','Thump','Click']]
 const controls={7:['Wet mix',73],8:['Cutoff',62],9:['Damping',84],10:['Wet mix',79],12:choice,13:['Pitch rise',83],14:['Pan range',100],15:['Fade depth',100],16:['Order',0,['Forward','Reverse','Alternating']],18:['Operation',0,['Save at 23%','Recall','Reset to 70%']],19:choice,25:choice}
 controls[18][2].push('Save at 94%')
 for(const id of [17,20,22])controls[id]=['Action',0,['Mute / resume','Stop']]
 desc.forEach((s,i)=>d(i+6,s,audioPlayer,controls[i+6],2200,'Web Audio'))
 ;['Preview a multi-pulse clip.','Sustain a changing vibration envelope.','Cut off the vibration at a chosen point.','Play one short emphasis pulse.','Choose a preset vibration pattern.','Increase vibration from silence to a peak.'].forEach((s,i)=>d(i+59,s,haptics,i===4?['Preset',1,['Tap','Double','Heavy']]:[i===2?'Stop at':'Amplitude',i===2?38:75],1100,'Haptic preview'))
}
