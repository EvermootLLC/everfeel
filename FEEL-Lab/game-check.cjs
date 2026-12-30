const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const {esbuild,modules}=require('./dependencies.cjs')
const digest=name=>require('node:crypto').createHash('sha256').update(fs.readFileSync('../'+name)).digest('hex')
const report={errors:[],requests:[],builds:Object.fromEntries(['EverFeel.html','EverFeel-example.html','EverFeel-kit.zip'].map(name=>[name,digest(name)]))}
function unpack(zip){
 const files={}
 let at=0
 while(zip.readUInt32LE(at)===0x04034b50){
  const size=zip.readUInt32LE(at+18),nameLength=zip.readUInt16LE(at+26)
  at+=30
  const name=zip.subarray(at,at+nameLength).toString();at+=nameLength
  files[name]=zip.subarray(at,at+size).toString();at+=size
 }
 assert.equal(zip.readUInt32LE(at),0x02014b50)
 return files
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800},offline:true,acceptDownloads:true})
 page.setDefaultTimeout(25000)
 page.setDefaultNavigationTimeout(180000)
 const click=s=>page.locator(s).click(),get=s=>page.locator(s).textContent()
 page.on('pageerror',e=>{report.errors.push(e.stack);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,250));report.errors.push(m.text().slice(0,250))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.requests.push(r.url())})
 await page.goto(pathToFileURL(path.resolve('../EverFeel-example.html')).href)
 await page.waitForSelector('canvas[data-active="0"]')
 await page.screenshot({path:'shard-relay.png'})
 await click('#sound')
 assert.equal(await get('#sound'),'Sound on')
 await page.keyboard.press('1');assert.equal(await get('#progress'),'00 / 08')
 await page.mouse.click(640,370)
 await page.waitForSelector('canvas[data-active="1"]')
 assert.equal(await get('#progress'),'01 / 08')
 await page.screenshot({path:'charge.png'})
 await click('#feel')
 await page.keyboard.press('3')
 await page.waitForSelector('canvas[data-active="0"]')
 assert.equal(await get('#progress'),'02 / 08')
 for(const k of '132123')await page.keyboard.press(k)
 assert.equal(await get('#status'),'Relay complete')
 await click('#reset');await click('#feel')
 // Both paths receive the same keydown stream, including the first held key.
 const scores={}
 for(const mode of ['on','off']){
  scores[mode]=[]
  for(const key of '123132123'){
   await page.keyboard.down(key);await page.keyboard.down(key);await page.keyboard.up(key)
   scores[mode].push(await get('#progress'))
  }
  await click('#reset');await click('#feel')
 }
 assert.deepEqual(scores.on,scores.off)
 assert.equal(scores.on.at(-1),'08 / 08')
 report.receipts=scores
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:390,height:820})
 await page.mouse.click(195,397)
 assert.equal(await get('#progress'),'01 / 08')
 await page.waitForSelector('canvas[data-active="0"]')
 await page.screenshot({path:'shard-mobile.png'})
 report.game='pointer, keyboard, audio, toggle, 8 hits, replay, phone, reduced motion'
 console.log('PASS',report.game)
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
 await page.goto(pathToFileURL(path.resolve('../EverFeel.html')).href)
 await click('#ai')
 assert.equal(await page.evaluate(()=>document.body.scrollWidth),390)
 await page.setViewportSize({width:1280,height:800})
 await page.screenshot({path:'ai-kit.png'})
 await page.fill('#brief','Give my jump a short landing puff.')
 await click('#kitCopy')
 assert.match(await page.inputValue('#fallback'),/landing puff/)
 await click('#chatMode');await click('#kitCopy')
 assert.match(await page.inputValue('#fallback'),/particle-burst/)
 assert.match(await page.inputValue('#fallback'),/video-player/)
 await page.fill('#reply','{"name":"Bad","clips":[{"effect":"camera-shake","duration":0}]}')
 await click('#kitOpen');assert.match(await get('#warning'),/Clip 1/)
 const recipe=fs.readFileSync('kit/landing.recipe.json','utf8')
 await page.fill('#reply','```json\n'+recipe+'\n```');await click('#kitOpen')
 assert.equal(await page.locator('.lane').count(),4)
 await click('#ai')
 await page.setInputFiles('#kitFiles','example/fixture.js')
 await page.waitForFunction(()=>document.querySelector('#kitReport').textContent.includes('suggested'))
 const bindings=JSON.parse(await page.inputValue('#kitProfile'))
 assert.equal(bindings.bindings.target,'hero')
 await page.screenshot({path:'game-bindings.png'})
 const downloading=page.waitForEvent('download');await click('#kitDownload')
 const file=await downloading
 const files=unpack(fs.readFileSync(await file.path()))
 for(const [name,text] of Object.entries(unpack(fs.readFileSync('../EverFeel-kit.zip')))){
  if(!/current\.everfeel\.json|standalone\.js|game-adapters\.mjs|game-profile\.json/.test(name))assert.equal(files[name],text,name)
 }
 const preset=JSON.parse(files['everfeel/current.everfeel.json'])
 assert.deepEqual(preset,JSON.parse(fs.readFileSync('../everfeel/landing.everfeel.json')))
 const scriptDownload=page.waitForEvent('download');await click('#kitScript')
 const script=fs.readFileSync(await (await scriptDownload).path(),'utf8')
 assert.equal(script,files['everfeel/standalone.js'])
 await click('.kitInstaller summary')
 const skillDownload=page.waitForEvent('download');await click('#skillDownload')
 const skill=unpack(fs.readFileSync(await (await skillDownload).path()))
 const assets='EverFeel-Skill/everfeel/assets/kit/'
 assert.deepEqual(JSON.parse(skill[assets+'current.everfeel.json']),preset)
 assert.deepEqual(JSON.parse(skill[assets+'game-profile.json']),bindings)
 assert.equal(skill[assets+'standalone.js'],script)
 assert.deepEqual(Object.keys(skill).sort(),Object.keys(unpack(fs.readFileSync('../EverFeel-Skill.zip'))).sort())
 assert.ok(skill['EverFeel-Skill/everfeel/scripts/director.mjs'])
 report.skill='personalized timeline and game profile'
 report.studio={files:Object.keys(files).length,sequence:preset.name,clips:preset.clips.length}
 console.log('PASS offline studio prompt, recipe, ZIP',report.studio)
 await page.goto('about:blank')
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.setContent('<button>Test</button><div id="host"></div>')
 await page.addScriptTag({content:script})
 assert.deepEqual(await page.evaluate(()=>EverFeel.preset),preset)
 assert.deepEqual(await page.evaluate(()=>EverFeel.profile),bindings)
 const test=await esbuild.build({entryPoints:['example/check.js'],write:false,bundle:true,format:'iife',nodePaths:[modules],
  plugins:[{name:'downloaded',setup(build){
   build.onLoad({filter:/[\\/]everfeel[\\/].*\.mjs$/},args=>({contents:files['everfeel/'+path.basename(args.path)],resolveDir:path.dirname(args.path)}))
  }}]})
 const {events,recommend}=require('./skill/everfeel/scripts/direction.mjs')
 const cases=[]
 for(const style of ['toony','realistic'])for(const event of Object.keys(events)){
  for(const mode of ['off','on','reduced']){
   const {recipe}=recommend(event,{style,reducedMotion:mode==='reduced'})
   cases.push({event,style,mode,recipe})
  }
 }
 await page.evaluate(cases=>window.directionCases=cases,cases)
 await page.addScriptTag({content:test.outputFiles[0].text})
 await click('button')
 report.runtime=await page.evaluate(()=>window.checked)
 console.log('Runtime',report.runtime)
 assert.equal(report.runtime?.passed,205)
 assert.equal(report.runtime.direction.cases,48)
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[])
 fs.writeFileSync('game-checks.json',JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1})
