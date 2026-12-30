// Deterministic observations for an agent or the in-game inspector. No file access.
export function reviewPlan(presets,{style='mixed',trace,expected=[],missing={},maxLayers=6}={}){
 const findings=[],coverage=[],suggestions=[],changes=[]
 const candidate=structuredClone(presets)
 const add=(event,code,message,advice)=>{
  findings.push({event,code,message})
  if(advice)suggestions.push({event,code,advice})
 }
 const grounded=/realistic|grounded|simulation|industrial|mechanical/i.test(style)
 const cartoon=/toony|cartoon|playful/i.test(style)
 const instructions=grounded?'Keep movement on loose parts. Match material, mass and contact direction.':
  cartoon?'Keep the silhouette clear. Settle the rebound before the next input.':'Match the existing materials, motion and HUD independently.'
 for(const event of new Set(expected)){
  if(!Object.hasOwn(presets,event))add(event,'unbound','No preset is bound.','Confirm the authoritative event and bind one local response.')
 }
 const records=Array.isArray(trace)?trace:null
 for(const [event,preset] of Object.entries(presets)){
  const rows=records?.filter(row=>row.event===event)||[]
  const starts=rows.filter(r=>r.reason==='start').length
  const played=rows.filter(r=>r.reason==='clip').length
  const skipped={}
  for(const {reason} of rows)if(['cooldown','threshold','priority','duplicate','range','timeout','off','mute','missing','disabled','expired','unavailable','silent'].includes(reason))skipped[reason]=(skipped[reason]||0)+1
  const clips=preset.clips.filter(c=>!c.muted)
  const cues=clips.filter(c=>!c.response?.wait)
  const edges=[]
  let longest=0
  for(const c of cues){
   for(let i=0;i<=(c.response?.repeat||0);i++){
    const at=c.start+i*(c.duration+(c.response?.gap||0))
    edges.push([at,1],[at+c.duration,-1])
    longest=Math.max(longest,at+c.duration)
   }
  }
  let live=0,peak=0
  for(const [,n] of edges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))peak=Math.max(peak,live+=n)
  coverage.push({event,starts,clips:played,authored:clips.length,peak,skipped,lastTimedEnd:longest,
   state:!records?'unobserved':played?'played':Object.keys(skipped).length?'suppressed':starts?'accepted':'unobserved'})
  if(!clips.length)add(event,'empty','No enabled layers.','Keep a legible confirmation when muted or motion is reduced.')
  if(records&&!rows.length)add(event,'unobserved','No matching event in the trace.','Exercise this outcome in a fresh replay before changing the binding.')
  if(skipped.missing)add(event,'missing','No scene objects matched a discovery channel.','Check target tags at the moment of play.')
  if(skipped.expired)add(event,'expired','A frame gap outlasted a transient cue.','Verify the steady label remains visible and profile the gap.')
  if(skipped.timeout)add(event,'timeout','A marker expired.','Check event identity, cancellation and signal timing.')
  if(skipped.priority)add(event,'priority','A simultaneous action reached the activity cap.','Keep warnings above decoration. Merge repeated secondary effects.')
  if(peak>maxLayers)add(event,'density',peak+' simultaneous timed layers.','Review occlusion and frame cost. Remove a redundant layer before increasing the budget.')
  if(missing[event]&&Object.keys(missing[event]).length)add(event,'bindings','Check the live objects for '+Object.keys(missing[event]).join(', ')+'.','Use per-play inputs or named routes. A missing static binding may be provided at runtime.')
  const seen=new Set()
  for(const [i,c] of preset.clips.entries()){
   if(c.muted)continue
   const r=c.response||{},key=[c.id,c.start,r.channel||'main',r.wait||''].join('|')
   const code=/^(26|28|29|31)$/.test(c.id)?'camera':[34,36,82,83,95,96].includes(c.id)?'light':''
   if(seen.has(key))add(event,'overlap','Repeated '+c.id+' at '+c.start+' ms on the same channel.','Check for stacked sound, duplicate hits or an intentional blend.')
   seen.add(key)
   if(r.wait&&!r.timeout)add(event,'gate','Waiting for '+r.wait+' with the default timeout.','Test cancellation and a missing signal.')
   if(grounded&&[164,165].includes(c.id))add(event,'style','Check deformation on a rigid surface.','Consider a driven joint or suspension instead.')
   const cap=code==='camera'?(grounded?.32:cartoon?.65:.5):code==='light'?.65:1
   if((r.ceiling??1)>cap){
    add(event,'contrast','Review '+code+' layer '+(i+1)+' in motion.',instructions)
    candidate[event].clips[i].response={...r,ceiling:cap}
    changes.push({event,index:i,field:'ceiling',value:cap})
   }
   if((c.id===25||[26,29,31].includes(c.id))&&!r.cooldown&&/(step|fire|rapid|burst|hit|impact)/i.test(event)){
    const duration=c.id===25?45:85
    candidate[event].clips[i].response={...candidate[event].clips[i].response,cooldown:duration}
    changes.push({event,index:i,field:'cooldown',value:duration})
    add(event,'burst','Repetitive cue has no cooldown.','Check rapid retriggers before keeping a cooldown.')
   }
  }
 }
 return {style,instructions,coverage,findings,suggestions,changes,candidate}
}
