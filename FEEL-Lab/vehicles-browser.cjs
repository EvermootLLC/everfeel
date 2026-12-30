const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const canvas=process.argv.includes('--canvas'),baseline=process.argv.includes('--before')
const dir='../review/everfeel-boost/'+(baseline?'before':canvas?'canvas':'webgl')
const file='../EverFeel.html'
fs.mkdirSync(dir,{recursive:true})
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),renderer:canvas?'canvas':'webgl2',viewport:[1280,835],errors:[],cases:[]}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:canvas?['--disable-webgl']:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:835},reducedMotion:'no-preference'})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,260))})
  p.on('requestfailed',r=>report.errors.push(r.url().slice(0,120)))
  await p.addInitScript(()=>{
   window.now=1000;performance.now=()=>window.now
   window.requestAnimationFrame=fn=>{window.draw=fn;return 1}
  })
  await p.goto(pathToFileURL(path.resolve(file)).href+'#station-24')
  await p.waitForSelector('#display[data-station="24"]')
  assert.equal(await p.getAttribute('#display','data-renderer'),canvas?'canvas':'webgl2')
  const key=k=>p.keyboard.press(k)
  const toggle=async on=>{
   await key('f')
   assert.equal(await p.getAttribute('#feel','aria-checked'),String(on))
  }
  // Use the real trigger and a fixed app clock for repeatable contact frames.
  const sample=async (n,view,ms)=>{
   const picture=await p.evaluate(({ms,view})=>{
    window.now+=10000;draw(now)
    document.querySelector('#trigger').click()
    now+=ms;draw(now)
    const src=document.querySelector('#display canvas'),c=document.createElement('canvas')
    c.width=680;c.height=420
    const ctx=c.getContext('2d')
    const w=src.height*1.25,h=src.height*1.25*c.height/c.width
    ctx.drawImage(src,(src.width-w)/2,(src.height-h)*(view==='air'?0:.605),w,h,0,0,c.width,c.height)
    return c.toDataURL('image/png').split(',')[1]
   },{ms,view})
   fs.writeFileSync(dir+'/'+n+'-'+view+'.png',Buffer.from(picture,'base64'))
   report.cases.push({n,view,ms})
  }
  const orbit=async (dx,dy)=>{
   await key('r')
   await p.mouse.move(752,332);await p.mouse.down();await p.mouse.move(752+dx,332+dy,{steps:4});await p.mouse.up()
   await p.mouse.wheel(0,-160)
   await p.waitForTimeout(100)
  }
  for(const [n,at,rebound] of [[1,359,5946],[2,7270,7485],[3,2019,3344]]){
   await key(String(n))
   const count=async()=>Number(await p.getAttribute('#display','data-event'))
   const initial=await count()
   await p.keyboard.down('Space');await p.keyboard.down('Space');await p.keyboard.up('Space')
   assert.equal(await count(),initial+1)
   await key('Space')
   assert.equal(await count(),initial+2)
   await sample(n,'default',at)
   if(n===1){
    assert.equal(await p.getByText('Run bumps',{exact:true}).count(),0)
    for(const [label,ms] of [['shift',874],['second',1230],['third',2130],['fourth',2870],
      ['boost',3660],['brake',4820],['skid',5130],['stop',5700],['settled',6590]])await sample(n,label,ms)
   }
   if(n===3){
    await sample(n,'straight',1250)
    await sample(n,'entry',1500)
    await sample(n,'slide',2504)
    await sample(n,'exit',3304)
    await sample(n,'grip',3990)
    assert.equal(await p.getByText('Run bumps',{exact:true}).count(),0)
   }
   if(!baseline){
    if(n===2)for(const [index,ms] of [2980,3500,4020,4540].entries())await sample(n,'crest-'+(index+1),ms)
    await sample(n,'release',3295)
    await sample(n,'rebound',rebound)
    if(n===2){
     await sample(n,'start',340)
     await sample(n,'approach',5860)
     await sample(n,'takeoff',6240)
     await sample(n,'lip',6510)
     await sample(n,'air',6750)
     await p.screenshot({path:dir+'/2-air-full.png'})
     await sample(n,'spray',7410)
     await sample(n,'brake',8020)
     await sample(n,'stop',8900)
     await sample(n,'drive',1360)
     await sample(n,'climb',2840)
    }
    await toggle(false)
    if(n===1){
     await sample(n,'off-boost',3660)
     await sample(n,'off-skid',5130)
    }else await sample(n,'baseline-crest',2980)
    await sample(n,'neutral',at)
    await toggle(true)
    await key('m')
    assert.equal(await p.getAttribute('.aux.sound','aria-pressed'),'false')
    await p.evaluate(()=>document.querySelector('#motion').click())
    assert.equal(await p.getAttribute('#motion','aria-checked'),'true')
    await sample(n,'reduced',at)
    await p.evaluate(()=>document.querySelector('#motion').click())
    await key('m')
   }
   const side=[-49,61,-73][n-1]
   await orbit(side,-35)
   await sample(n,'profile',at)
   if(!baseline){
    await toggle(false)
    await sample(n,'off',at)
    await toggle(true)
    if(n===3)await orbit(5,-35)
    await sample(n,'profile-rebound',rebound)
    const setResponse=values=>p.evaluate(values=>{
     const sliders=Array.from(document.querySelectorAll('#parameters input')).slice(0,2)
     const old=sliders.map(s=>s.value)
     sliders.forEach((s,i)=>{s.value=values[i];s.dispatchEvent(new Event('input'))})
     return old
    },values)
    const previous=await setResponse([100,100])
    await orbit(n===3?-72:side,-35)
    await sample(n,'maximum',n===1?4820:at)
    await setResponse(previous)
    await orbit(side-147,12)
    await sample(n,'front',at)
    await orbit(side+405,6)
    await sample(n,'rear',at)
    await key('r')
    const before=await count()
    await p.getByRole('button',{name:['Brake test','Run bumps','Start slide'][n-1],exact:true}).click()
    await p.evaluate(()=>{now+=580;draw(now)})
    assert.equal(await count(),before+1)
    assert.equal(await p.getAttribute('#display','data-running'),'true')
    await p.screenshot({path:dir+'/'+n+'-shortcut.png'})
    await p.getByRole('button',{name:'Flip view',exact:true}).click()
    await p.evaluate(()=>{now+=520;draw(now)})
    assert.equal(await count(),before+1)
    await p.screenshot({path:dir+'/'+n+'-flipped.png'})
    await sample(n,'far-front',[4820,3500,2170][n-1])
    await sample(n,'far-rear',[5130,4540,2980][n-1])
    await key('r')
    await p.evaluate(()=>{now+=10000;draw(now)})
    assert.equal(await p.getAttribute('#display','data-running'),'false')
    await p.screenshot({path:dir+'/'+n+'-rest.png'})
   }
   console.log('Captured vehicle '+n)
  }
  if(!baseline){
   for(const [width,height] of [[390,844],[844,390],[320,568]]){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(175)
    await p.getByRole('button',{name:'Start slide',exact:true}).click()
    await p.evaluate(()=>{now+=580;draw(now)})
    const ok=await p.evaluate(()=>Array.from(document.querySelectorAll('.road-tools button')).every(b=>{
     const r=b.getBoundingClientRect()
     return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b&&r.right<=innerWidth
    }))
    assert(ok,'Bump controls inaccessible at '+width)
    await p.screenshot({path:dir+'/mobile-'+width+'.png'})
   }
   await key('ArrowRight')
   assert.equal(await p.locator('.road-tools').count(),0)
  }
  assert.deepEqual(report.errors,[])
  report.passed=true
 }finally{fs.writeFileSync(dir+'/run.json',JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
