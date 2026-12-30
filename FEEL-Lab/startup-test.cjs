const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const file=path.resolve('../EverFeel.html')
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],traffic:[],steps:[]}
function pass(step){report.steps.push(step);console.log('PASS',step)}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  async function open(mode,view){
   const p=await browser.newPage({offline:true,viewport:{width:660,height:802}})
   p.setDefaultNavigationTimeout(180000)
   p.on('pageerror',e=>report.errors.push(e.message))
   p.on('console',m=>{
    if(m.type()==='error'&&!m.text().includes('fixture issue'))report.errors.push(m.text().slice(0,200))
   })
   p.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
   await p.addInitScript(mode=>{
    const get=HTMLCanvasElement.prototype.getContext
    window.requests=[]
    HTMLCanvasElement.prototype.getContext=function(type,options){
     if(type==='webgl2'){
      window.requests.push(options?.powerPreference||'default')
      if(mode==='deny'||mode==='retry'&&options?.powerPreference==='high-performance')return null
     }
     return get.call(this,type,options)
    }
    if(mode==='exception')window.Option=function(){throw Error('fixture issue in category initialization')}
   },mode)
   await p.goto(pathToFileURL(file).href+'#'+view)
   return p
  }
  async function checkPaint(p,root){
   await p.waitForFunction(root=>{
    const el=document.querySelector(root)
    if(el?.dataset.renderer!=='canvas')return false
    const c=el.querySelector('canvas'),ctx=c.getContext('2d')
    const data=ctx.getImageData(0,0,c.width,c.height).data
    let gold=0
    for(let i=0;i<data.length;i+=16)if(data[i]>170&&data[i+1]>110&&data[i+2]<data[i]*.73)gold++
    return gold>25
   },root)
   assert.equal(await p.locator(root+' canvas').count(),1)
  }
  const fallback=await open('deny','demos')
  await checkPaint(fallback,'#display')
  assert.equal(await fallback.locator('h2').innerText(),'Impact')
  assert.equal(await fallback.locator('#parameters input').count(),3)
  assert.deepEqual(await fallback.evaluate(()=>window.requests),['high-performance','default'])
  await fallback.screenshot({path:'startup-compatibility.png'})
  await fallback.locator('#trigger').click()
  await fallback.waitForSelector('#display[data-running=true]')
  await fallback.locator('#examples button').last().click()
  await fallback.locator('#nextStation').click()
  assert.equal(await fallback.locator('h2').innerText(),'Spring')
  await fallback.locator('.returnStudio').click()
  await checkPaint(fallback,'#viewport')
  await fallback.locator('#playAll').click()
  await fallback.waitForSelector('#play.playing')
  await fallback.close()
  pass('Denied contexts at 660 x 802, rendered pixels, station controls and Studio playback')
  const retry=await open('retry','demos')
  assert.equal(await retry.locator('#display').getAttribute('data-renderer'),'webgl2')
  assert.deepEqual((await retry.evaluate(()=>window.requests)).slice(0,2),['high-performance','default'])
  await retry.close()
  pass('Default WebGL 2 context after high-performance request refused')
  for(const view of ['demos','studio']){
   const p=await open('normal',view),root=view==='studio'?'#viewport':'#display'
   await p.waitForSelector(root+'[data-renderer=webgl2] canvas')
   if(view==='demos')await p.locator('#examples button').nth(1).click()
   const prior=await p.locator(view==='studio'?'#now':'#trigger span').innerText()
   await p.locator(root+' canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
   await checkPaint(p,root)
   assert.equal(await p.locator(view==='studio'?'#now':'#trigger span').innerText(),prior)
   await p.locator(view==='studio'?'#playAll':'#trigger').click()
   await p.waitForSelector(view==='studio'?'#play.playing':'#display[data-running=true]')
   await p.close()
   pass(view+' live context loss, retained selection and first action')
  }
  const broken=await open('exception','demos')
  const text=await broken.locator('.preview-error').innerText()
  assert.match(text,/fixture issue in category initialization/)
  assert.doesNotMatch(text,/webgl|hardware acceleration/i)
  await broken.close()
  pass('Unrelated initialization error reports the actual cause')
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.traffic,[]);report.pass=true
 }finally{
  fs.writeFileSync('startup-checks.json',JSON.stringify(report,null,2))
  await browser.close()
 }
})()
