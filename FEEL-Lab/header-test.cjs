// Verify the shared controls in the offline views, including compact and expanded layouts.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
process.chdir(__dirname)
const file=pathToFileURL(path.resolve(process.argv[2]||'../EverFeel.html')).href
const widths=[1600,1440,1280,1111,1100,1024,1021,941,940,871,841,801,781,741,711,681,660,601,561,541,511,481,461,440,401,390,381,375,360,359,320]
const sizes=[...widths.map(w=>[w,844]),[1280,720],[920,600],[820,390],[667,375],[568,320],[320,568]]
function measure(){
 const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]}
 const controls=['#downloadSkill','#ai','.shortcuts','.sound','#feel']
 const items=controls.map(s=>rect(document.querySelector('header '+s)))
 const problems=[]
 const boxes=[...document.querySelectorAll('header > :not(.grow),.stagebar button')].filter(e=>e.offsetWidth)
 for(const e of boxes){
  const r=e.getBoundingClientRect(),owner=e.closest('header,#stage').getBoundingClientRect()
  if(r.left<0||r.left<owner.left||r.right>owner.right+.1||r.right>innerWidth+.1||r.bottom>owner.bottom)
   problems.push('clipped '+(e.id||e.className))
  if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button,header > *')!==e&&!e.matches('.views'))
   problems.push('covered '+(e.id||e.className))
 }
 if(items.some(([x,y,w,h],i)=>!w||!h||(i&&x<items[i-1][0]+items[i-1][2])))problems.push('missing or overlapping controls')
 return {items,problems}
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})
 const errors=[]
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:844}})
  p.setDefaultNavigationTimeout(120000)
  p.on('pageerror',e=>errors.push(e.message))
  const click=s=>p.locator(s).click()
  const first={}
  await p.goto(file+'#demos')
  for(const mode of ['stations','studio']){
   if(mode==='studio')await click('.returnStudio')
   await p.waitForSelector(mode==='studio'?'#viewport canvas':'#display canvas')
   for(const [width,height] of sizes){
    const size=width+'x'+height
    await p.setViewportSize({width,height})
    const {items,problems}=await p.evaluate(measure)
    if(problems.length)errors.push(mode+' '+size+' '+problems.join(', '))
    if(mode==='stations')first[size]=items
    else if(JSON.stringify(items)!==JSON.stringify(first[size]))errors.push(size+' '+JSON.stringify([first[size],items]))
    if([1440,1024,390,320].includes(width)&&height===844){
     await p.locator('header').screenshot({path:'header-'+mode+'-'+width+'.png'})
     if(mode==='studio')await p.screenshot({path:'layout-studio-'+width+'.png'})
    }
   }
   await p.setViewportSize({width:390,height:844})
   await click('header .shortcuts')
   await p.waitForSelector('dialog[open]')
   await p.keyboard.press('Escape')
   await click('header .sound')
   assert.equal(await p.getAttribute('.sound','aria-pressed'),'false')
   await p.keyboard.press('m')
   assert.equal(await p.getAttribute('.sound','aria-pressed'),'true')
   await click('#feel')
   assert.equal(await p.textContent('#feel strong'),'OFF')
   await click('#expand')
   await click('#feel')
   assert.equal(await p.textContent('#feel strong'),'ON')
   await p.keyboard.press('Escape')
   assert.deepEqual((await p.evaluate(measure)).items,first['390x844'])
   await click('header .browse')
   await p.waitForSelector(mode==='studio'?'body.libraryOpen':'body.opened')
   await p.keyboard.press('Escape')
   await p.setViewportSize({width:1440,height:844})
   console.log(mode,'expanded view, drawer, shortcuts, mute and EverFeel passed')
  }
  assert.deepEqual(errors,[])
  console.log('PASS exact button coordinates in both views at',sizes.length,'sizes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
