import {mountSwarm} from './swarm.js'
import {openSkillDownload} from './download.js'
import {gameKit} from './ai.js'
import {dialogTools} from './dialogs.js'
import {examples as starterPresets,storage,validate} from './presets.js'
import {icon} from './icons.js'
import {paintIcons,showSwitches,switches as sharedSwitches} from './header.js'
import {rig,group,free,clamp,previewError} from './rig.js'
import {examples} from './station-examples.js'
const demos=examples.map(group=>group[0])
import {feedbacks,browser} from './library.js'
const stations=[...demos,...feedbacks]
import {AudioLab} from './sound.js'
export function startLab(workspace,navigate){
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,'0')
paintIcons()
$('nav').innerHTML=demos.map(([name,id],i)=>'<button>'+icon(id,20)+name+'<span class="num">'+pad(i+1)+'</span></button>').join('')
const buttons=[...$('nav').children]
const ctrl=new AbortController(),{signal}=ctrl
const audio=new AudioLab()
let view
function mount(){
 function on(target,type,fn){(typeof target==='string'?$(target):target).addEventListener(type,fn,{signal})}
 const display=$('#display')
 view=rig(display,signal,workspace.surface)
 const settings=workspace.stationControls,choices=[...$('#examples').children]
 const selected=workspace.selected??=examples.map((group,i)=>{
   try{
    const v=Number(sessionStorage.getItem('everfeel.example.'+i))
    if(Number.isInteger(v)&&group[v])return v
   }catch{}
   return 0
 })
 let entry,params
 let {feel,mute}=sharedSwitches
 let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,loop=false,expanded=false
 let index=-1,current,root,frame,started=null,events=0,seen=new Set(),previous=0,stamp=0,frames=0,until=0
 const clock=()=>performance.now()/1000
 const elapsed=()=>started===null?-1:clock()-started
 function hideMenu(){
  document.body.classList.remove('opened')
  $('#menu').setAttribute('aria-expanded','false')
  $('main').inert=false
  $('#stations').inert=expanded
 }
 function showMenu(){
  if(document.body.classList.contains('opened')){hideMenu();$('#menu').focus();return}
  document.body.classList.add('opened')
  $('#menu').setAttribute('aria-expanded','true')
  $('main').inert=true
  ;(buttons[index]||$('#query')).focus()
 }
 on('#menu','click',showMenu)
 on('#curtain','click',()=>{hideMenu();$('#menu').focus()})
 on(window,'resize',()=>{
  if(innerWidth>940&&document.body.classList.contains('opened'))hideMenu()
  if(!expanded)buttons[index]?.scrollIntoView({block:'nearest'})
 })
 function message(text,duration=1){
  $('#cue').textContent=text;until=clock()+duration
 }
 function switches(){
  showSwitches(feel,mute)
  $('#loop').setAttribute('aria-checked',loop)
  $('#motion').setAttribute('aria-checked',reduce)
  audio.muted=mute||!feel
  if(mute||!feel)audio.stop()
 }
 function toggleFeel(){
  feel=!feel;switches();message(feel?'FEEL on':'FEEL off · baseline')
 }
 function toggleSound(){mute=!mute;switches();if(!mute)audio.unlock()}
 function toggleLoop(){
  loop=!loop;switches()
  if(loop&&(started===null||elapsed()>current.duration))trigger()
 }
 function expand(){
  expanded=!expanded
  document.body.classList.toggle('expanded',expanded)
  $('#expand').innerHTML=icon(expanded?'contract':'expand')
  $('#expand').title=expanded?'Restore viewport (E)':'Expand viewport (E)'
  $('#expand').setAttribute('aria-label',$('#expand').title)
  $('#controls').inert=expanded
  $('#stations').inert=expanded
  $('header').inert=expanded
  if(expanded){
   $('.utilities').prepend($('#feel'))
   $('#expand').focus({preventScroll:true})
  }else{
   $('header').append($('#feel'))
   buttons[index]?.scrollIntoView({block:'nearest'})
  }
 }
 function controls(){
  const area=$('#parameters')
  area.replaceChildren()
  entry[4].forEach(([name,initial,options],i)=>{
   const label=document.createElement('label'),cap=document.createElement('span')
   cap.textContent=name
   const list=Array.isArray(options)
   const field=document.createElement(list?'select':'input'),out=document.createElement('output')
   field.setAttribute('aria-label',name)
   if(list) options.forEach((v,j)=>field.add(new Option(v,j)))
   else{
    field.type='range';field.min=options?.min??0;field.max=options?.max??100;field.step=options?.step??1
    cap.append(out)
   }
   field.value=params[i]
   function update(){
    const v=Number(field.value)
    params[i]=v
    if(!list){
     field.style.setProperty('--progress',((v-field.min)/(field.max-field.min))*100+'%')
     out.textContent=v+(options?.unit??'%')
     field.setAttribute('aria-valuetext',out.textContent)
    }
   }
   field.oninput=update
   update();label.append(cap,field);area.append(label)
  })
 }
 function station(n,focus=false,keep=false){
  if(!keep)hideMenu()
  if(current){current.dispose?.();free(root)}
  display.dataset.running='false'
  audio.stop()
  $('#overlay').replaceChildren()
  started=null;seen.clear();message('');index=n;view.home()
  const library=n>=demos.length
  entry=library?stations[n]:examples[n][selected[n]]
  const [name,,desc,action,fields,make]=entry
  if(!settings.has(entry))settings.set(entry,fields.map(field=>field[1]))
  params=settings.get(entry)
  $('#examples').hidden=library
  if(library)delete display.dataset.example
  else{
   display.dataset.example=selected[n]+1
   choices.forEach((button,i)=>{
    button.title='Example '+(i+1)+' · '+examples[n][i][3]
    button.setAttribute('aria-label',button.title)
    button.setAttribute('aria-pressed',i===selected[n])
   })
  }
  if(!library){
   workspace.station=n
   try{sessionStorage.setItem('everfeel.station',String(n))}catch{}
  }
  catalog.mark(n)
  $('#reading').textContent=''
  $('#kind').textContent=library?stations[n][1]:'Station'
  $('#number').textContent=library?String(n-demos.length+1).padStart(3,'0'):pad(n+1)
  $('.total').textContent='/ '+(library?feedbacks.length:demos.length)
  $('h2').textContent=name
  $('#description').textContent=desc
  $('#trigger span').textContent=action
  buttons.forEach((b,i)=>b.setAttribute('aria-current',i===n))
  buttons[n]?.scrollIntoView({block:'nearest'})
  if(focus)$('#trigger').focus({preventScroll:true})
  root=group(view.scene)
  current=make(root,$('#overlay'),params,view,$('#reading'),triggerFrom)
  controls()
  $('#controls h3').textContent=current.panel||'Feedback controls'
  display.dataset.station=n+1
  display.dataset.feedback=library?n-demos.length+1:''
  if(loop)trigger()
 }
 function trigger(){triggerFrom(0)}
 function triggerFrom(offset){
  if(!mute)audio.unlock()
  audio.stop()
  events++;started=clock()-offset;seen.clear()
  current.begin?.(params,{feel,reduce,audio})
  display.dataset.event=events
  if(reduce)message(entry[3]+' · '+events)
 }
 function tick(now){
  const time=now/1000
  if(!stamp)stamp=time
  if(time-stamp>=.8){$('#fps').textContent=Math.round(frames/(time-stamp));frames=0;stamp=time}
  frames++
  if(until&&time>=until){$('#cue').textContent='';until=0}
  if(started!==null&&time-started>current.duration+.35&&loop&&!document.hidden)trigger()
  const active=started!==null&&time-started<=current.duration
  const t=active?Math.max(0,time-started):-1
  const effects={motion:feel&&!reduce,shake:0,light:1}
  if(view.renderer.isSoftwareRenderer)effects.passes=[]
  const play=(id,at,type,vol=1,pan=0,rate=1)=>{
    if(t<at||seen.has(id))return
    seen.add(id)
    if(feel&&!mute&&t-at<.3)audio.play(type,vol,pan,rate)
  }
  current.draw({t,time,p:params,feel,reduce,fx:effects,play,audio,view,dt:clamp(time-previous,0,.1),elapsed:elapsed()})
  view.render(time,effects,current.scale||1)
  current.afterRender?.(view,t)
  display.dataset.running=active?'true':'false'
  previous=time;frame=requestAnimationFrame(tick)
 }
 function choose(i){
  if(index<0||index>=demos.length||selected[index]===i)return
  selected[index]=i
  try{sessionStorage.setItem('everfeel.example.'+index,String(i))}catch{}
  station(index)
 }
 choices.forEach((button,i)=>on(button,'click',()=>choose(i)))
 const catalog=browser(on,station,demos.length)
 const step=dir=>{
   const next=catalog.next(index,dir)
   if(next!==index)station(next)
 }
 on('#previousStation','click',()=>step(-1))
 on('#nextStation','click',()=>step(1))
 buttons.forEach((b,i)=>on(b,'click',()=>station(i,document.body.classList.contains('opened'))))
 on('#feel','click',toggleFeel);on('#audio','click',toggleSound);on('#expand','click',expand)
 on('#home','click',view.home);on('#trigger','click',trigger);on('#loop','click',toggleLoop)
 on('#reset','click',()=>{
   settings.delete(entry);station(index);message('Defaults restored')
 })
 on('#motion','click',()=>{reduce=!reduce;switches()})
 on('#downloadSkill','click',()=>openSkillDownload())
 const kitTools=dialogTools(signal,()=>{
  const resume=pause()
  $('#modal').addEventListener('close',resume,{once:true,signal})
 })
 on('#ai','click',()=>{
  const draft=workspace.draft||storage.read('draft')
  let seq=starterPresets[0]
  if(draft)try{seq=validate(draft.seq)}catch{}
  gameKit(seq,{...kitTools,open(data){
   history.pushState({everfeelImport:data},'','#studio')
   navigate()
  }})
 })
 const shortcuts=$('#shortcuts')
 on('#keys','click',()=>shortcuts.showModal());on('#close','click',()=>shortcuts.close())
 on(shortcuts,'click',e=>{
  const b=shortcuts.getBoundingClientRect()
  if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)shortcuts.close()
 })
 on(document,'keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]'))return
   if(e.target===$('#query')){
     if(e.key==='Enter')catalog.first()
     if(e.key==='Escape'){$('#query').blur();if(document.body.classList.contains('opened'))hideMenu()}
     return
   }
   if(e.code==='Slash'&&!expanded&&!e.repeat){
     e.preventDefault()
     if(innerWidth<=940&&!document.body.classList.contains('opened'))showMenu()
     catalog.search();return
   }
   if(document.body.classList.contains('opened')){
    if(e.key==='Escape'){hideMenu();$('#menu').focus()}
    return
   }
   if(index<demos.length&&/^[123]$/.test(e.key)&&!e.target.matches('input,select')){
    e.preventDefault()
    if(!e.repeat)choose(Number(e.key)-1)
    return
   }
   if(e.target.matches('select')&&['Space','Enter','ArrowLeft','ArrowRight'].includes(e.code)||e.target.matches('input')&&e.key.startsWith('Arrow'))return
   if(e.code==='Space'&&e.target.matches('button')&&e.target!==$('#trigger')&&(keyboardFocus||e.target.matches('[data-group]'))){
     if(e.repeat)e.preventDefault()
     return
   }
   const fn={Space:trigger,KeyF:toggleFeel,KeyM:toggleSound,KeyR:view.home,KeyE:expand,KeyL:toggleLoop,
    KeyB:catalog.toggle,ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Escape:()=>{if(expanded)expand()}}[e.code]
   if(fn){e.preventDefault();if(!e.repeat)fn()}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)audio.stop();stamp=clock();frames=0})
 let keyboardFocus=false
 on(document,'pointerdown',()=>keyboardFocus=false)
 on(document,'keydown',e=>{if(e.key==='Tab')keyboardFocus=true})
 on(display,'pointerdown',()=>document.activeElement?.blur())
 function lastStation(){
   if(workspace.station!==undefined)return workspace.station
   try{
     const n=Number(sessionStorage.getItem('everfeel.station'))
     if(Number.isInteger(n)&&n>=0&&n<demos.length)return n
   }catch{}
   return 0
 }
 on('#showStations','click',()=>{
   if(index>=demos.length)station(lastStation())
   else if(getComputedStyle($('#menu')).display!=='none')showMenu()
   else buttons[index]?.focus()
 })
 function fromLink(){
   const demo=Number(location.hash.match(/^#station-(\d+)$/)?.[1])
   if(demo>=1&&demo<=demos.length)return station(demo-1)
   const id=Number(location.hash.match(/^#feedback-(\d+)$/)?.[1])
   if(id>0&&id<=feedbacks.length)station(demos.length+id-1)
   else if(index<0||location.hash==='#demos')station(lastStation())
 }
 on(window,'hashchange',fromLink)
 function pause(){
  cancelAnimationFrame(frame);audio.stop();started=null
  return ()=>{if(signal.aborted)return;if(loop)trigger();frame=requestAnimationFrame(tick)}
 }
 mountSwarm({signal,settings:()=>({feel,mute,reduce}),pause})
 switches();fromLink();tick(performance.now())
 return {reduced:()=>reduce,dispose(){
  cancelAnimationFrame(frame);ctrl.abort();current.dispose?.();audio.dispose();view.dispose()
  hideMenu();if(expanded)expand()
  shortcuts.close();$('#modal').close()
  delete display.dataset.event
 }}
}
 try{return mount()}catch(err){
  ctrl.abort();audio.dispose();view?.dispose()
  console.error(err)
  previewError($('#display'),err)
  $('#trigger').disabled=true
  return {reduced:()=>true,dispose(){}}
 }
}
