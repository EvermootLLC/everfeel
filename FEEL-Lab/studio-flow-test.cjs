const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const file=path.resolve('../EverFeel.html')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const report={sha256:hash(fs.readFileSync(file)),errors:[],traffic:[],steps:[]}
function pass(step){report.steps.push(step);console.log('PASS',step)}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:820},offline:true})
  p.setDefaultNavigationTimeout(180000)
  const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k)
  const text=s=>p.locator(s).innerText()
  const active=n=>p.waitForFunction(n=>document.querySelector('#stage')?.dataset.active===String(n),n)
  const resize=width=>p.setViewportSize({width,height:812})
  const draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('everfeel.1.draft')))
  const header=async view=>{
   assert.equal(await text('.views [aria-current=page]'),view)
   assert.deepEqual(await p.locator('.views>*').allInnerTexts(),['Stations','Studio'])
   const clipped=await p.evaluate(()=>[...document.querySelectorAll('header>*,.views>*,.stagebar>button')].filter(el=>{
    const r=el.getBoundingClientRect()
    return r.width>0&&(r.left<0||r.right>innerWidth+.1)
   }).map(el=>el.id||el.className))
   assert.deepEqual(clipped,[],view+' header at '+p.viewportSize().width)
  }
  const startFrame=async button=>{
   await p.evaluate(()=>{
    window.firstSample=null
    const clock=document.querySelector('#now')
    const watch=new MutationObserver(()=>{
     if(document.querySelector('#play.playing')){
      window.firstSample=clock.innerText
      watch.disconnect()
     }
    })
    watch.observe(clock,{childList:true})
   })
   await click(button)
   await p.waitForFunction(()=>window.firstSample!==null)
   assert.equal(await p.evaluate(()=>window.firstSample),'00:00.00')
  }
  const reset=async()=>{
   const dirty=(await draft())?.dirty
   await click('#presets');await click('#new')
   if(dirty)await click('#accept')
   await active(0)
  }
  p.on('pageerror',e=>report.errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
  await p.goto(pathToFileURL(file).href+'#studio');await active(5)
  await header('Studio');await click('#demos')
  await p.waitForSelector('nav button')
  await click('nav button:nth-child(7)')
  assert.equal(await text('h2'),'Character Motion')
  await click('#library');await click('.returnStudio');await active(5)
  await startFrame('#play')
  await click('#back');await click('#demos')
  await p.waitForSelector('nav button')
  assert.equal(await text('h2'),'Character Motion')
  for(const w of [1280,781,541,441,390,360,320]){await resize(w);await header('Stations')}
  await p.screenshot({path:'studio-stations-phone.png'})
  await click('.returnStudio');await p.waitForSelector('#play')
  for(const w of [320,360,390,481,541,781,1024,1280]){await resize(w);await header('Studio')}
  pass('Stations round trip, first frame at zero and visible navigation at compact widths')
  await reset()
  await click('#expand');await key('/')
  assert(await p.locator('body:not(.expanded) #bank:not([inert]) #filter:focus').isVisible())
  await p.fill('#filter','Text reveal')
  for(let i=0;i<3;i++)await p.keyboard.down('Enter')
  await p.keyboard.up('Enter')
  assert.equal((await draft()).seq.clips.length,1)
  assert(await p.locator('.selected .clip:focus').isVisible())
  assert.match(await text('#added'),/Text reveal/)
  await key('Space')
  await p.waitForFunction(()=>document.querySelector('.textSample')?.textContent.length>0)
  await click('#back')
  await key('End')
  await click('#add');await p.fill('#filter','Text reveal');await click('[data-id="147"]')
  const inserted=await draft()
  assert.equal(inserted.seq.clips[1].start,3000)
  await click('#solo')
  await p.waitForFunction(()=>document.querySelector('.textSample')?.textContent.length>0)
  assert.equal(await text('#now'),'00:03.00')
  await p.waitForSelector('#solo[aria-pressed=false]')
  assert.deepEqual(await draft(),inserted)
  await startFrame('#playAll')
  await p.waitForFunction(()=>document.querySelector('.textSample')?.textContent.length>0)
  await click('#back')
  pass('Expanded search, held Enter, Space, live text, isolated clip, stable playhead and Play all')
  await reset()
  await resize(390);await click('#expand');await click('#play')
  assert(await p.locator('body.libraryOpen:not(.expanded) #filter:focus').isVisible())
  await resize(900);await p.waitForSelector('#veil',{state:'hidden'})
  await resize(390);await click('#expand');await click('#openBank')
  await p.fill('#filter','Text reveal');await key('Enter')
  assert(await p.locator('body:not(.libraryOpen) .clip:focus').isVisible())
  await p.screenshot({path:'studio-insert-phone.png'})
  const clip=await p.locator('.clip').boundingBox()
  const x=clip.x+clip.width/2,y=clip.y+clip.height/2
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+2,y);await p.mouse.up()
  await p.waitForSelector('body.inspector')
  assert.equal(await p.inputValue('#start'),'0.00')
  await key('Escape')
  await p.mouse.move(x,y);await p.mouse.down();await key('Delete')
  await p.mouse.move(x+25,y);await p.mouse.up()
  assert.equal((await draft()).seq.clips.length,0)
  pass('Expanded mobile add, empty Play, resizing, tap drift and deleting mid-drag')
  await resize(1280)
  const add=async id=>{await p.fill('#filter',String(id).padStart(3,'0'));await click('[data-id="'+id+'"]')}
  const frame=async(n,name)=>{
   await active(n)
   await p.waitForFunction(()=>!document.querySelector('#added').textContent)
   const {x,y,width,height}=await p.locator('#viewport').boundingBox()
   return hash(await p.screenshot({clip:{x,y:y+50,width,height:height-100},path:name+'.png'}))
  }
  await add(37);await add(37)
  const ruler=await p.locator('#ruler').boundingBox()
  await p.mouse.click(ruler.x+ruler.width*.25,ruler.y+9)
  const both=await frame(2,'studio-double-zoom')
  await click('#enable')
  assert.equal(await frame(1,'studio-single-zoom'),both,'two identical zoom tracks keep a finite projection')
  await reset();await add(1);await add(129)
  await p.mouse.click(ruler.x+ruler.width*.25,ruler.y+9)
  const gold=await frame(2,'studio-tint')
  await click('#enable')
  assert.notEqual(await frame(1,'studio-base'),gold,'visible model gets the color spring')
  pass('Rendered camera stack and visible model color change')
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.traffic,[])
  report.pass=true
 }finally{
  fs.writeFileSync('studio-flow-checks.json',JSON.stringify(report,null,2))
  await browser.close()
 }
})()
