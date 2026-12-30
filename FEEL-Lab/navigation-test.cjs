// Exercise the two real offline workspaces with and without browser storage.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const base=pathToFileURL(path.resolve('../EverFeel.html')).href
const canvas=process.argv.includes('--canvas')

async function check(browser,blocked){
 const page=await browser.newPage({offline:true,viewport:blocked?{width:390,height:844}:{width:1280,height:800},
  reducedMotion:blocked?'reduce':'no-preference'})
 const errors=[]
 page.setDefaultNavigationTimeout(120000)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(blocked=>{
  if(blocked){
   for(const name of ['sessionStorage','localStorage'])Object.defineProperty(window,name,{get(){throw Error('Storage disabled')}})
  }
  window.transitions=0
  window.voices=0
  for(const source of [OscillatorNode,AudioBufferSourceNode]){
   const start=source.prototype.start
   source.prototype.start=function(...args){++window.voices;return start.apply(this,args)}
  }
  const transition=document.startViewTransition?.bind(document)
  if(transition)document.startViewTransition=fn=>{
   window.transitions++
   const t=transition(fn)
   window.settled=t.finished
   return t
  }
 },blocked)
 const click=s=>page.locator(s).click(),key=s=>page.keyboard.press(s)
 async function state(lab,feel,sound){
  if(process.env.VERBOSE)console.log('Checking',lab?'Stations':'Studio',{feel,sound})
  await page.waitForSelector(lab?'#display canvas':'#viewport canvas')
  await page.evaluate(()=>window.settled)
  await page.waitForFunction(({lab,feel})=>lab?!!document.querySelector('#display[data-station]'):
   (feel?+document.querySelector('#stage')?.dataset.active>0:document.querySelector('#stage')?.dataset.active==='0'),{lab,feel})
  const sample=await page.evaluate(()=>{
   const q=s=>document.querySelector(s)
   return {same:window.original?.every(el=>el.isConnected),canvases:document.querySelectorAll('#display canvas,#viewport canvas').length,
    renderer:q('#display,#viewport').dataset.renderer,
    checked:q('#feel').ariaChecked,word:q('#feel strong').textContent,pressed:q('.aux.sound').ariaPressed,
    title:q('.aux.sound').title,view:q('.views [aria-current]').textContent}
  })
  assert.deepEqual(sample,{same:true,canvases:1,renderer:canvas?'canvas':'webgl2',checked:String(feel),word:feel?'ON':'OFF',pressed:String(sound),
   title:sound?'Mute sound (M)':'Enable sound (M)',view:lab?'Stations':'Studio'})
 }
 const remember=()=>page.evaluate(()=>{
   const q=s=>document.querySelector(s)
   window.original=[q('header'),q('#feel'),q('.aux.sound'),q('#display canvas,#viewport canvas')]
   window.settled=null
 })
 await page.goto(base+'#demos')
 await page.waitForSelector('#display canvas')
 await remember()
 await state(true,true,true)
 await click('#audio')
 await click('.returnStudio')
 await state(false,true,false)
 await click('#playAll')
 await page.waitForFunction(()=>document.querySelector('#now').textContent>'00:00.90')
 assert.equal(await page.evaluate(()=>window.voices),0)
 await click('#back')
 await key('f')
 await click('header #demos')
 await state(true,false,false)
 await key('m')
 await click('.returnStudio')
 await state(false,false,true)
 await click('#feel')
 await click('header #demos')
 await state(true,true,true)
 await click('#trigger')
 await page.waitForFunction(()=>window.voices>0)
 await key('f')
 await click('.returnStudio')
 await state(false,false,true)
 await click('#sound')
 await page.goBack()
 await state(true,false,false)
 await page.goForward()
 await state(false,false,false)
 await key('f')
 await click('#title')
 await page.fill('#entry','Navigation check')
 await key('Enter')
 await click('header #demos')
 await state(true,true,false)
 await key('ArrowRight')
 await key('2')
 const slider=page.locator('#parameters input').first()
 await slider.press('ArrowLeft')
 const setting=await slider.inputValue()
 await click('.returnStudio')
 await state(false,true,false)
 assert.equal(await page.textContent('#title span'),'Navigation check')
 await key('Control+z')
 assert.equal(await page.textContent('#title span'),'Impact burst')
 // Reverse the route before a running transition can finish.
 await page.evaluate(()=>new Promise(resolve=>{
  window.addEventListener('hashchange',()=>{
   window.addEventListener('hashchange',()=>resolve(),{once:true})
   location.hash='studio'
  },{once:true})
  location.hash='demos'
 }))
 await state(false,true,false)
 const animated=await page.evaluate(()=>window.transitions)
 if(blocked)assert.equal(animated,0)
 else assert(animated>0)
 await page.evaluate(()=>{document.startViewTransition=undefined})
 await click('header #demos')
 await state(true,true,false)
 assert.equal(await page.textContent('h2'),'Spring')
 assert.equal(await page.getAttribute('#display','data-example'),'2')
 assert.equal(await slider.inputValue(),setting)
 await click('.returnStudio')
 await state(false,true,false)
 if(!blocked){
  await key('f')
  await page.reload()
  await page.waitForSelector('#viewport canvas')
  await remember()
  await state(false,false,false)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',canvas?'Canvas':'WebGL',blocked?'blocked storage and reduced motion':'refresh and transitions',
  'all four combinations, mute, keyboard, history, draft, undo and same header/canvas')
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu-compositing',...(canvas?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
 try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
