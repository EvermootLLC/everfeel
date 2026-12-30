import {startLab} from './main.js'
import {studio} from './studio.js'
import studioHTML from './studio.html'
import studioCSS from './studio.css'

const isLab=()=>/^#(demos|(?:feedback|station)-[0-9]+)$/.test(location.hash)
const header=document.querySelector('header'),style=document.querySelector('style')
const views=header.querySelector('.views'),browse=header.querySelector('.browse')
const stationsNav=views.innerHTML,stationsCSS=style.textContent
const studioNav='<a id="demos" href="#demos" title="Back to Stations">Stations</a><span aria-current="page">Studio</span>'
const stations=document.createDocumentFragment(),editor=document.createElement('template')
editor.innerHTML=studioHTML
// Keep the header mounted. Only the active workspace owns IDs, listeners and a render loop.
for(const el of [...document.body.children]){
 if(el!==header&&el.tagName!=='SCRIPT')stations.append(el)
}
const workspace={surface:{},stationControls:new Map(),undo:[],redo:[]}
let active,view,transition,nodes=[]

function unmount(){
 view?.dispose()
 view=null
 document.querySelector('#skillDialog')?.close()
 document.body.classList.remove('library','opened','expanded','libraryOpen','inspector')
 header.inert=false
 for(const node of nodes)node.remove()
 nodes=[]
}
function mount(lab){
 const focused=views.contains(document.activeElement)
 if(view)unmount()
 active=lab
 style.textContent=lab?stationsCSS:studioCSS
 views.innerHTML=lab?stationsNav:studioNav
 browse.id=lab?'menu':'openBank'
 browse.title=lab?'Browse stations and feedbacks':'Browse feedbacks'
 browse.setAttribute('aria-controls',lab?'stations':'bank')
 browse.setAttribute('aria-expanded','false')
 header.querySelector('.shortcuts').id=lab?'keys':'help'
 header.querySelector('.sound').id=lab?'audio':'sound'
 const content=(lab?stations:editor.content).cloneNode(true)
 nodes=[...content.childNodes]
 header.after(content)
 view=lab?startLab(workspace,navigate):studio(workspace)
 if(focused){
  const tab=views.querySelector('[aria-current]')
  if(tab.tagName==='SPAN')tab.tabIndex=-1
  tab.focus({preventScroll:true})
 }
}
function navigate(){
 transition?.skipTransition()
 if(isLab()===active)return
 const change=()=>{
  if(view&&isLab()!==active)mount(isLab())
 }
 if(!document.startViewTransition||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||view?.reduced()){
  change()
  return
 }
 const current=transition=document.startViewTransition(change)
 // A quick reversal can cancel the animation before the browser takes its snapshot.
 current.ready.catch(error=>{if(error.name!=='AbortError')console.warn(error)})
 current.finished.finally(()=>{if(transition===current)transition=null})
}
window.addEventListener('hashchange',navigate)
window.addEventListener('pagehide',()=>{
 transition?.skipTransition()
 unmount()
 workspace.surface.renderer?.dispose()
 workspace.surface.renderer=null
})
window.addEventListener('pageshow',()=>{if(!view)mount(isLab())})
mount(isLab())
