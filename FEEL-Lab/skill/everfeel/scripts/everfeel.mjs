import {reviewPlan} from './director.mjs'
import {playerPermission,guide,allGuides,recommendCLI,swarmCLI,gameSurvey,mixGame} from './direction.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {compile,validate,requirements,generateAdapters,describe} from '../assets/kit/author.mjs'
const kit=fileURLToPath(new URL('../assets/kit/',import.meta.url))
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')
const asset=file=>read(path.join(kit,file))
const json=x=>JSON.stringify(x,null,2)+'\n'
const literal=x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029')
const check=(ok,message)=>{if(!ok)throw Error(message)}
const digest=s=>createHash('sha256').update(s).digest('hex')
function cli(args){
 const input=['compile','validate'].includes(args[0])&&args[1]==='-'?fs.readFileSync(0):undefined
 const r=spawnSync(process.execPath,[path.join(kit,'cli.mjs'),...args],{input,encoding:'utf8',timeout:20000,maxBuffer:4*1024*1024,windowsHide:true})
 if(r.status!==0)throw r.error??Error(r.stderr.trim()||'Kit command failed')
 return JSON.parse(r.stdout)
}
function inspect(input='.',survey){
 const scan=cli(['inspect',input])
 const locations={render:[],timing:[],events:[],existing:[]}
 const patterns={
  render:/\b[\w$]+\s*\.\s*render\s*\(/,
  timing:/\b(?:setAnimationLoop|requestAnimationFrame|getDelta|useFrame)\s*\(/,
  events:/\b(?:dispatchEvent|emit|addEventListener|onCollision|onHit|onLanding|onCollect|onJump)\s*\(|\b(?:damage|landed|landings?|collect|score|health|jump|grounded)\b|\.textContent\s*=|\.on(?:click|pointerdown|keydown)\s*=/i,
  existing:/\b(?:createEverFeel|connectGame|startFeedback|EverFeel|cameraShake|hitStop)\b/
 }
 for(const file of scan.files){
  const lines=read(file).split('\n')
  survey?.source(file,lines)
  lines.forEach((line,i)=>{
   for(const [key,re] of Object.entries(patterns))if(locations[key].length<25&&re.test(line))locations[key].push(file+':'+(i+1))
  })
 }
 const commands=fs.existsSync('package.json')?Object.keys(JSON.parse(read('package.json')).scripts??{}):[]
 return {...scan,locations,commands,exportedProfile:JSON.parse(asset('game-profile.json')),exportedTimeline:JSON.parse(asset('current.everfeel.json')).name}
}
function outputDir(name){
 check(typeof name==='string'&&name.length>0,'Set output to a dedicated folder in the game project')
 const base=fs.realpathSync('.'),out=path.resolve(base,name),rel=path.relative(base,out)
 check(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel),'Keep output inside the current game project')
 let current=base
 for(const part of rel.split(path.sep)){
  check(!['.git','.agents','.claude','node_modules'].includes(part.toLowerCase()),'Use a game source directory')
  current=path.join(current,part)
  const s=fs.lstatSync(current,{throwIfNoEntry:false})
  if(s)check(s.isDirectory()&&!s.isSymbolicLink(),'Unexpected path component '+current)
 }
 return out
}
// Only the test browser injects a probe. Normal play uses the unwrapped runtime.
function bridge(format,profile,events){
 const module=format==='module'
 return (module?"import {connect} from './game-adapters.mjs'\nexport function startFeedback(scope, options={}){\n const fx=connect(scope,options)":
 "globalThis.EverFeel.startFeedback=function(THREE,scope,options={}){\n const fx=globalThis.EverFeel(THREE).connectGame("+literal(profile)+",scope,options)")+
 '\n const probe=globalThis.__everfeelTest\n for(const [event,preset] of '+literal(events)+')fx.bind(event,probe?.select?.(event,preset)??preset)\n'+[
 ' if(probe?.record){',
 '  const {play,render,setEnabled}=fx',
 "  probe.attach?.(fx)",
 '  fx.setEnabled=enabled=>setEnabled(enabled&&!probe.off)',
 '  if(probe.off)setEnabled(false)',
 '  fx.play=(name,...args)=>{',
 '   const result=play(name,...args)',
 "   probe.record('play',name,!!result)",
 '   return result',
 '  }',
 '  fx.render=(...args)=>{',
 '   const start=probe.now?.()',
 '   const result=render(...args)',
 "   probe.record('frame',null,fx.activeCount,start===undefined?null:probe.now()-start)",
 '   return result',
 '  }',
 "  probe.record('ready')",
 ' }',
 ' return fx',
 '}', ''
 ].join('\n')
}
function planFiles(file){
 const plan=typeof file==='string'?JSON.parse(read(file)):file
 check(plan&&typeof plan==='object'&&!Array.isArray(plan),'Expected a plan object')
 for(const field of Object.keys(plan))check(['output','format','profile','events'].includes(field),'Unknown plan field '+field)
 const {format='module',events,profile={}}=plan
 check(['module','script'].includes(format),'format must be module or script')
 const out=outputDir(plan.output)
 const generated=generateAdapters(profile)
 check(events&&typeof events==='object'&&!Array.isArray(events)&&Object.keys(events).length,'Define confirmed gameplay events')
 const files={},pairs=[],needs={},review={}
 for(const [name,input] of Object.entries(events)){
  check(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(name),'Invalid event name '+name)
  const data=input==='@current'?JSON.parse(asset('current.everfeel.json')):input
  const preset=data?.format===undefined?compile(data):validate(data)
  check(preset.clips.some(c=>!c.muted),name+' needs at least one audible or visible clip')
  const slug=name.replace(/[^a-zA-Z0-9_-]/g,'-').toLowerCase()
  const path='cue-'+slug+'.everfeel.json'
  check(!files[path],'Choose distinct event file names')
  files[path]=json(preset)
  pairs.push([name,preset]);needs[name]=requirements(preset)
  const {bindings,routes}=generated.profile
  const roles={material:['target'],target:['target'],world:['scene','target'],overlay:['overlay'],element:['element'],camera:['camera']}
  const cues={}
  for(const c of preset.clips){
   if(c.muted)continue
   const {key,connections,mode}=describe(c.id)
   const checkAtRuntime=(connections??roles[mode]??[]).filter(r=>!bindings[r]&&!routes[key]?.[r])
   if(checkAtRuntime.length)cues[key]=checkAtRuntime
  }
  if(Object.keys(cues).length)review[name]=cues
 }
 const entry=bridge(format,generated.profile,pairs)
 if(format==='module'){
  for(const f of ['runtime.mjs','author.mjs','catalog.mjs','game-profile.mjs'])files[f]=asset(f)
  files['game-adapters.mjs']=generated.code
  files['feedback.mjs']=entry
 }else{
  const base=asset('standalone.js').split('\nglobalThis.EverFeel.profile=')[0]
  files['feedback.js']=base+'\n'+entry
 }
 return {files,out,format,inputs:generated.inputs,needs,review,presets:Object.fromEntries(pairs)}
}
function materialize(command,file,update){
 const {files,out,format,inputs,needs,review}=planFiles(file)
 const marker='everfeel-files.json',expected={version:1,format,files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,digest(v)]))}
 files[marker]=json(expected)
 const actual={}
 for(const name of Object.keys(files)){
  const p=path.join(out,name),stat=fs.lstatSync(p,{throwIfNoEntry:false})
  if(!stat)continue
  check(stat.isFile()&&!stat.isSymbolicLink(),'Refusing to replace '+name)
  actual[name]=read(p)
 }
 const before=actual[marker]&&JSON.parse(actual[marker])
 const changes=Object.keys(files).filter(name=>actual[name]!==files[name])
 const report={command,playerPermission,out,format,inputs,events:needs,changed:changes,entry:format==='module'?'feedback.mjs':'feedback.js'}
 const conflicts=[]
 if(changes.length&&before){
  if(before.version!==1||before.format!==format||!before.files)conflicts.push('Use a new output folder for this format')
  else for(const key of Object.keys(before.files))if(!Object.hasOwn(files,key))conflicts.push('Use a new folder or reconcile removed file '+key)
 }
 for(const name of changes){
  if(actual[name]===undefined||name===marker&&before)continue
  if(before?.files?.[name]!==digest(actual[name]))conflicts.push('Preserving local edits in '+name)
 }
 if(command==='preview')return {...report,reviewAtRuntime:review,conflicts,
  next:conflicts.length?'reconcile local files':!changes.length?'verify':before?'prepare --update':'prepare'}
 if(command==='verify')check(!changes.length,'Missing or changed outputs · '+changes.join(', '))
 if(changes.length){
  if(before)check(update,'Existing output differs. Review the plan before prepare --update')
  check(!conflicts.length,conflicts.join(', '))
  fs.mkdirSync(out,{recursive:true})
  for(const name of changes)fs.writeFileSync(path.join(out,name),files[name],{flag:actual[name]===undefined?'wx':'w'})
 }
 return report
}
try{
 const [command,arg,...rest]=process.argv.slice(2)
 let result
 if(!command||command==='--help'||command==='help')result={
  commands:['inspect [source]','search [--direct] [words]','describe <key|id>','guide <key|id|all>','recommend --help','compile <recipe.json|-> [new file]','validate <preset.json|->','preview <plan.json>','prepare <plan.json> [--update]','verify <plan.json>','compare <comparison.json>','director <plan.json> [--style style] [--trace report.json] [--expected event,event] [--candidate new.json]','xqc --help'],
  start:'Inspect the game and read references/direction.md before choosing effects.'
 }
 else if(command==='inspect')result=inspect(arg)
 else if(command==='director'){
  check(arg&&rest.length%2===0,'Use director <plan.json> [--style style] [--trace report.json] [--expected event,event] [--candidate new.json]')
  const options={}
  for(let i=0;i<rest.length;i+=2){
   check(['--style','--trace','--expected','--candidate'].includes(rest[i]),'Unknown director option')
   options[rest[i].slice(2)]=rest[i+1]
  }
  const source=JSON.parse(read(arg)),{presets,review}=planFiles(source)
  const data=options.trace?JSON.parse(read(options.trace)):undefined
  const trace=Array.isArray(data)?data:data?.trace??data?.results?.find(r=>r.mode==='on')?.trace
  check(!options.trace||Array.isArray(trace)&&trace.length<=100000&&trace.every(r=>r&&typeof r.reason==='string'),'Expected a trace array or inspector report')
  const {candidate,...analysis}=reviewPlan(presets,{style:options.style,trace,expected:options.expected?.split(',')||[],missing:review})
  result=analysis
  if(options.candidate){
   check(analysis.changes.length,'No automatic adjustments suggested. Keep the original and review observations.')
   const proposed={...source,events:{...source.events}}
   for(const {event} of analysis.changes)proposed.events[event]=candidate[event]
   planFiles(proposed)
   fs.writeFileSync(options.candidate,json(proposed),{flag:'wx'})
   result.candidate=options.candidate
  }
 }
 else if(command==='compare'){
  check(arg&&!rest.length,'Use compare <comparison.json>')
  const {compare}=await import('./compare.mjs')
  result=await compare(arg,{read,outputDir,planFiles})
  if(result.decision==='blocked')process.exitCode=1
 }
 else if(command==='xqc'&&arg==='game'){
  check(rest.length<=1,'Use xqc game [source]')
  const survey=gameSurvey(),scan=inspect(rest[0],survey)
  result={...survey.report(),scan}
 }
 else if(command==='xqc'&&arg==='mix'){
  check(rest.length>1,'Use xqc mix <plan.json> --style toony|realistic --events one,two')
  result=mixGame(planFiles(rest.shift()).presets,rest)
 }
 else if(command==='xqc')result=swarmCLI(process.argv.slice(3))
 else if(command==='recommend')result=recommendCLI(process.argv.slice(3))
 else if(command==='describe'||command==='guide'){
  check(arg&&!rest.length,'Use describe <key|id> or guide <key|id|all>')
  result=arg==='all'&&command==='guide'?allGuides():guide(arg)
 }
 else if(['preview','prepare','verify'].includes(command)){
  check(arg&&(rest.length===0||command==='prepare'&&rest.length===1&&rest[0]==='--update'),'Use preview <plan.json>, prepare <plan.json> [--update] or verify <plan.json>')
  result=materialize(command,arg,rest.length>0)
 }else if(command==='search'){
  const suggestions={
   landing:[164,158,69,25],jump:[165,70,14],pickup:[162,187,25,65],collect:[162,187,25,65],
   hit:[154,162,25],damage:[154,187],combat:[158,69,25],dash:[126,155],
   footsteps:[25,69,164],success:[171,147,187,25],recoil:[158,155,159,25],impact:[154,158,25,69]
  }
  const args=process.argv.slice(3),term=args.filter(s=>s!=='--direct').join(' ').toLowerCase()
  const hits=cli(['search',...args])
  if(Object.hasOwn(suggestions,term)){
   const all=cli(['search',...args.filter(s=>s==='--direct')])
   for(const id of suggestions[term]){
    const item=all.find(e=>e.id===id)
    if(item&&!hits.some(e=>e.id===id))hits.push({...item,suggested:true})
   }
  }
  result=hits
 }else if(['validate','compile'].includes(command))result=cli(process.argv.slice(2))
 else throw Error('Use inspect [source], search, describe, guide, recommend <event> --style <style>, compile, validate, preview <plan.json>, prepare <plan.json>, verify <plan.json> or compare <comparison.json>')
 process.stdout.write(json(result))
}catch(e){console.error(e.message);process.exitCode=1}
