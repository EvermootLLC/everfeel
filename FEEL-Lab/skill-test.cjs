const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto')
process.chdir(__dirname)
const {modules,esbuild}=require('./dependencies.cjs')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'everfeel-test-')),zip=fs.readFileSync('../EverFeel-Skill.zip')
const result={sha256:createHash('sha256').update(zip).digest('hex'),suites:[]}
const put=(dir,name,v)=>fs.writeFileSync(path.join(dir,name),typeof v==='string'?v:JSON.stringify(v,null,2))
function run(cwd,args,err){
 const r=spawnSync(process.execPath,args,{cwd,timeout:135000,windowsHide:true,encoding:'utf8',env:{...process.env,NODE_PATH:[modules,path.resolve(__dirname,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(path.delimiter)}})
 if(r.error)throw r.error
 if(err){assert.notEqual(r.status,0);assert.match(r.stderr,err);return}
 assert.equal(r.status,0,r.stderr.slice(0,1400))
 return JSON.parse(r.stdout)
}
let at=0,count=0
while(zip.readUInt32LE(at)===0x04034b50){
 const size=zip.readUInt32LE(at+18),nameSize=zip.readUInt16LE(at+26)
 at+=30
 const name=zip.subarray(at,at+nameSize).toString();at+=nameSize
 assert.ok(/^EverFeel-Skill\/[\w./-]+$/.test(name)&&!name.includes('..'))
 const file=path.join(root,name)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,zip.subarray(at,at+size));at+=size;count++
}
assert.equal(count,23)
const installer=path.join(root,'EverFeel-Skill','install.mjs')
const dir=path.join(root,'My tiny game')
fs.mkdirSync(dir)
const installation=run(root,[installer,'--project',dir])
assert.equal(installation.created,42)
assert.equal(run(root,[installer,'--project',dir]).created,0)
assert.equal(run(root,[installer,'--project',dir,'--grok']).created,20)
const combined=run(root,[installer,'--project',dir,'--all'])
assert.equal(combined.created,0)
assert.equal(combined.verified,62)
const skill=client=>path.join(dir,client,'skills/everfeel')
for(const dest of ['.agents','.claude','.grok']){
 assert(fs.readFileSync(path.join(skill(dest),'SKILL.md'),'utf8').includes('No permanent objects or gameplay changes without the player’s explicit permission.'))
 const file=path.join(skill(dest),'../xqc-mode/SKILL.md')
 assert(fs.readFileSync(file).equals(fs.readFileSync('skill/xqc-mode/SKILL.md')))
 assert(fs.existsSync(path.resolve(path.dirname(file),'../everfeel/references/workflow.md')))
}
const cli=path.join(skill('.agents'),'scripts/everfeel.mjs')
const test=path.join(skill('.claude'),'scripts/playtest.mjs')
const helper=(...args)=>run(dir,[cli,...args])
put(dir,'director.json',{output:'isolated',events:{hit:{name:'impact',clips:[{effect:'camera-shake',duration:45,response:{wait:'touch',priority:80}}]}}})
const director=helper('director','director.json','--style','realistic','--expected','hit,land','--candidate','variant.json')
assert(director.findings.some(r=>r.event==='land'&&r.code==='unbound'))
assert(director.changes.some(r=>r.field==='ceiling'))
assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'variant.json'))).events.hit.clips[0].response.wait,'touch')
assert.deepEqual(director.coverage,run(dir,[path.join(skill('.claude'),'scripts/everfeel.mjs'),'director','director.json','--style','realistic']).coverage)
run(dir,[cli,'director','director.json','--candidate','director.json'],/EEXIST/)
const three=esbuild.buildSync({stdin:{contents:"import * as T from 'three';globalThis.THREE=T",resolveDir:dir},write:false,bundle:true,minify:true,nodePaths:[modules]})
put(dir,'lib.js',three.outputFiles[0].text)
const game=`
const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(48,1,.1,40),gl=new THREE.WebGLRenderer()
gl.setSize(240,240);cam.position.z=5;document.body.appendChild(gl.domElement)
const hero=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshNormalMaterial());world.add(hero)
const counter=document.querySelector('#score')
let n=0,done=false,last=performance.now()
/* init */
document.querySelector('#collect').onclick=()=>{
 if(done)return
 done=true;counter.textContent=String(++n)
 /* pickup */
}
function loop(now){
 const dt=Math.max(0,(now-last)/1000);last=now
 gl.render(world,cam)
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)`
const html=script=>'<meta charset="utf-8"><button id="collect">Collect</button><div id="score">0</div><script src="lib.js"></script><script>'+script+'</script>'
put(dir,'index.html',html(game))
const full=helper('xqc')
assert.equal(full.level,'Tokenmaxxing')
assert.equal(full.playerPermission,'No permanent objects or gameplay changes without the player’s explicit permission.')
assert.deepEqual(full,run(dir,[path.join(skill('.grok'),'scripts/everfeel.mjs'),'xqc','go xqc mode']))
assert.deepEqual(full,helper('xqc','mode'))
assert.deepEqual(full,run(dir,[path.join(skill('.claude'),'scripts/everfeel.mjs'),'xqc','go xqc mode']))
const bonus=helper('xqc','demo')
assert.equal(bonus.length,10000)
assert.equal(bonus.clips.length,72)
assert.deepEqual(JSON.parse(fs.readFileSync('Hyper-Swarm.everfeel.json')),bonus)
const wide=helper('xqc','game','index.html')
assert.equal(wide.systems.length,15)
assert(wide.systems.find(v=>v.system==='rewards').locations.length)
assert.deepEqual(wide,run(dir,[path.join(skill('.claude'),'scripts/everfeel.mjs'),'xqc','game','index.html']))
assert(helper('xqc','--help').mix.includes('--events'))
assert.equal(bonus.clips.filter(c=>c.id===65).length,4)
assert(bonus.clips.some(c=>c.id===29))
assert.deepEqual(run(dir,[path.join(skill('.claude'),'scripts/everfeel.mjs'),'xqc','demo']),bonus)
for(const style of ['toony','realistic']){
 const variants=helper('xqc','landing','--style',style,'--budget','mobile','--mute').variants
 assert.equal(variants.length,3)
 assert(variants.every(v=>v.recipe.clips.length<=2&&!v.needs.sound))
 const quiet=helper('xqc','landing','--style',style,'--reduced-motion','--mute').variants
 assert.equal(quiet.length,1)
 assert.equal(quiet[0].recipe.clips[0].effect,'text-color')
}
const scan=helper('inspect','index.html')
assert.equal(scan.profile.bindings.target,'hero');assert.equal(scan.locations.render.length,1)
assert.equal(helper('describe','event-sequence').mode,'game')
assert.equal(helper('search').length,205)
const testData={url:'index.html',channel:'msedge',ready:'canvas',settleMs:480,steps:[
 {click:'#collect',expect:['coin.take'],state:{selector:'#score',value:'1'}},
 {click:'#collect',expect:[],state:{selector:'#score',value:'1'}}
]}
put(dir,'test.json',testData)
for(const format of ['module','script']){
 const out='fx-'+format
 const style=format==='module'?'toony':'realistic'
 const pickup=helper('recommend','pickup','--style',style,'--mute','--recipe')
 const reduced=helper('recommend','pickup','--style',style,'--reduced-motion','--mute','--recipe')
 const plan={format,output:out,profile:scan.profile,events:{'coin.take':pickup,'coin.static':reduced,
  'fixture.copies':{name:'Copies',clips:[{effect:'spawn-copies',duration:340,value:3}]}}}
 testData.steps[0].expectReduced=format==='module'?['coin.static']:[]
 put(dir,'test.json',testData)
 put(dir,'plan.json',plan)
 const dry=helper('preview','plan.json')
 assert.equal(dry.next,'prepare')
 assert(dry.reviewAtRuntime['coin.static']['text-color'].includes('element'))
 assert(!fs.existsSync(path.join(dir,out)))
 assert.equal(dry.playerPermission,full.playerPermission)
 const prepared=helper('prepare','plan.json')
 assert.deepEqual(prepared.changed,dry.changed)
 assert.equal(helper('preview','plan.json').next,'verify')
 put(dir,path.join(out,'player.js'),'const playerCode=true')
 const rescan=helper('inspect',out)
 assert.deepEqual(rescan.files,[path.join(out,'player.js')])
 assert(rescan.generated.includes(path.join(out,prepared.entry)))
 assert.equal(prepared.events['fixture.copies'].game[0],'spawn-copies')
 assert.equal(helper('prepare','plan.json').changed.length,0)
 assert.equal(helper('verify','plan.json').changed.length,0)
 // Work levels guide the assistant. No extra runtime configuration or files.
 const beforeBrief=fs.readFileSync(path.join(dir,out,prepared.entry))
 for(const [i,name] of ['Hyper Swarm','Zerg Swarm','Ragemaxxing','Tokenmaxxing'].entries()){
  const brief=helper('xqc','mode',name)
  assert.equal(brief.level,name)
  assert.equal(brief.work.length,i+1)
  assert(!brief.clips&&!brief.events)
 }
 assert(fs.readFileSync(path.join(dir,out,prepared.entry)).equals(beforeBrief))
 assert.equal(helper('verify','plan.json').changed.length,0)
 put(dir,'unexpected.json',{...plan,xqc:{enabled:true,events:{'coin.take':pickup}}})
 run(dir,[cli,'preview','unexpected.json'],/Unknown plan field xqc/)
 const play="if(matchMedia('(prefers-reduced-motion: reduce)').matches){"+
  (format==='module'?"fx.play('coin.static',{element:counter,accentColor:0x4455aa,eventId:n})":"")+
  "}else fx.play('coin.take',{target:hero,element:counter,accentColor:'#aa2244',eventId:n})"
 const start=(format==='module'?'startFeedback(':'EverFeel.startFeedback(THREE,')+'{world,cam,gl,hero})'
 const patched=game.replace('/* init */','const fx='+start).replace('/* pickup */',play).replace('gl.render(world,cam)','fx.render(dt)')
 function integrate(js){
  if(format==='module'){
   const bundle=esbuild.buildSync({stdin:{contents:'import {startFeedback} from "./'+out+'/feedback.mjs";\n'+js,resolveDir:dir},nodePaths:[modules],write:false,bundle:true,minify:true})
   put(dir,'index.html',html(bundle.outputFiles[0].text))
  }else put(dir,'index.html',html(fs.readFileSync(path.join(dir,out,'feedback.js'),'utf8')+'\n'+js))
 }
 // A demand-driven game renders once for the pickup and stays idle for rejected clicks.
 // Begin the on-demand clock at the click. Time idle before input is not cue time.
 const demand=patched.replace(play,play+'; last=performance.now(); loop(last)')
  .replace('requestAnimationFrame(loop)\n}', '}')
 integrate(format==='module'?demand:patched)
 const played=run(dir,[test,'test.json'])
 assert(played.passed);assert.deepEqual(played.results.map(r=>r.mode),['off','on','reduced'])
 result.suites.push({format,style,...played})
 // The shipped clients must both compare real rendered Three.js draws.
 integrate(patched)
 const compare={plan:'plan.json',test:'test.json',viewport:{width:480,height:360},
  shots:[{step:1,ms:96,target:1.5},{step:1,ms:464,rest:true}],
  suggest:{event:'coin.take',recipe:'pickup',style:'toony',budget:'mobile',mute:true,noFlash:true},
  variants:[{name:'Overrun',events:{'coin.take':{name:'Long tail',clips:[{effect:'scale-spring',value:42,duration:1100}]}}}]}
 put(dir,'compare.json',compare)
 const client=path.join(skill(format==='module'?'.agents':'.claude'),'scripts/everfeel.mjs')
 const initial=fs.readFileSync(path.join(dir,'plan.json'))
 const choice=run(dir,[client,'compare','compare.json'])
 const evidence=JSON.parse(fs.readFileSync(choice.data))
 assert(evidence.rows.length>=3)
 const alternate=JSON.parse(fs.readFileSync(path.join(path.dirname(choice.data),'B.plan.json')))
 assert(!Object.hasOwn(alternate,'xqc'))
 assert.notDeepEqual(alternate.events['coin.take'],pickup)
 assert.deepEqual(alternate.events['coin.static'],reduced)
 assert(evidence.rows.at(-1).errors.some(line=>line.includes('active cues')))
 assert(evidence.rows.some(r=>r.metrics[0]?.focus>0&&r.reduced?.outcomes.join(',')==='1,1'))
 assert.equal(evidence.checks.control.metrics[0].total,0)
 assert(fs.existsSync(choice.report))
 assert(fs.readFileSync(path.join(dir,'plan.json')).equals(initial))
 result.suites.at(-1).visual={decision:choice.decision,rows:evidence.rows.map(r=>[r.id,r.score,r.errors])}
 console.log('PASS',format,'visual comparison and deadline rejection',choice.decision)
 if(format==='script'){
  put(dir,'wrong.json',{...compare,test:{...testData,steps:[{...testData.steps[0],state:{selector:'#score',value:'2'}}]}})
  const fault=spawnSync(process.execPath,[client,'compare','wrong.json'],{cwd:dir,encoding:'utf8',windowsHide:true,env:{...process.env,NODE_PATH:[modules,path.resolve(__dirname,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(path.delimiter)}})
  const blocked=JSON.parse(fault.stdout)
  assert.equal(fault.status,1);assert.equal(blocked.decision,'blocked')
  assert.match(blocked.reason,/expected 2, saw 1/)
  assert.equal(blocked.selected,null)
 }
 console.log('PASS',format,'bypass / enabled / reduced / repeated click')
 if(format==='script'){
  integrate(patched.replace(play,play+"; fx.play('coin.take',{element:counter,eventId:'duplicate'})"))
  run(dir,[test,'test.json'],/accepted cues/)
  integrate(patched)
  result.caughtDuplicate=true
 }
 console.log('PASS',format,'effort levels leave the normal game plan and runtime intact')
 plan.events['coin.take'].clips[0].value=22
 put(dir,'plan.json',plan)
 assert.equal(helper('preview','plan.json').next,'prepare --update')
 run(dir,[cli,'verify','plan.json'],/Missing or changed/)
 run(dir,[cli,'prepare','plan.json'],/Existing output differs/)
 helper('prepare','plan.json','--update');helper('verify','plan.json')
 fs.appendFileSync(path.join(dir,out,prepared.entry),'// manual edit')
 assert.match(helper('preview','plan.json').conflicts.join(' '),/Preserving local edits/)
 assert(helper('inspect',out).files.includes(path.join(out,prepared.entry)))
 run(dir,[cli,'prepare','plan.json','--update'],/Preserving local edits/)
}
put(dir,'bad.json',{output:'../outside',events:{event:'@current'}})
run(dir,[cli,'prepare','bad.json'],/inside the current game/)
put(skill('.claude'),'SKILL.md','Keep my edits')
run(root,[installer,'--project',dir],/Existing file differs/)
assert.equal(fs.readFileSync(path.join(skill('.claude'),'SKILL.md'),'utf8'),'Keep my edits')
result.installer=combined.clients
fs.writeFileSync('skill-checks.json',JSON.stringify(result,null,2)+'\n')
console.log('PASS extracted archive, both installations, replay fault, plan updates and edit preservation')
