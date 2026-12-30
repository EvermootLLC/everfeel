import {rng,clamp} from './rig.js'
// Short, locally synthesized effects. Each action owns its voices.
const voices={
  shot:[['noise',5500,.082,.474],[179,62,.174,.41],['noise',930,.245,.345]],
  blast:[['noise',4100,.173,.485],['noise',680,.356,.47],[126,34,.397,.46]],
  motor:[[49,139,.83,.395],[98,278,.82,.187],['noise',435,.764,.328]],
  skid:[['noise',2380,.744,.34],[893,613,.561,.067]],
  clack:[['noise',2910,.066,.44],[961,373,.078,.25],[389,140,.102,.187]],
  thud:[[150,36,.34,.48],['noise',290,.18,.44]],
  clank:[[785,749,.57,.14],[1732,1650,.31,.11],['noise',4200,.12,.26],[230,60,.18,.3]],
  wood:[[240,95,.13,.35],[436,390,.1,.11],['noise',820,.14,.4]],
  glass:[[1540,1510,.7,.1],[2150,2120,.4,.06],['noise',4800,.29,.14]],
  charge:[[180,750,.26,.14],['noise',800,.19,.15]],
  whoosh:[['noise',1500,.34,.18]],
  boom:[[110,28,.8,.45],['noise',500,.68,.53],['noise',3400,.21,.12]],
  coin:[[1180,1250,.32,.13],[1880,1940,.23,.055]],
  spring:[[420,105,.48,.16],[115,225,.35,.18]],
  tick:[[660,420,.09,.12],['noise',2000,.06,.08]],
  ping:[[675,680,.55,.19],[1330,1340,.32,.055]]
}
export class AudioLab{
  muted=false
  nodes=new Set()
  buffers=new Map()
  layers=new Map()
  unlock(){
    if(!(window.AudioContext||window.webkitAudioContext))return
    if(!this.ctx){
      try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
      const c=this.ctx
      this.bus=c.createGain();this.bus.gain.value=.48
      this.bus.connect(c.destination)
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
      const buf=this.noise.getChannelData(0),random=rng()
      for(let i=0;i<buf.length;i++)buf[i]=random()*2-1
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  play(type,vol=1,pan=0,rate=1){
    const c=this.ctx
    if(!c||this.muted||vol<=0)return
    if(typeof type==='function')return this.clip(type,vol,pan,rate)
    const t=c.currentTime
    for(const [hz,end,duration,level] of voices[type]){
      if(this.nodes.size>=48)break
      const gain=c.createGain(),stereo=c.createStereoPanner()
      stereo.pan.value=clamp(pan,-1,1)
      const n=hz==='noise'?c.createBufferSource():c.createOscillator()
      if(hz==='noise'){
        n.buffer=this.noise
        const lp=c.createBiquadFilter();lp.frequency.value=end*rate
        n.connect(lp).connect(gain)
      }else{
        n.frequency.setValueAtTime(hz*rate,t)
        n.frequency.exponentialRampToValueAtTime(end*rate,t+duration*.67)
        n.connect(gain)
      }
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(level*vol,t+.006)
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      gain.connect(stereo).connect(this.bus)
      this.nodes.add(n)
      n.onended=()=>{this.nodes.delete(n);n.disconnect();gain.disconnect();stereo.disconnect()}
      n.start(t);n.stop(t+duration+.01)
    }
  }
  // A continuous bed can be entered halfway through an action. Keep one
  // instance per source and resume at the current position after unmuting.
  layer(render,age,vol,pan=0){
    if(age<0)return
    const active=this.layers.get(render)
    if(active){
      // Follow live slider edits without resetting the engine or the slip phase.
      if(active.vol!==vol){
        const t=this.ctx.currentTime
        active.level.cancelScheduledValues(t)
        active.level.setTargetAtTime(vol,t,.018)
        active.vol=vol
      }
      return
    }
    this.clip(render,vol,pan,1,age)
  }
  clip(render,vol,pan,rate,offset){
    const c=this.ctx
    if(!c||this.muted||vol<=0||this.nodes.size>=48||document.hidden)return
    if(!this.buffers.has(render))this.buffers.set(render,render(c))
    const buffer=this.buffers.get(render)
    if(offset>=buffer.duration)return
    const n=c.createBufferSource(),gain=c.createGain(),stereo=c.createStereoPanner()
    n.buffer=buffer;n.playbackRate.value=rate
    stereo.pan.value=clamp(pan,-1,1)
    const t=c.currentTime
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(vol,t+(offset===undefined?.002:.024))
    n.connect(gain).connect(stereo).connect(this.bus)
    this.nodes.add(n)
    if(offset!==undefined)this.layers.set(render,{node:n,level:gain.gain,vol})
    n.onended=()=>{
      this.nodes.delete(n)
      if(this.layers.get(render)?.node===n)this.layers.delete(render)
      n.disconnect();gain.disconnect();stereo.disconnect()
    }
    n.start(t,offset??0)
  }
  stop(){this.stopEffect?.();for(const n of this.nodes)n.stop();this.nodes.clear();this.layers.clear()}
  dispose(){this.stop();this.buffers.clear();this.ctx?.close()}
}
