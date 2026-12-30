import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const [config,flag]=process.argv.slice(2)
if(flag!=='--worker'){
 const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),config??'','--worker'],{stdio:'inherit',timeout:240000,windowsHide:true})
 if(child.error)console.error(child.error.message)
 process.exitCode=child.status??1
}else{
 run().catch(err=>{console.error(err.stack??err);process.exitCode=1})
}

async function run(){
 assert(config,'Pass a local playtest JSON file')
 const {url,steps,channel,ready,settleMs=500,stress,software=false}=JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,''))
 assert(Array.isArray(steps)&&steps.length&&steps.some(s=>s.expect?.length),'The test needs an accepted cue')
 assert(steps.some(s=>s.state?.selector),'Include an observable gameplay result')
 const location=/^https?:\/\//i.test(url)?new URL(url):pathToFileURL(path.resolve(url))
 assert(location.protocol==='file:'&&!location.hostname||['localhost','127.0.0.1','[::1]'].includes(location.hostname),'Use a local file or loopback game URL')
 const require=createRequire(path.resolve('package.json'))
 let chromium
 for(const id of ['playwright','@playwright/test','playwright-core']){
  try{chromium=require(id).chromium;if(chromium)break}catch{}
 }
 assert(chromium,'Playwright is unavailable. Use the project browser runner to exercise the same actions and compare gameplay.')
 if(stress){
  assert(stress&&typeof stress==='object'&&steps.length<=60&&steps.some(s=>s.burst>1),'Stress runs require a burst step and at most 60 steps')
  assert(typeof stress.mute==='string'&&stress.mute,'Specify the game mute button selector')
 }
 const browser=await chromium.launch({headless:true,channel,args:['--enable-unsafe-swiftshader',...(software?['--use-angle=swiftshader','--disable-gpu-compositing']:[])]})
 const results=[]
 try{
  for(const mode of stress?['off','on','muted','reduced']:['off','on','reduced']){
   const page=await browser.newPage({reducedMotion:mode==='reduced'?'reduce':'no-preference'})
   page.setDefaultTimeout(9000)
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
   page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url().slice(0,160))})
   if(stress){
    const epoch=Date.UTC(2026,0,1)
    await page.clock.install({time:new Date(epoch)})
    await page.clock.pauseAt(new Date(epoch+2000))
   }
   await page.addInitScript(off=>{
    const audio={starts:0}
    for(const src of [globalThis.OscillatorNode,globalThis.AudioBufferSourceNode])if(src){
     const start=src.prototype.start
     src.prototype.start=function(...args){audio.starts++;return start.apply(this,args)}
    }
    const players=[]
    globalThis.__everfeelTest={off,instances:0,frames:0,activeFrames:0,plays:[],players,audio,peak:0,
     attach(player){players.push(player)},record(type,name,value){
     if(type==='ready')this.instances++
     if(type==='frame'){this.frames++;if(value)this.activeFrames++;this.peak=Math.max(this.peak,value)}
     if(type==='play')this.plays.push([name,value])
    }}
   },mode==='off')
   const observe=()=>page.evaluate(()=>{
    const {instances,frames,activeFrames,plays}=window.__everfeelTest
    return {instances,frames,activeFrames,plays}
   })
   await page.goto(location.href,{waitUntil:'domcontentloaded',timeout:30000})
   if(ready)await page.locator(ready).first().waitFor()
   if(stress){
    await page.clock.runFor(128)
    if(mode==='muted')await page.locator(stress.mute).click({force:true})
    await page.evaluate(()=>{__everfeelTest.audio.starts=0})
   }
   let last=await observe()
   const outcomes=[]
   for(const [index,step] of steps.entries()){
    const marker=mode+' step '+(index+1)
    const {key,click,point,state,expect:normal=[],expectReduced=normal,waitMs=settleMs}=step
    const expect=mode==='reduced'?expectReduced:normal
    assert(Array.isArray(expect)&&expect.every(x=>typeof x==='string'),marker+' needs an array of event names')
    assert(Number.isFinite(waitMs)&&waitMs>=0&&waitMs<=15000,marker+' invalid waitMs')
    assert([key,click,point].filter(Boolean).length<=1,marker+' accepts one input')
    const repeat=stress?step.burst??1:1
    assert(Number.isInteger(repeat)&&repeat>=1&&repeat<=32,marker+' burst must be 1–32')
    for(let j=0;j<repeat;j++){
     if(key)await page.keyboard.press(key)
     if(click)await page.locator(click).click({force:!!stress})
     if(point)await page.mouse.click(...point)
    }
    if(stress){
     if(step.gapMs!==undefined){
      assert(Number.isInteger(step.gapMs)&&step.gapMs>0&&step.gapMs<=5000,marker+' invalid gapMs')
      await page.clock.fastForward(step.gapMs)
     }
     await page.clock.runFor(waitMs)
    }else await page.waitForTimeout(waitMs)
    if(state){
     const el=page.locator(state.selector)
     const value=state.attribute?await el.getAttribute(state.attribute):(await el.textContent())?.trim()
     assert.equal(value,String(state.value),marker+' gameplay state')
     outcomes.push(value)
    }
    const now=await observe()
    assert.deepEqual(errors,[],marker+' browser errors')
    // A rejected action can legitimately leave a render-on-demand game idle.
    if(expect.length&&(!stress||mode!=='off')){
     assert(now.instances>0&&now.frames>last.frames,marker+' no successful EverFeel draw')
     if(mode!=='off')assert(now.activeFrames>last.activeFrames,marker+' no live effect rendered')
    }
    const played=now.plays.slice(last.plays.length).filter(([,accepted])=>accepted).map(([event])=>event)
    assert.deepEqual(played,mode==='off'?[]:expect,marker+' accepted cues')
    if(mode==='off')assert.equal(now.activeFrames,0,marker+' effects were active during bypass')
    last=now
   }
   assert.deepEqual(errors,[],mode+' browser errors')
   assert(last.instances>0&&last.frames>0,mode+' no successful EverFeel draw')
   if(results.length)assert.deepEqual(outcomes,results[0].outcomes,mode+' diverged from the bypass run')
   if(stress){
    const stats=await page.evaluate(()=>{
     const {players,audio,peak}=globalThis.__everfeelTest
     const snapshots=players.map(fx=>fx.inspect())
     return {audioStarts:audio.starts,peak,active:snapshots.reduce((s,v)=>s+v.active,0),trace:snapshots.flatMap(v=>v.trace),connected:players.length}
    })
    assert(stats.connected>0,'Regenerate the game connection to enable stress reporting')
    if(mode==='muted')assert.equal(stats.audioStarts,0,'Sound nodes started while muted')
    if(stress.expectRest!==false)assert.equal(stats.active,0,mode+' did not settle')
    if(stress.maxActive!==undefined)assert(stats.peak<=stress.maxActive,mode+' exceeded the active cue budget')
    Object.assign(last,stats)
   }
   results.push({mode,outcomes,...last})
   await page.close()
  }
  console.log(JSON.stringify({passed:true,results},null,2))
 }finally{await browser.close()}
}
