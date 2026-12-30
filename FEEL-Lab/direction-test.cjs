// Run after build. Check the two treatments against the exact shipped authoring schema.
const assert=require('node:assert/strict'),fs=require('node:fs')
process.chdir(__dirname)
const {compile,validate,catalog}=require('./skill/everfeel/assets/kit/author.mjs')
const {notes}=require('./skill/everfeel/scripts/feedback.mjs')
const {events,genres,intensities,budgets,guide,allGuides,recommend,recommendCLI,swarmCLI,gameSurvey,mixGame}=require('./skill/everfeel/scripts/direction.mjs')
const {execFileSync}=require('node:child_process')
const cli=(args,input)=>execFileSync(process.execPath,['skill/everfeel/scripts/everfeel.mjs',...args],{windowsHide:true,input,encoding:'utf8'})
assert.deepEqual(JSON.parse(cli(['recommend','--help'])).events,Object.keys(events))
const recipe=cli(['recommend','pickup','--style','toony','--audio','--recipe'])
assert(JSON.parse(recipe).clips.some(c=>c.effect==='sound-hit'))
assert(JSON.parse(cli(['validate','-'],cli(['compile','-'],recipe))).valid)
const guides=allGuides()
assert.equal(guides.length,205)
assert.equal(notes.size,205)
assert.equal(new Set(guides.map(g=>g.category)).size,22)
for(const style of ['toony','realistic'])assert.equal(new Set(guides.map(g=>g.guidance[style])).size,205)
for(const e of catalog){
 const {guidance,...description}=guide(e.key)
 assert.deepEqual(description,e)
 assert.deepEqual(guide(String(e.id)),guide(e.key))
 for(const field of ['toony','realistic','guard'])assert(guidance[field].length>=20,e.key+' '+field)
 assert.notEqual(guidance.toony,guidance.realistic)
 for(const value of e.choices??[e.min,e.default,e.max])validate(compile({name:e.key,clips:[{effect:e.key,value}]}))
}
let combinations=0,swarmComparisons=0
for(const event of Object.keys(events)){
 const example=style=>recommend(event,{style}).recipe.clips
 assert.notDeepEqual(example('toony'),example('realistic'))
 for(const style of ['toony','realistic'])for(const genre of Object.keys(genres))for(const intensity of Object.keys(intensities))
 for(const budget of Object.keys(budgets))for(let flags=0;flags<16;flags++){
  const audio=!!(flags&1),mute=!!(flags&2),noFlash=!!(flags&4),reducedMotion=!!(flags&8)
  const out=recommend(event,{style,genre,intensity,budget,audio,mute,noFlash,reducedMotion})
  const {recipe,needs,limits}=out
  validate(compile(recipe))
  assert(recipe.clips.length&&recipe.clips.length<=limits.layers)
  assert.equal(recipe.clips[0].at,0)
  assert(out.staticCue&&out.when&&out.source&&out.priority)
  assert(!needs.camera&&!needs.post&&!needs.overlay)
  if(mute||!audio||style==='realistic')assert(!needs.sound)
  if(noFlash||reducedMotion||budget==='crowd'||style==='realistic')assert(!needs.world)
  if(reducedMotion)assert.deepEqual(recipe.clips.filter(c=>c.effect!=='sound-hit').map(c=>c.effect),['text-color'])
  if(style==='realistic')assert(!recipe.clips.some(c=>/scale|squash|wiggle/.test(c.effect)))
  if(genre==='simulation'||genre==='shooter'&&event==='weapon-fire')assert.equal(recipe.clips.length,1)
  if(intensity==='balanced'){
   const cmd=[event,'--style',style,'--genre',genre,'--budget',budget]
   if(audio)cmd.push('--audio')
   if(mute)cmd.push('--mute')
   if(noFlash)cmd.push('--no-flash')
   if(reducedMotion)cmd.push('--reduced-motion')
   const {variants}=swarmCLI(cmd)
   const choices=variants.map(v=>JSON.stringify(v.recipe.clips))
   assert.equal(choices.length,new Set(choices).size)
   assert(choices.includes(JSON.stringify(recipe.clips))&&choices.length<=3)
   for(const v of variants){
    validate(compile(v.recipe))
    assert.deepEqual(v.recipe.clips,recommend(event,{style,genre,intensity:v.intensity,budget,audio,mute,noFlash,reducedMotion}).recipe.clips)
   }
   swarmComparisons++
  }
  combinations++
 }
}
assert.equal(combinations,15360)
assert(recommendCLI(['landing','--style','toony','--intensity','arcade','--audio']).needs.sound)
assert.deepEqual(recommendCLI(['pickup','--style','realistic','--recipe']),recommend('pickup',{style:'realistic'}).recipe)
assert.throws(()=>guide(999),/Unknown effect/)
for(const args of [['landing'],['landing','--style','unknown'],['toString','--style','toony'],['landing','--style','realistic','--genre','x'],['landing','--style','toony','--budget','x'],['landing','--style','realistic','--intensity','x'],['landing','--style','toony','--no-flsh'],['landing','--style','toony','--style','realistic']])assert.throws(()=>recommendCLI(args))
// The request specifies effort independently of the selected game and effect strengths.
const levels=['Hyper Swarm','Zerg Swarm','Ragemaxxing','Tokenmaxxing']
const full=swarmCLI(['mode'])
for(const phrase of ['go xqc mode','XQC MODE!','xQc mode — Tokenmaxxing'])assert.deepEqual(swarmCLI([phrase]),full)
assert.deepEqual(full.work.map(step=>step.name),levels)
for(const [i,level] of levels.entries()){
 const brief=swarmCLI(['mode',level])
 assert.deepEqual(brief.work,full.work.slice(0,i+1))
 assert.deepEqual(brief,swarmCLI([level.toUpperCase()]))
 assert(!brief.events&&!brief.clips&&!brief.intensity)
}
assert.throws(()=>swarmCLI(['mode','unknown']),/effort level/)
assert.equal(swarmCLI(['demo']).clips.length,72)
// Deliberately stronger A/B candidates remain available separately.
const survey=gameSurvey()
survey.source('game.html',['<style>.weapon{display:block}</style>','<script src="lib.js"></script><script>','fx.play("hero.dash"); onCollision();','</script>'])
const inventory=survey.report()
assert.equal(inventory.possibleEvents['hero.dash'],'game.html:3')
assert.deepEqual(inventory.systems.find(r=>r.system==='collisions').locations,['game.html:3'])
assert.deepEqual(inventory.systems.find(r=>r.system==='weapons').locations,[])
const sample={
 dash:compile({name:'trail',clips:[{effect:'motion-trail',value:23},{effect:'sound-hit',value:'Knock'}]}),
 land:compile({name:'land',clips:[{effect:'height-envelope',value:18}]}),
 prize:compile({name:'prize',clips:[{effect:'scale-spring',value:36}]}),
 still:compile({name:'still',clips:[{effect:'text-color',value:20}]})
}
const original=JSON.stringify(sample)
const testMix=(style,...extra)=>mixGame(sample,['--style',style,'--events','dash,land,prize','--camera','land','--light','prize','--burst','dash',...extra])
const mixes=testMix('toony')
assert.deepEqual(mixes.variants.map(v=>v.name),['Punch','Overdrive'])
for(const {events} of mixes.variants){
 assert.deepEqual(Object.keys(events),['dash','land','prize'])
 for(const preset of Object.values(events))validate(preset)
 assert.deepEqual(events.dash.clips[1],sample.dash.clips[1])
}
const boosted=mixes.variants[1].events
assert.equal(boosted.dash.clips[2].id,69)
assert.equal(boosted.land.clips[1].id,29)
assert.equal(boosted.prize.clips[1].id,65)
assert.equal(testMix('realistic').variants[1].events.dash.clips.length,2)
assert.equal(testMix('toony','--reduced-motion').variants.length,0)
assert.equal(testMix('toony','--genre','shooter').variants[1].events.land.clips.length,1)
for(const {events} of testMix('toony','--no-flash','--budget','mobile').variants)
 for(const p of Object.values(events))assert(!p.clips.some(c=>[65,69,29].includes(c.id)))
assert.equal(JSON.stringify(sample),original)
assert.throws(()=>testMix('toony','--unknown'))
assert.throws(()=>mixGame(sample,['--style','toony','--events','missing']))
assert.throws(()=>testMix('toony','--light','dash'))
assert.deepEqual(mixGame(sample,['--style','realistic','--events','still']).variants,[])
const report={gameSystems:inventory.systems.length,gameMixes:mixes.variants.length,feedbacks:guides.length,categories:22,individualTreatments:notes.size*2,events:Object.keys(events),genres:Object.keys(genres),intensities:Object.keys(intensities),budgets:Object.keys(budgets),combinations,swarmComparisons}
fs.writeFileSync('direction-checks.json',JSON.stringify(report,null,2)+'\n')
console.log('PASS',combinations,'recipe combinations and',notes.size,'paired effect guides')
