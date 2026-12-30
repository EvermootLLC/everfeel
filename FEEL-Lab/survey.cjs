const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
const feedbacks=process.argv.includes('--feedbacks')
// One representative frame from each category, in catalog order.
const samples=[[2,.63],[7,.75],[28,.64],[39,.39],[41,.45],[44,.51],[54,.83],[63,.72],[65,.78],[67,.49],[71,.44],[73,.83],[75,.28],[81,.55],[119,.7],[127,.87],[130,.59],[137,.78],[150,.54],[164,.34],[169,.66],[193,.7]]
process.chdir(__dirname)
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:768}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,160))})
 p.setDefaultNavigationTimeout(180000)
 if(feedbacks)await p.addInitScript(()=>{
  let t=1000
  const raf=requestAnimationFrame.bind(window)
  performance.now=()=>t
  window.requestAnimationFrame=fn=>raf(()=>fn(t))
  window.seekFrame=ms=>new Promise(resolve=>{t+=ms;raf(()=>raf(resolve))})
 })
 await p.goto(pathToFileURL(path.resolve('../EverFeel.html')).href+'#demos')
 await p.waitForTimeout(530)
 const shots=[]
 if(feedbacks){
  await p.locator('#library').click()
  const categories=new Set()
  for(const [id,progress] of samples){
   await p.evaluate(async([id,progress])=>{
    const $=s=>document.querySelector(s)
    const item=$('#entries button[data-key="'+(id-1+document.querySelectorAll('nav button').length)+'"]')
    if(item.parentElement.hidden)item.parentElement.previousElementSibling.click()
    item.click()
    $('#trigger').click()
    await seekFrame(0)
    await seekFrame(progress*Number($('#parameters label:nth-child(2) input').value))
   },[id,progress])
   assert.equal(await p.locator('#display').getAttribute('data-feedback'),String(id))
   categories.add(await p.locator('#kind').textContent())
   shots.push((await p.locator('#stage').screenshot()).toString('base64'))
  }
  assert.equal(categories.size,22)
 }else{
  await p.screenshot({path:'desktop.png'})
  const count=await p.locator('nav button').count()
  for(let j=0;j<count;j++){
   await p.locator('nav button').nth(j).click()
   await p.waitForTimeout(140)
   if(j===9||j>=13||j===8){await p.locator('#trigger').click();await p.waitForTimeout(455)}
   shots.push((await p.locator('#stage').screenshot()).toString('base64'))
  }
 }
 const sheet=await p.evaluate(async ({arr,feedbacks})=>{
   const el=document.createElement('canvas'),c=el.getContext('2d')
   const {width,height}=document.querySelector('#stage').getBoundingClientRect()
   const w=500,h=Math.round(w*height/width)
   const cols=4,rows=Math.ceil((arr.length+2)/cols)
   el.width=w*cols;el.height=h*rows
   c.fillStyle='#0a0b0d';c.fillRect(0,0,el.width,el.height)
   c.textAlign='center';c.fillStyle='#e7bd73';c.font='36px Georgia'
   const x=w,y=h*.5
   c.fillText('EverFeel',x,y)
   c.font='14px Segoe UI';c.fillStyle='#e1dcd1'
   c.fillText(feedbacks?'22 CATEGORIES    /    205 FEEDBACKS':arr.length+' STATIONS    /    205 FEEDBACKS',x,y+34)
   for(const [i,data] of arr.entries()){
     const im=new Image();im.src='data:image/png;base64,'+data;await im.decode()
     const n=i+2
     c.drawImage(im,n%cols*w+1,Math.floor(n/cols)*h+1,w-2,h-2)
   }
   return el.toDataURL('image/jpeg',.95)
 },{arr:shots,feedbacks})
 fs.writeFileSync(feedbacks?'feedbacks.jpg':'stations.jpg',Buffer.from(sheet.split(',')[1],'base64'))
 if(feedbacks)return
 await p.locator('nav button').first().click()
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(420)
 await p.screenshot({path:'mobile.png'})
 }finally{await browser.close()}
})()

