// Render the actual pickup cues through AudioLab's stereo bus. The test
// clock advances on audio rendering boundaries, independent of GPU speed.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const {esbuild,modules}=require('./dependencies.cjs')
process.chdir(__dirname)
const dir='../review/everfeel-trail-turn'
fs.mkdirSync(dir,{recursive:true})
const js=esbuild.buildSync({stdin:{resolveDir:__dirname,contents:`
 export {AudioLab} from './sound.js'
 export {Group} from 'three'
 export {vehicles} from './vehicle-station.js'
 `},bundle:true,write:false,format:'iife',globalName:'testLab',nodePaths:[modules]}).outputFiles[0].text

const {saveWav}=require('./audio-review.cjs')
async function checkControls(browser,blocked){
 const page=await browser.newPage({offline:true,viewport:{width:960,height:690}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(blocked=>{
  window.now=1000;performance.now=()=>now
  window.requestAnimationFrame=fn=>{window.draw=fn;return 1}
  window.started=[];window.stopped=[]
  if(blocked)window.AudioContext=class {constructor(){throw new Error('Audio unavailable')}}
  const proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop
  proto.start=function(...args){
   this.index=started.length
   started.push([this.buffer.duration,args[1]||0])
   return start.apply(this,args)
  }
  proto.stop=function(...args){stopped.push(this.index);return stop.apply(this,args)}
  const osc=OscillatorNode.prototype.start
  OscillatorNode.prototype.start=function(...args){started.push(['oscillator']);return osc.apply(this,args)}
 },blocked)
 await page.goto(pathToFileURL(path.resolve('../EverFeel.html')).href+'#station-24')
 await page.waitForSelector('#display[data-station="24"]')
 const key=k=>page.keyboard.press(k)
 const frame=ms=>page.evaluate(ms=>{
  now+=ms;draw(now)
  return {started,stopped,running:document.querySelector('#display').dataset.running}
 },ms)
 await key('2')
 assert.equal((await frame(100)).started.length,0)
 await key('Space')
 let state=await frame(62)
 assert.equal(state.running,'true')
 await frame(652);state=await frame(8)
 if(!blocked){
  assert.equal(state.started.length,2)
  assert(state.started[0][0]>8&&state.started[1][0]>8)
  await key('m')
  state=await frame(170)
  assert(state.stopped.includes(0)&&state.stopped.includes(1))
  assert.equal(state.started.length,2)
  await key('m')
  state=await frame(112)
  assert.equal(state.started.length,4)
  assert(state.started.slice(2).every(([,at])=>Math.abs(at-1.004)<.001))
  state=await frame(6180)
  assert.equal(state.started.length,5)
  assert.equal(state.started[4][0],.72)
  await key('f')
  await key('Space')
  await frame(55);state=await frame(655)
  assert.equal(state.started.length,5)
  assert(state.stopped.includes(2)&&state.stopped.includes(3))
  await key('f')
  await page.evaluate(()=>document.querySelector('.road-tools button').click())
  state=await frame(5)
  assert.equal(state.started.length,7)
  assert(Math.abs(state.started[5][1]-2.405)<.001)
  for(let i=0;i<4;i++)await frame(i?520:465)
  state=await frame(20)
  assert.deepEqual(state.started.slice(7).map(([d])=>d),[.36,.36,.36,.36])
  await key('Space')
  state=await frame(62)
  assert.equal(state.started.length,13)
  assert(state.stopped.includes(5)&&state.stopped.includes(6))
  const hide=hidden=>page.evaluate(hidden=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
   document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await hide(true);state=await frame(660)
  assert(state.stopped.includes(11)&&state.stopped.includes(12))
  assert.equal(state.started.length,13)
  await hide(false);state=await frame(70)
  assert.equal(state.started.length,15)
  await key('1');state=await frame(70)
  assert(state.stopped.includes(13)&&state.stopped.includes(14))
 }else{
  assert.equal(state.started.length,0)
  assert.equal(state.running,'true')
 }
 assert.deepEqual(errors,[])
 await page.close()
 return {blocked,errors,...state}
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl','--disable-gpu-compositing']})
 try{
  const page=await browser.newPage({offline:true})
  await page.addScriptTag({content:js})
  const result=await page.evaluate(async()=>{
   const {AudioLab,vehicles,Group}=testLab
   const scene=vehicles(new Group(),null,1),rate=24000
   async function render(mode){
    const c=new OfflineAudioContext(2,Math.ceil(scene.duration*rate),rate)
    window.AudioContext=class {constructor(){return c}}
    const lab=new AudioLab(),seen=new Set(),calls=[]
    lab.unlock();lab.muted=mode==='mute'
    const clip=lab.clip.bind(lab)
    const isolated=mode.startsWith('pickup')
    lab.clip=(type,...args)=>{
     if(isolated&&type.name!==mode)return
     const count=lab.nodes.size
     clip(type,...args)
     if(lab.nodes.size>count)calls.push([type.name,+c.currentTime.toFixed(3),args[3]||0])
    }
    let maxVoices=0
    const offset=mode==='shortcut'?2.4:0
    function sample(){
     const t=c.currentTime+offset,feel=mode!=='off'
     const play=(id,at,type,vol,pan,speed)=>{
      if(t<at||seen.has(id))return
      seen.add(id)
      if(feel&&t-at<.3)lab.play(type,vol,pan,speed)
     }
     const args={t,feel,p:[84,81,86],fx:{motion:feel},audio:lab,play}
     scene.draw(args);scene.draw(args)
     maxVoices=Math.max(maxVoices,lab.nodes.size)
    }
    // A second draw at the same instant must never double the cue.
    const times=[.68,1.27,2.843,3.363,3.883,4.403,5.18,6.72,7.171,8.84]
    const stops=times.filter(s=>s>offset).map(s=>c.suspend(s-offset+.005))
    sample()
    const output=c.startRendering()
    for(const stop of stops){await stop;sample();await c.resume()}
    const buffer=await output
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
    const pcm=[]
    let peak=0,last=0
    for(let i=0;i<l.length;i++){
     const amp=Math.max(Math.abs(l[i]),Math.abs(r[i]))
     peak=Math.max(peak,amp)
     if(amp>.0001)last=i
     if(mode==='mix')pcm.push(Math.round(32767*l[i]),Math.round(32767*r[i]))
    }
    const rms=(start,end)=>{
     let energy=0
     for(let i=Math.round(start*rate);i<Math.round(end*rate);i++)energy+=l[i]**2+r[i]**2
     return +Math.sqrt(energy/(2*(end-start)*rate)).toFixed(5)
    }
    return {mode,peak:+peak.toFixed(5),last:+(last/rate).toFixed(3),maxVoices,calls,pcm,
     rms:{air:rms(6.61,7.11),landing:rms(7.17,7.35),run:rms(1.18,2.32),crest:rms(2.85,3.03),tail:rms(8.96,9.1)}}
   }
   const out=[]
   for(const mode of ['mix','pickupEngine','pickupLanding','pickupGravel','pickupRut','mute','off','shortcut'])out.push(await render(mode))
   return out
  })
  const [mix,engine,impact,gravel,rut,mute,off,shortcut]=result
  const pcm=mix.pcm
  for(const row of result)delete row.pcm
  fs.writeFileSync(dir+'/pickup-audio.json',JSON.stringify(result,null,2))
  console.table(result.map(({mode,peak,last,maxVoices,rms})=>({mode,peak,last,maxVoices,...rms})))
  assert(mix.peak<.85&&mix.peak>.15&&mix.rms.tail===0)
  assert(mix.rms.landing>1.4*mix.rms.run)
  assert(mix.calls.length===7&&mix.maxVoices<=4)
  assert.equal(impact.calls.length,1);assert.equal(rut.calls.length,4)
  assert.equal(engine.calls.length,1);assert.equal(gravel.calls.length,1)
  assert.equal(mute.peak+off.peak,0)
  assert(impact.calls[0][1]>=7.17&&impact.calls[0][1]<7.2)
  assert.equal(gravel.rms.air,0)
  assert.equal(shortcut.calls.length,7)
  assert(shortcut.calls[0][2]===2.4&&shortcut.calls[1][2]>1.6)
  saveWav(dir,'pickup',pcm)
  const controls=[await checkControls(browser,false),await checkControls(browser,true)]
  fs.writeFileSync(dir+'/pickup-controls.json',JSON.stringify(controls,null,2))
  console.log('PASS Station 24 playback, mute, FEEL OFF, shortcut, retrigger, background, example change and unavailable audio')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
