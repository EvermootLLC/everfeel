import {createEverFeel} from './game-runtime.js'
import {describe,validate,compile} from './author.mjs'
import {reviewPlan} from './skill/everfeel/scripts/director.mjs'

// Exercise the actual scheduler on an isolated player. Stand-in adapters count
// deliveries, so probes cannot actuate motors, play sounds or call into the host.
function stress(presets){
 const checks=[],errors=[]
 const test=(name,fn)=>{
  try{if(!fn())throw Error(name);checks.push(name)}
  catch(e){errors.push(name+' · '+e.message)}
 }
 const hits=[]
 const adapters={}
 function probe({context,effect}){
  hits.push({event:context.event,id:context.eventId,key:effect.key})
  return {}
 }
 for(const preset of Object.values(presets))for(const c of preset.clips)adapters[describe(c.id).key]=probe
 adapters['named-event']=probe
 const fresh=()=>createEverFeel({scene:{isScene:true},camera:{isCamera:true},renderer:{render(){}},adapters,maxActive:4})
 const fixture=(response={})=>compile({name:'Timing',clips:[{effect:'named-event',at:15,duration:45,response}]})
 function exercise(name,fn){
  const player=fresh()
  hits.length=0
  try{test(name,()=>fn(player))}finally{player.dispose()}
 }
 exercise('Crossed short cue',p=>{
  p.bind('short',fixture());p.play('short',{eventId:'one'});p.render(.08);p.render(.04)
  return hits.length===1
 })
 exercise('Priority under load',p=>{
  p.bind('critical',fixture({priority:90}));p.bind('minor',fixture({priority:1}))
  p.play('critical')
  for(let i=0;i<13;i++)p.play('minor',{eventId:i})
  p.render(.02)
  return p.activeCount<=4&&hits.some(r=>r.event==='critical')
 })
 exercise('Replay protection',p=>{
  p.bind('contact',fixture());const ok=p.play('contact',{eventId:1})
  return ok&&!p.play('contact',{eventId:1})
 })
 exercise('Wait and cancel',p=>{
  p.bind('gate',fixture({wait:'impact',timeout:500}))
  const a=p.play('gate',{eventId:1}),b=p.play('gate',{eventId:2})
  p.render(.04);a.stop();b.signal('impact');p.render(.02)
  return hits.length===1&&hits[0].id===2
 })
 exercise('Bypass and restart',p=>{
  p.bind('cue',fixture());p.play('cue');p.setEnabled(false);p.render(.02)
  if(p.play('cue')||hits.length||p.activeCount)return false
  p.setEnabled(true);p.play('cue');p.render(.02);return hits.length===1
 })
 for(const [event,preset] of Object.entries(presets)){
  exercise('Lifecycle · '+event,p=>{
   p.bind(event,preset)
   p.setEnabled(false)
   if(p.play(event))return false
   p.setEnabled(true)
   const run=p.play(event,{eventId:1,distance:0,intensity:1})
   if(!run)return !preset.clips.some(c=>!c.muted&&(c.response?.ceiling??1)>0)
   for(const name of new Set(preset.clips.map(c=>c.response?.wait).filter(Boolean)))run.signal(name)
   p.render(.016);p.render(.083);p.setMuted(true);p.setReducedMotion(true);p.render(.017)
   p.setEnabled(false);p.render(.25)
   return p.activeCount===0
  })
 }
 return {passed:!errors.length,checks,errors,scope:'Isolated scheduler and preset lifecycle. Verify rendering and gameplay with a paired replay.'}
}

export function gameDirector(fx,options={}){
 const presets=()=>Object.fromEntries(fx.inspect().events.map(name=>[name,fx.getPreset(name)]))
 return {
  report(){
   const {trace}=fx.inspect()
   return {...reviewPlan(presets(),{...options,trace}),trace}
  },
  stress:()=>stress(presets())
 }
}

function download(name,record){
 const a=document.createElement('a')
 const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+'\n'],{type:'application/json'}))
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export function attachInspector(fx,options={}){
 const director=gameDirector(fx,options)
 const host=document.createElement('div')
 host.className='ef-dev'
 host.innerHTML=`<style>
.ef-dev{position:fixed!important;top:10px!important;right:10px!important;z-index:2147483600!important;width:auto!important;height:auto!important;font:13px/1.4 system-ui,sans-serif!important;text-align:left;color:#e7e6e2;pointer-events:auto!important;color-scheme:dark;letter-spacing:normal}
.ef-dev *{box-sizing:border-box}
.ef-dev [hidden]{display:none!important}
.ef-dev :is(button,input,select){position:static!important;display:inline-flex;align-items:center;justify-content:center;height:32px!important;min-width:0;width:auto;padding:5px 9px;border:1px solid #494a50;border-radius:6px;color:inherit;background:#1d2025;box-shadow:none;cursor:pointer;font:inherit;letter-spacing:normal;transform:none!important}
.ef-dev button:hover{border-color:#e8be72}
.ef-dev button:focus-visible,.ef-dev select:focus-visible,.ef-dev input:focus-visible{outline:2px solid #f4cc83}
.ef-dev #efInspectToggle{position:fixed!important;bottom:12px;right:12px;background:#111419;color:#ebc77f}
.ef-dev #everfeel-inspector{position:relative;width:min(340px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;padding:15px 16px;border-radius:12px;background:#111419fa;box-shadow:0 8px 36px #0008;border:1px solid #47443d}
.ef-dev .ef-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}
.ef-dev .ef-row>.ef-heading{all:unset;font:600 16px system-ui;flex:1;color:#ebc77f}
.ef-dev .ef-row>label{flex:1;display:block;color:#c9cbd1}
.ef-dev :is(input,select){width:100%;display:block;margin-top:3px}
.ef-dev #efSolo{display:inline-block;height:16px!important;width:16px;vertical-align:middle;accent-color:#e8be72}
.ef-dev #efApply{color:#21190e;background:#ebc77f;border-color:transparent}
.ef-dev .ef-log{font:12px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#d4dae2;max-height:144px;overflow:auto;background:#0a0c0e;padding:8px;border-radius:5px}
.ef-dev .ef-log:empty{display:none}
.ef-dev .ef-label{margin:14px 0 4px;color:#ebc77f;letter-spacing:.08em;font-size:11px;text-transform:uppercase}
.ef-dev #efNotice{color:#ebc77f;overflow-wrap:anywhere}
</style>
<button type="button" id="efInspectToggle" title="Inspect game feedback (I)">∞ Inspect</button>
<section id="everfeel-inspector" aria-label="Live EverFeel inspector" hidden>
<div class="ef-row"><span class="ef-heading">EverFeel · Live</span><button id="efClose" aria-label="Close inspector">Close</button></div>
<div id="efState"></div>
<div class="ef-row"><label>Event<select id="efEvent"></select></label><label>Layer<select id="efLayer"></select></label></div>
<div class="ef-row"><label>Value<input id="efStrength" type="number" step="1"></label><label>Duration (ms)<input id="efDuration" type="number" min="1" max="600000"></label><label>Priority<input id="efPriority" type="number" min="0" max="100"></label></div>
<label><input id="efSolo" type="checkbox"> Solo this layer until closed</label>
<div class="ef-row"><button id="efApply">Apply</button><button id="efRevert">Revert</button><button id="efExport">Save preset</button></div>
<div id="efNotice" role="status"></div>
<div class="ef-label">Recent cues</div><div class="ef-log" id="efTrace"></div>
<div class="ef-label">Game Feel Director</div>
<div class="ef-row"><button id="efAnalyze">Analyze</button><button id="efStress">Stress test</button><button id="efTraceSave">Save report</button></div>
<div id="efStressResult" class="ef-log"></div><div id="efReport" class="ef-log"></div>
</section>`
 document.body.append(host)
 const q=id=>host.querySelector('#ef'+id)
 const panel=host.querySelector('section'),events=q('Event'),layers=q('Layer')
 const original=new Map(),edits=new Map(),solos=new Map()
 const selected=()=>events.value
 const source=()=>edits.get(selected())||fx.getPreset(selected())
 let timer
 function display(){
  const s=fx.inspect()
  q('State').textContent=(s.enabled?'ON':'OFF')+' · '+s.active+' active · '+(s.muted?'Muted':'Sound on')+(s.reducedMotion?' · Reduced':'')
  const text=s.trace.slice(-35).reverse().map(r=>[r.event,r.reason,r.effect,r.channel,r.target,Number.isFinite(r.intensity)?r.intensity.toFixed(2):''].filter(Boolean).join(' · ')).join('\n')
  if(q('Trace').textContent!==text)q('Trace').textContent=text||'Play an action to capture cues.'
 }
 function layer(){
  const c=source()?.clips[+layers.value]
  q('Apply').disabled=q('Export').disabled=!c
  if(!c)return
  const meta=describe(c.id)
  Object.assign(q('Strength'),{min:meta.min,max:meta.max,value:c.value,title:meta.choices?.join(' / ')||meta.parameter})
  q('Duration').value=c.duration
  q('Priority').value=c.response?.priority||0
  q('Solo').checked=solos.get(selected())===+layers.value
 }
 function refresh(){
  q('Notice').textContent=''
  layers.replaceChildren()
  source()?.clips.forEach((c,i)=>layers.add(new Option((i+1)+' · '+describe(c.id).name,String(i))))
  layer()
 }
 function open(){
  const prev=events.value
  events.replaceChildren()
  for(const name of fx.inspect().events)events.add(new Option(name,name))
  if([...events.options].some(o=>o.value===prev))events.value=prev
  refresh();display()
  panel.hidden=false;q('InspectToggle').hidden=true
  clearInterval(timer);timer=setInterval(display,200)
 }
 function restore(event){
  if(original.has(event))fx.bind(event,original.get(event))
  original.delete(event);edits.delete(event);solos.delete(event)
 }
 function close(){
  panel.hidden=true;q('InspectToggle').hidden=false;clearInterval(timer)
  // Never leave a hidden solo active.
  for(const event of solos.keys())fx.bind(event,edits.get(event))
  solos.clear()
 }
 function toggle(){panel.hidden?open():close()}
 function key(e){
  if(e.target.closest?.('input,select,textarea,[contenteditable]'))return
  if(e.code==='KeyI'&&!e.repeat&&!e.metaKey&&!e.altKey&&!e.ctrlKey){e.stopPropagation();toggle()}
  if(!panel.hidden&&e.code==='Escape'){e.stopPropagation();close()}
 }
 const ctrl=new AbortController()
 window.addEventListener('keydown',key,{capture:true,signal:ctrl.signal})
 for(const type of ['keydown','keyup','pointerdown','pointerup','click','wheel'])host.addEventListener(type,e=>e.stopPropagation())
 events.onchange=refresh;layers.onchange=layer
 q('InspectToggle').onclick=toggle;q('Close').onclick=close
 q('Apply').onclick=()=>{
  const name=selected(),i=+layers.value
  try{
   const preset=structuredClone(source()),c=preset.clips[i]
   c.value=q('Strength').valueAsNumber;c.duration=q('Duration').valueAsNumber
   const priority=q('Priority').valueAsNumber
   if(priority||c.response?.priority!==undefined)c.response={...c.response,priority}
   preset.length=Math.max(preset.length,c.start+c.duration)
   const edited=validate(preset)
   const next=structuredClone(edited)
   const solo=q('Solo').checked
   if(solo)next.clips.forEach((item,j)=>item.muted=i!==j)
   if(!original.has(name))original.set(name,fx.getPreset(name))
   fx.bind(name,next);edits.set(name,edited)
   if(solo)solos.set(name,i);else solos.delete(name)
   q('Notice').textContent=solo?'Solo active until closed or reverted.':'Applied for the next event.'
  }catch(e){q('Notice').textContent=e.message}
 }
 q('Revert').onclick=()=>{restore(selected());refresh();q('Notice').textContent='Original restored.'}
 q('Export').onclick=()=>download(selected()+'.everfeel.json',source())
 q('Analyze').onclick=()=>{
  const r=director.report()
  q('Report').textContent=[r.style+' · '+r.instructions,...r.coverage.map(c=>c.event+' · '+c.state+' · '+c.clips+' clips'),
    ...r.findings.map(f=>f.event+' · '+f.message),...new Set(r.suggestions.map(s=>s.advice))].join('\n')
 }
 q('Stress').onclick=()=>{
  const r=director.stress(),result=q('StressResult')
  result.dataset.result=JSON.stringify(r)
  result.textContent=(r.passed?'PASS':'FAIL')+' · '+r.checks.length+' checks\n'+[...r.errors,r.scope].join('\n')
 }
 q('TraceSave').onclick=()=>download('everfeel-report.json',{...director.report(),stress:director.stress()})
 if(options.open)open()
 return {open,close,report:director.report,stress:director.stress,dispose(){
  close();for(const name of original.keys())restore(name)
  ctrl.abort();host.remove()
 }}
}
