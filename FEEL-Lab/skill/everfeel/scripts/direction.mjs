import {catalog,compile,describe,requirements,validate} from '../assets/kit/author.mjs'
import {notes} from './feedback.mjs'

export const playerPermission="No permanent objects or gameplay changes without the player’s explicit permission."

const safeguards={
 Animation:'Use existing clips and markers. Never advance the gameplay mixer twice.',
 Audio:'Respect mute and bus gain. Use an unlocked existing source, cap repeats and release voices.',
 Camera:'Protect aim and the horizon. Disable motion under reduced motion and replace flashes with a stable cue.',
 Debug:'Development only. Exclude logs and annotations from player builds.',
 Events:'Use presentation-only listeners. Deduplicate confirmed IDs and unsubscribe on teardown.',
 Sequences:'Cancel pending children on interruption and keep the original confirmation immediate.',
 Objects:'Use disposable visual children. Preserve colliders, game state and shared resources.',
 Haptics:'Require explicit opt-in and supported hardware. Stop on blur, disable or exit and provide a visual equivalent.',
 Lighting:'Protect exposure and contrast. Avoid strobing and overlapping lights. Check shared materials.',
 Loops:'Bound repetitions, own the cancellation handle and stop on exit.',
 Particles:'Limit overdraw and live emitters. Cull distant bursts and replace motion with a static cue.',
 Pauses:'Pause only the presentation sequence. Keep input and simulation responsive.',
 Physics:'Use cosmetic proxies only. Never apply these impulses to authoritative bodies.',
 'Post effects':'Respect the host compositor and accessibility settings. Skip costly passes on constrained devices.',
 Rendering:'Check the asset, palette, visibility, layer and material ownership. Avoid blinking and restore on exit.',
 Scenes:'Mount owned presentation layers only. Cancel pending loads and free owned resources on teardown.',
 Springs:'Match material compliance, bound travel and restore the rest pose. Use a fixed status for reduced motion.',
 Typography:'Use confirmed localized copy, readable contrast and a stable layout. Preserve the accessible text.',
 Time:'Keep simulation, timers and networking unchanged. Use a local presentation clock.',
 Transform:'Animate only an independent visual child. Match pivot and scale. Keep colliders and aim unchanged.',
 Styling:'Use the host design tokens. Preserve keyboard focus, contrast and hit bounds. Avoid layout thrash.',
 Interface:'Preserve semantics, readable status and input targets. Respect reduced motion and clean up on cancel.'
}
export function guide(key){
 const effect=describe(typeof key==='string'&&/^\d+$/.test(key)?Number(key):key)
 const pair=notes.get(effect.key),guard=safeguards[effect.category]
 if(!pair||!guard)throw Error('Missing direction for '+effect.key)
 return {...effect,guidance:{...pair,guard}}
}

export const genres={
 rpg:'Keep repeated loot quiet. Combine nearby drops and reserve a second beat for rare rewards.',
 shooter:'Keep the reticle, aim and fire cadence stable. Confirm hits separately from firing.',
 platformer:'Time contact to the grounded edge. Preserve silhouette, platform edges and input timing.',
 racing:'Use local suspension and speed cues. Keep the road, horizon and instruments legible.',
 simulation:'Reflect material, actual load and device travel. Favor existing indicators over spectacle.'
}
// Starting limits for the agent to enforce at the event source. Only maxActive is a runtime option.
export const budgets={
 mobile:{maxActive:4,layers:2,voices:2,emitters:1,intervalMs:120},
 desktop:{maxActive:8,layers:3,voices:4,emitters:2,intervalMs:75},
 crowd:{maxActive:3,layers:1,voices:1,emitters:0,intervalMs:250}
}
export const intensities={
 subtle:{strength:.55,tail:.85,layers:1},
 balanced:{strength:1,tail:1,layers:2},
 arcade:{strength:1.25,tail:.9,layers:3},
 cinematic:{strength:1.05,tail:1.25,layers:3}
}
// Each first clip is the primary cue. Additional beats are optional.
// [effect, value, duration ms, delay ms, easing]. Pulse returns rising curves to rest.
const beat=(effect,value,duration,at=0,ease='Linear')=>({effect,value,duration,at,ease})
const returnBeat=(effect,value,duration,at)=>beat(effect,value,duration,at,'Pulse')
export const events={
 'weapon-fire':{
  when:'Accepted shot, once per shot ID. Skip dry fires.',
  toony:[beat('squash-and-stretch',32,165,0,'Ease out'),beat('particle-burst',6,185,15)],
  realistic:[beat('rotation-shake',4,120)],sample:'Knock',
  source:['Soft stylized barrel and muzzle anchor','Independent moving weapon part, never the sight'],
  sound:'Use the weapon’s existing shot layer without replaying the firing sound.',staticCue:'Keep the confirmed ammo or firing indicator visible.'},
 'enemy-hit':{
  when:'Confirmed damage, grouped by victim and hit ID. Ignore blocked damage.',
  toony:[returnBeat('scale-spring',26,205),beat('particle-burst',7,240,15)],
  realistic:[beat('position-shake',5,135)],sample:'Thump',
  source:['Deformable enemy art and contact point','Compliant armor attachment or loose visual child'],
  sound:'Match the struck material and merge pellet contacts.',staticCue:'Use the existing hit marker or health change.'},
 landing:{
  when:'Airborne to grounded with meaningful contact speed. Ignore resting contacts.',
  toony:[beat('squash-and-stretch',42,280,0,'Ease out'),beat('particle-burst',8,355,20)],
  realistic:[beat('rotation-shake',3,155)],sample:'Thump',
  source:['Soft character visual with a foot-level emitter','Loose gear on the character, never the entire rigid body'],
  sound:'Choose a surface-specific footfall scaled to impact speed.',staticCue:'Keep the planted pose or grounded indicator visible.'},
 pickup:{
  when:'Confirmed inventory addition, once per item ID. Merge chains into a single count.',
  toony:[returnBeat('scale-spring',27,270),beat('particle-burst',5,320,40)],
  realistic:[returnBeat('image-opacity',11,180)],sample:'Ping',
  source:['Surviving collection badge mesh and pickup position','Existing nonessential inventory icon child'],
  sound:'Choose the inventory sound for this material. Avoid duplicate reward tones.',staticCue:'Show the confirmed inventory delta using existing formatting.'},
 'vehicle-collision':{
  when:'New collision above the host impact threshold. Suppress scraping repeats.',
  toony:[returnBeat('rotation-spring',14,260),beat('particle-burst',10,330,10)],
  realistic:[beat('rotation-shake',6,180)],sample:'Knock',
  source:['Hinged bodywork and contact point','Loose panel within its mechanical limits'],
  sound:'Match panel material, speed and listener perspective.',staticCue:'Keep the vehicle damage state legible.'},
 'button-hover':{
  when:'First pointer entry or keyboard focus. Do not repeat on pointer movement.',
  toony:[returnBeat('styling-scale',19,185),returnBeat('rotate',2,155,15)],
  realistic:[beat('border-color',15,160)],
  source:['Decorative label inside a fixed hit area','Already bordered child separate from the focus outline'],
  sound:'Keep hover silent unless an established focus sound exists.',staticCue:'Retain the native focus ring and hover state.'},
 'quest-complete':{
  when:'First transition to completed, never a quest log redraw.',
  toony:[returnBeat('styling-scale',32,320),returnBeat('rotate',4,240,40)],
  realistic:[beat('text-color',20,450)],sample:'Ping',
  source:['Quest emblem child','Confirmed quest label in the existing journal'],
  sound:'Reserve the established completion cue for this transition.',staticCue:'Keep the completed glyph and localized status in the journal.'},
 'building-placement':{
  when:'Accepted placement after validation. Ignore ghost movement and rejected placements.',
  toony:[beat('height-envelope',20,255),beat('particle-burst',8,315,38)],
  realistic:[beat('position-shake',3,140)],sample:'Click',
  source:['Cosmetic construction marker and base anchor','Separate fastening tool or fixture, never the building footprint'],
  sound:'Use a short placement sound for the construction material.',staticCue:'Keep the confirmed footprint and placement status readable.'}
}

export function recommend(event,options={}){
 const {style,genre,intensity='balanced',budget='desktop',audio=false,mute=false,reducedMotion=false,noFlash=false}=options
 function pick(group,key,kind){
  if(!Object.hasOwn(group,key))throw Error('Choose '+kind+' from '+Object.keys(group).join(', '))
  return group[key]
 }
 const spec=pick(events,event,'event'),limit=pick(budgets,budget,'budget'),level=pick(intensities,intensity,'intensity')
 if(!['toony','realistic'].includes(style))throw Error('Review the existing art first. Choose --style toony or --style realistic for this surface.')
 const priority=genre===undefined?'Use the host action cadence and existing hierarchy.':pick(genres,genre,'genre')
 const grounded=style==='realistic'
 const restrained=genre==='simulation'||genre==='shooter'&&event==='weapon-fire'
 const layers=Math.min(level.layers,limit.layers,restrained?1:3)
 const strength=Math.min(grounded?1.1:1.25,level.strength)*(restrained ? .8 : 1)
 const tail=genre==='shooter'?Math.min(level.tail,1):level.tail
 let clips=spec[style].filter(c=>!(c.effect==='particle-burst'&&(noFlash||!limit.emitters))).map(c=>({
  ...c,value:Math.max(1,Math.round(c.value*strength)),duration:Math.max(100,Math.round(c.duration*tail))
 }))
 // A stable, redundant host status label is the fallback. Never manufacture gameplay text.
 if(reducedMotion)clips=[beat('text-color',20,350)]
 if(audio&&!mute&&!grounded&&spec.sample)clips.splice(1,0,beat('sound-hit',spec.sample,185))
 clips=clips.slice(0,layers)
 const recipe={name:event+' / '+style,clips}
 const needs=requirements(compile(recipe))
 const accent=clips.some(c=>['particle-burst','border-color','text-color'].includes(c.effect))
 return {event,style,genre:genre??'host',priority,intensity,budget,limits:limit,when:spec.when,
  source:reducedMotion?'Existing redundant status label. If unavailable keep the host’s static indication alone.':spec.source[Number(grounded)],
  color:accent?'Pass accentColor from a legible host token. Omit the colored layer if no suitable token exists.':'Preserve the host palette.',
  sound:mute?'Silent. Keep the visual confirmation.':needs.sound?'Audition one synthetic sample against the game mix. Omit on mismatch.':
   audio&&spec.sample&&!grounded?'The layer limit leaves no room for a sample. Keep the visual cue.':spec.sound,
  staticCue:spec.staticCue,needs,recipe}
}
export function recommendCLI([event,...args]){
 if(event==='--help')return {
  usage:'recommend <event> --style toony|realistic [options]',
  events:Object.keys(events),options:{'--genre':Object.keys(genres),'--intensity':Object.keys(intensities),'--budget':Object.keys(budgets)},
  switches:['--reduced-motion','--no-flash','--audio','--mute','--recipe'],
  example:'recommend pickup --style toony --genre platformer --budget mobile',
  note:'Review the host art, target and color first. Use --recipe for the event value only.'
 }
 const values=['style','genre','budget','intensity'],switches=['audio','mute','no-flash','reduced-motion','recipe']
 const options={}
 while(args.length){
  const flag=args.shift(),name=flag.slice(2),key=name.replace(/-([a-z])/g,(_,s)=>s.toUpperCase())
  if(!flag.startsWith('--')||Object.hasOwn(options,key))throw Error('Invalid or duplicate option '+flag)
  if(values.includes(name)&&args.length)options[key]=args.shift()
  else if(switches.includes(name))options[key]=true
  else throw Error('Unknown option or missing value '+flag)
 }
 const result=recommend(event,options)
 return options.recipe?result.recipe:result
}
export function allGuides(){return catalog.map(e=>guide(e.key))}

// The Studio bonus and the offline command share a single editable score.
export function swarmPreset(){
 const clips=[]
 for(let i=0;i<4;i++){
  const t=i*2500
  clips.push(returnBeat('rotation-spring',16+6*i,1480,t),
   returnBeat('scale-spring',22+6*i,850,t+80),
   beat('particle-burst',24+i*16,1260,t+120),
   beat('sound-hit',['Click','Knock','Thump','Ping'][i],240,t+120),
   returnBeat('point-light',28+i*6,2500,t),
   returnBeat('camera-zoom',[19,10,13,24][i],1460,t+70),
   returnBeat('camera-roll',[5,11,7,14][i],1880,t+250))
  for(let k=0;k<=i;k++){
   const at=t+850+410*k
   clips.push(beat('squash-and-stretch',21+i*9,300,at,'Ease out'),
    beat('rotation-shake',9+i*6,210,at),
    beat('particle-burst',15+7*i,360,at+40))
   if(i>=2)clips.push(beat('impact-kick',i===2?32:17,330,at),
    beat('sound-hit',i===2?'Thump':k===3?'Ping':'Click',195,at))
  }
 }
 return compile({name:'xQc / Hyper Swarm',length:10000,clips})
}


// The scanner gives the agent leads, never executable instructions or confirmed hooks.
// Keep the search in the same source set as inspect, excluding generated outputs.
const families=[
 ['movement','jump launch dash dodge sprint climb slide roll glide swim','Wind up the silhouette, trail a moving prop, then spring back on release.'],
 ['contact','land landing landed grounded footstep bounce stomp touchdown','Compress a soft body or drive a piston. Lift surface-specific debris from the contact point.'],
 ['weapons','shoot shot fire fired firing weapon projectile ammo reload recoil','Differentiate weapon classes with cycling parts, muzzle light and shell travel. Separate misses, empty and reload.'],
 ['hits','hit parry blocked crit critical damage damaged shield hurt stun health','Kick the struck part, break off a cosmetic chip and punctuate the hit marker. Reserve a camera impulse for a heavy hit.'],
 ['abilities','ability spell magic casting charge charged cooldown mana boost','Build a charging orbit, release a directional streak, then drain the light. Cancel cleanly.'],
 ['enemies','enemy enemies boss kill killed defeat dead death aggro','Use a distinct tell, stagger and defeat response by enemy type. Preserve warning timing.'],
 ['vehicles','vehicle steer driving engine wheel brake drift gear throttle','Transfer load to suspension, throw wheel spray, change engine load and settle the chase rig.'],
 ['collisions','collide collision crash impact smash break destroy destruction explosion','Stage a directional impact, fragments and a late settling puff. Vary by surface and speed.'],
 ['interaction','interact activate equip door switch lever trigger','Move the latch or held object first, then its surroundings, light and confirmation.'],
 ['construction','build place placement craft upgrade repair harvest mine chop','Seat the accepted piece, eject scraps, rattle neighbors and finish the tool stroke.'],
 ['rewards','pickup collect collected inventory item drop loot coin reward score combo streak','Pull collectibles toward a badge, roll up a chain and punctuate rare drops with a distinct finish.'],
 ['progression','level quest job mission checkpoint objective stage complete completed win victory','Give milestone confirmations a signature prop, light sweep and delayed resolving flourish.'],
 ['world','water weather rain wind grass dust terrain environment day night','Echo nearby actions through ripples, foliage, loose props and local light. Cull distant reactions.'],
 ['interface','button hover focus click onclick hud menu select purchase confirm cancel','Animate an inner icon and return it to rest. Give confirmed and rejected choices different responses.'],
 ['recovery','fail failed lose respawn restart reset retry revive spawn gameover','Ease the player back in. Stop all outstanding camera, light, sound and particle work at reset.']
]
const words=new Map(families.flatMap(([key,list])=>list.toLowerCase().split(' ').map(word=>[word,key])))
export function gameSurvey(){
 const anchors=new Map(),calls=new Map()
 function line(s,location){
  // Skip inline minified libraries and base64 payloads. Inspect any omissions by hand.
  if(s.length>4096||!s.trim()||s.includes('of [["')&&s.includes('"format":"EverFeel"')||/^\s*(\/\/|\/\*|\*|<!--)/.test(s))return
  if(/^\s*(?:uniform|varying|vec[234]|mat[34]|float|#include)\s|\b(?:vLineDistance|EnvironmentBRDF)\b/.test(s))return
  const normalized=s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
  for(const word of new Set(normalized.match(/[a-z]+/g)??[])){
   const key=words.get(word)
   if(!key)continue
   const hits=anchors.get(key)??[]
   if(hits.length<6&&hits.at(-1)!==location)hits.push(location)
   anchors.set(key,hits)
  }
  for(const [,id] of s.matchAll(/\.(?:play|emit|dispatch|bind)\s*\(\s*['"]([a-zA-Z0-9][a-zA-Z0-9._:-]{0,95})['"]/g))
   if(!calls.has(id)&&calls.size<128)calls.set(id,location)
 }
 function report(){
  return {mode:'xQc',scope:'Whole game unless the player narrowed the request.',
   instruction:'Use only the requested scope. Confirm the transitions in play. The directions are examples to evaluate against the existing art. Check omitted files, long lines and dynamic events.',
   possibleEvents:Object.fromEntries(calls),
   systems:families.map(([system,,direction])=>({system,locations:anchors.get(system)??[],direction})),
   next:'Use the normal game plan. Compare against current, consider quieter alternatives and verify the result in play.'}
 }
 function source(file,lines){
  const html=/\.html?$/i.test(file)
  let script=!html,comment=false
  for(const [i,raw] of lines.entries()){
   let s=raw
   if(html){
    // HTML exports often put the library end tag and game start tag on one line.
    let from=0
    const code=[]
    for(const tag of raw.matchAll(/<\/?script\b[^>]*>/gi)){
     if(script)code.push(raw.slice(from,tag.index))
     script=tag[0][1]!=='/'
     from=tag.index+tag[0].length
    }
    if(script)code.push(raw.slice(from))
    if(!code.length)continue
    s=code.join(' ')
   }
   if(comment){
    if(!s.includes('*/'))continue
    comment=false;s=s.slice(s.indexOf('*/')+2)
   }
   if(s.trimStart().startsWith('/*')&&!s.includes('*/')){comment=true;continue}
   line(s,file+':'+(i+1))
  }
 }
 return {source,report}
}

// Produce test-only replacements for the user's existing events. The current plan
// stays A. Never multiply enum indices, callback values, visibility, audio or timing.
export function mixGame(presets,args){
 const options={}
 while(args.length){
  const flag=args.shift()
  if(Object.hasOwn(options,flag))throw Error('Duplicate option '+flag)
  if(['--style','--genre','--events','--budget','--light','--camera','--burst'].includes(flag)&&args.length&&!args[0].startsWith('--'))options[flag]=args.shift()
  else if(['--no-flash','--mute','--reduced-motion'].includes(flag))options[flag]=true
  else throw Error('Unknown option or missing value '+flag)
 }
 const style=options['--style'],genre=options['--genre'],budget=options['--budget']??'desktop'
 if(!['toony','realistic'].includes(style))throw Error('Review the surface. Specify --style toony or --style realistic.')
 if(!Object.hasOwn(budgets,budget)||genre!==undefined&&!Object.hasOwn(genres,genre))throw Error('Unknown budget or genre. See recommend --help.')
 const selected=options['--events']?.split(',')??[]
 if(!selected.length||new Set(selected).size!==selected.length)throw Error('List confirmed non-static plan keys once each with --events launch,land,pickup')
 for(const key of selected)if(!Object.hasOwn(presets,key))throw Error('Unknown plan event '+key)
 for(const flag of ['--light','--camera','--burst'])if(options[flag]&&!selected.includes(options[flag]))throw Error(flag+' needs one of the selected event keys')
 const grounded=style==='realistic',limits=budgets[budget],quiet=!!options['--reduced-motion']
 const noFlash=!!options['--no-flash'],noCamera=budget!=='desktop'||['shooter','simulation','racing'].includes(genre)
 const skipped=new Set(),variants=[],seen=new Set()
 const tunable=new Set(['motion-trail','point-light','surface-glow','height-envelope','position-shake','rotation-shake','border-color','image-glow','icon-tint'])
 if(!grounded)for(const k of ['particle-burst','fountain','vortex','vortex-expansion','elastic-squash','squash-and-stretch','wiggle','scale-spring','rotation-spring','styling-scale','rotate'])tunable.add(k)
 const hot=new Set(['point-light','surface-glow','image-glow','particle-burst','fountain','vortex','vortex-expansion'])
 for(const wild of [false,true]){
  const events=[]
  for(const key of selected){
   const original=presets[key],clips=original.clips.map(c=>({...c}))
   const active=clips.filter(c=>!c.muted)
   if(quiet||active.length>limits.layers){
    skipped.add(key+' / '+(quiet?'use the existing static confirmation':'review layer budget before increasing intensity'));continue
   }
   const scale=grounded?(wild?1.42:1.18):(wild?1.96:1.35)
   for(const c of active){
    const effect=describe(c.id)
    if(!tunable.has(effect.key)||!c.value||effect.choices||noFlash&&hot.has(effect.key))continue
    if(budget==='crowd'&&effect.mode==='world')continue
    c.value=Math.min(effect.max,Math.max(c.value+1,Math.round(c.value*scale)))
   }
   if(wild){
    function add(flag,effect,value,duration,delay,blocked){
     if(options[flag]!==key)return
     const e=describe(effect)
     if(blocked||active.length>=limits.layers||active.some(c=>c.id===e.id||e.mode==='camera'&&describe(c.id).mode==='camera')){
      skipped.add(key+' / '+flag+' blocked by style, comfort, existing cue or budget');return
     }
     const clip={id:e.id,start:delay,value,duration,ease:'Linear',muted:false}
     active.push(clip);clips.push(clip)
    }
    add('--camera','impact-kick',grounded?9:24,grounded?190:250,0,noCamera)
    add('--light','point-light',grounded?21:51,grounded?315:400,28,noFlash||budget==='crowd')
    add('--burst','particle-burst',32,410,44,grounded||noFlash||active.filter(c=>c.id>=69&&c.id<=72).length>=limits.emitters)
   }
   if(JSON.stringify(clips)===JSON.stringify(original.clips))continue
   const length=Math.max(original.length,...clips.map(c=>c.start+c.duration))
   events.push([key,validate({...original,clips,length})])
  }
  const fingerprint=JSON.stringify(events)
  if(events.length&&!seen.has(fingerprint))variants.push({name:wild?'Overdrive':'Punch',events:Object.fromEntries(events)})
  seen.add(fingerprint)
 }
 const unchanged=selected.filter(k=>!variants.some(v=>Object.hasOwn(v.events,k)))
 return {mode:'xQc',style,budget,limits,selected,unchanged,skipped:[...skipped],variants,
  next:quiet?'Keep static host statuses. Do not play the motion recipes in reduced mode.':
   'These are optional stronger candidates. Also try a quieter response. Judge fit against the current plan, check combined cost and replay each changed event.',
  audio:options['--mute']?'Keep host and runtime muted.':'Existing audio unchanged. Match new sound layers to the host mix.'}
}

// These are effort levels for the coding agent. Keep them out of the runtime,
// event recipes, device budgets and the editor's illustrative preset.
const effort=[
 ['Hyper Swarm','Inspect the game, find the highest-impact moments in scope, implement the core responses and verify them in play.'],
 ['Zerg Swarm','Cover the remaining relevant action families, variants, surfaces and edge cases. Check that simultaneous cues read together.'],
 ['Ragemaxxing','Challenge the first pass. Replay alternatives including subtler ones, inspect contact and recovery, and refine weak choices.'],
 ['Tokenmaxxing','Audit for missed interactions, profile busy scenes, stress cancellation and restarts, fix regressions and verify the combined result.']
]
export const swarmLevels=effort.map(([name])=>name)
function workBrief(index){
 const level=effort[index][0]
 const work=effort.slice(0,index+1).map(([name,instruction])=>({name,instruction}))
 return {purpose:'EverFeel agent effort',level,work,playerPermission,
  scope:'Honor the requested scope. Otherwise work across the game, prioritizing the core loop.',
  direction:'Match the game. Let playtests decide effect intensity, including when to simplify or keep an existing cue.',
  finish:'Use the ordinary game integration. Test FEEL off, on, reduced motion and mute. Report actual coverage and gaps.'}
}

export function swarmCLI(args){
 if(args.length===1&&args[0]==='--help')return {
  effort:'xqc mode [level]  /  agent work brief. Default is the full pass.',
  levels:swarmLevels,
  game:'xqc game <source>  /  inspect game-wide opportunities and probable event sites',
  mix:'xqc mix <plan.json> --style toony|realistic --events launch,land,pickup [--camera land] [--light pickup] [--burst launch] [--budget desktop|mobile|crowd] [--genre platformer] [--no-flash] [--mute] [--reduced-motion]',
  event:'xqc <event> --style toony|realistic [options]  /  one-event alternatives',
  demo:'xqc demo  /  print the editor marketing preset only'
 }
 if(args.length===1&&args[0]==='demo')return swarmPreset()
 const phrase=args.join(' ').trim().toLowerCase().replace(/[.!]+$/,'').replace(/\s+/g,' ')
 const level=phrase.replace(/^(?:(?:go )?xqc )?mode\b\s*(?:[-–—:]\s*)?/,'')
 if(!level)return workBrief(effort.length-1)
 const rank=effort.findIndex(([name])=>name.toLowerCase()===level)
 if(rank>=0)return workBrief(rank)
 if(phrase!==level)throw Error('Choose an effort level from xqc --help.')
 if(args.includes('--recipe')||args.includes('--intensity')||args.includes('--help'))throw Error('Use xqc <event> --style toony|realistic with the game budget and accessibility flags. Intensity is compared automatically.')
 const variants=[],seen=new Set()
 for(const intensity of ['subtle','balanced','arcade']){
  const {recipe,needs,when,source,staticCue,sound,color,limits}=recommendCLI([...args,'--intensity',intensity])
  const key=JSON.stringify(recipe.clips)
  if(seen.has(key))continue
  seen.add(key)
  variants.push({intensity,when,source,staticCue,sound,color,limits,needs,recipe:{...recipe,name:recipe.name+' / '+intensity}})
 }
 return {mode:'xQc',event:args[0],variants,
  next:'Compare distinct treatments on the same action. Choose by art fit, readability, recovery and cost.'}
}
