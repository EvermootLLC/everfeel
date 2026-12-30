const path=require('node:path'),fs=require('node:fs')
process.chdir(__dirname)
const {modules,esbuild}=require('./dependencies.cjs')
const build=esbuild.buildSync({
  stdin:{contents:"export {feedbacks} from './library.js'; export {examples,validate} from './presets.js'",resolveDir:__dirname},bundle:true,minify:true,write:false,target:'es2021',
  nodePaths:[path.resolve(modules)],format:'esm'
})
;(async()=>{
 const {feedbacks,examples,validate}=await import('data:text/javascript;base64,'+Buffer.from(build.outputFiles[0].contents).toString('base64'))
 examples.forEach(validate)
 fs.writeFileSync('Impact-burst.everfeel.json',JSON.stringify(validate(examples[0]),null,2)+'\n')
 const list=['# EverFeel reference','',
 'Select a name to open the corresponding example in EverFeel. The three-digit number also works in library search. See the [guide](README.md) for browser equivalents and limitations.','']
 let last
 feedbacks.forEach(([name,category,desc,,settings],i)=>{
   if(category!==last){
     last=category
     list.push('','## '+category,'','| ID | Feedback | Demonstration | First control |','|---|---|---|---|')
   }
   const [label,v,options]=settings[0],control=Array.isArray(options)?options.join(' / '):label
   list.push('| '+String(i+1).padStart(3,'0')+' | ['+name+'](../EverFeel.html#feedback-'+(i+1)+') | '+desc+' | '+control+' |')
 })
 fs.writeFileSync('feedback-index.md',list.join('\n')+'\n')
})()


