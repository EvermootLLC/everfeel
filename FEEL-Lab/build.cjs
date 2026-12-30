const fs=require('node:fs'), path=require('node:path')
process.chdir(__dirname)
const {modules,esbuild,license}=require('./dependencies.cjs')
const kit=require('./package-kit.cjs')(esbuild,modules)
const {skillFiles,clientSkillFiles,clients}=require('./skill-files.mjs'),{kitZip}=require('./zip.mjs')
const templates={}
for(const name of ['install.mjs','START.md','xqc-mode/SKILL.md','everfeel/SKILL.md','everfeel/agents/openai.yaml','everfeel/scripts/everfeel.mjs','everfeel/scripts/director.mjs','everfeel/scripts/playtest.mjs','everfeel/scripts/compare.mjs','everfeel/scripts/comparison.html','everfeel/references/workflow.md','everfeel/references/direction.md','everfeel/scripts/direction.mjs','everfeel/scripts/feedback.mjs']){
 templates[name]=fs.readFileSync('skill/'+name,'utf8')
}
const guide=kit['README.md']
templates['everfeel/references/game.md']='# Game connections\n\n'+guide.slice(guide.indexOf('### What the game supplies'),guide.indexOf('## Choose a game integration'))+guide.slice(guide.indexOf('## Match the game'),guide.indexOf('## Optional local'))
templates['everfeel/references/game.md']=templates['everfeel/references/game.md'].replaceAll('node everfeel/cli.mjs','node "SKILL/scripts/everfeel.mjs"')
const packaged=skillFiles(templates,kit)
for(const [name,contents] of Object.entries(packaged)){
 if(name.startsWith('everfeel/assets/')||name.endsWith('game.md')){
  fs.mkdirSync(path.dirname('skill/'+name),{recursive:true})
  fs.writeFileSync('skill/'+name,contents)
 }
}
fs.writeFileSync('../EverFeel-Skill.zip',kitZip(packaged,'EverFeel-Skill'))
for(const client of Object.keys(clients))fs.writeFileSync('../EverFeel-'+client+'.zip',kitZip(clientSkillFiles(client,packaged)))
const read=file=>fs.readFileSync(file,'utf8')
const infinity=read('infinity.svg').trim()
// Use the same outline for the canvas engraving and the header's gold ribbon.
const [,outline]=infinity.match(/<path\b[^>]*\bd="([^"]+)"/)
const {swarmPreset,swarmLevels,playerPermission}=require('./skill/everfeel/scripts/direction.mjs')
const build=esbuild.buildSync({
  define:{
   __EVERFEEL_PERMISSION__:JSON.stringify(playerPermission),
   __SWARM_PRESET__:JSON.stringify(swarmPreset()),__SWARM_LEVELS__:JSON.stringify(swarmLevels),
   __EVERFEEL_KIT__:JSON.stringify(kit),__EVERFEEL_SKILL__:JSON.stringify(templates),
   __EVERFEEL_INFINITY_PATH__:JSON.stringify(outline)
  },
  entryPoints:['entry.js'], bundle:true, minify:true, write:false, target:'es2021',
  loader:{'.html':'text','.css':'text'},
  nodePaths:[path.resolve(modules)], format:'iife',legalComments:'inline'
})
// Drop URL-only shader comments. Keep the author's name, paper title and license.
const offlineScript=result=>result.outputFiles[0].text
  .replace(/^[ \t]*\/\/[ \t]*https?:\/\/\S+[ \t]*$/gm,'')
  .replaceAll('</script','<\\/script')
const mark='data:image/svg+xml,'+encodeURIComponent(infinity)
const html=read('index.html').replace('/* styles */',()=>read('lab.css')+read('library.css'))
  .replace('/* brand */',()=>read('brand.css')+'\n'+read('samples.css')).replaceAll('infinity.svg',mark)
  .replace('/* script */',()=>offlineScript(build))
  .replace('<!-- license -->',()=>'<!-- Three.js\n'+license+'-->')
fs.writeFileSync('../EverFeel.html',html)
if(process.argv.includes('--legacy-entry'))fs.writeFileSync('../Evermoot FEEL Laboratory.html',html)
console.log('EverFeel offline build',Buffer.byteLength(html),'bytes')
const sample=require('../everfeel/game-profile.mjs').inspectGame([read('example/game.js')])
const demo=esbuild.buildSync({entryPoints:['example/game.js'],bundle:true,minify:true,write:false,target:'es2021',
 define:{__gameProfile__:JSON.stringify(sample.profile)},
 nodePaths:[path.resolve(modules)],format:'iife',legalComments:'inline'})
fs.writeFileSync('../EverFeel-example.html',read('example/index.html').replaceAll('infinity.svg',mark)
 .replace('/* bundle */',()=>offlineScript(demo))
 .replace('<!-- license -->',()=>'<!-- Three.js\n'+license+'-->'))
