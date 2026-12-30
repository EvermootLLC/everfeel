const {chromium}=require('playwright'), {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const [w,h]=process.argv.slice(2).map(Number)
 const p=await browser.newPage({viewport:{width:w||1366,height:h||850}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,300))})
 await p.goto(pathToFileURL(path.resolve(__dirname,'../EverFeel.html')).href)
 await p.waitForTimeout(1400)
 await p.screenshot({path:path.join(__dirname,'preview.png')})
 }finally{await browser.close()}
})()

