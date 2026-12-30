// Install EverFeel and its xQc phrase shortcut. No shell configuration, accounts or dependencies.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./',import.meta.url))
const names=['SKILL.md','agents/openai.yaml','references/workflow.md','references/direction.md','scripts/direction.mjs','scripts/feedback.mjs','references/game.md','scripts/everfeel.mjs','scripts/director.mjs','scripts/playtest.mjs','scripts/compare.mjs','scripts/comparison.html',
 ...['author.mjs','catalog.mjs','game-profile.mjs','cli.mjs','runtime.mjs','standalone.js','game-profile.json','current.everfeel.json'].map(f=>'assets/kit/'+f)]
const files=[...names.map(name=>'everfeel/'+name),'xqc-mode/SKILL.md']
function main(args){
 let home=os.homedir(),clients=['codex','claude']
 if(args[0]==='--project'){
  args.shift()
  if(!args[0]||!fs.statSync(args[0]).isDirectory())throw Error('Pass an existing game directory after --project')
  home=fs.realpathSync(args.shift())
 }
 const folders={codex:'.agents',claude:'.claude',grok:'.grok'}
 if(args[0]==='--all'){args.shift();clients=Object.keys(folders)}
 else if(['--codex','--claude','--grok'].includes(args[0]))clients=[args.shift().slice(2)]
 if(args.length)throw Error('Use node install.mjs [--project <game-folder>] [--codex | --claude | --grok | --all]')
 const pending=[]
 let verified=0
 for(const kind of clients){
  const dest=path.join(home,folders[kind],'skills')
  for(const name of files){
   if(kind==='grok'&&name.startsWith('everfeel/agents/'))continue
   verified++
   const data=fs.readFileSync(path.join(root,name)),target=path.join(dest,name)
   let current=home
   for(const part of path.relative(home,target).split(path.sep)){
    current=path.join(current,part)
    const info=fs.lstatSync(current,{throwIfNoEntry:false})
    if(info&&(info.isSymbolicLink()||!(current===target?info.isFile():info.isDirectory())))throw Error('Unexpected destination · '+current)
   }
   if(fs.existsSync(target)){
    if(!fs.readFileSync(target).equals(data))throw Error('Existing file differs · '+target+'. Preserve it or choose an isolated project installation.')
   }else pending.push({target,data})
  }
 }
 for(const {target,data} of pending){
  fs.mkdirSync(path.dirname(target),{recursive:true})
  fs.writeFileSync(target,data,{flag:'wx'})
 }
 console.log(JSON.stringify({scope:home,clients,created:pending.length,verified}))
}
try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
