const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const page=await b.newPage()
  const url=await page.evaluate(async()=>{
   const el=document.createElement('canvas');el.width=384;el.height=216
   const c=el.getContext('2d'),r=new MediaRecorder(el.captureStream(30),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:350000})
   const result=new Promise(resolve=>r.ondataavailable=e=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(e.data)})
   r.start()
   const start=performance.now()
   await new Promise(resolve=>requestAnimationFrame(function draw(t){
    const u=(t-start)/2800
    c.fillStyle='#15171b';c.fillRect(0,0,384,216)
    for(let j=10;j>=0;j--){
     c.strokeStyle=j===0?'#ffdb85':j%3?'#62523b':'#ac8243'
     c.lineWidth=j===0?6:1.4
     c.beginPath();c.arc(192,108,28+7*j,6.28*u+j*.44,6.28*u+j*.44+4.9);c.stroke()
    }
    c.fillStyle='#e7bd73';c.fillRect(0,211,384*u,5)
    c.font='14px monospace';c.fillText('EM  /  01',12,23)
    if(u>=1)resolve();else requestAnimationFrame(draw)
   }))
   r.stop();return result
  })
  fs.writeFileSync(path.join(__dirname,'video.js'),'export default '+JSON.stringify(url)+'\n')
  console.log('WebM data URL',url.length)
 }finally{await b.close()}
})()
