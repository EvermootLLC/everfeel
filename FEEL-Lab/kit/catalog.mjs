import {feedbacks} from '../library.js'
import {canWrite,isTrigger} from '../presets.js'
import {curves} from '../playback.js'

// The build materializes this metadata so the kit never needs the editor or a DOM.
export const easings=Object.keys(curves)
function connections(id){
 if(id<=4)return ['target','actions','mixer']
 if(id===30||id===32)return id===32?['camera','secondCamera']:['camera']
 if(id===39||id===40)return ['overlay','onCue']
 if(id>=41&&id<=48||[56,67,68,73,74].includes(id))return ['targets','receivers','onCue']
 if([49,50].includes(id))return ['target','probe','onCue']
 if(id>=59&&id<=64)return ['haptics','overlay']
 if(id>=75&&id<=79)return ['target','bodies']
 if([113,118,120].includes(id))return ['scene']
 if(id===115)return ['target','alternateMaterial']
 if(id===5||id>=121&&id<=125)return ['sprite',...(id===5?['atlas']:id===121?['alternateMap']:[])]
 if([127,128].includes(id))return ['layer']
 if(id===151||id===152)return ['target','destination']
 if(id===163)return ['target','carrier']
 if(id===205)return ['overlay','video']
 if(id>166)return ['element']
 return ['target']
}
const slug=s=>s.toLowerCase().replaceAll('&','and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function mode(id){
 if(id>=6&&id<=25)return 'sound'
 if([26,27,28,29,31,33,35,37].includes(id))return 'camera'
 if([34,36,187].includes(id)||id>=134&&id<=148)return 'overlay'
 if(id>=167&&id<=204&&![171,178,179,185,186,187,194,195,202].includes(id))return 'element'
 if([65,69,70,71,72].includes(id))return 'world'
 if(id>=80&&id<=111)return 'post'
 if([66,112,129].includes(id))return 'material'
 if([53,117].includes(id)||id>=130&&id<=133||id>=153&&id<=166&&id!==163)return 'target'
 return 'game'
}
export const catalog=feedbacks.map(([name,category,description,,settings],i)=>{
 const id=i+1,[parameter,value,opt]=settings[0],choices=Array.isArray(opt)?opt:undefined
 const key=slug(name==='Scale'?category+' '+name:name)
 return {id,key,name,category,description,mode:mode(id),connections:mode(id)==='game'?connections(id):undefined,parameter,default:value,min:opt?.min??0,
  max:choices?choices.length-1:opt?.max??100,choices,duration:settings[1][1],linearOnly:isTrigger(id),text:canWrite(id)}
})
