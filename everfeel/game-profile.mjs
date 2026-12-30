import {catalog} from './catalog.mjs'

const roles={
 scene:'scene world stage',camera:'camera cam mainCamera viewCamera',renderer:'renderer gl webgl',
 target:'playerMesh heroMesh playerModel avatar player hero character visual target',
 element:'hud scoreLabel scoreText label healthBar badge',overlay:'overlay hudLayer effectsLayer fxOverlay',
 mixer:'mixer animationMixer playerMixer',actions:'actions animations animationActions',
 sprite:'sprite playerSprite billboard',atlas:'atlas spriteSheet',alternateMap:'alternateMap nextTexture alternateTexture',
 alternateMaterial:'alternateMaterial hitMaterial altMaterial',secondCamera:'secondCamera cutCamera cinematicCamera',
 destination:'destination waypoint goal aimTarget',carrier:'carrier platform vehicle',layer:'layerRoot sceneLayer levelGroup',
 targets:'targets actors',bodies:'debris fragments',probe:'probe colliderProbe',video:'video cutsceneVideo',
 audioBus:'audioBus sfxBus',onCue:'onEverFeel onFeedback',receivers:'receivers feedbackReceivers',haptics:'everfeelHaptics'
}
const constructors={Scene:'scene',WebGLRenderer:'renderer',PerspectiveCamera:'camera',OrthographicCamera:'camera',
 AnimationMixer:'mixer'}
const reserved=new Set(['__proto__','constructor','prototype'])
const valid=path=>typeof path==='string'&&path.length<=200&&path.split('.').every((part,i)=>
 !reserved.has(part)&&(/^[a-zA-Z_$][\w$]*$/.test(part)||i>0&&/^\d+$/.test(part)))
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
function checkedBindings(input){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Expected game bindings')
 const out={}
 for(const [role,path] of Object.entries(input)){
  check(Object.hasOwn(roles,role),'Unknown game role '+role)
  check(valid(path),'Expected a property path for '+role)
  out[role]=path
 }
 return out
}
export const gameKeys=catalog.filter(e=>e.mode==='game').map(e=>e.key)
export function profileFor(input={}){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Expected a profile')
 for(const key of Object.keys(input))check(['version','bindings','routes'].includes(key),'Unknown profile field '+key)
 check(input.version===undefined||input.version===1,'Unsupported game profile')
 const bindings=checkedBindings(input.bindings??{}),routes={}
 check(typeof (input.routes??{})==='object'&&!Array.isArray(input.routes),'Expected effect routes')
 for(const [key,route] of Object.entries(input.routes??{})){
  check(gameKeys.includes(key),'Unknown game adapter '+key)
  routes[key]=checkedBindings(route)
  for(const role of ['scene','renderer','camera','audioBus'])check(!Object.hasOwn(routes[key],role),'Use a global binding for '+role)
 }
 return {version:1,bindings,routes}
}
// Inspect selected source text without running it or importing the player's game.
export function inspectGame(sources=[]){
 check(Array.isArray(sources)&&sources.length<=256,'Select up to 256 source files')
 const found={},skipped=[],events=new Set()
 let size=0
 function candidate(role,name,score){
  if(!valid(name)||!Object.hasOwn(roles,role))return
  const values=found[role]??=new Map()
  values.set(name,Math.max(values.get(name)??0,score))
 }
 for(const [i,source] of sources.entries()){
  check(typeof source==='string','Expected source text')
  if(source.length>1500000||size+source.length>8000000){skipped.push(i);continue}
  size+=source.length
  const text=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,'')
  for(const m of text.matchAll(/(?:\b(?:const|let|var|function)\s+|[,;]\s*|\bthis\.)([a-zA-Z_$][\w$]*)\s*(?::\s*[\w.<>[\]]+\s*)?(?:=\s*(?:new\s+(?:\w+\.)?(\w+))?|\()/g)){
   const [,label,kind]=m,name=m[0].startsWith('this.')?'game.'+label:label
   let specific=false
   for(const [role,list] of Object.entries(roles)){
    const idx=list.toLowerCase().split(' ').indexOf(label.toLowerCase())
    if(idx<0)continue
    if(role==='secondCamera'||role==='layer')specific=true
    candidate(role,name,idx===0?95:80)
   }
   if(!specific&&Object.hasOwn(constructors,kind))candidate(constructors[kind],name,70)
  }
  for(const hit of text.matchAll(/\b(?:emit|on|dispatch|addEventListener)\s*\(\s*['"]([\w.:-]{1,80})['"]/g)){
   if(events.size<80)events.add(hit[1])
  }
 }
 const candidates={},bindings={},ambiguous=[]
 for(const [role,hits] of Object.entries(found)){
  const sorted=[...hits].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
  candidates[role]=sorted.slice(0,12).map(([name])=>name)
  if(sorted[1]?.[1]===sorted[0][1])ambiguous.push(role)
  else bindings[role]=sorted[0][0]
 }
 const missing=['scene','renderer','camera','target'].filter(k=>!bindings[k])
 return {profile:profileFor({bindings}),candidates,ambiguous,missing,events:[...events],skipped,roles:Object.keys(roles)}
}
export function resolveGame(profile,scope){
 const {bindings,routes}=profileFor(profile)
 function resolve(map){
  const out={}
  for(const [name,path] of Object.entries(map)){
   let value=scope
   for(const prop of path.split('.')){
    if(value==null||!Object.hasOwn(value,prop)){value=undefined;break}
    value=value[prop]
   }
   if(value==null)throw Error('Missing '+name+' binding · '+path)
   out[name]=value
  }
  return out
 }
 const direct=Object.fromEntries(Object.keys(roles).filter(role=>Object.hasOwn(scope,role)).map(role=>[role,scope[role]]))
 return {...direct,...resolve(bindings),routes:Object.fromEntries(Object.entries(routes).map(([key,map])=>[key,resolve(map)]))}
}
export function generateAdapters(input={}){
 const profile=profileFor(input)
 const roots=[...new Set([profile.bindings,...Object.values(profile.routes)].flatMap(x=>Object.values(x).map(path=>path.split('.')[0])))]
 for(const role of ['scene','camera','renderer'])if(!profile.bindings[role]&&!roots.includes(role))roots.push(role)
 const connections=Object.fromEntries(catalog.filter(e=>e.mode==='game').map(({key,connections})=>{
  const map={...profile.bindings,...profile.routes[key]}
  return [key,Object.fromEntries(connections.map(role=>[role,map[role]??null]))]
 }))
 const code=[
  '// Generated by EverFeel. Supply the listed names from the game scope to connect().',
  "import {connectGame,createGameAdapters} from './runtime.mjs'",
  "import {resolveGame} from './author.mjs'",
  'export const profile='+JSON.stringify(profile,null,2),
  'export const inputs='+JSON.stringify(roots),
  'export const connections='+JSON.stringify(connections,null,2),
  'export function createAdapters(scope){return createGameAdapters(resolveGame(profile,scope))}',
  'export function connect(scope,options={}){return connectGame(profile,scope,options)}',''
 ].join('\n')
 return {profile,inputs:roots,keys:gameKeys,code}
}
