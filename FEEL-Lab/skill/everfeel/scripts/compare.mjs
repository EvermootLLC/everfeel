// Compare complete game frames, including the host HUD. Keep all overrides in the test browser.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {recommend} from './direction.mjs'

const check=(ok,why)=>{if(!ok)throw Error(why)}
const json=v=>JSON.stringify(v,null,2)+'\n'
const hash=v=>createHash('sha256').update(v).digest('hex')
const round=n=>Number(n.toFixed(3))
const range=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const pct95=a=>a.length?round([...a].sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]):null
const esc=s=>JSON.stringify(s).replaceAll('<','\\u003c')

function setup(file,{read,planFiles,outputDir}){
 const cfg=JSON.parse(read(file))
 const load=v=>typeof v==='string'?JSON.parse(read(v)):v
 const plan=load(cfg.plan),test=load(cfg.test)
 check(object(plan)&&object(test)&&typeof test.url==='string','Provide a plan and local playtest with url')
 const url=/^https?:\/\//i.test(test.url)?new URL(test.url):pathToFileURL(path.resolve(test.url))
 check(url.protocol==='file:'&&!url.hostname||['localhost','127.0.0.1','[::1]'].includes(url.hostname),'Use a local file or loopback game')
 const viewport=cfg.viewport??{width:1120,height:760}
 for(const k of ['width','height'])check(Number.isInteger(viewport[k])&&range(viewport[k],240,2048),'Invalid viewport '+k)
 if(cfg.crop!==undefined){
  const [x,y,w,h]=cfg.crop
  check(cfg.crop.length===4&&cfg.crop.every(v=>range(v,0,1))&&w>0&&h>0&&x+w<=1&&y+h<=1,'Invalid report crop')
 }
 const steps=test.steps
 check(Array.isArray(steps)&&range(steps.length,1,30)&&steps.some(s=>s.state?.selector)&&steps.some(s=>s.expect?.length),'Need real input, at least one accepted event and an observable state')
 let duration=0
 for(const [i,s] of steps.entries()){
  const id='Step '+(i+1)
  check([s.key,s.click,s.point].filter(Boolean).length<=1,id+' accepts one input')
  for(const expected of [s.expect??[],s.expectReduced??[]])check(Array.isArray(expected)&&expected.every(v=>typeof v==='string'),id+' needs event names')
  s.waitMs??=test.settleMs??500
  check(Number.isInteger(s.waitMs)&&range(s.waitMs,0,15000),id+' needs a bounded waitMs')
  duration+=s.waitMs
 }
 check(duration<=45000&&steps.some(s=>s.key||s.click||s.point),'Use a replay with input under 45 seconds')
 const shots=cfg.shots
 check(Array.isArray(shots)&&range(shots.length,2,12)&&shots.some(s=>!s.rest)&&shots.at(-1).rest===true,'Provide action shots and finish with a rest shot')
 let prior
 for(const [i,s] of shots.entries()){
  check(Number.isInteger(s.step)&&range(s.step,1,steps.length)&&Number.isInteger(s.ms)&&range(s.ms,0,steps[s.step-1].waitMs),'Shot '+(i+1)+' must fit its step')
  check(!prior||prior.step<s.step||prior.step===s.step&&prior.ms<s.ms,'Order shots by 1-based step, then elapsed ms')
  s.label??='Frame '+(i+1)
  s.focus??=cfg.focus??[0,0,1,1]
  const [x,y,w,h]=s.focus
  check(s.focus.length===4&&s.focus.every(v=>range(v,0,1))&&w*viewport.width>=2&&h*viewport.height>=2&&x+w<=1&&y+h<=1,'Use fractional [left,top,width,height] within the viewport')
  check(s.rest===true||range(s.target,.01,100),'Specify target % of changed pixels for '+s.label)
  prior=s
 }
 const rules={threshold:24,maxSpill:3,maxRecovery:.12,maxNoise:.12,minLead:3,minFit:40,...cfg.rules}
 for(const k of Object.keys(rules)){
  check(['threshold','maxSpill','maxRecovery','maxNoise','minLead','minFit','maxP95Ms'].includes(k),'Unknown rule '+k)
  check(range(rules[k],k==='threshold'?1:0,k==='threshold'?255:k==='maxP95Ms'?1000:100),'Invalid rule '+k)
 }
 const base=planFiles(plan).presets
 const entries=[{name:'Current',events:{}}]
 if(cfg.suggest){
  const {event,recipe,...options}=cfg.suggest
  for(const intensity of ['subtle','balanced','arcade']){
   const item=recommend(recipe,{...options,intensity}).recipe
   if(![base[event],...entries.slice(1).map(v=>v.events[event])].some(v=>equal(v?.clips,item.clips)))entries.push({name:intensity,events:{[event]:item}})
  }
 }
 entries.push(...cfg.variants??[])
 check(range(entries.length,2,6),'Supply variants or suggest for 1–5 challengers')
 const variants=[]
 for(const [i,item] of entries.entries()){
  check(typeof item.name==='string'&&item.name.trim()&&item.name.length<=64&&!variants.some(v=>v.name===item.name),'Use distinct candidate names')
  check(object(item.events)&&(!i||Object.keys(item.events).length),'Provide event replacements for '+item.name)
  for(const key of Object.keys(item.events))check(Object.hasOwn(base,key),'Unknown host event '+key)
  const proposed={...plan,events:{...plan.events,...item.events}}
  const compiled=planFiles(proposed).presets
  const overrides=Object.fromEntries(Object.entries(compiled).filter(([k,v])=>!equal(v.clips,base[k].clips)||v.length!==base[k].length))
  if(i&&cfg.suggest&&!Object.keys(overrides).length)continue
  check(!i||Object.keys(overrides).length,'No effect changes in '+item.name)
  variants.push({id:String.fromCharCode(65+variants.length),name:item.name,plan:proposed,overrides})
 }
 check(variants.length>1,'No distinct challengers')
 const out=outputDir(cfg.output??'everfeel-comparisons')
 fs.mkdirSync(out,{recursive:true})
 const dir=fs.mkdtempSync(path.join(out,'run-'))
 return {cfg,plan,base,test,url,viewport,shots,rules,variants,dir}
}

// Installed before the browser clock, so draw measurements use real CPU wall time.
// Only the precompiled data for this candidate enters a fresh, disposable context.
function instrument({off,overrides}){
 globalThis.__everfeelTest={
  off,now:performance.now.bind(performance),bindings:[],instances:0,plays:[],costs:[],active:0,activeFrames:0,
  select(event,preset){
   this.bindings.push([event,preset])
   return Object.hasOwn(overrides,event)?overrides[event]:preset
  },
  record(type,name,value,cost){
   if(type==='ready')this.instances++
   if(type==='play')this.plays.push([name,value])
   if(type==='frame'){
    this.costs.push(cost)
    this.active=value
    if(value)this.activeFrames++
   }
  }
 }
}

async function replay(browser,job,variant,mode,prefix){
 const {test,url,viewport,base,shots,dir,rules}=job
 const off=mode==='off',reduced=mode==='reduced'
 const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'})
 page.setDefaultTimeout(12000)
 const info={mode,images:[],outcomes:[],events:[],errors:[],p95:null}
 const fail=m=>{if(info.errors.length<12)info.errors.push(String(m).slice(0,300))}
 page.on('pageerror',err=>fail(err.message))
 page.on('console',m=>{if(m.type()==='error')fail(m.text())})
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')fail(r.url())})
 page.on('response',r=>{if(r.status()>=400)fail(r.status()+' '+r.url())})
 try{
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(['http:','https:'].includes(u.protocol)&&u.origin!==url.origin)return route.abort()
   return route.continue()
  })
  await page.addInitScript(instrument,{off,overrides:variant.overrides})
  const epoch=Date.UTC(2025,0,1)
  await page.clock.install({time:new Date(epoch)})
  await page.clock.pauseAt(new Date(epoch+2000))
  const response=await page.goto(url.href,{waitUntil:'load',timeout:30000})
  info.gameHash=url.protocol==='file:'?hash(fs.readFileSync(url)):hash(await response.body())
  await page.clock.runFor(160)
  if(test.ready)await page.locator(test.ready).first().waitFor()
  const bindings=await page.evaluate(()=>globalThis.__everfeelTest.bindings)
  check(bindings.length,'Missing comparison hook. Prepare the plan with the current skill and rebuild the game.')
  check(equal(Object.fromEntries(bindings),base),'The running game and supplied plan differ. Check the build and plan before comparing.')
  const snapshot=()=>page.evaluate(()=>{
   const p=globalThis.__everfeelTest
   return {frames:p.costs.length,activeFrames:p.activeFrames,instances:p.instances,active:p.active,plays:p.plays.filter(a=>a[1]).map(a=>a[0])}
  })
  let last=await snapshot()
  check(last.instances===1,'Expected one integrated player in the game page')
  check(!last.plays.length,'Start the replay from a quiet checkpoint')
  for(const [index,s] of test.steps.entries()){
   const step=index+1,marker='Step '+step
   const expected=off?[]:(reduced?s.expectReduced??s.expect:s.expect)??[]
   if(s.key)await page.keyboard.press(s.key)
   if(s.click)await page.locator(s.click).click()
   if(s.point)await page.mouse.click(...s.point)
   let ms=0
   for(const [j,shot] of shots.entries()){
    if(shot.step!==step)continue
    if(shot.ms>ms)await page.clock.runFor(shot.ms-ms)
    ms=shot.ms
    const at=await snapshot()
    if(shot.rest&&at.active)fail(shot.label+' still has '+at.active+' active cues')
    const image=prefix+'-'+(j+1)+'.png'
    await page.screenshot({path:path.join(dir,image),type:'png',timeout:12000})
    info.images.push(image)
   }
   if(ms<s.waitMs)await page.clock.runFor(s.waitMs-ms)
   if(s.state){
    const el=page.locator(s.state.selector)
    const value=s.state.attribute?await el.getAttribute(s.state.attribute):(await el.textContent())?.trim()
    info.outcomes.push(value)
    check(value===String(s.state.value),marker+' expected '+s.state.value+', saw '+value)
   }
   const now=await snapshot(),accepted=now.plays.slice(last.plays.length)
   info.events.push(accepted)
   check(equal(accepted,expected),marker+' expected ['+expected+'], saw ['+accepted+']')
   if(s.expect?.length||expected.length)check(now.frames>last.frames,marker+' missing draw')
   if(expected.length)check(now.activeFrames>last.activeFrames,marker+' no active effect rendered')
   if(off)check(!now.activeFrames,marker+' bypass was active')
   last=now
  }
  check(last.frames&&last.instances===1&&!last.active,'Need a settled final frame and one player')
  if(mode==='on')for(const k of Object.keys(variant.overrides))check(last.plays.includes(k),'Untested event '+k)
  const costs=await page.evaluate(()=>globalThis.__everfeelTest.costs)
  info.frames=costs.length;info.activeFrames=last.activeFrames
  if(costs.every(Number.isFinite)&&costs.some(x=>x>0))info.p95=pct95(costs.slice(costs.length>3?1:0))
  if(rules.maxP95Ms!==undefined)check(info.p95!==null&&info.p95<=rules.maxP95Ms,'Draw time outside budget or unavailable')
 }catch(err){fail(err.message)}
 finally{await page.close()}
 return info
}

// Decode lossless captures in an isolated page, away from the game's own scripts.
async function measure(page,job,reference,run){
 const {dir,shots,rules}=job
 const png=name=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,name)).toString('base64')
 const frames=[]
 for(const [i,s] of shots.entries()){
  const difference=await page.evaluate(async({a,b,focus,threshold})=>{
   const load=async src=>{const img=new Image();img.src=src;await img.decode();return img}
   const [left,right]=await Promise.all([load(a),load(b)])
   const {width:w,height:h}=left
   if(right.width!==w||right.height!==h)throw Error('Unequal viewport sizes')
   const view=document.createElement('canvas')
   view.width=w;view.height=h
   const ctx=view.getContext('2d',{willReadFrequently:true})
   const pixels=img=>{ctx.drawImage(img,0,0);return ctx.getImageData(0,0,w,h).data}
   const x=pixels(left),y=pixels(right)
   const [l,t,r,d]=focus.map((v,n)=>Math.round(v*(n%2?h:w)))
   let inside=0,outside=0,n=0
   for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p+=4){
    const hit=i>=l&&i<l+r&&j>=t&&j<t+d
    if(hit)n++
    if(Math.max(Math.abs(x[p]-y[p]),Math.abs(x[p+1]-y[p+1]),Math.abs(x[p+2]-y[p+2]))>=threshold){
     if(hit)inside++;else outside++
    }
   }
   return {focus:100*inside/n,spill:100*outside/Math.max(1,w*h-n),total:100*(inside+outside)/(w*h)}
  },{a:png(reference.images[i]),b:png(run.images[i]),focus:s.focus,threshold:rules.threshold})
  frames.push(Object.fromEntries(Object.entries(difference).map(([key,value])=>[key,round(value)])))
 }
 return frames
}

// Target closeness rewards a localized, proportionate change. More pixels alone cannot win.
export function rank(shots,frames,rules){
 let sum=0,count=0
 const errors=[]
 for(const [i,f] of frames.entries()){
  const s=shots[i]
  if(s.rest){
   if(Math.max(f.focus,f.total)>rules.maxRecovery)errors.push(s.label+' did not return to baseline')
   continue
  }
  if(f.spill>rules.maxSpill)errors.push(s.label+' exceeds the outside-area limit')
  const fit=Math.max(0,1-Math.abs(f.focus-s.target)/s.target)
  const spillCost=rules.maxSpill>0 ? .15*Math.min(1,f.spill/rules.maxSpill):0
  sum+=Math.max(0,fit-spillCost)
  count++
 }
 const score=round(100*sum/count)
 if(score<rules.minFit)errors.push('Below the minimum fit')
 return {score,errors}
}

export function decide(rows,rules){
 const ranked=rows.filter(r=>!r.errors.length).sort((a,b)=>b.score-a.score)
 const a=rows[0],best=ranked[0]
 if(!best)return {decision:'review',reason:'No candidate cleared the guardrails.'}
 if(best===a)return {decision:'keep',pick:a.id,reason:'The current plan has the best eligible fit.'}
 if(!a.errors.length&&best.score-a.score<rules.minLead)
  return {decision:'keep',pick:a.id,reason:'The lead is too small to justify changing the current plan.'}
 if(ranked[1]&&best.score-ranked[1].score<rules.minLead)
  return {decision:'review',reason:'The leading challengers are too close to call.'}
 return {decision:'select',pick:best.id,reason:'Best eligible match to the declared visual targets.'}
}

export async function compare(file,helpers){
 const job=setup(file,helpers),{cfg,variants,dir,shots,rules,viewport,test}=job
 const write=(name,data)=>fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
 const require=createRequire(path.resolve('package.json'))
 let chromium
 for(const name of ['playwright','@playwright/test','playwright-core']){
  try{chromium=require(name).chromium;if(chromium)break}catch{}
 }
 check(chromium,'Use a game project with Playwright and Chromium available')
 const report={crop:cfg.crop,name:cfg.name??'Game comparison',hypothesis:cfg.hypothesis??'',viewport,shots,rules,rows:[],checks:{},decision:'blocked'}
 const browser=await chromium.launch({headless:true,channel:test.channel,args:['--enable-unsafe-swiftshader','--mute-audio']})
 const record=async(v,mode,id)=>{
  const run=await replay(browser,job,v,mode,id)
  const base=report.off
  if(base&&(!equal(base.outcomes,run.outcomes)||base.gameHash!==run.gameHash))run.errors.push('Build or gameplay state diverged from bypass')
  return run
 }
 const valid=(run,label)=>check(!run.errors.length,label+' · '+run.errors.join(' / '))
 try{
  report.browser=browser.version()
  const decoder=await browser.newPage()
  const off=report.off=await record(variants[0],'off','off')
  valid(off,'Bypass')
  const control=report.checks.control=await record(variants[0],'off','control')
  valid(control,'Control')
  control.metrics=await measure(decoder,job,off,control)
  const stable=frames=>frames.every(f=>Math.max(f.focus,f.total)<=rules.maxNoise)
  check(stable(control.metrics),'Two bypass runs disagree. Use a deterministic checkpoint or a stable focus area.')
  for(const v of variants){
   const run=await record(v,'on',v.id)
   Object.assign(run,{id:v.id,name:v.name,changes:Object.keys(v.overrides),score:null,metrics:[]})
   report.rows.push(run)
   write(v.id+'.plan.json',json(v.plan))
   const complete=!run.errors.length
   if(run.images.length===shots.length){
    run.metrics=await measure(decoder,job,off,run)
    const result=rank(shots,run.metrics,rules)
    run.score=result.score;run.errors.push(...result.errors)
   }
   if(v.id==='A')check(run.images.length===shots.length&&equal(run.outcomes,off.outcomes)&&run.events.every((events,i)=>equal(events,test.steps[i].expect??[])),'Current plan failed to replay. '+run.errors.join(' / '))
   if(!complete)continue
   const quiet=run.reduced=await record(v,'reduced',v.id+'-reduced')
   if(!quiet.errors.length){
    quiet.metrics=await measure(decoder,job,off,quiet)
    if(quiet.metrics.some((f,i)=>shots[i].rest&&Math.max(f.focus,f.total)>rules.maxRecovery))quiet.errors.push('Reduced motion failed recovery')
   }
   run.errors.push(...quiet.errors.map(e=>'Reduced · '+e))
  }
  const decision=decide(report.rows,rules)
  if(decision.pick){
   const winner=variants.find(v=>v.id===decision.pick)
   const row=report.rows.find(v=>v.id===decision.pick)
   const repeat=report.checks.repeat=await record(winner,'on','repeat')
   valid(repeat,'Confirmation')
   repeat.metrics=await measure(decoder,job,row,repeat)
   check(stable(repeat.metrics),'Provisional winner was not repeatable')
   const confirmation=rank(shots,await measure(decoder,job,off,repeat),rules)
   check(!confirmation.errors.length&&Math.abs(confirmation.score-row.score)<=rules.minLead,'Repeat changed the result')
   write('selected.plan.json',json(winner.plan))
  }
  Object.assign(report,decision)
 }catch(error){report.reason=error.message}
 finally{await browser.close()}
 write('report.json',json(report))
 write('comparison.json',json({...cfg,test,plan:job.plan}))
 const html=helpers.read(new URL('./comparison.html',import.meta.url))
 const selected=variants.find(v=>v.id===report.pick)?.plan
 write('index.html',html.replace('/*REPORT*/',()=>esc({...report,selected})))
 return {decision:report.decision,pick:report.pick,reason:report.reason,
  candidates:report.rows.map(({id,name,score,errors,p95})=>({id,name,score,errors,p95})),
  report:path.join(dir,'index.html'),data:path.join(dir,'report.json'),selected:report.pick?path.join(dir,'selected.plan.json'):null}
}
