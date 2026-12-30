// Optional local stdio interface. All input is data. Tools return results to the client.
import {createInterface} from 'node:readline'
import {search,describe,compile,requirements,inspectGame,generateAdapters} from './author.mjs'
const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const object={type:'object'},string={type:'string'}
const tools=[
 ['everfeel_inspect_game','Suggest game bindings and events from supplied source text. Review candidates against game scope.',schema({source:string},['source']),a=>inspectGame([a.source])],
 ['everfeel_generate_adapters','Generate a game-adapters.mjs module for all 71 game effects. Supply an inspected profile with corrected bindings and optional per-key routes.',schema({profile:object},['profile']),a=>generateAdapters(a.profile)],
 ['everfeel_search','List effect keys and modes. Set direct to omit the generated game adapters.',schema({query:string,direct:{type:'boolean'}}),a=>search(a.query,a.direct)],
 ['everfeel_describe','Get the control bounds, choices, timing and game requirements for a key.',schema({key:string},['key']),a=>describe(a.key)],
 ['everfeel_compile','Make an editable preset. Recipe has name, optional length in ms, and clips with effect key, optional at and duration in ms, value, ease, muted and text. Default ease is Linear.',schema({recipe:object},['recipe']),a=>{
   const preset=compile(a.recipe)
   return {preset,requirements:requirements(preset)}
 }],
 ['everfeel_validate','Check an EverFeel v1 preset and report game requirements.',schema({preset:object},['preset']),a=>({valid:true,requirements:requirements(a.preset)})]
]
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const send=message=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
let initialized=false
function receive(message){
 const {id,method,params}=message??{}
 const fail=(code,message)=>send({id:id??null,error:{code,message}})
 const reply=result=>send({id,result})
 if(message?.jsonrpc!=='2.0'||typeof method!=='string')return fail(-32600,'Invalid request')
 if(id===undefined)return
 if(method==='ping')return reply({})
 if(method==='initialize'){
  initialized=true
  return reply({protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],
   capabilities:{tools:{}},serverInfo:{name:'everfeel',version:'1.0.0'}})
 }
 if(!initialized)return fail(-32002,'Initialize first')
 if(method==='tools/list')return reply({tools:tools.map(([name,description,inputSchema])=>({name,description,inputSchema}))})
 if(method!=='tools/call')return fail(-32601,'Unknown method')
 const tool=tools.find(([name])=>name===params?.name)
 if(!tool)return fail(-32602,'Unknown tool')
 const args=params.arguments??{}
 const {properties,required}=tool[2]
 if(typeof args!=='object'||Array.isArray(args)||required.some(k=>!(k in args))||
  Object.keys(args).some(k=>!Object.hasOwn(properties,k)||args[k]===null||Array.isArray(args[k])||typeof args[k]!==properties[k].type))return fail(-32602,'Invalid arguments')
 try{reply({content:[{type:'text',text:JSON.stringify(tool[3](args))}]})}
 catch(err){reply({isError:true,content:[{type:'text',text:err.message}]})}
}
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 try{receive(JSON.parse(line))}catch{send({id:null,error:{code:-32700,message:'Invalid JSON'}})}
}
