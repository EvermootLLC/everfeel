// Exercise links, parameter bindings and the two catalog boundaries in the offline player.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
process.chdir(__dirname)
const file=path.resolve('../EverFeel.html')
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),samples:[],errors:[]}
const groups=[
 [23,'Firearms',[[414,414,414],[712,712,712],[419,419,419]]],
 [24,'Vehicles',[[3650,4820,3650],[6750,7267,7350],[2213,2213,2500]]],
 [25,'Casino',[[1145,1322,1650],[440,932,932],[815,2080,2080]]]
]
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1220,height:814}})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,190))})
  await p.addInitScript(()=>{
   window.now=1000
   performance.now=()=>window.now
   window.requestAnimationFrame=fn=>{window.draw=fn;return 1}
  })
  const visit=async n=>{
   await p.goto(pathToFileURL(file).href+'#station-'+n)
   await p.waitForSelector('#display[data-station="'+n+'"]')
   assert.equal(await p.textContent('.total'),'/ 25')
   assert.equal(await p.textContent('#demos b'),'25')
  }
  for(const [n,name,instants] of groups){
   await visit(n)
   assert.equal(await p.textContent('h2'),name)
   for(const [j,times] of instants.entries()){
    const data=await p.evaluate(({j,times})=>{
     const $=s=>document.querySelector(s)
     $('#examples').children[j].click()
     const sliders=[...document.querySelectorAll('#parameters input')]
     const c=document.createElement('canvas');c.width=240;c.height=150
     const ctx=c.getContext('2d',{willReadFrequently:true})
     const sample=(slider,value,t)=>{
      slider.value=value;slider.dispatchEvent(new Event('input'))
      window.now=8000
      $('#trigger').click()
      window.now+=t;draw(now)
      ctx.drawImage($('#display canvas'),0,0,c.width,c.height)
      return ctx.getImageData(0,0,c.width,c.height).data
     }
     const changes=sliders.map((slider,i)=>{
      const value=slider.value
      const a=sample(slider,slider.min,times[i]),b=sample(slider,slider.max,times[i])
      let diff=0
      for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>24)diff++
      slider.value=value;slider.dispatchEvent(new Event('input'))
      return [slider.getAttribute('aria-label'),diff]
     })
     sample(sliders[0],sliders[0].value,times[2])
     return {action:$('#trigger span').textContent,changes}
    },{j,times})
    console.log(data.action,JSON.stringify(data.changes))
    report.samples.push(data)
    assert.equal(data.changes.length,3)
    assert(data.changes.every(([,pixels])=>pixels>0),data.action+' control produced no response')
    if(j===0)await p.screenshot({path:'station-'+n+'.png'})
   }
  }
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('h2'),'Impact')
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.textContent('h2'),'Casino')
  await p.locator('#library').click()
  assert.equal(await p.getAttribute('#display','data-feedback'),'1')
  await p.locator('#previousStation').click()
  assert.equal(await p.getAttribute('#display','data-feedback'),'205')
  await p.locator('#demos').click()
  assert.equal(await p.textContent('h2'),'Casino')
  assert.deepEqual(report.errors,[])
  report.passed=true
  console.log('PASS 27 controls, three direct links and station / feedback wraparound')
 }finally{
  fs.writeFileSync('action-stations-checks.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
 }
})()
