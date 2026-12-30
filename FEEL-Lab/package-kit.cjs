const fs=require('node:fs'),path=require('node:path'),{Module}=require('node:module')
const {kitZip,forSequence}=require('./zip.mjs')
module.exports=function buildKit(esbuild,modules){
 const bundle=options=>esbuild.buildSync({
  bundle:true,write:false,target:'es2021',nodePaths:[path.resolve(modules)],...options
 }).outputFiles[0].text
 const data=new Module('everfeel-data')
 data._compile(bundle({format:'cjs',stdin:{resolveDir:__dirname,contents:
  "export {catalog,easings} from './kit/catalog.mjs';export {examples,validate} from './presets.js';export {compile} from './kit/author.mjs'"}}),'everfeel-data.cjs')
 const {catalog,easings,examples,validate,compile}=data.exports
 const json=obj=>JSON.stringify(obj,null,2)+'\n'
 if(catalog.length!==205||new Set(catalog.map(e=>e.key)).size!==205)throw Error('Expected 205 unique keys')
 for(const e of catalog)validate(compile({name:e.key,clips:[{effect:e.key}]}))
 let files={}
 for(const name of ['AGENTS.md','CLAUDE.md','README.md','game-profile.mjs','cli.mjs','mcp.mjs','landing.recipe.json']){
  files[name]=fs.readFileSync('kit/'+name,'utf8')
 }
 files['author.mjs']=bundle({entryPoints:['kit/author.mjs'],format:'esm',external:['./catalog.mjs','./game-profile.mjs']})
 files['catalog.mjs']='export const easings='+JSON.stringify(easings)+'\nexport const catalog='+json(catalog)
 files['runtime.mjs']=bundle({entryPoints:['game-runtime.js'],format:'esm',external:['three','./author.mjs']})
   .replace(/^import .* from "three\/addons\/geometries\/RoundedBoxGeometry.js";\n/m,'')
 if(files['runtime.mjs'].includes('RoundedBoxGeometry'))throw Error('The game runtime must only need Three core')
 const standalone=files['runtime.mjs']
  .replace(/^import \* as (\w+) from "three";/gm,'const $1=THREE;')
  .replaceAll('from "./author.mjs"', 'from "../everfeel/author.mjs"')
 files['landing.everfeel.json']=json(validate(compile(JSON.parse(files['landing.recipe.json']))))
 const out='../everfeel'
 fs.mkdirSync(out,{recursive:true})
 for(const name of ['catalog.mjs','author.mjs','game-profile.mjs'])fs.writeFileSync(path.join(out,name),files[name])
 files['game-adapters.mjs']=require('../everfeel/game-profile.mjs').generateAdapters().code
 files['game-profile.json']=json({version:1,bindings:{},routes:{}})
 files['standalone.js']=bundle({
  stdin:{resolveDir:__dirname,contents:standalone+'\nexport {compile,validate,requirements,catalog} from "../everfeel/author.mjs"'},
  format:'iife',globalName:'api',minify:true,
  banner:{js:'globalThis.EverFeel=function EverFeel(THREE){'},
  footer:{js:'return api;\n};'}
 })
 files=forSequence(files,validate(examples[0]))
 for(const [name,text] of Object.entries(files))fs.writeFileSync(path.join(out,name),text)
 fs.writeFileSync('../EverFeel-kit.zip',kitZip(files))
 console.log('EverFeel kit',catalog.length,'effects,',catalog.filter(e=>e.mode==='game').length,'automatic adapters')
 return files
}
