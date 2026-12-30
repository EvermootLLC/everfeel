const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const advanced=process.argv.includes('--advanced')
const software=process.argv.includes('--canvas'),prefix=(software?'canvas-':'')+(advanced?'advanced-':'')
const renderer=software?'canvas':'webgl2'
const file=path.resolve('../EverFeel.html')
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),examples:[],errors:[],traffic:[]}
// Reference instants for the three actions at each station, in milliseconds.
const times=[[540,751,553],[295,235,561],[295,417,796],[500,524,583],[500,512,758],[470,616,723],[1245,642,813],[605,628,553],[580,634,717],[490,681,875],[850,1128,723],[680,927,1021],[675,715,847],[750,742,834],
 [675,670,689],[834,906,736],[511,526,597],[771,753,811],[666,824,763],[542,617,644],[734,734,734],[925,909,766],[422,723,429],[3650,7267,2140],[1723,932,2169]]
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:software?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1160,height:800}})
  p.setDefaultNavigationTimeout(180000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,350))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
  await p.addInitScript(()=>{
   window.now=1000;performance.now=()=>now
   window.requestAnimationFrame=fn=>{window.draw=fn;return 1}
   window.voices=0
   for(const type of [OscillatorNode,AudioBufferSourceNode]){
    const start=type.prototype.start
    type.prototype.start=function(...args){voices++;return start.apply(this,args)}
   }
  })
  await p.goto(pathToFileURL(file).href+'#demos')
  assert.equal(await p.getAttribute('#display','data-renderer'),renderer)
  report.renderer=renderer
  const snap=name=>p.screenshot({path:prefix+'examples-'+name+'.png'})
  const key=k=>p.keyboard.press(k)
  const click=s=>p.locator(s).click()
  await p.evaluate(()=>draw(now));await snap('desktop')
  assert.equal(await p.locator('nav button').count(),times.length)
  for(const [i,samples] of times.entries()){
   if(advanced&&i<14)continue
   const {runs,images}=await p.evaluate(({i,samples})=>{
    const $=selector=>document.querySelector(selector),d=$('#display'),runs=[],images=[]
    const sheet=document.createElement('canvas');sheet.width=960;sheet.height=242
    const ctx=sheet.getContext('2d',{willReadFrequently:true})
    const frame=ms=>{window.now=ms;draw(ms)}
    const canvas=$('#display canvas'),gl=d.dataset.renderer==='webgl2'?canvas.getContext('webgl2'):null
    if(!gl&&!canvas.getContext('2d'))throw Error('No drawing surface')
    const sample=j=>{
     const size=Math.min(canvas.height,canvas.width*.77)
     ctx.drawImage(canvas,(canvas.width-size*1.3)/2,(canvas.height-size)/2,size*1.3,size,320*j,0,320,220)
     const bytes=ctx.getImageData(320*j,0,320,220).data
     let hash=0
     for(const n of bytes)hash=(hash*31+n)|0
     return hash
    }
    document.querySelectorAll('nav button')[i].click()
    samples.forEach((sampleTime,j)=>{
     const buttons=[...document.querySelectorAll('#examples button')]
     buttons[j].click()
     const row={station:$('h2').textContent,action:$('#trigger span').textContent,number:+d.dataset.example,ms:sampleTime}
     if(buttons[j].getAttribute('aria-pressed')!=='true'||+d.dataset.station!==i+1||row.number!==j+1||document.querySelectorAll('#parameters label').length!==3)throw Error('Selection '+i+' '+j)
     const before=Number(d.dataset.event||0)
     for(const mode of ['off','on']){
      $('#feel').click()
      const start=now+5000
      frame(start)
      window.voices=0;$('#trigger').click()
      for(let k=0;k<sampleTime;k+=210)frame(start+k)
      frame(start+sampleTime)
      row[mode]={hash:sample(j),running:d.dataset.running,voices}
      for(let k=sampleTime+210;k<=1650;k+=210)frame(start+k)
      row[mode].voices=voices
      frame(start+(i===23?(j===1?9500:j===0?7200:6000):4200))
      if(gl?.getError()||d.dataset.running!=='false')throw Error('Render or recovery '+row.action)
     }
     row.events=Number(d.dataset.event)-before
     ctx.fillStyle='#0d0e11';ctx.fillRect(320*j,220,320,22)
     ctx.fillStyle='#e7bd73';ctx.font='13px Segoe UI'
     ctx.fillText((i+1)+'.'+(j+1)+'   '+row.action,320*j+12,236)
     runs.push(row)
    })
    images.push(sheet.toDataURL('image/png'))
    return {runs,images}
   },{i,samples})
   assert.deepEqual(report.errors,[],runs[0].station+' raised a browser error')
   report.examples.push(...runs)
   fs.writeFileSync(prefix+'examples-row-'+(i+1)+'.png',Buffer.from(images[0].split(',')[1],'base64'))
   console.log('Sampled',i+1,runs.map(x=>x.action).join(' / '))
  }
  for(const item of report.examples){
   const {action,events,on,off}=item
   assert.equal(events,2,action)
   assert.equal(off.voices,0,action)
   assert(on.voices>0,action)
   assert.equal(on.running,'true',action)
   assert.equal(off.running,'true',action)
   assert.notEqual(on.hash,off.hash,action)
  }
  const expected=(advanced?times.length-14:times.length)*3
  assert.equal(report.examples.length,expected)
  assert.equal(new Set(report.examples.map(r=>r.on.hash)).size,expected)
  console.log('PASS',expected,'distinct frames, action count, audio, visual response and recovery')
  await key('1');await key('ArrowRight');await key('2')
  assert.equal(await p.getAttribute('#display','data-example'),'2')
  await p.evaluate(()=>draw(now))
  await click('#library')
  assert.equal(await p.locator('#examples').isVisible(),false)
  await click('#demos')
  assert.equal(await p.getAttribute('#display','data-example'),'2')
  await p.locator('#parameters input').first().focus();await key('Home')
  await click('#examples button:nth-child(3)')
  assert.equal(await p.inputValue('#parameters input:first-of-type >> nth=0'),'75')
  await click('#examples button:nth-child(2)')
  assert.equal(await p.inputValue('#parameters input:first-of-type >> nth=0'),'0')
  await click('#reset')
  assert.equal(await p.getAttribute('#display','data-example'),'2')
  assert.equal(await p.inputValue('#parameters input:first-of-type >> nth=0'),'75')
  await click('#expand');await key('3')
  assert.equal(await p.getAttribute('#display','data-example'),'3')
  await key('Escape')
  for(const [width,height] of [[1280,800],[820,700],[390,844],[320,568],[820,390]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(160)
   await p.evaluate(()=>draw(now))
   await snap(String(width)+'x'+height)
   const layout=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const b=rect('#examples'),s=rect('#stage'),c=rect('#controls')
    const clear=['#trigger','#loop'].every(sel=>{const r=rect(sel);return r.bottom<=b.top||r.right<=b.left||r.left>=b.right})
    return {clear,center:Math.abs(b.left+b.width/2-s.left-s.width/2),gap:c.top-b.bottom,overflow:document.body.scrollWidth-innerWidth}
   })
   assert(layout.clear&&layout.center<1&&layout.gap>=0&&layout.overflow===0,JSON.stringify({width,height,layout}))
  }
  await key('1')
  await click('#loop')
  const before=Number(await p.getAttribute('#display','data-event'))
  await key('3')
  assert.equal(Number(await p.getAttribute('#display','data-event')),before+1)
  await click('#loop')
  await p.evaluate(()=>{now+=560;draw(now)})
  await key('2')
  assert.equal(await p.getAttribute('#display','data-running'),'false')
  await p.evaluate(()=>{now+=4200;draw(now)})
  assert.equal(Number(await p.getAttribute('#display','data-event')),before+1)
  await click('#keys');await click('#motion');await click('#close')
  const reduced=await p.evaluate(()=>{
   const $=s=>document.querySelector(s),state=$('#display')
   let count=0
   for(const b of document.querySelectorAll('nav button')){
    b.click()
    for(const option of document.querySelectorAll('#examples button')){
     option.click()
     const n=+state.dataset.event
     $('#trigger').click();now+=540;draw(now)
     if(+state.dataset.event!==n+1||state.dataset.running!=='true'||!$('#cue').textContent)throw Error('Reduced motion '+$('#trigger').textContent)
     now+=(+state.dataset.station===24&&+state.dataset.example===2?8800:6500);draw(now)
     if(state.dataset.running!=='false')throw Error('Did not settle '+$('#trigger').textContent)
     count++
    }
   }
   return count
  })
  assert.equal(reduced,times.length*3);report.reduced=reduced
  await p.close()
  const phone=await browser.newPage({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  phone.setDefaultNavigationTimeout(180000)
  phone.on('pageerror',e=>report.errors.push(e.message))
  phone.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,350))})
  phone.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
  await phone.goto(pathToFileURL(file).href+'#demos')
  const tap=s=>phone.locator(s).tap()
  if(advanced){
   await tap('#previousStation')
   assert.equal(await phone.getAttribute('#display','data-station'),String(times.length))
   await tap('#examples button:nth-child(3)')
   await tap('#trigger')
   await phone.waitForSelector('#display[data-running=true]')
   await phone.screenshot({path:prefix+'examples-last-phone.png'})
   await tap('#nextStation')
  }
  await tap('#nextStation')
  for(const n of [3,1,2]){
   await tap('#examples button:nth-child('+n+')')
   assert.equal(await phone.getAttribute('#display','data-example'),String(n))
   await tap('#trigger')
  }
  assert.equal(await phone.getAttribute('#display','data-event'),advanced?'4':'3')
  await tap('.returnStudio')
  await phone.waitForSelector('#play')
  await tap('#demos')
  await phone.waitForSelector('#display[data-station="2"][data-example="2"]')
  await phone.screenshot({path:prefix+'examples-touch.png'})
  report.touch=true
  console.log('PASS auto-loop switch, cancellation, '+reduced+' reduced motion plays and touch navigation through Studio')
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.traffic,[])
  report.pass=true;console.log('PASS pager, settings, reset, expansion, library isolation and five layouts')
 }finally{
  fs.writeFileSync(prefix+'examples-checks.json',JSON.stringify(report,null,2));await browser.close()
 }
})()
