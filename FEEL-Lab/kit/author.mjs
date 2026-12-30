import {normalizeResponse} from './response.mjs'
import {catalog,easings} from './catalog.mjs'
export {catalog,easings}
export {inspectGame,generateAdapters,resolveGame,profileFor,gameKeys} from './game-profile.mjs'
const byKey=new Map(catalog.map(e=>[e.key,e]))
function check(ok,message){if(!ok)throw new Error(message)}
function fields(obj,allowed){
 check(obj&&typeof obj==='object'&&!Array.isArray(obj),'Expected a JSON object')
 for(const key of Object.keys(obj))check(allowed.includes(key),'Unknown field '+key)
}
function integer(value,min,max,label){
 check(Number.isInteger(value)&&value>=min&&value<=max,label+' must be an integer from '+min+' to '+max)
 return value
}
export function describe(effect){
 const item=Number.isInteger(effect)?catalog[effect-1]:byKey.get(effect)
 check(item,'Unknown effect '+String(effect)+' · search for its key or use an integer ID')
 return item
}
export function search(query='',direct=false){
 check(typeof query==='string','Expected a search string')
 const terms=query.toLowerCase().trim().split(/\s+/)
 return catalog.filter(e=>{
  if(direct&&e.mode==='game')return false
  const hay=[e.id,e.key,e.category,e.description,e.name,e.mode,e.parameter].join(' ').toLowerCase()
  return terms.every(term=>hay.includes(term))
 }).map(({id,key,category,mode})=>({id,key,category,mode}))
}
function normalize(input,recipe){
 fields(input,recipe?['name','clips','length']:['format','version','name','length','clips'])
 if(!recipe)check(input.format==='EverFeel'&&input.version===1,'Expected an EverFeel version 1 preset')
 check(typeof input.name==='string'&&input.name.trim()&&input.name.length<=64,'Use a name with 1–64 characters')
 check(Array.isArray(input.clips)&&input.clips.length<=512,'Expected an array of up to 512 clips')
 const length=recipe&&input.length===undefined?undefined:integer(input.length,1,600000,'length in ms')
 const clips=input.clips.map((c,i)=>{
  try{
   fields(c,recipe?['effect','at','duration','value','ease','muted','text','response']:['id','start','duration','value','ease','muted','text','response'])
   if(!recipe)integer(c.id,1,catalog.length,'id')
   const e=describe(recipe?c.effect:c.id)
   const start=integer(recipe?(c.at===undefined?0:c.at):c.start,0,599999,'start in ms')
   const duration=integer(recipe&&c.duration===undefined?e.duration:c.duration,1,600000,'duration in ms')
   check(start+duration<=(length??600000),'Clip ends at '+(start+duration)+' ms, after the sequence ends')
   let value=recipe&&c.value===undefined?e.default:c.value
   if(recipe&&e.choices&&typeof value==='string'){
    value=e.choices.indexOf(value)
    check(value!==-1,'Choose '+e.choices.join(' / '))
   }
   integer(value,e.min,e.max,e.key+' '+e.parameter)
   const ease=recipe&&c.ease===undefined?'Linear':c.ease,muted=recipe&&c.muted===undefined?false:c.muted
   check(easings.includes(ease)&&(!e.linearOnly||ease==='Linear'),e.key+' accepts '+(e.linearOnly?'Linear':easings.join(' / ')))
   check(typeof muted==='boolean','muted must be a boolean')
   const out={id:e.id,start,duration,value,ease,muted}
   if(c.response!==undefined)out.response=normalizeResponse(c.response)
   if(c.text!==undefined){
    check(e.text&&typeof c.text==='string'&&c.text.length<=48,'Text is unavailable or exceeds 48 characters')
    out.text=c.text
   }
   return out
  }catch(err){throw new Error('Clip '+(i+1)+' · '+err.message)}
 })
 return {format:'EverFeel',version:1,name:input.name.trim(),length:length??Math.max(1,...clips.map(c=>c.start+c.duration)),clips}
}
export const compile=recipe=>normalize(recipe,true)
export const validate=preset=>normalize(preset,false)
export function requirements(preset){
 const modes={}
 for(const c of validate(preset).clips){
  if(c.muted)continue
  const {key,mode}=describe(c.id)
  const list=modes[mode]??=[]
  if(!list.includes(key))list.push(key)
 }
 return modes
}
