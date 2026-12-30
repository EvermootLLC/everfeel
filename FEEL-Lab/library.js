import names from './catalog.json'
import {categoryList} from './categories.js'
import {clamp} from './rig.js'
import {registerMotion} from './motion.js'
import {registerRender} from './render.js'
import {registerSound} from './audio-effects.js'
import {registerFlow} from './flow.js'
import {registerUI} from './interface.js'
import {registerPost} from './post.js'


export const feedbacks=Array(names.length)
const groups=new Map()
for(const name of names){
 const [cat]=name.split('/')
 groups.set(cat,1+(groups.get(cat)||0))
}
function define(id,description,make,control=['Strength',75],ms=1800,tag=''){
 const [category,name]=names[id-1].split('/')
 if(feedbacks[id-1])throw Error('Duplicate feedback '+id)
 const settings=[control,['Duration',ms,{unit:' ms',min:400,max:5000,step:100}],['Delay',0,{unit:' ms',min:0,max:2000,step:50}]]
 feedbacks[id-1]=[name,category,description,'Play feedback',settings,(root,overlay,params,view,reading)=>{
   const say=x=>{if(reading.textContent!==x){reading.textContent=x;reading.title=x}}
   const target=make({root,overlay,params,view,say,id,name,category})
   let fired=false
   return {
     panel:tag||'Feedback controls',
     get duration(){return (params[1]+params[2])/1000+.25},
     begin(){fired=false;target.reset?.()},
     draw(frame){
       const duration=params[1]/1000,age=frame.elapsed-params[2]/1000
       const active=age>=0&&frame.feel
       const progress=clamp(age/duration)
       const u=active?progress:0
       const power=(Array.isArray(control[2])?1:params[0]/100)*(frame.intensity??1)
       const ease=u*u*(3-2*u)
       const state={...frame,age,active,u,power,ease,duration,progress,value:params[0],m:ease*power,env:Math.sin(Math.PI*u)*power}
       if(age>=0&&!fired&&(!frame.scrub||![6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,40,59,60,61,62,63,64,205].includes(id))){
         fired=true
         if(active)target.fire?.(state)
       }
       target.draw(state)
       if(!active)say(!frame.feel?'FEEL off · baseline':frame.elapsed<0?'Ready':'Waiting for delay')
     },
     dispose(){target.dispose?.()}
   }
 }]
}
for(const register of [registerMotion,registerRender,registerSound,registerFlow,registerUI,registerPost])register(define)
if(feedbacks.includes(undefined)||feedbacks.length!==205||groups.size!==22)throw Error('Incomplete FEEL catalog')

export function browser(on,station,offset){
 const $=s=>document.querySelector(s)
 const category=$('#category'),query=$('#query'),parent=$('#entries')
 const arrows=[[$('#previousStation'),'Previous','←'],[$('#nextStation'),'Next','→']]
 category.replaceChildren(new Option('All categories · 22',''))
 for(const [name,n] of groups)category.add(new Option(name+' · '+n,name))
 let lastDemo=0,lastEffect=offset,selected=-1,visible=[]
 const render=categoryList(parent,feedbacks,({id,number,name})=>{
   const btn=document.createElement('button'),code=document.createElement('span')
   const n=id-1+offset
   btn.dataset.key=n;code.textContent=number;btn.append(code,name)
   btn.setAttribute('aria-current',n===selected)
   return btn
 })
 function updateArrows(){
   const lib=selected>=offset
   const atOnlyMatch=visible.length===1&&visible[0]===selected
   for(const [button,direction,key] of arrows){
     const label=direction+(lib?' feedback':' station')
     button.setAttribute('aria-label',label)
     button.title=label+' ('+key+')'
     button.disabled=lib&&(!visible.length||atOnlyMatch)
   }
 }
 function apply(){
   visible=render(query.value,category.value).map(id=>id-1+offset)
   updateArrows()
   $('#matches').textContent=visible.length?visible.length+' of 205 feedbacks':'No matches'
   if(!visible.length){
    const clear=document.createElement('button');clear.textContent='Clear filters';clear.onclick=()=>{query.value='';category.value='';apply()}
    parent.append(clear)
   }
 }
 const inDrawer=()=>document.body.classList.contains('opened')
 function show(n){station(n,false,inDrawer())}
 function toggle(){show(selected<offset?(visible.includes(lastEffect)?lastEffect:visible[0]??lastEffect):lastDemo)}
 on('#demos','click',()=>show(lastDemo))
 on('#library','click',()=>{if(selected<offset)toggle()})
 on(query,'input',apply);on(category,'change',apply)
 on(parent,'click',e=>{
  const b=e.target.closest('[data-key]');if(b)station(Number(b.dataset.key),inDrawer())
 })
 apply()
 return {toggle,
   mark(n){
    // Keep the initial tab collapsed. Reveal direct links and arrow selections.
    const reveal=selected===-1||selected>=offset&&selected!==n
    selected=n
    updateArrows()
    const lib=n>=offset
    if(lib)lastEffect=n;else lastDemo=n
    document.body.classList.toggle('library',lib)
    $('#demos').setAttribute('aria-pressed',!lib)
    $('#library').setAttribute('aria-pressed',lib)
    parent.querySelector('[aria-current=true]')?.setAttribute('aria-current','false')
    const b=parent.querySelector('[data-key="'+n+'"]')
    if(b){
     b.setAttribute('aria-current','true')
     const list=b.parentElement,header=list.previousElementSibling
     if(reveal&&list.hidden)header.click()
     const target=list.hidden?header:b
     target.scrollIntoView({block:'nearest'})
    }
   },
   next(i,dir){
    if(i<offset)return (i+dir+offset)%offset
    if(!visible.length)return i
    const p=visible.indexOf(i)
    if(p<0)return dir<0?visible.at(-1):visible[0]
    return visible[(p+dir+visible.length)%visible.length]
   },
   search(){if(selected<offset)toggle();query.focus();query.select()},
   first(){
    const first=parent.querySelector('[aria-expanded=true] + div [data-key]')
    if(first)station(Number(first.dataset.key),true)
   }
 }
}
