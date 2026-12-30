import {icon} from './icons.js'

export const buttons=(id,label,cls='bordered')=>'<button type="button" class="'+cls+'" id="'+id+'">'+label+'</button>'
export const tool=(id,key,title)=>'<button type="button" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(key,17)+'</button>'

// Both views use the same dialog shell, including the nested skill download.
export function dialogTools(signal,stop){
 const modal=document.querySelector('#modal')
 function dialog(name,html){
  stop()
  modal.querySelector('#dialogBody').innerHTML='<div class="head"><h2 id="dialogTitle">'+name+'</h2><div class="push"></div>'+tool('cancel','close','Close')+'</div>'+html+'<div id="warning" role="alert"></div>'
  modal.querySelector('#cancel').onclick=()=>modal.close()
  if(!modal.open)modal.showModal()
 }
 modal.addEventListener('click',e=>{
  const b=modal.getBoundingClientRect()
  if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close()
 },{signal})
 const warn=s=>modal.querySelector('#warning').textContent=s
 return {dialog,buttons,icon,warn}
}
