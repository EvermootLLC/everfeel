const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const {catalog,validate,compile,requirements,search,describe,inspectGame,resolveGame,generateAdapters}=require('../everfeel/author.mjs')
const {forSequence}=require('./zip.mjs')
process.chdir(path.resolve(__dirname,'../everfeel'))
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'))
const preset=read('landing.everfeel.json'),recipe=read('landing.recipe.json')
const run=(args,input)=>spawnSync(process.execPath,args,{input,encoding:'utf8',windowsHide:true})
function cli(...args){
 const result=run(['cli.mjs',...args])
 assert.equal(result.status,0,result.stderr)
 return JSON.parse(result.stdout)
}
assert.equal(catalog.length,205)
assert.equal(new Set(catalog.map(e=>e.category)).size,22)
assert.equal(search('',true).length,134)
const fixture='../FEEL-Lab/example/fixture.js',source=fs.readFileSync(fixture,'utf8')
const {profile,missing}=cli('inspect',fixture)
assert.deepEqual(missing,[])
assert.equal(profile.bindings.target,'hero')
assert.equal(profile.bindings.onCue,'onFeedback')
assert.equal(inspectGame(['let a=new Scene(), b=new Scene()']).ambiguous[0],'scene')
const typed=inspectGame(['class Game { init(){ this.scene = new THREE.Scene(); const gl: THREE.WebGLRenderer = new THREE.WebGLRenderer() } }'])
assert.equal(typed.profile.bindings.scene,'game.scene')
assert.equal(typed.profile.bindings.renderer,'gl')
const routed={bindings:{target:'player.body'},routes:{destination:{destination:'waypoints.0'}}}
const body={},waypoint={},resolved=resolveGame(routed,{player:{body},waypoints:[waypoint]})
assert.equal(resolved.target,body)
assert.equal(resolved.routes.destination.destination,waypoint)
assert.throws(()=>resolveGame(routed,{}),/Missing target/)
for(const path of ['this.alert()','thing.constructor','__proto__.x','arg[0]','a;throw'])assert.throws(()=>generateAdapters({bindings:{target:path}}))
assert.throws(()=>generateAdapters({routes:{bogus:{}}}))
const generated=generateAdapters(profile)
assert.equal(generated.keys.length,71)
assert.equal(new Set(generated.keys).size,71)
assert.ok(generated.code.includes('"target": "hero"'))
const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'everfeel-'))
const output=path.join(temp,'game-adapters.mjs')
try{
 assert.equal(cli('generate',fixture,output).adapters,71)
 assert.equal(fs.readFileSync(output,'utf8'),generated.code)
 assert.equal(run(['cli.mjs','generate',fixture,output]).status,1)
}finally{if(fs.existsSync(output))fs.unlinkSync(output);fs.rmdirSync(temp)}
assert.equal(search('scale').filter(e=>e.key.endsWith('-scale')).length,3)
for(const e of catalog){
 assert.equal(describe(e.key),e)
 for(const value of [e.min,e.max,...e.choices??[]]){
  const raw=compile({name:e.key,clips:[{effect:e.key,value}]})
  assert.deepEqual(validate(raw),raw)
  assert.deepEqual(requirements(raw),{[e.mode]:[e.key]})
 }
 assert.throws(()=>compile({name:e.key,clips:[{effect:e.key,value:e.max+1}]}))
}
assert.deepEqual(cli('describe','25'),describe('sound-hit'))
assert.deepEqual(cli('search','--direct','spring'),search('spring',true))
assert.deepEqual(cli('compile','landing.recipe.json'),preset)
assert.equal(cli('validate','landing.everfeel.json').valid,true)
assert.equal(cli('validate','current.everfeel.json').clips,5)
assert.equal(run(['cli.mjs','compile','landing.recipe.json','landing.everfeel.json']).status,1)
assert.deepEqual(read('landing.everfeel.json'),preset)
const adaptive=compile({name:'Contact',clips:[{effect:'height-spring',duration:45,response:{priority:88,channel:'rig',wait:'touch',timeout:1200,spring:{frequency:5,damping:.55,limit:1}}}]})
assert.deepEqual(validate(adaptive),adaptive)
assert.equal(adaptive.length,45)
for(const response of [{repeat:33},{threshold:1.3},{wait:'x y'},{channel:''},{spring:{frequency:-1}},{priority:-1},{raw:2}])
 assert.throws(()=>compile({name:'invalid',clips:[{effect:25,response}]}),/response/)
for(const bad of [{effect:'unknown'},{effect:'sound-hit',value:'Nothing'},{effect:'camera-shake',at:-2},
 {effect:'camera-shake',duration:0},{effect:'camera-shake',duration:600001},{effect:'camera-shake',easing:'Pulse'},
 {effect:'camera-shake',text:'x'},{effect:'camera-shake',value:null},{effect:'sound-hit',ease:'Pulse'}]){
 assert.throws(()=>compile({name:'invalid',clips:[bad]}),/Clip 1/)
}
assert.throws(()=>compile({name:'invalid',clips:Array(513).fill({effect:25})}))
assert.throws(()=>validate({...preset,version:2}))
assert.throws(()=>validate({...preset,length:110}))
assert.throws(()=>validate({...preset,clips:[{...preset.clips[0],muted:'false'}]}))
const text=compile({name:'<🎮>',clips:[{effect:'text-reveal',text:'</script>雪'}]})
const code=forSequence({'standalone.js':fs.readFileSync('standalone.js','utf8')},text)['standalone.js']
assert.ok(!code.includes('</script>'))
assert.deepEqual(JSON.parse(code.split('\nglobalThis.EverFeel.preset=')[1].trim().slice(0,-1)),text)
const requests=[
 ['initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'fixture',version:'1'}}],
 ['notifications/initialized',{}],['tools/list',{}],['ping',{}],
 ...[['everfeel_search',{query:'camera'}],['everfeel_describe',{key:'sound-hit'}],['everfeel_compile',{recipe}],
  ['everfeel_validate',{preset}],['everfeel_compile',{recipe:{}}],['missing',{}],['everfeel_search',{direct:'false'}],
  ['everfeel_inspect_game',{source}],['everfeel_generate_adapters',{profile}]]
  .map(([name,args])=>['tools/call',{name,arguments:args}])
]
const result=run(['mcp.mjs'],requests.map(([method,params],id)=>JSON.stringify({
 jsonrpc:'2.0',method,params,id:id===1?undefined:id
})).join('\n')+'\n')
assert.equal(result.status,0,result.stderr)
const answers=result.stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s))
assert.deepEqual(answers.map(x=>x.id),[0,2,3,4,5,6,7,8,9,10,11,12])
const answer=id=>answers.find(a=>a.id===id),content=id=>JSON.parse(answer(id).result.content[0].text)
assert.equal(answer(0).result.protocolVersion,'2025-11-25')
assert.equal(answer(2).result.tools.length,6)
assert.deepEqual(content(4),search('camera'))
assert.equal(content(5).id,25)
assert.deepEqual(content(6).preset,preset)
assert.deepEqual(content(7).requirements,requirements(preset))
assert.equal(answer(8).result.isError,true)
assert.equal(answer(9).error.code,-32602)
assert.equal(answer(10).error.code,-32602)
assert.deepEqual(content(11).profile,profile)
assert.deepEqual(content(12),generated)
console.log('PASS all catalog bounds, recipes, CLI, source inspection, 71 adapter mappings, inline escaping, MCP handshake and six tools')
