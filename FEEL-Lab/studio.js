import {clipEnd,anchor,annotate,responseEditor} from './studio-response.js'
import {icon} from './icons.js'
import {paintIcons,showSwitches,switches} from './header.js'
import {mountSwarm} from './swarm.js'
import {openSkillDownload} from './download.js'
import {gameKit} from './ai.js'
import {buttons,tool,dialogTools} from './dialogs.js'
import {feedbacks} from './library.js'
import {categoryList,design} from './categories.js'
import {makePreview,curves} from './playback.js'
import {examples,storage,clip,sequence,validate,MAX,MIN,isTrigger,canWrite} from './presets.js'
import {clamp,previewError} from './rig.js'

const $=x=>document.querySelector(x)
const sym=(key,n=17)=>icon(key,n)
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const meta=id=>feedbacks[id-1]
const secs=ms=>(ms/1000).toFixed(ms%10?3:2)
const clock=ms=>String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(Math.floor(ms/10)%100).padStart(2,'0')
function paintRange(el){
 el.style.setProperty('--pc',100*(el.value-el.min)/(el.max-el.min)+'%')
}
function wave(c){
 const type=meta(c.id)[1],audio=type==='Audio',fn=curves[c.ease]
 let d=''
 if(audio){
  for(let i=1;i<=80;i++){
    const size=(.18+.82*Math.abs(Math.sin(i*315.41)*Math.cos(i*23.9)))*(1-i/95)*14
    d+='M'+i*2+' '+(16-size)+'v'+size*2
  }
 }else{
  for(let i=0;i<=160;i++){
   const x=fn(i/160)
   const v=type==='Camera'||type==='Haptics'?sinus(x,16):type==='Transform'||type==='Springs'?sinus(x,6):type==='Particles'?sinus(x,26):1-2*x
   d+=(i?'L':'M')+i+' '+(16+v*12).toFixed(2)
  }
 }
 return '<svg viewBox="0 0 160 32" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="1.25" fill="none"/></svg>'
}
function sinus(x,n){return Math.cos(x*n*Math.PI)*Math.exp(-2.2*x)}
export function studio(workspace){
 const ctrl=new AbortController(),{signal}=ctrl
 const listen=(el,event,fn)=>{(typeof el==='string'?$(el):el).addEventListener(event,fn,{signal})}
 const click=(el,fn)=>listen(el,'click',fn)
 paintIcons()
 document.querySelectorAll('[data-i]').forEach(el=>{
  el.innerHTML=sym(el.dataset.i)
  if(el.title)el.setAttribute('aria-label',el.title)
 })
 const modal=$('#modal'),scroll=$('#scroll'),tracks=$('#tracks'),rows=$('#rows'),ruler=$('#ruler')
 const {undo,redo}=workspace
 let {feel,mute}=switches
 let seq=structuredClone(examples[0]),focus=2,time=750,playing=false,loop=false,snap=true,rate=1
 let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,haptics=false
 let zoom=1,width=500,labels=180,drag=null,dirty=true,moved=false,frame,lastStamp=0,prev=0,frames=0,noteTimer
 let fresh=true,dirtyDraft=false,drawerFocus,preview,poster=true,solo=null,addedTimer
 const draft=workspace.draft||storage.read('draft')
 try{
  if(draft){
   poster=draft.poster===true
   seq=validate(draft.seq);focus=clamp(draft.focus|0,0,seq.clips.length-1);time=clamp(Number(draft.time)||0,0,seq.length)
   dirtyDraft=!!draft.dirty
  }
 }catch{}
 try{preview=makePreview($('#viewport'),$('#layers'),signal,null,workspace.surface)}
 catch(e){
  console.warn(e);previewError($('#viewport'),e)
  preview={clear(){},render(){return {active:0}},home(){},dispose(){},resume(){},suspend(){}}
 }
 const current=()=>seq.clips[focus]
 const inputs=workspace.inputs??={intensity:1,distance:0,signals:new Map()}
 let span=seq.length
 const end=c=>clipEnd(c,inputs)
 const pct=t=>t/span*100+'%'
 const maxEnd=()=>seq.clips.reduce((a,c)=>Math.max(a,c.start+c.duration),MIN)
 function notify(msg){
  clearTimeout(noteTimer);$('#note').textContent=msg
  noteTimer=setTimeout(()=>$('#note').textContent='',2700)
 }
 function persist(){
  $('#dirty').classList.toggle('changed',dirtyDraft)
  if(!storage.write('draft',{seq,focus,time,poster,dirty:dirtyDraft}))notify('Draft storage unavailable. Export a JSON copy from Presets.')
 }
 function remember(){
  undo.push({seq:structuredClone(seq),focus,time,poster,dirtyDraft})
  if(undo.length>80)undo.shift()
  redo.length=0
 }
 function history(from,to){
  if(!from.length)return
  stop();to.push({seq,focus,time,poster,dirtyDraft})
  const s=from.pop();seq=s.seq;focus=s.focus;time=s.time;poster=s.poster;dirtyDraft=s.dirtyDraft
  redraw();reveal();persist()
 }
 function changed(fn){
  stop();remember();poster=false;fn();dirtyDraft=true
  seq.length=Math.max(seq.length,maxEnd());time=clamp(time,0,seq.length)
  redraw();persist()
 }
 function drawer(name){
  if(name)drawerFocus=document.activeElement
  $('#openBank').setAttribute('aria-expanded',name==='bank')
  document.body.classList.toggle('libraryOpen',name==='bank')
  document.body.classList.toggle('inspector',name==='inspect')
  if(!name&&drawerFocus){drawerFocus.focus?.({preventScroll:true});drawerFocus=null}
 }
 function search(){
  if(document.body.classList.contains('expanded'))expand()
  if(innerWidth<=780)drawer('bank')
  $('#filter').focus();$('#filter').select()
 }
 click('#openBank',search);click('#add',search);click('#openInspector',()=>drawer('inspect'))
 document.querySelectorAll('.dismiss,#veil').forEach(el=>click(el,()=>drawer()))
 const renderTree=categoryList($('#tree'),feedbacks,({id,name})=>{
  const item=document.createElement('button')
  item.draggable=true;item.className='item';item.dataset.id=id;item.title=meta(id)[2]
  item.innerHTML=escape(name)+sym('plus',15)
  return item
 })
 function tree(){
  const matches=renderTree($('#filter').value)
  if(!matches.length)$('#tree').innerHTML='<p>No feedbacks found</p>'
  $('#bank .count').textContent=matches.length
 }
 listen('#filter','input',tree)
 listen('#filter','keydown',e=>{
  const first=$('#tree [aria-expanded=true] + div .item')
  if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault()
   if(first&&!e.repeat)add(+first.dataset.id)
  }
  if(e.key==='Escape'){$('#filter').value='';tree();$('#filter').blur();drawer()}
 })
 click('#tree',e=>{
  const b=e.target.closest('[data-id]')
  if(b)add(+b.dataset.id)
 })
 function add(id,at=time,copy){
  if(seq.clips.length>=512){notify('Sequence limit reached (512 clips).');return}
  const c=copy?structuredClone(copy):clip(id)
  c.start=clamp(Math.round(at),0,MAX-c.duration)
  changed(()=>{seq.clips.push(c);focus=seq.clips.length-1;time=c.start})
  drawer();reveal()
  rows.children[focus].querySelector('.clip').focus({preventScroll:true})
  clearTimeout(addedTimer)
  $('#added').textContent='Added '+meta(id)[0]+' at '+secs(c.start)+' s'+(!feel?' · FEEL off':'')
  addedTimer=setTimeout(()=>$('#added').textContent='',2200)
 }
 function reveal(){
  const row=rows.children[focus];if(!row)return
  const y=row.offsetTop,h=$('#scale').offsetHeight
  if(y<scroll.scrollTop+h)scroll.scrollTop=y-h
  if(y+row.offsetHeight>scroll.scrollTop+scroll.clientHeight)scroll.scrollTop=y+row.offsetHeight-scroll.clientHeight
  follow()
 }
 function duplicate(){const c=current();if(c)add(c.id,c.start+c.duration,c)}
 function remove(){
  if(!current())return
  changed(()=>{seq.clips.splice(focus,1);focus=Math.min(focus,seq.clips.length-1)})
 }
 function toggle(i=focus){if(seq.clips[i])changed(()=>{seq.clips[i].muted=!seq.clips[i].muted})}
 function reorder(dir){
  if(!seq.clips[focus+dir])return
  changed(()=>{const [c]=seq.clips.splice(focus,1);focus+=dir;seq.clips.splice(focus,0,c)});reveal()
 }
 function setActive(i){
  if(solo)stop()
  focus=i
  Array.from(rows.children).forEach((el,j)=>el.classList.toggle('selected',i===j))
  inspector();dirty=true
 }
 function geometry(i){
   const c=seq.clips[i],el=rows.children[i].querySelector('.clip')
   const at=c.start+anchor(c,inputs)
   el.style.left=pct(at);el.style.width=pct(c.duration)
   annotate(el.parentElement,c,inputs,span)
   el.title=meta(c.id)[0]+' · '+(c.response?.wait?c.response.wait+' · ':'')+secs(at)+'–'+secs(end(c))+' s'
 }
 function timeline(){
  span=Math.max(seq.length,...seq.clips.map(end))
  time=Math.min(time,span)
  rows.innerHTML=seq.clips.map((c,i)=>{
    const [name,g]=meta(c.id),[symbol,col]=design[g]
    return '<div class="lane '+(i===focus?'selected ':'')+(c.muted?'muted':'')+'" style="--tint:'+col+'" data-row="'+i+'"><div class="trackName" tabindex="0" role="button" title="Inspect '+escape(name)+'">'+sym(symbol,16)+'<span>'+escape(name)+'</span><button data-mute title="'+(c.muted?'Enable':'Mute')+' track">'+sym(c.muted?'off':'eye',15)+'</button></div><div class="rail"><div class="clip" tabindex="0" role="button" aria-label="'+escape(name)+'"><u data-edge="left"></u>'+wave(c)+'<b>'+escape(name)+'</b><u data-edge="right"></u></div></div></div>'
  }).join('')||'<div class="empty">Add a feedback to start your timeline.</div>'
  seq.clips.forEach((_,i)=>geometry(i))
  $('#trackCount').textContent=seq.clips.length
  $('#length').textContent=clock(span)
  $('#title span').textContent=seq.name
  $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length
  resize()
 }
 function resize(){
  labels=$('#add').offsetWidth
  width=Math.max(40,(scroll.clientWidth-labels)*zoom)
  tracks.style.width=labels+width+'px'
  const step=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000,10000,15000,30000,60000,120000,300000,600000,1200000,3000000,6000000,12000000,30000000].find(v=>v*width/span>=68)||600000
  tracks.style.setProperty('--tick',step*width/span+'px')
  let html=''
  for(let j=0;j*step/5<=span;j++){
    const t=j*step/5,major=j%5===0
    html+='<i style="height:'+(major?9:4)+'px;left:'+pct(t)+'"></i>'
    if(major&&(t===0||t<span-23*span/width))html+='<b style="left:'+pct(t)+';'+(t===0?'transform:none;padding-left:6px':'')+'">'+Number((t/1000).toFixed(3))+'s</b>'
  }
  ruler.innerHTML=html
  $('#zoom').value=zoom;paintRange($('#zoom'));position()
 }
 const observer=new ResizeObserver(()=>{resize();dirty=true});observer.observe(scroll);observer.observe($('#stage'))
 function position(){
   $('#now').textContent=clock(time)
   const x=time/span*width
   $('#cursor').style.left=labels+Math.min(width-2,x)+'px'
   $('#cursor').style.visibility=x<scroll.scrollLeft?'hidden':'visible'
 }
 listen(scroll,'scroll',position)
 function follow(){
  const x=time/span*width
  if(x<scroll.scrollLeft||x>scroll.scrollLeft+scroll.clientWidth-labels-5)scroll.scrollLeft=Math.max(0,x-(scroll.clientWidth-labels)*.55)
 }
 function setZoom(v){
  zoom=clamp(v,1,6);resize();follow()
 }
 click('#fit',()=>setZoom(1));click('#in',()=>setZoom(zoom+.5));click('#out',()=>setZoom(zoom-.5))
 listen('#zoom','input',e=>setZoom(+e.target.value))
 click('#snap',()=>{$('#snap').setAttribute('aria-pressed',snap=!snap)})
 const snapTime=(v,e)=>Math.round(v/(snap&&!e.shiftKey?50:1))*(snap&&!e.shiftKey?50:1)
 const at=e=>clamp(snapTime((e.clientX-ruler.getBoundingClientRect().left)/width*span,e),0,span)
 let draggedId=0
 listen('#tree','dragstart',e=>{
  draggedId=Number(e.target.dataset.id)
  if(!draggedId)return
  e.dataTransfer.setData('text/plain',String(draggedId));e.dataTransfer.effectAllowed='copy'
 })
 function clearDrop(){draggedId=0;$('#dropLine').style.display='none'}
 listen('#tree','dragend',clearDrop)
 listen(scroll,'dragover',e=>{
  if(!draggedId)return
  e.preventDefault();e.dataTransfer.dropEffect='copy'
  $('#dropLine').style.display='block';$('#dropLine').style.left=labels+at(e)*width/span+'px'
 })
 listen(scroll,'drop',e=>{
  e.preventDefault()
  if(draggedId)add(draggedId,at(e))
  clearDrop()
 })
 click(rows,e=>{
   const row=e.target.closest('.lane');if(!row)return
   const i=Number(row.dataset.row)
   if(e.target.closest('[data-mute]')){toggle(i);return}
   if(e.target.closest('.trackName')){
    setActive(i)
    if(innerWidth<=1020)drawer('inspect')
   }
 })
 listen(scroll,'pointerdown',e=>{
  if(e.button!==0)return
  const el=e.target.closest('.clip')
  if(!el&&!e.target.closest('.rail,#ruler'))return
  if(drag)return
  e.preventDefault();stop()
  if(el){
    el.focus({preventScroll:true})
    const i=Number(el.closest('.lane').dataset.row);setActive(i)
    drag={x:e.clientX,clip:{...current()},target:current(),edge:e.target.dataset.edge,changed:false}
  }else{document.activeElement?.blur();drag={scrub:true};seek(at(e))}
  drag.pointer=e.pointerId
  scroll.setPointerCapture(e.pointerId)
 })
 listen(scroll,'pointermove',e=>{
  if(drag?.pointer!==e.pointerId)return
  if(drag.scrub){seek(at(e));return}
  if(!drag.changed&&Math.abs(e.clientX-drag.x)<2)return
  if(drag.target!==current())return
  const delta=(e.clientX-drag.x)*span/width,base=drag.clip,c={...base}
  if(drag.edge==='left'){
   c.start=clamp(snapTime(base.start+delta,e),0,base.start+base.duration-MIN)
   c.duration=base.duration+base.start-c.start
  }else if(drag.edge==='right')c.duration=clamp(snapTime(base.start+base.duration+delta,e)-base.start,MIN,Math.min(seq.length,span-anchor(c,inputs))-base.start)
  else c.start=clamp(snapTime(base.start+delta,e),0,Math.min(seq.length,span-anchor(c,inputs))-base.duration)
  if(c.start===current().start&&c.duration===current().duration)return
  if(!drag.changed){remember();drag.changed=true;poster=false}
  Object.assign(current(),c)
  geometry(focus)
  $('#start').value=secs(c.start);$('#duration').value=secs(c.duration)
  dirty=true;fresh=true
 })
 function release(e){
  if(!drag||e&&e.pointerId!==drag.pointer)return
  if(drag.changed){if(current().response)timeline();dirtyDraft=true;$('#undo').disabled=false;$('#redo').disabled=true;persist()}
  const ended=drag;drag=null
  if(scroll.hasPointerCapture(ended.pointer))scroll.releasePointerCapture(ended.pointer)
  if(e?.type==='lostpointercapture'&&!ended.changed&&!ended.scrub&&innerWidth<=1020)drawer('inspect')
 }
 listen(scroll,'lostpointercapture',release)
 listen(scroll,'pointercancel',release)
 function inspector(){
  const c=current(),area=$('#props')
  $('#reset').disabled=!c
  $('#solo').disabled=!c||c.muted
  if(!c){area.innerHTML='<div class="empty">Select a clip to edit its timing and feedback.</div>';return}
  const [name,group,desc,,fields]=meta(c.id),[label,,options]=fields[0],[glyph,col]=design[group],list=Array.isArray(options)
  area.style.setProperty('--tint',col)
  const field=(id,title,value)=>'<label>'+title+'<div class="field"><input type="number" min="'+(id==='start'?0:.001)+'" max="600" step="0.001" id="'+id+'" value="'+secs(value)+'"><span>s</span></div></label>'
  const ease=curves[c.ease],points=Array.from({length:41},(_,i)=>(i*1.4)+','+(22-20*ease(i/40))).join(' ')
  area.innerHTML='<div class="selection"><i class="tile">'+sym(glyph,21)+'</i><div><strong>'+escape(name)+'</strong><small>'+group+'</small></div><div class="push"></div><button id="enable" role="switch" aria-checked="'+!c.muted+'" title="Enable clip"><i class="switch"></i></button></div><p>'+escape(desc)+'</p>'+
   '<div class="pair">'+field('start','Start',c.start)+field('duration','Duration',c.duration)+'</div>'+
   (canWrite(c.id)?'<label class="param">Custom text<input id="copyText" maxlength="48" placeholder="Use default"></label>':'')+
   '<label class="param">'+label+(list?'<select id="value">'+options.map((n,i)=>'<option value="'+i+'">'+escape(n)+'</option>').join('')+'</select>':'<output></output><input id="value" type="range" min="'+(options?.min??0)+'" max="'+(options?.max??100)+'" step="'+(options?.step??1)+'">')+'</label>'+
   (isTrigger(c.id)?'':'<div class="ease"><label>Timing curve<select id="ease">'+Object.keys(curves).map(x=>'<option>'+x+'</option>').join('')+'</select></label><svg class="curve" viewBox="0 0 56 24" preserveAspectRatio="none"><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>')+
   '<div class="cliptools"><button id="duplicate">'+sym('copy',15)+'Duplicate</button>'+tool('raise','up','Move up')+tool('lower','down','Move down')+tool('delete','trash','Remove clip')+'</div><div id="status"></div>'
  responseEditor({area,c,inputs,playhead:()=>time,commit(response){
   const y=area.scrollTop
   changed(()=>{if(response)c.response=response;else delete c.response})
   area.scrollTop=y
  },simulate(name,ms){
   if(name){
    if(!Number.isInteger(ms)||ms<0||ms>MAX)throw Error('Use a signal time from 0 to 600000 ms.')
    inputs.signals.set(name,ms);timeline()
   }
   fresh=true
  }})
  $('#enable').onclick=()=>toggle()
  if($('#copyText')){
   const text=$('#copyText');text.value=c.text||''
   text.onchange=()=>changed(()=>{c.text=text.value})
   text.onkeydown=e=>{if(e.key==='Enter')text.blur()}
  }
  $('#raise').onclick=()=>reorder(-1);$('#lower').onclick=()=>reorder(1)
  $('#raise').disabled=!focus;$('#lower').disabled=focus===seq.clips.length-1
  $('#duplicate').onclick=duplicate;$('#delete').onclick=remove
  for(const key of ['start','duration']){
   const input=$('#'+key)
   input.onchange=()=>{
    const v=Math.round(input.valueAsNumber*1000)
    if(!Number.isFinite(v)){input.value=secs(c[key]);return}
    changed(()=>c[key]=clamp(v,key==='start'?0:MIN,MAX-(key==='start'?c.duration:c.start)))
   }
   input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
  }
  const value=$('#value');value.value=c.value
  const update=()=>{paintRange(value);$('#props output').textContent=c.value+(options?.unit??'%')}
  if(!list)update()
  let editing=false
  value.oninput=()=>{
   if(!editing){if(solo)stop();remember();editing=true}
   c.value=Number(value.value);dirty=true;dirtyDraft=true
   if(!list)update()
   if(!playing||!isTrigger(c.id))fresh=true
   $('#undo').disabled=false;$('#redo').disabled=true
  }
  value.onchange=()=>{editing=false;persist()}
  if($('#ease')){$('#ease').value=c.ease;$('#ease').onchange=e=>changed(()=>c.ease=e.target.value)}
 }
 click('#reset',()=>{const c=current();if(c)changed(()=>{delete c.text;delete c.response;Object.assign(c,clip(c.id,c.start,Math.min(MAX-c.start,meta(c.id)[4][1][1])))})})
 function redraw(){
  fresh=true;dirty=true
  timeline();inspector()
 }

 function stop(){
  release()
  $('#added').textContent=''
  if(solo){
   solo=null;fresh=true
   $('#solo').setAttribute('aria-pressed','false')
   $('#solo').textContent='Preview clip'
  }
  if(playing){preview.suspend();playing=false;persist()}
  dirty=true
  $('#play').innerHTML=sym('play');$('#play').classList.remove('playing');$('#play').title='Play (Space)'
  $('#play').setAttribute('aria-label','Play')
 }
 function seek(ms){
  poster=false;time=clamp(Math.round(ms),0,span);position();dirty=true;fresh=true
 }
 function startPlayback(){
  release()
  $('#added').textContent=''
  if(fresh){preview.clear();fresh=false}
  preview.resume();playing=true;lastStamp=null;dirty=true
  const action=solo?'Stop clip preview':'Pause'
  $('#play').classList.add('playing');$('#play').innerHTML=sym(solo?'stop':'pause');$('#play').title=action+' (Space)';$('#play').setAttribute('aria-label',action)
 }
 function play(){
  if(playing){stop();return}
  if(!seq.clips.length){search();return}
  if(poster||time>=Math.max(0,...seq.clips.map(end))){seek(0);follow()}
  startPlayback()
 }
 click('#playAll',()=>{goHome();play()})
 // Solo playback uses a separate clock so the next insertion stays at the playhead.
 click('#solo',()=>{
  if(solo){stop();return}
  const clip=current()
  if(!clip||clip.muted)return
  if(!feel){notify('Turn FEEL on to preview this clip.');return}
  stop();solo={clip,elapsed:0};fresh=true
  $('#solo').setAttribute('aria-pressed','true')
  $('#solo').textContent='Stop clip'
  startPlayback()
 })
 function jump(ms){stop();seek(ms);follow()}
 function goHome(){jump(0)}
 function goEnd(){jump(span)}
 function expand(){
  drawer()
  document.body.classList.toggle('expanded')
  const full=document.body.classList.contains('expanded')
  $('#expand').innerHTML=full?sym('contract')+'Exit preview':sym('expand')
  $('#expand').title=full?'Exit preview (Esc)':'Expand preview (E)'
  $('#expand').setAttribute('aria-label',$('#expand').title)
  for(const sel of ['header','#bank','#inspect','#length'])$(sel).inert=full
  if(full){
   $('.stagebar').prepend($('#openBank'))
   $('#home').before($('#sound'),$('#feel'))
   $('#expand').focus()
  }else{
   $('header').prepend($('#openBank'))
   $('header').append($('#sound'),$('#feel'))
  }
 }
 click('#play',play);click('#back',goHome);click('#forward',goEnd)
 click('#home',()=>{preview.home();dirty=true});click('#expand',expand)
 for(const evt of ['wheel','pointermove','loadeddata','seeked','rendererchange']){
  $('#viewport').addEventListener(evt,()=>{dirty=true},{signal,capture:true})
 }
 $('#layers').addEventListener('loadeddata',()=>{dirty=true},{capture:true,signal})
 click('#loop',()=>$('#loop').setAttribute('aria-pressed',loop=!loop))
 showSwitches(feel,mute)
 click('#feel',()=>{feel=!feel;showSwitches(feel,mute);fresh=true})
 click('#sound',()=>{mute=!mute;showSwitches(feel,mute);fresh=true})
 click('#undo',()=>history(undo,redo));click('#redo',()=>history(redo,undo))
 function tick(stamp){
   if(!playing&&!dirty&&!fresh){
    frame=requestAnimationFrame(tick);return
   }
   if(playing){
    // Always render the launch position once, even when the first frame is late.
    const delta=lastStamp===null?0:Math.max(0,stamp-lastStamp)*rate
    lastStamp=stamp
    if(solo){
     solo.elapsed+=delta
     if(solo.elapsed>=end(solo.clip)-solo.clip.start-anchor(solo.clip,inputs))stop()
    }else{
     time+=delta
     if(time>=span){
       if(loop){time%=span;fresh=true}
       else{time=span;stop()}
     }
     position()
     if(zoom>1)follow()
    }
   }
   if(fresh){preview.clear();fresh=false}
   const report=preview.render(solo?[solo.clip]:seq.clips,solo?solo.clip.start+anchor(solo.clip,inputs)+solo.elapsed:time,{inputs,feel,mute,playing,reduce:reduced,haptics,selected:current(),scrub:!playing,rate})
   if($('#status')){
     const state=!feel?'Feedbacks off':!current()?'':current().muted?'Muted':solo?'Previewing clip':report.status||((time<current().start+anchor(current(),inputs))?'Starts at '+secs(current().start+anchor(current(),inputs))+' s':time>=end(current())?'Clip ended':'Active')
     if($('#status').textContent!==state)$('#status').textContent=state
   }
   $('#stage').dataset.active=report.active
   $('#stage').dataset.passes=report.passes||0
   if(!prev)prev=stamp
   frames++
   if(!playing){
    $('#frames').innerHTML=sym('pulse',15)+report.active+' active'
    prev=0;frames=0
   }else if(stamp-prev>=700){$('#frames').innerHTML=sym('pulse',15)+Math.round(1000*(frames-1)/(stamp-prev))+' FPS';frames=1;prev=stamp}
   dirty=false;frame=requestAnimationFrame(tick)
 }
 const {dialog,warn}=dialogTools(signal,stop)
 function confirmAction(label,description,action,accept){
   dialog(label,'<p>'+escape(description)+'</p><footer>'+buttons('abort','Cancel')+buttons('accept',action,'danger')+'</footer>')
   $('#abort').onclick=()=>modal.close()
   $('#accept').onclick=accept
 }
 function promptField(label,caption,initial,button,act,num=false){
   dialog(label,'<form><label>'+caption+'<input id="entry" required autocomplete="off" '+(num?'type="number" min="0.001" max="600" step="0.001"':'maxlength="64"')+'></label><footer><button class="primary">'+button+'</button></footer></form>')
   const el=$('#entry');el.value=initial;el.focus();el.select()
   $('#modal form').onsubmit=e=>{
     e.preventDefault()
     if(!el.value.trim())return warn('Enter a name.')
     act(el.value.trim())
   }
 }
 function save(){
   promptField('Save preset','Preset name',seq.name,'Save preset',name=>{
    const bank=storage.list(),index=bank.findIndex(r=>r.name.toLowerCase()===name.toLowerCase())
    const write=()=>{
     const next={...seq,name}
     bank[index<0?bank.length:index]=next
     if(!storage.write('presets',bank)){
       warn('Local storage unavailable. Export the sequence from Presets.');return
     }
     seq.name=name;dirtyDraft=false;persist();$('#title span').textContent=name
     modal.close();notify('Saved “'+name+'”')
    }
    if(index!==-1)confirmAction('Replace preset?','A saved preset named “'+name+'” already exists.','Replace',write)
    else write()
   })
 }
 function open(data){
  const apply=()=>{
   remember();seq=structuredClone(data);focus=seq.clips.length?0:-1
   dirtyDraft=false;poster=false;time=0;zoom=1;scroll.scrollTop=0;scroll.scrollLeft=0
   modal.close();preview.home();redraw();persist()
  }
  if(dirtyDraft)confirmAction('Switch sequence?','The current sequence has unsaved changes. You can undo this switch.','Switch',apply)
  else apply()
 }
 function presets(){
  const saved=storage.list()
  const list=(items,custom)=>items.map((s,i)=>'<div class="presetRow"><button data-pick="'+(custom?'s':'e')+i+'">'+escape(s.name)+'<small>'+s.clips.length+' clips · '+secs(s.length)+' s</small></button><button data-insert="'+(custom?'s':'e')+i+'" title="Insert at playhead" aria-label="Insert '+escape(s.name)+'">'+sym('plus')+'</button>'+(custom?tool('export'+i,'download','Export preset')+tool('remove'+i,'trash','Delete preset'):'')+'</div>').join('')
  dialog('Presets','<button class="primary" id="new">'+sym('plus')+'New sequence</button><p style="margin-top:14px">Select a preset to open it, or use + to insert its clips at the playhead.</p><h4>Saved on this device</h4>'+
   (list(saved,true)||'<p>Save a preset to reuse it here.</p>')+
   '<h4>Starter presets</h4>'+list(examples,false)+'<footer><input type="file" id="file" accept=".json,application/json" hidden>'+buttons('import','Import JSON')+buttons('export',sym('download')+'Export current')+'</footer>')
  $('#new').onclick=()=>open(sequence('Untitled'))
  $('#export').onclick=()=>storage.download(seq)
  $('#import').onclick=()=>$('#file').click()
  $('#file').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{
    if(file.size>2000000)throw Error('Preset files must be under 2 MB.')
    open(validate(JSON.parse(await file.text())))
   }catch(err){warn(err instanceof SyntaxError?'Unable to read preset JSON.':err.message)}
   e.target.value=''
  }
  saved.forEach((s,i)=>{
    $('#export'+i).onclick=()=>storage.download(s)
    $('#remove'+i).onclick=()=>confirmAction('Delete preset?','Delete “'+s.name+'” from this browser?','Delete',()=>{
      if(!storage.write('presets',saved.filter((v,j)=>i!==j)))return warn('Could not update preset storage.')
      presets()
    })
  })
  modal.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.pick;open((k[0]==='s'?saved:examples)[Number(k.slice(1))])
  })
  modal.querySelectorAll('[data-insert]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.insert,item=(k[0]==='s'?saved:examples)[Number(k.slice(1))]
    const offset=Math.round(time)
    if(!item.clips.length)return warn('This preset is empty.')
    if(offset+item.length>MAX||seq.clips.length+item.clips.length>512)return warn('The combined sequence exceeds 10 minutes or 512 clips.')
    modal.close()
    changed(()=>{
     focus=seq.clips.length
     for(const c of item.clips)seq.clips.push({...c,start:offset+c.start})
     seq.length=Math.max(seq.length,offset+item.length)
    })
    reveal()
  })
 }
 click('#presets',presets);click('#save',save)
 click('#downloadSkill',()=>{stop();openSkillDownload({seq})})
 click('#ai',()=>gameKit(seq,{dialog,buttons,icon,warn,open}))
 click('#title',()=>promptField('Rename sequence','Sequence name',seq.name,'Rename',name=>{changed(()=>seq.name=name);modal.close()}))
 click('#length',()=>promptField('Sequence length','Duration in seconds',secs(seq.length),'Apply',s=>{
   const v=Math.round(s*1000)
   if(v<maxEnd())return warn('Move or trim clips ending after '+s+' s first.')
   changed(()=>seq.length=v);modal.close()
 },true))
 click('#help',()=>{
  const keys=[['Play / pause','Space'],['Beginning / end','Home · End'],['Step 50 ms','← →'],['Move selected clip','Shift + ← →'],['Duplicate / delete','Ctrl+D · Del'],['Undo / redo','Ctrl+Z · Ctrl+Shift+Z'],['Save preset','Ctrl+S'],['Search feedbacks','/'],['Loop · Snap · Sound','L · S · M'],['Toggle EverFeel','F'],['Expand preview','E']]
  dialog('Shortcuts & settings','<p>Drag a clip to move it. Drag its edges to trim. Hold Shift while dragging for finer timing.</p>'+keys.map(([label,k])=>'<div class="rule">'+label+'<div class="push"></div><kbd>'+k+'</kbd></div>').join('')+
    '<div class="rule"><label>Playback speed</label><div class="push"></div><select style="width:90px" id="speed">'+[.25,.5,1,1.5,2].map(v=>'<option value="'+v+'">'+v+'×</option>').join('')+'</select></div>'+
    ['Reduce motion','Allow device vibration'].map((t,i)=>'<div class="rule">'+t+'<div class="push"></div><button role="switch" aria-label="'+t+'" id="pref'+i+'" aria-checked="'+(i?haptics:reduced)+'"><i class="switch"></i></button></div>').join(''))
  $('#speed').value=rate;$('#speed').onchange=e=>{rate=Number(e.target.value);fresh=true}
  $('#pref0').onclick=e=>{e.currentTarget.setAttribute('aria-checked',reduced=!reduced);fresh=true}
  $('#pref1').onclick=e=>{e.currentTarget.setAttribute('aria-checked',haptics=!haptics);fresh=true}
 })
 listen(document,'keydown',e=>{
  if(!modal.open&&(e.ctrlKey||e.metaKey)&&e.code==='KeyS'){
    e.preventDefault();e.target.blur?.();save();return
  }
  if(modal.open||e.target.matches('input,select,textarea'))return
  if(e.key==='Escape'){if(document.body.classList.contains('expanded'))expand();else drawer();return}
  if(e.altKey)return
  const ctrl=e.ctrlKey||e.metaKey
  if(e.code==='Space'&&(e.target.matches('[data-group]')||e.target.matches('button:focus-visible')&&e.target!==$('#play')&&!ctrl&&keyboardFocus))return
  if(e.key==='Enter'&&e.target.matches('.clip,.trackName')){
    if(e.repeat)return
    setActive(Number(e.target.closest('.lane').dataset.row))
    if(innerWidth<=1020)drawer('inspect')
    return
  }
  const step=sign=>{
    if(e.shiftKey&&current())changed(()=>current().start=clamp(current().start+50*sign,0,MAX-current().duration))
    else jump(clamp(time+50*sign,0,span))
  }
  const fn=ctrl?{KeyD:duplicate,KeyS:save,KeyZ:()=>e.shiftKey?history(redo,undo):history(undo,redo),KeyY:()=>history(redo,undo)}[e.code]:
   {Home:goHome,End:goEnd,ArrowRight:()=>step(1),ArrowLeft:()=>step(-1),Space:play,KeyM:()=>$('#sound').click(),KeyL:()=>$('#loop').click(),
   KeyF:()=>$('#feel').click(),KeyE:expand,KeyS:()=>$('#snap').click(),Delete:remove,Backspace:remove,Slash:search}[e.code]
  if(fn){e.preventDefault();if(!e.repeat||e.code.startsWith('Arrow'))fn()}
 })
 listen(document,'visibilitychange',()=>{if(document.hidden)stop()})
 let keyboardFocus=false
 listen(document,'keydown',e=>{if(e.key==='Tab')keyboardFocus=true})
 listen(document,'pointerdown',()=>keyboardFocus=false)
 listen(window,'resize',()=>{if(innerWidth>1020||innerWidth>780&&document.body.classList.contains('libraryOpen'))drawer()})
 mountSwarm({signal,settings:()=>({feel,mute,reduce:reduced}),pause:stop,edit:data=>open(validate(data))})
 tree();redraw();reveal();$('#dirty').classList.toggle('changed',dirtyDraft)
 // A Stations import uses the same draft confirmation and undo path as Studio.
 if(window.history.state?.everfeelImport){
  const {everfeelImport,...state}=window.history.state
  window.history.replaceState(state,'')
  try{open(validate(everfeelImport))}catch(err){notify(err.message)}
 }
 tick(performance.now())
 return {reduced:()=>reduced,dispose(){
  cancelAnimationFrame(frame)
  release()
  if(document.body.classList.contains('expanded'))expand()
  workspace.draft={seq,focus,time,poster,dirty:dirtyDraft}
  persist()
  clearTimeout(noteTimer);clearTimeout(addedTimer)
  ctrl.abort();observer.disconnect();preview.dispose()
  modal.close()
 }}
}
