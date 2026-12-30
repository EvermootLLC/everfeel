const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {swarmPreset}=require('./skill/everfeel/scripts/direction.mjs')
const {createHash}=require('node:crypto')
process.chdir(__dirname)
const file=path.resolve('../EverFeel.html')
const report={sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],traffic:[],steps:[]}
function pass(step){report.steps.push(step);console.log('PASS',step)}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  for(const reduced of [false,true]){
   const p=await browser.newPage({viewport:{width:1280,height:820},hasTouch:reduced,offline:true,reducedMotion:reduced?'reduce':'no-preference'})
   p.setDefaultTimeout(25000)
   p.on('pageerror',e=>{console.log(e.message);report.errors.push(e.stack)})
   p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
   p.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
   if(reduced)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...rest){return type.startsWith('webgl')?null:get.call(this,type,...rest)}
   })
   const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k),text=s=>p.locator(s).innerText()
   const code=async()=>{await p.keyboard.type('xqc');await p.waitForSelector('#swarmLab[open]')}
   const draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('everfeel.1.draft')))
   const phase=n=>p.waitForSelector('#swarmLab[data-phase="'+n+'"]')
   const drawn=()=>p.locator('#swTrails').evaluate(el=>new Uint32Array(el.getContext('2d').getImageData(0,0,el.width,el.height).data.buffer).some(Boolean))
   const fits=async()=>{
    const bad=await p.locator('#swarmLab').evaluate(d=>[d,...d.querySelectorAll('button:not([hidden]),#swPhase')].filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().right>innerWidth||el.getBoundingClientRect().left<0).map(el=>el.id||el.innerText))
    assert.deepEqual(bad,[],JSON.stringify(p.viewportSize()))
   }
   await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copied=value}}}))
   const brand=p.locator('header .brand')
   const logoText=()=>brand.evaluate(el=>getComputedStyle(el,'::before').content)
   async function threeTaps(){
    const box=await brand.boundingBox()
    assert(box?.width>=30,'Infinity symbol visible')
    const tap=()=>reduced?p.touchscreen.tap(box.x+16,box.y+18):p.mouse.click(box.x+16,box.y+18)
    await tap();await tap()
    assert.equal(await p.locator('#swarmLab').count(),0)
    await tap()
    await p.waitForSelector('#swarmLab[open]')
    assert.equal(await logoText(),'"xQc"')
    assert.equal(await p.textContent('#swTitle em'),'xQc')
   }
   await p.goto(pathToFileURL(file).href+'#studio')
   await p.waitForSelector('#viewport canvas')
   await p.focus('#filter');await p.keyboard.type('xqc')
   assert.equal(await p.locator('#swarmLab').count(),0)
   await p.fill('#filter','');await p.locator('#filter').blur()
   await click('#help');await p.keyboard.type('xqc');assert.equal(await p.locator('#swarmLab').count(),0)
   await key('Escape')
   await click('#sound')
   if(!reduced)await key('Control+d')
   const initial=await draft()
   if(!reduced)assert(initial?.dirty)
   await p.evaluate(()=>{
    window.phases=[]
    new MutationObserver(records=>{
     for(const {target} of records)window.phases.push(target.dataset.phase)
    }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-phase']})
   })
   await threeTaps();await p.waitForSelector('#swarmLab[data-phase]')
   assert.equal(await p.evaluate(()=>window.phases[0]),'0')
   assert.equal(await p.getAttribute('#swRig','data-renderer'),reduced?'canvas':'webgl2')
   assert(await drawn())
   if(!reduced){
    assert.equal(await text('#swAudio'),'Muted')
    await phase(3)
    assert.deepEqual(await p.evaluate(()=>[...new Set(window.phases)]),['0','1','2','3'])
    await p.screenshot({path:'swarm-desktop.png'})
    await p.waitForFunction(()=>document.querySelector('#swBoost').textContent==='Run again')
    assert.equal(await text('#swTokens'),'2,000,000')
    await click('#swBoost');await p.waitForFunction(()=>document.querySelector('#swBoost').textContent==='Swarm it')
   }else{
    const before=await p.locator('#swTrails').evaluate(el=>el.toDataURL())
    await p.waitForTimeout(2200)
    assert.equal(await p.locator('#swTrails').evaluate(el=>el.toDataURL()),before)
    assert.equal(await p.locator('#swAudio').isVisible(),false)
    assert.equal(await p.textContent('#swPhase'),'Hyper Swarm')
    await click('#swBoost');await phase(1)
    assert.equal(await p.textContent('#swPhase'),'Zerg Swarm')
    assert.equal(await p.locator('#swarmLab').evaluate(d=>d.style.getPropertyValue('--hot')),'#cf95ff')
    const brood=await p.locator('#swRig canvas').evaluate(canvas=>{
     const {width:w,height:h}=canvas
     const px=canvas.getContext('2d').getImageData(0,0,w,h).data
     let violet=0
     for(let i=0;i<px.length;i+=4)if(px[i+2]>115&&px[i+2]>px[i+1]*1.34&&px[i]>51)violet++
     return violet/(w*h)
    })
    assert(brood>.025,'Visible violet material in the Canvas scene')
    await p.locator('#swarmLab').screenshot({path:'swarm-brood-canvas.png'})
   }
   await key('f');await p.waitForSelector('#swFeel[aria-pressed=false]')
   assert(!await drawn());assert.equal(await p.locator('#swLayers .layer').count(),0)
   await key('f');await p.waitForSelector('#swFeel[aria-pressed=true]')
   assert(await drawn())
   await key('g');await p.waitForFunction(()=>document.querySelector('#swPhase').textContent==='Git checkpoint')
   await fits()
   if(!reduced)await p.screenshot({path:'swarm-secret.png'})
   await click('#swAgent')
   await p.waitForSelector('#skillDialog[open]')
   assert.match(await text('#skillHeading'),/xQc/)
   for(const client of ['Codex','Claude','Grok']){
    await click('[data-client="'+client+'"]');await click('#skillCopy')
    const line=await p.evaluate(()=>window.copied)
    assert.equal(line,'xqc mode')
    assert.match(await text('#skillFolders'),/xqc-mode/)
    assert.equal(await text('#skillPath'),client==='Codex'?'.agents/skills/':client==='Grok'?'.grok/skills/':'.claude/skills/')
    const dl=p.waitForEvent('download')
    await click('#skillSave')
    const archive=await dl
    assert.equal(archive.suggestedFilename(),'EverFeel-Skill.zip')
    assert(fs.readFileSync(await archive.path()).equals(fs.readFileSync('../EverFeel-Skill.zip')))
    if(client==='Claude'&&!reduced){
     await p.screenshot({path:'swarm-phrase.png'})
     await click('#skillChat summary')
     await p.waitForFunction(()=>document.querySelector('#skillFilename').textContent==='EverFeel-Claude.zip')
     assert.equal(await text('#skillPrompt'),'xqc mode')
    }
   }
   await key('Escape');await p.waitForSelector('#skillDialog',{state:'detached'})
   assert.equal(await p.locator('#swarmLab[open]').count(),1)
   assert.equal(await p.textContent('#swPhase'),'Git checkpoint')
   pass('xQc prompt for Codex, Claude and Grok Bot, closed back into the same stage')
   for(const [width,height] of [[850,390],[680,720],[390,844],[320,568]]){
    await p.setViewportSize({width,height});await fits()
    if(width===390&&reduced){
     await click('button[data-phase="1"]');await p.waitForSelector('button[data-phase="1"][aria-pressed=true]')
     await p.screenshot({path:'swarm-brood-mobile.png'})
     await click('button[data-phase="2"]');await phase(2)
     await p.screenshot({path:'swarm-mobile.png'})
    }
   }
   await p.setViewportSize({width:1280,height:820})
   const download=p.waitForEvent('download')
   await click('#swSave')
   assert.deepEqual(JSON.parse(fs.readFileSync(await (await download).path(),'utf8')),swarmPreset())
   await key('Escape')
   assert.equal(await p.locator('#swarmLab').count(),0)
   assert(!((await logoText()).includes('xQc')))
   assert.deepEqual(await draft(),initial)
   pass((reduced?'Reduced motion, Canvas and manual steps':'WebGL, timed run, muted playback and replay')+' / bypass, checkpoint, responsive UI, preset parity and draft protection')
   if(!reduced){
    await code();await click('#swEdit')
    await p.waitForSelector('#accept');assert.deepEqual(await draft(),initial)
    await click('#accept');assert.deepEqual((await draft()).seq,swarmPreset())
    await click('#undo');assert.deepEqual((await draft()).seq,initial.seq)
    pass('Explicit edit, unsaved switch confirmation and undo')
   }
   await click('#demos');await p.waitForSelector('#display canvas')
   await click('#feel');await click('#loop')
   if(reduced)await p.setViewportSize({width:360,height:780})
   await brand.click({clickCount:2,delay:30})
   await p.waitForTimeout(720)
   await threeTaps()
   await p.waitForSelector('#swFeel[aria-pressed=false]')
   assert(!await drawn())
   await click('#swFeel');await p.waitForSelector('#swFeel[aria-pressed=true]')
   await click('#swExit')
   assert.equal(await p.getAttribute('#feel','aria-checked'),'false')
   await p.waitForSelector('#display[data-running=true]')
   if(reduced)await p.setViewportSize({width:1280,height:820})
   await code();await key('Escape')
   await click('#loop')
   await click('#library');await p.fill('#query','/xqc');await key('Enter');await p.waitForSelector('#swarmLab')
   await key('Escape');assert.equal(await p.inputValue('#query'),'')
   await p.close()
   pass('Three '+(reduced?'touch taps':'clicks')+' in both views, timeout, inherited bypass, loop recovery and search command')
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.traffic,[])
  fs.writeFileSync('swarm-checks.json',JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
