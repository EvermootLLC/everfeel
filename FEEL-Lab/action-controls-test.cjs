// Real standalone player, offline keyboard input and a deterministic display clock.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
process.chdir(__dirname)
const dir='../review/everfeel-boost'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})
 const report={errors:[],cases:[]}
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1056,height:764}})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('requestfailed',r=>report.errors.push(r.url().slice(0,160)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,160))})
  await p.addInitScript(()=>{
   window.now=1000;performance.now=()=>now
   window.requestAnimationFrame=f=>{window.draw=f;return 1}
   window.starts=[];window.ends=[]
   window.levels=[]
   const adjust=AudioParam.prototype.setTargetAtTime
   AudioParam.prototype.setTargetAtTime=function(...args){
    levels.push(args[0]);return adjust.apply(this,args)
   }
   const proto=AudioBufferSourceNode.prototype,start=proto.start,stop=proto.stop
   proto.start=function(...args){
    this.voice=starts.length;starts.push([this.buffer.duration,args[1]||0])
    return start.apply(this,args)
   }
   proto.stop=function(...args){ends.push(this.voice);return stop.apply(this,args)}
   OscillatorNode.prototype.start=function(){throw new Error('Unexpected oscillator')}
  })
  const key=k=>p.keyboard.press(k)
  const frame=ms=>p.evaluate(ms=>{
   now+=ms;draw(now)
   const d=document.querySelector('#display')
   return {n:starts.length,starts,ends,event:Number(d.dataset.event??0),active:d.dataset.running==='true'}
  },ms)
  for(const [station,ids] of [[23,[1,2,3]],[24,[1,3]]]){
   await p.goto(pathToFileURL(path.resolve('../EverFeel.html')).href+'#station-'+station)
   await p.waitForSelector('#display[data-station="'+station+'"]')
   for(const id of ids){
    await key(String(id))
    const vehicle=station===24,drift=vehicle&&id===3,at=vehicle?(drift?2050:550):id===2?333:404
    const initial=await frame(6500)
    await p.keyboard.down('Space');await p.keyboard.down('Space');await p.keyboard.up('Space')
    let s=await frame(at)
    assert(s.active&&s.event===initial.event+1,JSON.stringify({station,id,initial,s}))
    assert.equal(s.n-initial.n,vehicle?2:1)
    assert.equal((await frame(0)).n,s.n)
    if(vehicle){
     const edits=await p.evaluate(id=>{
      const slider=document.querySelectorAll('#parameters input')[id===1?2:0]
      const old=slider.value
      levels.length=0
      for(const v of [0,old]){
       slider.value=v;slider.dispatchEvent(new Event('input'));draw(now)
      }
      return levels
     },id)
     assert(edits.includes(0)&&edits.at(-1)>0)
     assert.equal((await frame(0)).n,s.n)
    }
    await key('m')
    const silent=await frame(129)
    assert.equal(silent.n,s.n)
    assert(silent.ends.includes(initial.n))
    await key('m')
    s=await frame(4)
    assert.equal(s.n-silent.n,vehicle?2:0)
    if(vehicle)assert(s.starts.slice(-2).every(([,offset],i)=>Math.abs(offset-(drift&&!i?2.183:.683))<.001))
    await key('f')
    await key('Space')
    for(const t of [at,110,101,107,132,131,264,731])assert.equal((await frame(t)).n,s.n)
    await key('f')
    await key('Space')
    const repeat=await frame(at)
    assert.equal(repeat.n-s.n,vehicle?2:1)
    await key('Space')
    const final=await frame(at)
    assert(final.ends.includes(s.n))
    assert.equal(final.event,initial.event+4)
    if(vehicle){
     await p.evaluate(()=>document.querySelector('.road-tools button').click())
     const skipped=await frame(20)
     assert.equal(skipped.n-final.n,2)
     assert.equal(skipped.starts[final.n][0],drift?5.47:6.44)
     assert(Math.abs(skipped.starts[final.n][1]-(drift?1.52:4.2))<.001)
     if(!drift){
      const skid=await frame(510)
      assert.equal(skid.n,skipped.n+1)
      assert(Math.abs(skid.starts.at(-1)[1]-.13)<.001)
      await key('f')
      assert((await frame(40)).ends.includes(skid.n-1))
      await key('f')
     }
    }
    await key(id===1?'3':'1')
    report.cases.push({station,id,actions:final.event-initial.event})
   }
  }
  assert.deepEqual(report.errors,[])
  console.log('PASS',report.cases.length,'actions, repeat guard, mute, unmute, FEEL OFF / ON, retrigger and shortcuts')
  report.passed=true
 }finally{
  fs.writeFileSync(dir+'/controls.json',JSON.stringify(report,null,2))
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
