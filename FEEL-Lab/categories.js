import {icon} from './icons.js'

import {goldInk,lightInk} from './palette.js'

const copper='#e29970',silver='#bac0ca',amber='#ffb753',bronze='#d0a377'
export const design={
 Animation:['film',lightInk],Audio:['wave',copper],Camera:['camera',silver],Debug:['pulse',silver],
 Events:['bolt',amber],Sequences:['timeline',bronze],Objects:['cube',goldInk],Haptics:['pulse',copper],
 Lighting:['sun',lightInk],Loops:['loop',bronze],Particles:['particles',amber],Pauses:['pause',silver],
 Physics:['spring',bronze],'Post effects':['layers',lightInk],Rendering:['eye',goldInk],Scenes:['grid',silver],
 Springs:['spring',goldInk],Typography:['text',lightInk],Time:['time',copper],Transform:['arrow',amber],
 Styling:['sliders',bronze],Interface:['grid',goldInk]
}

// Search and category filters reveal matches without changing the browsing layout.
export function categoryList(parent,feedbacks,makeItem){
 const expanded=new Set(),groups=new Map()
 feedbacks.forEach(([name,group],i)=>{
  if(!groups.has(group))groups.set(group,[])
  const number=String(i+1).padStart(3,'0')
  groups.get(group).push({id:i+1,name,number,search:(number+' '+group+'/'+name).toLowerCase()})
 })
 return function render(query,category=''){
  const q=query.trim().toLowerCase(),terms=q.split(/\s+/),filtering=!!(q||category)
  const matches=[],nodes=[]
  for(const [group,items] of groups){
   if(category&&category!==group)continue
   const results=items.filter(item=>terms.every(word=>item.search.includes(word)))
   if(!results.length)continue
   const [glyph,tint]=design[group]
   const section=document.createElement('div'),header=document.createElement('button'),list=document.createElement('div')
   section.style.setProperty('--tint',tint)
   list.id=parent.id+'-group-'+items[0].id
   header.dataset.group=group
   header.setAttribute('aria-controls',list.id)
   header.innerHTML=icon(glyph,17)+group+'<small>'+results.length+'</small>'+icon('right',15)
   function setOpen(open){
    header.setAttribute('aria-expanded',open)
    list.hidden=!open
   }
   setOpen(filtering||expanded.has(group))
   header.onclick=()=>{
    setOpen(list.hidden)
    if(!filtering){
     if(list.hidden)expanded.delete(group)
     else expanded.add(group)
    }
   }
   for(const item of results){
    matches.push(item.id)
    list.append(makeItem(item))
   }
   section.append(header,list)
   nodes.push(section)
  }
  parent.replaceChildren(...nodes)
  parent.scrollTop=0
  return matches
 }
}
