// Shared by Studio, the recipe compiler and the exported runtime validator.
export function normalizeResponse(input){
 const invalid=field=>{throw Error('Invalid response.'+field)}
 const numeric=(v,min,max,integer)=>Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isInteger(v))
 if(!input||Array.isArray(input)||typeof input!=='object')invalid('settings')
 const out={}
 for(const [name,value] of Object.entries(input)){
  switch(name){
   case 'channel':case 'wait':
    if(typeof value!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(value))invalid(name)
    break
   case 'threshold':case 'ceiling':
    if(!numeric(value,0,1))invalid(name)
    break
   case 'range':
    if(!numeric(value,0,100000))invalid(name)
    break
   case 'priority':case 'repeat':case 'gap':case 'cooldown':case 'timeout':
    if(!numeric(value,name==='timeout'?1:0,name==='priority'?100:name==='repeat'?32:60000,true))invalid(name)
    break
   case 'curve':
    if(!['linear','ease-in','ease-out','smooth'].includes(value))invalid(name)
    break
   case 'reverse':
    if(typeof value!=='boolean')invalid(name)
    break
   case 'spring':{
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['frequency','damping','limit'].includes(k)))invalid(name)
    const {frequency=4,damping=.55,limit=1}=value
    if(!numeric(frequency,.1,30)||!numeric(damping,0,2)||!numeric(limit,.01,5))invalid(name)
    out.spring={frequency,damping,limit}
    continue
   }
   default:invalid(name)
  }
  out[name]=value
 }
 return out
}
