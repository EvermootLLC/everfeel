// Render Station 23 and 24 cues through the actual local sound bus, including
// fast repeats, the quiet cases and individual sources in isolation.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {esbuild,modules}=require('./dependencies.cjs')
const {saveWav}=require('./audio-review.cjs')
process.chdir(__dirname)
const dir='../review/everfeel-boost'
fs.mkdirSync(dir,{recursive:true})
const js=esbuild.buildSync({stdin:{resolveDir:__dirname,contents:`
 export {AudioLab} from './sound.js'
 export {Group} from 'three'
 export {actionStations} from './action-stations.js'
 `},bundle:true,write:false,format:'iife',globalName:'testLab',nodePaths:[modules]}).outputFiles[0].text

;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})
 try{
  const page=await browser.newPage({offline:true})
  await page.addScriptTag({content:js})
  const summary={},weapons=[]
  for(const [name,s,k,count] of [['pistol',0,0,3],['rifle',0,1,9],['shotgun',0,2,4],['boost',1,0,3],['drift',1,2,2]]){
   const data=await page.evaluate(async({s,k})=>{
    const {AudioLab,Group,actionStations}=testLab
    const entry=actionStations[s][k],scene=entry[5](new Group()),params=entry[4].map(v=>v[1])
    const rate=24000,duration=scene.duration
    const times=s?(k===0?[.189,.86,1.68,2.51,3.08,4.58,4.86,5.13,5.7]:
     [.189,.648,1.134,1.483,1.5,2.874,3.394,3.914,4.434,5.13]):
     (k===1?[.31,.498,.686]:[.38]).flatMap(at=>[at,at+.092,at+(k===2?1.15:.79),...(k===2?[at+.318]:[])]).sort((a,b)=>a-b)
    async function render(mode){
     const ctx=new OfflineAudioContext(2,Math.round(duration*rate),rate)
     window.AudioContext=class {constructor(){return ctx}}
     const lab=new AudioLab(),seen=new Set(),calls=[]
     lab.unlock();lab.muted=mode==='mute'||mode==='off'
     const clip=lab.clip.bind(lab)
     lab.clip=(type,...args)=>{
      if(mode.startsWith('only:')&&type.name!==mode.slice(5))return
      const count=lab.nodes.size
      clip(type,...args)
      if(lab.nodes.size>count)calls.push([type.name,+ctx.currentTime.toFixed(4)])
     }
     let voices=0
     function sample(){
      const t=ctx.currentTime,feel=mode!=='off'
      const play=(id,at,type,...args)=>{
       if(t<at||seen.has(id))return
       seen.add(id)
       if(feel&&t-at<.3)lab.play(type,...args)
      }
      const args={t,feel,p:mode==='max'?[100,100,100]:params,fx:{motion:feel},play,audio:lab}
      scene.draw(args);scene.draw(args)
      voices=Math.max(voices,lab.nodes.size)
     }
     const pauses=times.map(t=>ctx.suspend(t+.0055))
     sample()
     const result=ctx.startRendering()
     for(const pause of pauses){await pause;sample();await ctx.resume()}
     const output=await result,left=output.getChannelData(0),right=output.getChannelData(1)
     let peak=0,last=0
     const pcm=[]
     for(let i=0;i<left.length;i++){
      const v=Math.max(Math.abs(left[i]),Math.abs(right[i]))
      peak=Math.max(v,peak)
      if(v>.0001)last=i
      if(mode==='mix')pcm.push(Math.round(32767*left[i]),Math.round(32767*right[i]))
     }
     function rms(t,d){
      const a=Math.round(t*rate),b=Math.round((t+d)*rate)
      let e=0
      for(let i=a;i<b;i++)e+=left[i]**2+right[i]**2
      return +Math.sqrt(e/(2*(b-a))).toFixed(5)
     }
     const at=times[0]
     return {mode,peak:+peak.toFixed(5),last:+(last/rate).toFixed(3),voices,calls,pcm,
      primary:s?rms(.38,1.12):rms(at,.072),secondary:s?rms(2.84,.16):rms(at+.092,.076),tail:rms(duration-.1,.1)}
    }
    const mix=await render('mix'),modes=['mute','off','max',...new Set(mix.calls.map(([id])=>'only:'+id))]
    const result=[mix]
    for(const m of modes)result.push(await render(m))
    return result
   },{s,k})
   const [mix,mute,off]=data,pcm=mix.pcm
   for(const row of data)delete row.pcm
   summary[name]=data
   console.log(name,JSON.stringify(mix))
   assert(mix.calls.length===count&&mix.voices<=8&&mix.primary>.025)
   assert(data.every(r=>r.peak<.93&&r.tail===0))
   assert.equal(mute.peak+off.peak,0)
   if(name==='boost'){
    const skid=data.find(r=>r.mode==='only:brakeSkid')
    assert(skid.primary===0&&skid.secondary===0&&skid.last>=5.69&&skid.last<5.8)
    assert(skid.calls[0][1]>=4.58&&skid.calls[0][1]<4.6)
    assert.deepEqual(mix.calls.map(([id])=>id),['boostMotor','exhaust','brakeSkid'])
   }
   if(name==='drift'){
    assert(mix.calls[1][1]>=1.5&&mix.calls[1][1]<1.52)
    assert.equal(data.find(r=>r.mode==='only:tireSqueal').primary,0)
    assert(!mix.calls.some(([name])=>name==='pavementHit'))
   }
   assert(data.slice(3).every(r=>r.peak>.01))
   saveWav(dir,name,pcm)
   if(!s)weapons.push(pcm)
  }
  saveWav(dir,'firearms',weapons.flat())
  fs.writeFileSync(dir+'/audio.json',JSON.stringify(summary,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
