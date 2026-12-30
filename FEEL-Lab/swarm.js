import {makePreview} from './playback.js'
import {saveFile,openSkillDownload} from './download.js'
import css from './swarm.css'
import {swarmStage} from './swarm-stage.js'

const score=__SWARM_PRESET__
// The skill owns the level names. The visuals and counters stay in the demo.
const levels=__SWARM_LEVELS__
const stages=[
 ['One prototype. Eight agents. Launch them all.',8,16000,'#ffcd76'],
 ['The agents laid eggs. Now they fly.',32,128000,'#cf95ff'],
 ['STILL TOO STIFF. BRING IN THE HAMMERS.',64,512000,'#ff8066'],
 ['The token printer is on fire.',128,2000000,'#ffb1dc']
].map((stage,i)=>[levels[i],...stage])
const step=score.length/stages.length

// Keep the code out of typing, shortcuts and normal navigation.
export function mountSwarm({signal,settings,pause,edit}){
 let live=null,keys='',lastKey=0,taps=0,lastTap=0
 function enter(){
  if(live||document.querySelector('dialog[open]'))return
  keys='';taps=0
  const resume=pause()
  live=show(settings(),edit,()=>{live=null;if(!signal.aborted)resume?.()})
 }
 const brand=document.querySelector('header .brand')
 document.addEventListener('click',e=>{
  if(!brand.contains(e.target)){taps=0;return}
  const now=performance.now()
  taps=now-lastTap<650?taps+1:1;lastTap=now
  if(taps===3)enter()
 },{signal})
 document.addEventListener('keydown',e=>{
  const modified=e.ctrlKey||e.altKey||e.metaKey
  const key=e.key.toLowerCase()
  if(live){
   if(e.target.closest('#skillDialog'))return
   e.stopImmediatePropagation()
   if(modified||e.isComposing)return
   const action={escape:'exit',f:'feel',m:'audio',g:'git',' ':'boost'}[key]
   if(action&&!(key===' '&&e.target.matches('button:focus-visible')&&e.target.id!=='swBoost')){
    e.preventDefault()
    if(!e.repeat)live[action]()
   }
   return
  }
  if(modified||e.isComposing||e.repeat||document.querySelector('dialog[open]')){keys='';return}
  if(e.target.matches('input,select,textarea')||e.target.isContentEditable){
   keys=''
   if(key!=='enter'||!e.target.matches('#filter,#query')||e.target.value.trim().toLowerCase()!=='/xqc')return
   e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}))
  }else{
   const now=performance.now()
   keys=((now-lastKey<1300?keys:'')+key).slice(-3);lastKey=now
   if(keys!=='xqc')return
  }
  e.stopImmediatePropagation();e.preventDefault();enter()
 },{capture:true,signal})
 signal.addEventListener('abort',()=>live?.exit(),{once:true})
}

// The checkpoint spells xQc with 128 individual flight paths.
function letter(i,r){
 if(i<32){
  const t=(i%16)/15,s=i<16?1:-1
  return [r*(-.83+.48*(t-.5)),r*.58*s*(t-.5),s*.89]
 }
 if(i<84){
  const a=tau*(i-32)/52
  return [r*.368*cos(a),r*.49*sin(a),a+Math.PI/2]
 }
 if(i<92){
  const t=(i-84)/7
  return [r*(.13+.29*t),r*(.24+.33*t),.83]
 }
 const a=.71+(i-92)/35*(tau-1.42)
 return [r*(.851+.308*cos(a)),r*(.02+.324*sin(a)),a+Math.PI/2]
}

function speedLines(ctx,w,h,t,stage,pulse,accent){
 const r=Math.min(w,h)
 ctx.strokeStyle=accent
 for(let i=0;i<68+stage*16;i++){
  const a=i*2.4+sin(.6*t+i)*.13,dx=Math.cos(a)*w/r,dy=Math.sin(a)
  const v=(t*(.69+.075*(i%11))+i*.781)%1
  const x=r*(.28+.36*v),y=x+r*(.025+.105*v)*(1+.26*stage+pulse)
  ctx.globalAlpha=(.09+.032*stage+.15*pulse)*sin(v*Math.PI)
  ctx.lineWidth=i%6?1:2.5
  ctx.beginPath();ctx.moveTo(dx*x,dy*x);ctx.lineTo(dx*y,dy*y);ctx.stroke()
 }
}
const {sin,cos}=Math,tau=Math.PI*2
// Each trail is an analytic orbit. No spawned processes, timers or particle pools.
function swarm(ctx,w,h,ms,stage,checkpoint,still){
 const [, ,size,,color]=stages[stage],accent=checkpoint?'#ffce77':color
 const unit=Math.min(w,h),t=still?0:ms/1000,turn=Math.PI*2
 ctx.save()
 ctx.translate(w/2,h*.406)
 const radius=Math.min(w*.37,h*.58)
 const phase=still?1:ms%step/step
 const pulse=Math.exp(-4*phase)
 if(!checkpoint)speedLines(ctx,w,h,t,stage,pulse,accent)
 ctx.lineWidth=1
 ctx.strokeStyle=accent
 ctx.globalAlpha=.23
 ctx.setLineDash([2,6])
 for(const k of checkpoint?[]:[.95,1.2]){
  ctx.beginPath();ctx.ellipse(0,0,radius*k,radius*k*.53,0,0,turn);ctx.stroke()
 }
 ctx.setLineDash([])
 ctx.globalCompositeOperation='lighter'
 const count=checkpoint?128:size
 for(let n=0;n<count;n++){
  const track=n%4,side=track%2?1:-1
  const a=turn*n/count+side*t*(.94+.24*stage+track*.071)+track*1.97
  const r=radius*(.89+track*.112+.10*Math.sin(t*4+n*7.3)+pulse*.16)
  const tilt=side*(.28+.10*Math.cos(t+n%3))
  const x=r*Math.cos(a),y=r*.54*Math.sin(a)
  const ink=checkpoint?'#ffce77':n%5===0?'#fff2c9':accent
  ctx.fillStyle=ink;ctx.strokeStyle=ink
  ctx.save()
  if(checkpoint){
   const [x,y,angle]=letter(n,radius)
   ctx.translate(x,y);ctx.rotate(angle)
  }else{
   ctx.rotate(tilt);ctx.translate(x,y)
   ctx.rotate(Math.atan2(side*.54*Math.cos(a),-side*Math.sin(a)))
  }
  const k=checkpoint?radius/191:(.81+.32*Math.sin(n*4.9+t*3))*Math.min(1.35,unit/365)
  ctx.scale(k,k)
  if(stage===1&&!checkpoint){
   // Tiny winged silhouettes continue the formation beyond the ten 3D insects.
   const spread=5+3*sin(18*t+n)
   ctx.globalAlpha=.69
   ctx.beginPath();ctx.moveTo(3,0)
   ctx.quadraticCurveTo(-2,-spread,-10,-spread*.94)
   ctx.lineTo(-5,0);ctx.lineTo(-10,spread*.94)
   ctx.quadraticCurveTo(-2,spread,3,0);ctx.fill()
   ctx.fillStyle='#ffc555';ctx.fillRect(1,-1.3,3,2.6)
   ctx.restore();continue
  }
  ctx.globalAlpha=checkpoint?.65:.25
  ctx.beginPath();ctx.moveTo(-4,2);ctx.lineTo(-18-stage*6,0);ctx.lineTo(-4,-2);ctx.fill()
  ctx.globalAlpha=.85
  ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,3);ctx.lineTo(-2,0);ctx.lineTo(-4,-3);ctx.fill()
  ctx.restore()
 }
 ctx.restore()
}

function show({feel,mute,reduce},edit,done){
 const controller=new AbortController(),{signal}=controller
 const panel=document.createElement('dialog')
 panel.id='swarmLab';panel.setAttribute('aria-labelledby','swTitle')
 panel.innerHTML=`<style>${css}</style>
 <div class="swHead">
  <strong id="swTitle"><em>xQc</em> mode</strong><span class="swLocal">Local simulation</span>
  <button id="swFeel" title="Toggle FEEL (F)"></button>
  <button id="swAudio" title="Toggle sound (M)"></button>
  <button id="swExit" aria-label="Exit xQc mode" title="Exit (Esc)">×</button>
 </div>
 <div class="swArena">
  <div id="swRig"></div><div id="swLayers" hidden></div><canvas id="swTrails" aria-hidden="true"></canvas>
  <div class="swStat swLeft">Sim agents<strong id="swCount"></strong></div>
  <div class="swStat swRight">Sim tokens<strong id="swTokens"></strong></div>
  <div id="swCharge" aria-hidden="true"></div>
  <div class="swCaption" aria-live="polite"><h2 id="swPhase"></h2><div id="swLine"></div></div>
 </div>
 <div class="swSteps">${stages.map(([name],i)=>'<button data-phase="'+i+'"><span>0'+(i+1)+'</span>'+name+'</button>').join('')}</div>
 <div class="swFoot">
  <button id="swBoost" autofocus>Swarm it</button>
  <button id="swAgent" aria-haspopup="dialog">Use in my game</button>
  <button id="swSave">Save preset</button>
  ${edit?'<button id="swEdit">Edit in Studio</button>':''}
  <small id="swHint"></small>
 </div>`
 const $=sel=>panel.querySelector(sel)
 document.body.append(panel);panel.showModal()
 const host=$('#swRig'),trails=$('#swTrails'),ctx=trails.getContext('2d')
 const buttons=[...panel.querySelectorAll('[data-phase]')]
 let preview,frame,paused=false,last=null,time=0,stage=-1,checkpoint=false,refresh=true
 try{preview=makePreview(host,$('#swLayers'),signal,swarmStage)}
 catch(error){console.warn(error);host.textContent='3D preview unavailable'}
 const observer=new ResizeObserver(()=>{
  const px=Math.min(1.75,devicePixelRatio)
  trails.width=Math.round(trails.clientWidth*px);trails.height=Math.round(trails.clientHeight*px)
  ctx.setTransform(px,0,0,px,0,0)
  refresh=true;schedule()
 })
 observer.observe(trails)
 function schedule(){
  if(!frame&&!paused&&!document.hidden&&!signal.aborted)frame=requestAnimationFrame(draw)
 }
 function draw(stamp){
  frame=0
  // Give slow renderers a chance to show each beat after a cold shader compile.
  if(last!==null&&!reduce&&!checkpoint)time=Math.min(score.length,time+Math.min(250,stamp-last))
  last=stamp
  const i=Math.min(3,Math.floor(time/step)),finished=time>=score.length
  const [name,line,count,cap,color]=stages[i]
  if(i!==stage||refresh||finished){
   stage=i
   panel.style.setProperty('--hot',checkpoint?'#ffcd76':color)
   panel.dataset.phase=i
   $('#swCount').textContent=checkpoint?128:count
   $('#swPhase').textContent=checkpoint?'Git checkpoint':name
   $('#swLine').textContent=checkpoint?'Did the Git thing. Zero files touched.':finished?'Two million tokens. We shipped a cube.':line
   $('#swHint').textContent=reduce?'Reduced motion · Step manually':'Local only · No API calls'
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',!checkpoint&&j===i))
   $('#swBoost').textContent=finished||checkpoint||reduce&&i===3?'Run again':'Swarm it'
   $('#swFeel').textContent=feel?'FEEL ON':'FEEL OFF'
   $('#swFeel').setAttribute('aria-pressed',feel)
   $('#swAudio').textContent=mute?'Muted':'Sound on'
   $('#swAudio').setAttribute('aria-pressed',!mute)
   $('#swAudio').disabled=!feel||reduce
   $('#swAudio').hidden=reduce
  }
  const base=i?stages[i-1][3]:0
  const charge=reduce||checkpoint||finished?1:time/step-i
  $('#swCharge').style.transform='scaleX('+charge+')'
  $('#swTokens').textContent=Math.round(checkpoint?2000000:reduce?cap:base+(cap-base)*(time/step-i)).toLocaleString('en-US')
  const w=trails.clientWidth,h=trails.clientHeight
  ctx.clearRect(0,0,w,h)
  if(feel)swarm(ctx,w,h,time,i,checkpoint,reduce||finished)
  const playing=feel&&!reduce&&!checkpoint&&!finished
  const show={stage:i,ms:playing?time:(i+.21)*step,step,accent:checkpoint?'#ffcd76':color,checkpoint,enabled:feel,still:!playing}
  if(refresh||playing||finished)preview?.render(playing?score.clips:[],playing?time:0,{playing,feel:playing,mute:mute||!playing,reduce:!playing,haptics:false,rate:1,show})
  refresh=false
  if(!finished&&!reduce&&!checkpoint)schedule()
 }
 function reset(){
  preview?.clear()
  if(!paused&&!document.hidden&&feel&&!mute&&!reduce&&!checkpoint)preview?.resume()
  else preview?.suspend()
  last=null;refresh=true;schedule()
 }
 function jump(i){time=i*step;checkpoint=false;reset()}
 const api={
  boost(){jump(checkpoint||time>=score.length?0:(stage+1)%4)},
  feel(){feel=!feel;reset()},
  audio(){if(!reduce&&feel){mute=!mute;reset()}},
  git(){checkpoint=!checkpoint;reset()},
  exit(){
   if(signal.aborted)return
   controller.abort();observer.disconnect();cancelAnimationFrame(frame)
   preview?.dispose();panel.close();panel.remove();done()
  }
 }
 buttons.forEach((b,i)=>b.onclick=()=>jump(i))
 $('#swBoost').onclick=api.boost
 $('#swFeel').onclick=api.feel
 $('#swAudio').onclick=api.audio
 $('#swExit').onclick=api.exit
 $('#swAgent').onclick=()=>{
  paused=true;cancelAnimationFrame(frame);frame=0;preview?.suspend()
  openSkillDownload({xqc:true,onClose(){
   if(signal.aborted)return
   paused=false;last=null
   if(!document.hidden&&feel&&!mute&&!reduce&&!checkpoint)preview?.resume()
   schedule()
  }})
 }
 $('#swSave').onclick=()=>saveFile('Hyper-Swarm.everfeel.json',JSON.stringify(score,null,2),'application/json')
 if(edit)$('#swEdit').onclick=()=>{api.exit();edit(score)}
 panel.oncancel=e=>{e.preventDefault();api.exit()}
 document.addEventListener('visibilitychange',()=>{
  last=null
  if(document.hidden){cancelAnimationFrame(frame);frame=0;preview?.suspend()}
  else reset()
 },{signal})
 reset()
 return api
}
