import videoURL from './video.js'
import {clamp} from './rig.js'
import {tint,panelFill} from './palette.js'
function make(overlay,content){
 const el=document.createElement('div')
 el.className='sample'
 el.innerHTML=content
 overlay.append(el)
 return el
}
export function type({overlay,say,id}){
 const el=make(overlay,'<span class="textSample"></span>'),label=el.firstChild
 const copy=id===141?'NORTH\nGATE':id===144?'Level 01':id===138?'9,007,199,254,740,993':'North Gate'
 const content=overlay.dataset.copy||copy
 label.textContent=content
 if(overlay.dataset.copy){
   label.style.whiteSpace='pre-wrap';label.style.maxWidth='100%'
   label.style.overflowWrap='anywhere'
 }
 if(id===144){
  const para=document.createElement('span');para.textContent='Unlocked';para.style.display='block';label.append(para)
 }
 if(id===138)label.style.fontSize='clamp(14px,3cqw,37px)'
 return {draw({m,u,active,value}){
  const style=label.style
  switch(id){
   case 134:style.opacity=1-m;break
   case 135:style.letterSpacing=m*.29+'em';break
   case 136:style.color=tint(m);break
   case 137:label.textContent=Math.round(m*1000).toLocaleString('en-US')+' XP';break
   case 138:label.textContent=(9007199254740993n+BigInt(Math.round(m*1000000))).toLocaleString('en-US');break
   case 139:style.webkitTextStroke=m*.055+'em currentColor';break
   case 140:style.fontSize=1.4+m*2.14+'em';break
   case 141:style.lineHeight=1+.97*m;break
   case 142:style.webkitTextStroke='0.044em '+tint(1-m);style.color='#121317';break
   case 143:style.webkitTextStroke=m*.073+'em #fff1c8';break
   case 144:label.lastChild.style.marginTop=m*.84+'em';break
   case 145:style.filter='blur('+m*5+'px)';break
   case 146:label.textContent=active&&u>=value/100?(overlay.dataset.copy||'South Gate'):copy;break
   case 147:label.textContent=active?Array.from(content).slice(0,Math.ceil(Math.min(1,u*(.5+value/100))*Array.from(content).length)).join(''):content;break
   case 148:style.wordSpacing=m*1.01+'em'
  }
  say([137,138,146,147].includes(id)?label.textContent||'Revealing…':Math.round(m*100)+'% applied')
 }}
}
function clip({overlay,say}){
 const el=make(overlay,'<video playsinline preload="auto" muted aria-label="Silent motion test"></video>')
 const video=el.firstChild;video.muted=true;video.src=videoURL
 let blocked=false,playing=false
 const stop=()=>{video.pause();playing=false}
 return {reset(){stop();video.currentTime=0},fire({value,rate,age,studio}){
  video.playbackRate=[1,.5,1.5,1][value]*(rate||1)
  if(studio)video.currentTime=Math.min(2.75,Math.max(0,age)*[1,.5,1.5,1][value])
  playing=true
  video.play().catch(e=>{if(e.name!=='AbortError')blocked=true})
 },draw({active,age,duration,value,scrub,studio}){
   if(studio&&scrub&&video.readyState>=1){
    const where=Math.min(2.75,Math.max(0,value===3?Math.min(age,duration/2):age)*[1,.5,1.5,1][value])
    if(Math.abs(video.currentTime-where)>.025)video.currentTime=where
   }
   if(!active||age>=duration||(value===3&&age>=duration/2))stop()
   if(!active&&video.currentTime>0)video.currentTime=0
   say(blocked||video.error?'WebM unavailable':(playing&&!video.paused?'Playing':'Paused')+' · '+video.currentTime.toFixed(2)+' s')
 },dispose(){stop();video.removeAttribute('src');video.load()}}
}
function widget({overlay,id,say}){
 const board=make(overlay,'<div class="behind">Base layer</div><div class="widget"><div class="emblem"></div><span>Checkpoint</span></div>')
 const el=board.lastChild,icon=el.firstChild,txt=el.lastChild
 const test=id===185||id===194
 const behind=board.firstChild
 behind.hidden=!test
 let taps=0
 if(test){
   board.classList.add('hitTest')
   board.onpointerdown=e=>{
    behind.textContent=(e.target===behind?'Base':'Front')+' hit × '+(++taps)
    txt.textContent=behind.textContent
   }
 }
 if(id===186)board.classList.add('cursorZone')
 if(id===187){el.classList.add('floating');txt.textContent=overlay.dataset.copy||'+240 XP'}
 if([196,197].includes(id))icon.classList.add('texture')
 const theme=document.createElement('style')
 if(id===178){
   board.classList.add('themeSample')
   theme.textContent='.themeSample .widget{background:#f7d897;border-color:#fff1c8;color:#17191d;font-family:Georgia,serif}.themeSample .emblem{background:#24262b}'
   board.append(theme);theme.media='not all'
 }
 return {draw({active,m,power,env,u,value}){
  const a=el.style,b=icon.style,t=txt.style,enabled=active&&u>=value/100
  switch(id){
   case 167:a.backgroundColor=panelFill(m);break
   case 168:a.borderColor=tint(m);break
   case 169:a.borderRadius=5+m*68+'px';break
   case 170:a.borderWidth=2+m*11+'px';break
   case 171:el.classList.toggle('success',enabled);break
   case 172:case 204:t.fontSize=.82+m*.53+'em';break
   case 173:b.backgroundColor=tint(m);break
   case 174:case 184:a.opacity=1-m;break
   case 175:a.transform='rotate('+m*55+'deg)';break
   case 176:a.transform='scale('+(1-.54*m)+')';break
   case 177:a.width=(56+39*m)+'%';a.height=(45+46*m)+'%';break
   case 178:theme.media=enabled?'all':'not all';break
   case 179:case 202:txt.textContent=enabled?(overlay.dataset.copy||'Discovered'):'Checkpoint';break
   case 180:case 203:t.color=tint(m);break
   case 181:case 200:a.transformOrigin=m*100+'% 100%';a.transform='rotate(20deg)';break
   case 182:a.transform='translate('+34*m+'%,'+-24*m+'%)';break
   case 183:a.visibility=enabled?'hidden':'visible';break
   case 185:case 194:{
     const target=id===194?icon:el
     target.style.pointerEvents=enabled?'none':'auto'
     target.style.opacity=enabled?.32:1
     if(id===194){a.pointerEvents='none';a.background='transparent';txt.style.pointerEvents='none'}
     break
   }
   case 186:board.style.cursor=active?['crosshair','wait','grab','help'][value]:'auto'
     txt.textContent=active?board.style.cursor:'Hover here';break
   case 187:a.transform='translateY('+-90*m+'%)';a.opacity=active?Math.min(1,(1-u)*4):1;break
   case 188:icon.style.borderRadius=2+65*m+'%';b.backgroundColor=tint(m);break
   case 189:a.backgroundColor=panelFill(1-m);break
   case 190:b.backgroundColor=tint(m);b.transform='rotate('+(45+135*m)+'deg)';break
   case 191:b.opacity=1-m;break
   case 192:b.clipPath='inset('+(100-100*m)+'% 0 0)';txt.textContent=Math.round(m*100)+'%';break
   case 193:b.filter=enabled?'brightness(1.35) drop-shadow(0 0 10px #ffbe58)':'none';break
   case 195:icon.classList.toggle('alternate',enabled);break
   case 196:b.backgroundPosition=m*66+'px 0';break
   case 197:b.backgroundSize=(12+35*m)+'px 100%';break
   case 198:a.position='absolute';a.left=m*28+'%';a.top=m*31+'%';break
   case 199:a.position='relative';a.left=m*22+'%';a.top=-20*m+'%';break
   case 201:a.width=(54+42*m)+'%';break
  }
  say(test?(enabled?'Pass through':'Blocking')+' · '+taps+' hits':id===186?board.style.cursor:Math.round(u*100)+'% played')
 }}
}
export function registerUI(d){
 const typeLabels=['Fade the label toward transparent.','Change spacing between individual glyphs.','Interpolate the text tint.','Count from zero to a target XP value.','Count above the safe integer range using BigInt.','Expand the ink around each glyph.','Change the sampled font size.','Separate lines in a single label.','Shift the outline hue.','Thicken the outline independently of the fill.','Separate two paragraphs.','Soften text edges with a blur.','Swap the destination name.','Reveal the label one character at a time.','Expand the space between words.']
 typeLabels.forEach((desc,i)=>d(134+i,desc,type,i===12?['Swap at',28]:i===13?['Reveal speed',50]:['Amount',84],1800,'Browser typography'))
 const ui=[
 'Blend graphite into bronze.','Shift the border from gold to copper.','Round all four corners.','Increase border thickness.','Apply a success class to the component.','Resize the text without changing the icon.','Tint the icon.','Fade the entire element.','Rotate around the component center.','Scale the element uniformly.','Change the element width and height.','Load a different scoped stylesheet.','Replace the label.','Animate the label color.','Shift the pivot under a rotated element.','Translate the component.','Hide the component while keeping layout space.',
 'Fade a group including all children.','Tap the card to test input passing to the base layer.','Move the mouse over the card to see the cursor.','Float the XP reward upward and fade out.','Round and tint the graphic.','Crossfade the background colors.','Rotate and tint the image.','Fade only the image.','Fill the diamond from the bottom up.','Switch to a glowing image filter.','Tap the diamond to test hit detection.','Swap the icon silhouette.','Scroll a repeating image pattern.','Change the texture repeat size.','Reposition the element by its parent anchors.','Move the element relative to its resting point.','Rotate around a changing pivot.','Add width to the base rectangle.','Replace the text node.','Change the text color.','Animate the label size.'
 ]
 ui.forEach((desc,i)=>{
   const id=i+167
   const control=[171,178,179,183,185,193,194,195,202].includes(id)?['Switch at',28]:id===186?['Cursor',0,['Crosshair','Wait','Grab','Help']]:['Amount',84]
   d(id,desc,widget,control,1800,id<184?'CSS equivalent':'UI controls')
 })
 d(205,'Play a silent, embedded WebM test clip.',clip,['Playback',0,['Normal','Half speed','Fast','Pause halfway']],2800,'Video controls')
}


