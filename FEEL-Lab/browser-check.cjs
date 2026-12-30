const {chromium}=require('playwright'),assert=require('assert/strict'),path=require('path'),url=require('url')
process.chdir(__dirname)
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1366,height:840},offline:true})
 p.setDefaultTimeout(90000)
 p.setDefaultNavigationTimeout(180000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
 const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k),id=()=>p.locator('#display').getAttribute('data-feedback')
 const snap=async name=>{await p.waitForTimeout(300);await p.screenshot({path:name+'.png'})}
 const select=async n=>{
  const item='#entries button[data-key="'+(await p.locator('nav button').count()+n-1)+'"]'
  if(!await p.locator(item).isVisible())await click('[data-group="'+require('./catalog.json')[n-1].split('/')[0]+'"]')
  await click(item);assert.equal(await id(),String(n))
 }
 await p.goto(url.pathToFileURL(path.resolve('../EverFeel.html')).href+'#demos')
 await click('#library')
 assert.equal(await id(),'1')
 await require('./categories-test.cjs')(p,'#entries','#query','[data-key]')
 await snap('library')
 assert.equal(await id(),'1')
 const prev='#previousStation',next='#nextStation'
 const step=async (arrow,n)=>{await click(arrow);assert.equal(await id(),String(n))}
 assert.equal(await p.getAttribute(prev,'aria-label'),'Previous feedback')
 assert.equal(await p.getAttribute(next,'aria-label'),'Next feedback')
 await step(prev,205);await step(next,1)
 await p.evaluate(paths=>{
   const $=selector=>document.querySelector(selector)
   const right=$('#nextStation').getBoundingClientRect().left
   for(const dir of [1,-1]){
    const button=$(dir>0?'#nextStation':'#previousStation')
    for(let i=1;i<=paths.length;i++){
      button.click()
      const index=(dir*i+paths.length)%paths.length
      const current=$('#entries [aria-current=true]')
      if(!current?.getClientRects().length||current.parentElement.hidden||
         current.querySelector('span').textContent!==$('#number').textContent||
         $('#display').dataset.feedback!==String(index+1)||
         $('#number').textContent!==String(index+1).padStart(3,'0')||
         $('.total').textContent!=='/ '+paths.length||
         $('#kind').textContent+'/'+$('h2').textContent!==paths[index]||
         $('#nextStation').getBoundingClientRect().left!==right)throw Error('Arrow navigation at '+paths[index])
    }
   }
 },require('./catalog.json'))
 assert.equal(await p.getAttribute('#display','data-event'),null)
 console.log('PASS 205 feedbacks in both directions, counters, selection, fixed arrow positions and wraparound')
 await key('ArrowRight')
 assert.equal(await id(),'2')
 assert(await p.locator('#entries [aria-current=true]').isVisible())
 await click('[data-group="Animation"]')
 await key('/')
 await p.keyboard.type('bloom')
 assert.equal(await p.locator('#entries [data-key]:visible').count(),3)
 await step(prev,82);await step(next,80)
 await p.focus('#query')
 await key('Enter');assert.equal(await id(),'80')
 await key('ArrowRight');assert.equal(await id(),'81')
 await click('#trigger');await p.waitForTimeout(850);await snap('bloom')
 await p.fill('#query','')
 await p.selectOption('#category','Post effects')
 assert.equal(await p.locator('#entries [data-key]:visible').count(),32)
 await step(prev,80);await step(prev,111);await step(next,80)
 await p.fill('#query','not-a-match')
 assert(await p.isDisabled(prev)&&await p.isDisabled(next))
 await p.fill('#query','wide bloom')
 await step(next,81)
 assert(await p.isDisabled(prev)&&await p.isDisabled(next))
 await p.fill('#query','')
 await p.selectOption('#category','')
 await step(prev,80)
 await snap('feedback-arrows')
 await select(14);await click('#trigger');await snap('audio')
 await select(185);await click('#trigger');await p.waitForTimeout(750);await click('.behind')
 assert.match(await p.textContent('.behind'),/Base hit/)
 await select(205);await click('#trigger')
 await p.waitForFunction(()=>document.querySelector('video').currentTime>.05)
 await snap('clip')
 await p.setViewportSize({width:390,height:844})
 await step(next,1);await step(prev,205)
 await snap('feedback-arrows-mobile')
 await click('#expand');await step(next,1)
 await p.setViewportSize({width:320,height:568})
 await step(prev,205);await step(next,1)
 await click('#expand');await step(prev,205)
 await p.setViewportSize({width:390,height:844})
 await click('#menu');await select(24);await click('#trigger');await snap('phone')
 await click('#menu');await p.fill('#query','spring');await snap('search')
 await key('Escape');await click('#menu');await click('#demos')
 await p.locator('nav button').first().click()
 assert.equal(await p.getAttribute(prev,'aria-label'),'Previous station')
 assert.equal(await p.getAttribute(next,'aria-label'),'Next station')
 await step(prev,'');assert.equal(await p.textContent('#number'),'25')
 await step(next,'');assert.equal(await p.textContent('#number'),'01')
 assert.equal(await id(),'');assert.deepEqual(errors,[])
 console.log('PASS browser filters, search, hit testing, media, mobile and return')
 }finally{await browser.close()}
})()


