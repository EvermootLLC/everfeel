import {responseAt} from './game-response.js'
import {normalizeResponse} from './kit/response.mjs'

export const anchor=(clip,inputs)=>clip.response?.wait?(inputs.signals.get(clip.response.wait)??0):0
export function clipEnd(c,inputs){
 const r=c.response
 return c.start+anchor(c,inputs)+c.duration+(r?.repeat||0)*(c.duration+(r?.gap||0))
}
export function annotate(rail,c,inputs,length){
 rail.querySelectorAll('.repeatGhost,.markerFlag').forEach(e=>e.remove())
 const r=c.response
 if(!r)return
 const offset=anchor(c,inputs)
 if(r.wait){
  const marker=document.createElement('span')
  marker.className='markerFlag'
  marker.textContent=r.wait
  marker.title=r.wait+' · simulated at '+offset+' ms'
  marker.style.left=offset/length*100+'%'
  rail.append(marker)
 }
 for(let i=1;i<=r.repeat;i++){
  const at=offset+c.start+i*(c.duration+(r.gap||0))
  if(at>=length)break
  const ghost=document.createElement('div')
  ghost.className='repeatGhost'
  ghost.style.left=at/length*100+'%'
  ghost.style.width=Math.min(c.duration,length-at)/length*100+'%'
  rail.append(ghost)
 }
}
const config=[
 ['priority','Priority',0,100,1,0],['cooldown','Cooldown · ms',0,60000,1,0],
 ['threshold','Threshold',0,1,.01,0],['ceiling','Ceiling',0,1,.01,1],
 ['range','Range · units',0,100000,.1,0],['timeout','Timeout · ms',1,60000,1,5000],
 ['repeat','Extra plays',0,32,1,0],['gap','Gap · ms',0,60000,1,0],
 ['frequency','Frequency · Hz',.1,30,.1,4],['damping','Damping',0,2,.01,.55],['limit','Travel limit',.01,5,.01,1]
]
export function responseEditor({area,c,inputs,commit,simulate,playhead}){
 const panel=document.createElement('details')
 panel.className='adaptive'
 panel.open=inputs.open||false
 panel.addEventListener('toggle',()=>{if(panel.isConnected)inputs.open=panel.open})
 const r=c.response||{}
 const num=name=>{
  const [,label,min,max,step,value]=config.find(row=>row[0]===name)
  return '<label>'+label+'<input data-field="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(r[name]??r.spring?.[name]??value)+'"></label>'
 }
 panel.innerHTML=`<summary>Adaptive response <span>${c.response?'Custom':'Default'}</span></summary>
 <div class="adaptRows">
 <div class="pair"><label>Channel<input type="text" data-field="channel" maxlength="64" placeholder="main"></label><label>Curve<select data-field="curve"><option value="linear">Linear</option><option value="ease-in">Ease in</option><option value="ease-out">Ease out</option><option value="smooth">Smooth</option></select></label></div>
 <div class="pair">${num('priority')}${num('cooldown')}</div>
 <div class="pair">${num('threshold')}${num('ceiling')}</div>
 <div class="pair">${num('range')}<label class="adaptCheck"><input data-field="reverse" type="checkbox">Reverse</label></div>
 <div class="pair">${num('repeat')}${num('gap')}</div>
 <div class="pair"><label>Wait for signal<input type="text" maxlength="64" data-field="wait" placeholder="None"></label>${num('timeout')}</div>
 <small>Signal names shift the start to the matching game event. Zero range disables falloff.</small>
 <label class="adaptCheck"><input data-field="spring" type="checkbox">Momentum spring</label>
 <div class="springSettings"><div class="pair">${num('frequency')}${num('damping')}</div>${num('limit')}<small>Use a spring, transform or compatible game adapter.</small></div>
 <div class="adaptiveError" role="alert"></div>
 <div class="pair"><button id="applyResponse" class="primary">Apply</button><button id="clearResponse">Clear</button></div>
 <div class="testInputs">
 <b>Test inputs</b><output id="mappedForce"></output>
 <svg viewBox="0 0 200 50" role="img" aria-label="Intensity response"><path d="M0 25H200M100 0V50" stroke="#343942" fill="none"/><polyline stroke="currentColor" stroke-width="2" fill="none"/><circle r="3" fill="#fff"/></svg>
 <label>Intensity <span id="testPercent"></span><input id="testForce" type="range" min="0" max="100" value="${Math.round(inputs.intensity*100)}"></label>
 <label>Distance · units<input id="testDistance" type="number" min="0" max="100000" step=".1" value="${inputs.distance}"></label>
 <div id="markerInputs"><label>Signal at · ms<input id="testMarker" type="number" min="0" max="600000" step="1" value="${anchor(c,inputs)}"></label><button id="markNow">Use playhead</button></div>
 <small>Preview only. The game supplies these inputs during play.</small></div></div>`
 area.querySelector('.cliptools').before(panel)
 const q=s=>panel.querySelector(s),field=name=>q('[data-field="'+name+'"]')
 field('curve').value=r.curve||'linear'
 field('channel').value=r.channel||''
 field('wait').value=r.wait||''
 field('spring').checked=!!r.spring
 field('reverse').checked=!!r.reverse
 const error=msg=>q('.adaptiveError').textContent=msg
 function read(){
  const next={}
  for(const row of config.slice(0,8)){
   const key=row[0],baseValue=row[5]
   const v=field(key).valueAsNumber
   if(v!==baseValue)next[key]=v
  }
  for(const key of ['channel','wait'])if(field(key).value.trim())next[key]=field(key).value.trim()
  if(field('curve').value!=='linear')next.curve=field('curve').value
  if(field('reverse').checked)next.reverse=true
  if(field('spring').checked)next.spring=Object.fromEntries(config.slice(8).map(([key])=>[key,field(key).valueAsNumber]))
  return normalizeResponse(next)
 }
 function graph(){
  q('.springSettings').hidden=!field('spring').checked
  q('#markerInputs').hidden=!r.wait
  let response=r
  try{response=read();error('')}catch(e){error(e.message)}
  const value=n=>responseAt({intensity:n,distance:inputs.distance},response).intensity
  const force=value(inputs.intensity)
  q('#mappedForce').textContent=Math.round(force*100)+'% out'
  q('#testPercent').textContent=Math.round(inputs.intensity*100)+'%'
  q('#testForce').style.setProperty('--pc',q('#testPercent').textContent)
  q('polyline').setAttribute('points',Array.from({length:101},(_,i)=>(2+i*1.96)+','+(46-42*value(i/100))).join(' '))
  q('circle').setAttribute('cx',2+196*inputs.intensity)
  q('circle').setAttribute('cy',46-42*force)
 }
 panel.oninput=e=>{
  if(e.target.id==='testForce'||e.target.id==='testDistance'){
   inputs.intensity=+q('#testForce').value/100
   inputs.distance=Math.max(0,Math.min(+q('#testDistance').value,100000))
   simulate()
  }
  graph()
 }
 function apply(reset=false){
  try{
   const next=reset?{}:read()
   commit(Object.keys(next).length?next:undefined)
  }catch(e){error(e.message)}
 }
 q('#applyResponse').onclick=()=>apply()
 q('#clearResponse').onclick=()=>apply(true)
 function setMarker(ms){
  try{simulate(r.wait,ms);error('')}catch(e){error(e.message)}
  q('#testMarker').value=anchor(c,inputs)
 }
 q('#testMarker').onchange=e=>setMarker(e.target.valueAsNumber)
 q('#markNow').onclick=()=>setMarker(Math.round(playhead()))
 graph()
}
