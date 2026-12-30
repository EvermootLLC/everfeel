const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),fs=require('node:fs'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
process.chdir(__dirname)
const file=path.resolve('../EverFeel.html')
const result={sha256:hash(fs.readFileSync(file)),runs:[],errors:[],requests:[],sizes:[]}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:800}})
 p.setDefaultTimeout(30000)
 p.setDefaultNavigationTimeout(120000)
 p.on('pageerror',e=>result.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
 p.on('request',r=>{if(!r.url().startsWith('file:'))result.requests.push(r.url())})
 // Advance only presentation time. Browser input and rendering still use native frames.
 await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window)
   window.fake=1000;window.starts=0;window.panValues=[]
   window.requestAnimationFrame=fn=>raf(()=>fn(fake))
   window.setTime=t=>new Promise(resolve=>{window.fake=t;raf(()=>raf(()=>resolve()))})
   performance.now=()=>fake
   for(const type of [OscillatorNode,AudioBufferSourceNode]){
    const original=type.prototype.start
    type.prototype.start=function(...args){window.starts++;return original.apply(this,args)}
   }
   const pan=AudioContext.prototype.createStereoPanner
   AudioContext.prototype.createStereoPanner=function(){const n=pan.call(this);queueMicrotask(()=>panValues.push(n.pan.value));return n}
 })
 const key=k=>p.keyboard.press(k),click=s=>p.locator(s).click(),at=t=>p.evaluate(t=>setTime(t),t)
 const events=async()=>Number(await p.getAttribute('#display','data-event')||0)
 const read=s=>p.locator(s).textContent()
 const take=async()=>p.screenshot({clip:{x:520,y:200,width:480,height:332}})
 const countGreen=png=>p.evaluate(async data=>{
   const image=new Image()
   image.src='data:image/png;base64,'+data
   await image.decode()
   const c=document.createElement('canvas')
   c.width=image.width;c.height=image.height
   const ctx=c.getContext('2d')
   ctx.drawImage(image,0,0)
   const rgba=ctx.getImageData(0,0,c.width,c.height).data
   let pixels=0
   for(let i=0;i<rgba.length;i+=4){
     const g=rgba[i+1]
     if(g>90&&g>rgba[i]*1.15&&g>rgba[i+2]*1.2)pixels++
   }
   return pixels
 },png.toString('base64'))
 await p.goto(pathToFileURL(file).href+'#demos')
 await at(1000)
 assert.equal(await p.locator('canvas').count(),1)
 assert.equal(await p.locator('nav button').count(),25)
 const names=["Impact","Spring","Camera Impulse","Hit","Material","Destruction","Character Motion","UI","Lighting","Particles","Spatial Audio","Sequence Editor","Environment Reaction","Crowds","Dynamic Intensity","Chain Reactions","Procedural Motion","Audio Reactivity","Adaptive Interface","Combat Readability","Feedback Priority","Living World","Firearms","Vehicles","Casino"]
 assert.deepEqual(await p.locator('nav button').evaluateAll(rows=>rows.map(b=>b.childNodes[1].textContent)),names)
 for(const direction of [1,-1]){
   for(let i=1;i<=names.length;i++){
     await click(direction===1?'#nextStation':'#previousStation')
     const n=(direction*i+names.length)%names.length
     assert.equal(await read('h2'),names[n])
     assert.equal(await read('#number'),String(n+1).padStart(2,'0'))
     assert.equal(await read('nav [aria-current=true] .num'),await read('#number'))
   }
 }
 assert.equal(await events(),0)
 console.log('PASS both station arrows, all names and wraparound')
 const samples=[540,275,295,500,500,470,1245,605,580,490,850,680,675,750,675,834,511,771,666,542,734,925,422,642,1723]
 assert.equal(names.length,samples.length)
 for(let i=0;i<names.length;i++){
   await p.locator('nav button').nth(i).click()
   const name=await read('h2')
   assert.equal(Number(await p.getAttribute('#display','data-station')),i+1)
   assert.equal(await p.locator('#parameters label').count(),3)
   const pair=[]
   for(const feel of [false,true]){
    await key('f')
    assert.equal(await p.getAttribute('#feel','aria-checked'),String(feel))
    const start=10000*(1+2*i+Number(feel))
    await at(start)
    const before=await events()
    await p.evaluate(()=>{window.starts=0;window.panValues=[]})
    await key('Space')
    assert.equal(await events(),before+1,name)
    for(let t=0;t<samples[i];t+=245)await at(start+t)
    await at(start+samples[i])
    assert.equal(await p.getAttribute('#display','data-running'),'true')
    const sample=await take(),pixels=hash(sample),greenPixels=await countGreen(sample)
    assert.equal(greenPixels,0,name+' unexpected green accent')
    if(!i)await p.screenshot({path:feel?'on.png':'off.png'})
    for(let t=samples[i]+200;t<3750;t+=241)await at(start+t)
    await at(start+4000)
    const voices=await p.evaluate(()=>starts)
    assert.equal(voices>0,feel,name+' voices '+voices)
    if(i===10&&feel){
      const pan=await p.evaluate(()=>panValues)
      assert(Math.min(...pan)<-.6&&Math.max(...pan)>.6)
    }
    if(i===7)assert((await read('.slot')).endsWith(feel?'2':'1'))
    assert.equal(await p.getAttribute('#display','data-running'),'false')
    pair.push({feel,pixels,greenPixels,voices,actions:(await events())-before})
   }
   assert.notEqual(pair[0].pixels,pair[1].pixels,name)
   result.runs.push({name,pair})
   console.log('PASS',name)
 }
 const endOfRun=20000*(names.length+2)
 await key('ArrowRight')
 assert.equal(await read('#number'),'01')
 await p.keyboard.down('Space');await p.keyboard.down('Space');await p.keyboard.down('Space')
 assert.equal(await events(),names.length*2+1)
 await at(endOfRun);await p.keyboard.up('Space');assert.equal(await events(),names.length*2+1)
 await key('Space');assert.equal(await events(),names.length*2+2)
 await p.locator('#parameters input').first().focus()
 await key('ArrowRight');assert.equal(await read('#number'),'01')
 await key('End');assert.equal(await read('label:first-child output'),'100%')
 await click('#reset');assert.equal(await read('label:first-child output'),'75%')
 await click('#loop');const base=await events();await at(endOfRun+3000)
 assert.equal(await events(),base+1)
 await click('#loop')
 await click('#expand');await click('#feel');await key('Escape')
 assert.equal(await p.getAttribute('#feel','aria-checked'),'false')
 await click('#keys');await click('#motion');await key('Escape')
 assert.equal(await p.getAttribute('#motion','aria-checked'),'true')
 await click('#audio');assert.equal(await p.getAttribute('#audio','aria-pressed'),'false')
 await at(endOfRun+6000)
 const a=hash(await take())
 await p.mouse.move(770,310);await p.mouse.down();await p.mouse.move(930,420,{steps:4});await p.mouse.up()
 await p.mouse.wheel(0,80);await at(endOfRun+6100)
 assert.notEqual(hash(await take()),a)
 await key('r');await at(endOfRun+6200);assert.equal(hash(await take()),a)
 await p.locator('nav button').nth(11).click()
 await click('.track button:first-of-type');assert.equal(await p.getAttribute('.track button:first-of-type','aria-pressed'),'false')
 await p.locator('#parameters input').first().focus();await key('End');assert.equal(await read('label:first-child output'),'1800 ms')
 await p.locator('nav button').nth(13).click()
 await p.locator('#parameters input').first().focus();await key('End')
 await key('Space');await at(endOfRun+6600)
 assert((await read('.badge')).includes('2500 agents'))
 for(const [width,height] of [[1440,900],[1024,768],[820,700],[390,844],[320,568],[820,390],[1280,800]]){
   await p.setViewportSize({width,height});await at(endOfRun+7000)
   const state=await p.evaluate(()=>{
     const c=document.querySelector('canvas'),b=c.getBoundingClientRect()
     return {ratio:Math.abs(c.width/c.height-b.width/b.height),overflow:document.body.scrollWidth-innerWidth,controls:document.querySelector('#controls').getBoundingClientRect().bottom}
   })
   result.sizes.push({width,height,state})
   assert(state.ratio<.01&&state.overflow===0&&state.controls<=height+1,JSON.stringify(state))
   if(width===390){
     await click('#nextStation');assert.equal(await read('h2'),'Dynamic Intensity')
     await click('#previousStation');assert.equal(await read('h2'),'Crowds')
     await click('#menu');await p.locator('nav button').nth(4).click()
     await p.selectOption('#parameters select','3')
     await click('#trigger');await at(endOfRun+7430)
     assert.equal(await read('h2'),'Material')
   }
 }
 await p.evaluate(()=>{dispatchEvent(new PageTransitionEvent('pagehide'));dispatchEvent(new PageTransitionEvent('pageshow'))})
 await at(endOfRun+7000)
 assert.equal(await p.locator('canvas').count(),1);assert.equal(await events(),0)
 await key('Space');assert.equal(await events(),1)
 await p.reload();await at(1000);assert.equal(await events(),0)
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.requests,[])
 result.pass=true;console.log('PASS offline, keyboard, orbit, controls, auto-loop, mobile, remount, reload')
 }finally{
  fs.writeFileSync('checks.json',JSON.stringify(result,null,2))
  await browser.close()
 }
})()

