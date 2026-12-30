import {normalizeResponse} from './kit/response.mjs'
import {feedbacks} from './library.js'
import {curves} from './playback.js'
export const MAX=600000, MIN=1
export const isTrigger=id=>id>=6&&id<=25||id>=59&&id<=64||id===40||id===205
export const canWrite=id=>(id>=134&&id<=148&&![137,138,144].includes(id))||[179,187,202].includes(id)
export function clip(id,start=0,duration=feedbacks[id-1][4][1][1],value=feedbacks[id-1][4][0][1],ease='Linear'){
 return {id,start,duration,value,ease,muted:false}
}
export const sequence=(name,clips=[],length=3000)=>({format:'EverFeel',version:1,name,length,clips})
export const examples=[
 sequence('Impact burst',[
  clip(162,0,1500,32,'Ease in-out'),clip(69,400,1350,91),clip(26,500,1000,42,'Ease out'),
  clip(25,500,650,2),clip(82,250,2250,48,'Pulse')
 ]),
 sequence('Signal flare',[
  clip(65,0,2000,88,'Pulse'),clip(71,200,2300,76),clip(27,100,2400,44,'Pulse'),clip(85,400,1450,42,'Pulse'),clip(14,100,2400,95)
 ]),
 sequence('Heavy landing',[
  clip(1,0,1400,92),clip(164,900,1000,79),clip(69,1050,1150,64),clip(29,1050,700,83),clip(25,1050,520,0)
 ]),
 sequence('Checkpoint',[
  clip(147,0,1350,73),clip(19,900,550,1),clip(187,1400,1350,70),clip(107,0,2700,56,'Pulse')
 ]),
 sequence('Orbit study',[clip(156,0,3550,100),clip(157,0,3550,100),clip(129,100,3200,90,'Pulse'),clip(110,1000,2250,63,'Pulse')],3600)
]
export function validate(raw){
 const assert=(ok,msg='Invalid preset data')=>{if(!ok)throw Error(msg)}
 assert(raw?.format==='EverFeel'&&raw.version===1,'Choose an EverFeel preset file.')
 assert(typeof raw.name==='string'&&raw.name.trim()&&raw.name.length<=64,'Enter a name with 1–64 characters.')
 assert(Number.isInteger(raw.length)&&raw.length>=MIN&&raw.length<=MAX,'Duration must be 0.001–600 seconds.')
 assert(Array.isArray(raw.clips)&&raw.clips.length<=512,'A sequence can contain up to 512 clips.')
 const clips=raw.clips.map(c=>{
   assert(Number.isInteger(c?.id)&&c.id>=1&&c.id<=205,'Unknown feedback.')
   const [, ,options]=feedbacks[c.id-1][4][0]
   const min=options?.min??0,max=Array.isArray(options)?options.length-1:options?.max??100
   assert(Number.isInteger(c.value)&&c.value>=min&&c.value<=max,'Parameter outside its range.')
   assert(Number.isInteger(c.start)&&c.start>=0&&Number.isInteger(c.duration)&&c.duration>=MIN&&c.start+c.duration<=raw.length,'Clip outside the timeline.')
   assert(typeof c.ease==='string'&&Object.hasOwn(curves,c.ease)&&(!isTrigger(c.id)||c.ease==='Linear'))
   assert(typeof c.muted==='boolean')
   const normalized={...clip(c.id,c.start,c.duration,c.value,c.ease),muted:c.muted}
   if(c.response!==undefined)normalized.response=normalizeResponse(c.response)
   if(c.text!==undefined){
    assert(canWrite(c.id)&&typeof c.text==='string'&&c.text.length<=48,'Invalid clip text.')
    normalized.text=c.text
   }
   return normalized
 })
 return sequence(raw.name.trim(),clips,raw.length)
}
export const storage={
 read(key){
  try{return JSON.parse(localStorage.getItem('everfeel.1.'+key))}catch{return null}
 },
 write(key,value){
  try{localStorage.setItem('everfeel.1.'+key,JSON.stringify(value));return true}catch{return false}
 },
 list(){
  const records=storage.read('presets')
  if(!Array.isArray(records))return []
  return records.flatMap(r=>{try{return [validate(r)]}catch{return []}})
 },
 download(data){
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([JSON.stringify(validate(data),null,2)],{type:'application/json'}))
  link.href=url;link.download=data.name.replace(/[^a-z0-9_-]+/gi,'_')+'.everfeel.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
 }
}
