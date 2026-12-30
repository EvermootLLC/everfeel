const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path'),url=require('url')
process.chdir(__dirname)
const software=process.argv.includes('--canvas'),prefix=software?'canvas-':''
const renderer=software?'canvas':'webgl2'
const file=path.resolve('../EverFeel.html'),catalog=require('./catalog.json')
const paths=catalog
assert.deepEqual(catalog,paths)
assert.equal(new Set(paths).size,205)
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],traffic:[],records:[]}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:software?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:972,height:630},offline:true})
  p.setDefaultNavigationTimeout(180000)
  p.on('pageerror',e=>report.errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,550))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.traffic.push(r.url())})
  await p.addInitScript(()=>{
    window.now=1000
    performance.now=()=>now
    window.requestAnimationFrame=f=>{window.draw=f;return 1}
    window.sources=0
    for(const type of [OscillatorNode,AudioBufferSourceNode]){
     const original=type.prototype.start
     type.prototype.start=function(...args){window.sources++;return original.apply(this,args)}
    }
  })
  await p.goto(url.pathToFileURL(file).href+'#demos')
  assert.equal(await p.getAttribute('#display','data-renderer'),renderer)
  report.renderer=renderer
  await p.keyboard.press('b')
  assert.equal(await p.locator('#entries [aria-expanded=false]').count(),22)
  await p.locator('#entries [data-group]').evaluateAll(headers=>headers.forEach(header=>header.click()))
  assert.equal(await p.locator('#entries [data-key]:visible').count(),205)
  await p.waitForTimeout(200)
  for(let start=1;start<=205;start+=10){
   const batch=await p.evaluate(start=>{
    const $=s=>document.querySelector(s),result=[]
    const c=document.createElement('canvas');c.width=96;c.height=72
    const ctx=c.getContext('2d',{willReadFrequently:true})
    function sample(){
     const isGreen=(r,g,b)=>g>90&&g>r*1.15&&g>b*1.2
     let hash=0,greenPixels=0
     for(const layer of document.querySelectorAll('#display canvas,#overlay canvas')){
      ctx.clearRect(0,0,96,72)
      ctx.drawImage(layer,0,0,96,72)
      const data=ctx.getImageData(0,0,96,72).data
      for(const b of data)hash=(hash*31+b)|0
      for(let j=0;j<data.length;j+=4)if(data[j+3]>100&&isGreen(data[j],data[j+1],data[j+2]))greenPixels++
     }
     for(const node of document.querySelectorAll('#overlay *')){
      const css=getComputedStyle(node)
      for(const color of [css.color,css.backgroundColor,css.borderTopColor]){
       const rgb=color.match(/\d+/g)
       if(rgb&&isGreen(...rgb.map(Number)))throw Error('Unexpected green overlay '+color)
      }
     }
     return {hash,greenPixels}
    }
    for(let i=start;i<start+10&&i<=205;i++){
     try{
      $('#entries button[data-key="'+(i-1+document.querySelectorAll('nav button').length)+'"]').click()
      const item={i,path:$('#kind').textContent+'/'+$('h2').textContent,fields:$('#parameters').children.length}
      const duration=Number($('#parameters label:nth-child(2) input').value)
      const count=+$('#display').dataset.event||0
      for(const mode of ['off','on']){
       $('#feel').click()
       const s=window.sources
       window.now+=10000
       $('#trigger').click()
       const t=now
       window.now=t+.17*duration;draw(now)
       window.now=t+.65*duration;draw(now)
       const value=$('#reading').textContent
       item[mode]={value,...sample(),voices:sources-s}
       window.now=t+duration+500;draw(now)
      }
      item.count=Number($('#display').dataset.event)-count
      const err=$('#display').dataset.renderer==='webgl2'&&$('#display canvas').getContext('webgl2').getError()
      if(err)item.err=err
      result.push(item)
     }catch(e){throw Error(i+' '+e.stack)}
    }
    return result
   },start)
   report.records.push(...batch)
   console.log('Exercised',report.records.length)
  }
  for(const {i,path,fields,count,on,off,err} of report.records){
    assert.equal(path,paths[i-1]);assert.equal(count,2,path);assert.equal(fields,3,path)
    assert.equal(off.greenPixels,0,path+' baseline')
    // Channel mixing and chromatic aberration separate the RGB components by design.
    if(i<83||i>87)assert.equal(on.greenPixels,0,path+' triggered')
    assert.match(off.value,/baseline/);assert.equal(off.voices,0);assert(!err,path+' '+err)
    assert(on.value&&!/baseline|Ready|undefined|NaN/.test(on.value),path+' '+on.value)
    if(i>=6&&i<=25)assert(on.voices>0,path)
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.traffic,[]);report.pass=true
  console.log('PASS 205 paired plays')
 }finally{
  fs.writeFileSync(prefix+'catalog-checks.json',JSON.stringify(report,null,2))
  await browser.close()
 }
})()

