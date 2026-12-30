import {icon} from './icons.js'

// One tab owns both switches. Keep the live values even if storage is blocked.
export const switches={feel:true,mute:false}
const key='everfeel.switches'
try{
 const saved=JSON.parse(sessionStorage.getItem(key))
 if(typeof saved?.feel==='boolean')switches.feel=saved.feel
 if(typeof saved?.mute==='boolean')switches.mute=saved.mute
}catch{}

export function paintIcons(){
 for(const el of document.querySelectorAll('[data-icon]')){
  if(!el.firstElementChild)el.innerHTML=icon(el.dataset.icon,el.closest('#reset,.fps,.hints,#loop')?16:19)
  if(el.title)el.setAttribute('aria-label',el.title)
 }
}

export function showSwitches(feel,mute){
 if(feel!==switches.feel||mute!==switches.mute){
  Object.assign(switches,{feel,mute})
  try{sessionStorage.setItem(key,JSON.stringify(switches))}catch{}
 }
 const toggle=document.querySelector('#feel'),sound=document.querySelector('.aux.sound')
 toggle.setAttribute('aria-checked',feel)
 toggle.querySelector('strong').textContent=feel?'ON':'OFF'
 if(!sound.firstElementChild||sound.getAttribute('aria-pressed')!==String(!mute))
  sound.innerHTML=icon(mute?'mute':'sound',20)
 sound.title=mute?'Enable sound (M)':'Mute sound (M)'
 sound.setAttribute('aria-pressed',!mute)
}
