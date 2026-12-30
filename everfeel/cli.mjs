import {readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs'
import {join,resolve,basename,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compile,validate,describe,search,requirements,inspectGame,generateAdapters} from './author.mjs'

import {createHash} from 'node:crypto'

// Only omit intact EverFeel outputs. A game can keep its own source alongside them.
function generatedFiles(dir){
 const path=join(dir,'everfeel-files.json')
 const stat=lstatSync(path,{throwIfNoEntry:false})
 if(!stat?.isFile()||stat.size>128*1024)return {}
 try{
  const data=read(path)
  if(data.version===1&&['module','script'].includes(data.format)&&data.files)return data.files
 }catch{} // A broken manifest must never hide a source file.
 return {}
}
function inspect(root='.'){
 const files=[],sources=[],omitted=[],generated=[]
 const kit=dirname(fileURLToPath(import.meta.url))
 let total=0
 function visit(path,manifest={}){
  if(resolve(path)===kit)return
  const stat=lstatSync(path)
  if(stat.isSymbolicLink())return
  if(stat.isDirectory()){
   const outputs=generatedFiles(path)
   for(const item of readdirSync(path).sort()){
    if(!item.startsWith('.')&&!['node_modules','dist','target','build','vendor','coverage','everfeel','everfeel-comparisons'].includes(item))visit(join(path,item),outputs)
   }
  }else if(stat.isFile()&&/\.(?:[cm]?[jt]sx?|html?)$/i.test(path)&&!/(?:\.min|\.bundle|standalone|game-adapters)\.js$/i.test(basename(path))){
   const key=basename(path)
   if(['author.mjs','runtime.mjs','game-profile.mjs','game-adapters.mjs','catalog.mjs','feedback.js','feedback.mjs'].includes(key)
    &&stat.size<=1500000&&typeof manifest[key]==='string'&&createHash('sha256').update(readFileSync(path)).digest('hex')===manifest[key]){
    generated.push(path);return
   }
   if(files.length>=256||stat.size>1500000||total+stat.size>8000000){omitted.push(path);return}
   files.push(path);sources.push(readFileSync(path,'utf8'));total+=stat.size
  }
 }
 visit(root)
 if(!files.length)throw Error('No game source files found. Pass the game source directory or entry file.')
 return {...inspectGame(sources),files,omitted,generated}
}

function read(path){
 if(!path)throw Error('Pass a JSON file name or - for stdin')
 return JSON.parse(readFileSync(path==='-'?0:path,'utf8').replace(/^\uFEFF/,''))
}
function main([command,...args]){
 switch(command){
  case 'inspect':return inspect(args[0])
  case 'generate':{
   if(!args[1])throw Error('Use generate <game path> <new .mjs file> [profile.json]')
   const scan=inspect(args[0]),{code,inputs,profile,keys}=generateAdapters(args[2]?read(args[2]):scan.profile)
   writeFileSync(args[1],code,{flag:'wx'})
   return {file:args[1],adapters:keys.length,inputs,profile,ambiguous:scan.ambiguous,omitted:scan.omitted,
    missing:['scene','camera','renderer','target'].filter(k=>!profile.bindings[k])}
  }
  case 'search':return search(args.filter(s=>s!=='--direct').join(' '),args.includes('--direct'))
  case 'describe':return describe(/^\d+$/.test(args[0])?Number(args[0]):args[0])
  case 'compile':{
   const preset=compile(read(args[0]))
   if(!args[1]||args[1]==='-')return preset
   writeFileSync(args[1],JSON.stringify(preset,null,2)+'\n',{flag:'wx'})
   return {file:args[1],requirements:requirements(preset)}
  }
  case 'validate':{
   const preset=validate(read(args[0]))
   return {valid:true,name:preset.name,length:preset.length,clips:preset.clips.length,requirements:requirements(preset)}
  }
  default:throw Error('Use inspect [game path], generate <game path> <new file> [profile.json], search [--direct] [query], describe <key|id>, compile <recipe> [new file], or validate <preset>')
 }
}
try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2))}
catch(err){console.error(JSON.stringify({error:err.message}));process.exitCode=1}
