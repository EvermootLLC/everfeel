import {icon} from './icons.js'
import {kitZip,forSequence} from './zip.mjs'
import {skillFiles,clientSkillFiles,clients} from './skill-files.mjs'
import {validate} from './kit/author.mjs'

export const kit=__EVERFEEL_KIT__

export function saveFile(name,bytes,type='application/zip'){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([bytes],{type}))
 link.href=url;link.download=name
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}

function skillArchive(client,files,shortcut){
 const contents=skillFiles(__EVERFEEL_SKILL__,files)
 return shortcut?kitZip(contents,'EverFeel-Skill'):kitZip(clientSkillFiles(client,contents))
}

export function openSkillDownload({seq,project,xqc=false,onClose}={}){
 if(document.querySelector('#skillDialog'))return
 const dialog=document.createElement('dialog')
 dialog.id='skillDialog'
 dialog.setAttribute('aria-labelledby','skillHeading')
 dialog.innerHTML=`
  <div class="skillHead">
   <h2 id="skillHeading">${xqc?'xQc mode for EverFeel':'Download EverFeel'}</h2>
   <button id="skillClose" aria-label="Close download" title="Close">${icon('close')}</button>
  </div>
  <p>${xqc?'Ask your agent for the full pass. It will inspect the game, tune interactions, compare alternatives and stress-test the result. Your game keeps its own style.':'Give your coding assistant 205 feedbacks for your Three.js game.'}</p>
  ${xqc?'<div class="skillPromptHead"><h3>Say this to your agent</h3><button id="skillCopy">'+icon('copy',15)+'<span>Copy prompt</span></button></div><p id="skillPrompt" tabindex="0"></p>':''}
  <div class="skillChoices" role="group" aria-label="Choose your assistant">
   <button data-client="Codex" aria-pressed="true" autofocus>${icon('check',16)}Codex</button>
   <button data-client="Claude" aria-pressed="false">${icon('check',16)}Claude</button>
   <button data-client="Grok" aria-pressed="false">${icon('check',16)}Grok Bot</button>
  </div>
  ${project?'<p class="skillInclude">Includes this timeline and the game bindings from AI Kit.</p>':seq?
   '<label class="skillInclude"><input type="checkbox" id="skillTimeline"> Include current timeline <span></span></label>':''}
  <button id="skillSave">${icon('download')}<span></span></button>
  <div id="skillStatus" role="status"></div>
  <div class="skillGuide">
   <h3 id="skillInstallTitle"></h3>
   <ol>
    <li>Unzip <code id="skillFilename"></code>.</li>
    <li><span id="skillFolders"></span> <code id="skillPath"></code> in your game project. Create the folders if needed.</li>
    <li>Open the project in <strong id="skillHost"></strong> and start a new session. The tools use Node.js 18 or newer.</li>
   </ol>
   <details id="skillChat" hidden>
    <summary>Using Claude in a browser?</summary>
    <p>Keep the ZIP intact. Open <strong>Plugins → Add → Upload plugin</strong> and select it. If you see Customize, use <strong>Customize → Skills → + → Create skill → Upload a skill</strong>. Enable EverFeel and share your game files in the chat.</p>
   </details>
   ${xqc?'':'<div class="skillPromptHead"><h3>Try this prompt</h3><button id="skillCopy">'+icon('copy',15)+'<span>Copy prompt</span></button></div><p id="skillPrompt" tabindex="0"></p>'}
  </div>`
 const $=selector=>dialog.querySelector(selector)
 const choices=Array.from(dialog.querySelectorAll('.skillChoices button'))
 const status=$('#skillStatus'),copy=$('#skillCopy span'),prompt=$('#skillPrompt')
 const include=()=>project||$('#skillTimeline')?.checked
 let client,filename,shortcut
 function update(){
  const claude=client==='Claude',{host,folder,command}=clients[client]
  shortcut=xqc&&!(claude&&$('#skillChat').open)
  filename=shortcut?'EverFeel-Skill.zip':'EverFeel-'+client+'.zip'
  $('#skillFolders').innerHTML=shortcut?'Copy both <code>everfeel</code> and <code>xqc-mode</code> into':'Copy the <code>everfeel</code> folder into'
  choices.forEach(button=>button.setAttribute('aria-pressed',button.dataset.client===client))
  $('#skillSave span').textContent='Download for '+(client==='Grok'?host:client)
  $('#skillInstallTitle').textContent='Install in '+host
  $('#skillFilename').textContent=filename
  $('#skillPath').textContent=folder
  $('#skillHost').textContent=host
  $('#skillChat').hidden=!claude
  const start=claude&&$('#skillChat').open?'Use EverFeel.':command
  prompt.textContent=xqc?'xqc mode':
   start+' Inspect my Three.js game. '+
   (include()?'Use my bundled timeline (@current) to add game feel.':'Add game feel to the main actions.')+
   ' Match the existing art direction and sound. Preview the plan, integrate it and verify the files. Test FEEL on, off and with reduced motion. '+__EVERFEEL_PERMISSION__
  copy.textContent='Copy prompt'
  status.textContent=''
 }
 if($('#skillTimeline')){
  $('.skillInclude span').textContent=seq.name
  $('#skillTimeline').onchange=update
  if(!seq.clips.some(c=>!c.muted)){
   $('#skillTimeline').disabled=true
   $('.skillInclude span').textContent='Add or unmute a clip first.'
  }
 }
 for(const button of choices)button.onclick=()=>{client=button.dataset.client;update()}
 $('#skillChat').ontoggle=update
 client='Codex';update()
 $('#skillSave').onclick=()=>{
  try{
   const files=project||(include()?forSequence(kit,validate(seq)):kit)
   saveFile(filename,skillArchive(client,files,shortcut))
   status.textContent='Download requested · '+filename
  }catch(error){status.textContent='Download failed. '+error.message}
 }
 $('#skillCopy').onclick=async()=>{
  const text=prompt.textContent
  try{
   await navigator.clipboard.writeText(text)
   if(text===prompt.textContent)copy.textContent='Copied'
  }catch{
   if(text!==prompt.textContent||!dialog.open)return
   prompt.focus()
   getSelection().selectAllChildren(prompt)
   status.textContent='Copy the selected prompt with Ctrl+C or ⌘C.'
  }
 }
 $('#skillClose').onclick=()=>dialog.close()
 dialog.onclick=e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
 }
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.repeat&&['Escape','Enter','Space'].includes(e.code))e.preventDefault()
 }
 const hide=()=>dialog.close()
 dialog.onclose=()=>{window.removeEventListener('pagehide',hide);dialog.remove();onClose?.()}
 window.addEventListener('pagehide',hide,{once:true})
 document.body.append(dialog)
 dialog.showModal()
}
