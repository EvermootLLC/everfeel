import * as T from 'three'
import {canvasRenderer} from './canvas-renderer.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {gold,graphite} from './palette.js'
export {T}
export {gold,graphite as black}
export const steel=0x98999d, white=0xf1ede6, tau=Math.PI*2
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
export function rng(seed=7){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export function free(root){
  const seen=new Set()
  function release(resource){if(!resource||seen.has(resource))return;seen.add(resource);resource.dispose?.()}
  root.traverse(obj=>{
    release(obj.geometry)
    for(const m of [obj.material].flat())if(m){release(m.map);release(m)}
    if(obj.isInstancedMesh||obj.isLight) release(obj)
  })
  root.removeFromParent()
}
export function place(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
export function group(parent,...pos){return place(parent,new T.Group(),...pos)}
export const flat=(color,params)=>new T.MeshBasicMaterial({color,...params})
export const mat=(color,metalness=.12,roughness=.53,params)=>new T.MeshStandardMaterial({color,metalness,roughness,...params})
export function mesh(parent,geo,m,...pos){return place(parent,new T.Mesh(geo,typeof m==='number'?mat(m):m),...pos)}
export function box(p,w,h,d,m,x=0,y=0,z=0,r=.035){
  return mesh(p,r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function cyl(p,r,h,m,x=0,y=0,z=0,n=48,base=r){
  return mesh(p,new T.CylinderGeometry(r,base,h,n),m,x,y,z)
}
export function ball(p,r,m,...pos){return mesh(p,new T.SphereGeometry(r,28,20),m,...pos)}
export function ring(p,r,w,m,y,start=0,len=tau){
  const o=mesh(p,new T.RingGeometry(r-w,r,160,1,start,len),m,0,y,0)
  o.rotation.x=-Math.PI/2
  return o
}
export function paint(size,draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d'),size)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return map
}
export function gradient(stops){
  return paint(128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    stops.forEach(([k,col])=>g.addColorStop(k,col))
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
}
export function haze(p,r,y,color,opacity,shadow=false){
  const m=flat(color,{map:gradient([[0,'#fff'],[.34,'#ffffffa0'],[.7,'#ffffff38'],[1,'#ffffff00']]),transparent:true,depthWrite:false,opacity,blending:shadow?T.NormalBlending:T.AdditiveBlending})
  const o=mesh(p,new T.PlaneGeometry(2*r,2*r),m,0,y,0);o.rotation.x=-Math.PI/2
  return o
}
export function glow(p,size,col,opacity,...pos){
  const m=new T.SpriteMaterial({color:col,map:gradient([[0,'#fff'],[.14,'#ffffff98'],[.45,'#ffffff32'],[1,'#ffffff00']]),transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending})
  const s=place(p,new T.Sprite(m),...pos);s.scale.setScalar(size);return s
}
function grain(c,n,amount){
  const im=c.getImageData(0,0,n,n), data=im.data, random=rng(73)
  for(let i=0;i<data.length;i+=4){const v=amount*(random()-.5);data[i]+=v;data[i+1]+=v;data[i+2]+=v}
  c.putImageData(im,0,0)
}
export function engraving(c){
  // The 96 × 48 ribbon is painted into the panel so it follows the cube's UVs.
  const path=new Path2D(__EVERFEEL_INFINITY_PATH__)
  c.save()
  c.translate(144,264);c.scale(5,5)
  c.lineWidth=10.5;c.strokeStyle='#0b0b0d';c.stroke(path)
  c.lineWidth=8.8;c.strokeStyle='#a46715';c.stroke(path)
  c.translate(0,-.6)
  c.lineWidth=8.3
  const ribbon=c.createLinearGradient(0,0,9,48)
  ribbon.addColorStop(0,'#ffe596');ribbon.addColorStop(.38,'#fff1b5')
  ribbon.addColorStop(.72,'#ffb732');ribbon.addColorStop(1,'#ffe18a')
  c.strokeStyle=ribbon;c.stroke(path)
  c.restore()
}
function panel(side,drawFace){
  return paint(768,(c,n)=>{
    const g=c.createLinearGradient(0,0,360,n)
    for(const [stop,color] of [[0,'#46494d'],[.2,'#24262a'],[.4,'#383b40'],[.62,'#232529'],[.85,'#17191c'],[1,'#34373c']])g.addColorStop(stop,color)
    c.fillStyle=g;c.fillRect(0,0,n,n)
    const random=rng(91+side)
    for(let y=0;y<n;y++){
      c.fillStyle=random()>.5?'#ffffff04':'#0000000e'
      c.fillRect(0,y,n,1)
    }
    grain(c,n,7)
    const foil=c.createLinearGradient(0,0,250,n)
    for(const [stop,color] of [[0,'#ffd168'],[.25,'#ffecac'],[.57,'#f2af41'],[.79,'#ffdb80'],[1,'#e9a139']])foil.addColorStop(stop,color)
    c.beginPath();c.roundRect(48,48,n-96,n-96,34)
    c.lineWidth=10;c.strokeStyle='#0b0c0e';c.stroke()
    c.lineWidth=4;c.strokeStyle=foil;c.stroke()
    for(let x of [82,686])for(let y of [82,686]){
      c.fillStyle='#0c0d0f';c.beginPath();c.arc(x,y,15,0,tau);c.fill()
      c.fillStyle=foil;c.beginPath();c.arc(x,y,11,0,tau);c.fill()
      c.strokeStyle='#593907';c.beginPath();c.moveTo(x-5,y+5);c.lineTo(x+5,y-5);c.stroke()
    }
    c.fillStyle=foil
    if(drawFace){drawFace(c,side,foil);return}
    if(side===0){
      engraving(c)
      c.fillRect(169,678,44,10);c.fillRect(555,678,44,10)
    }else if(side===1){
      c.font="bold 122px Arial";c.fillText('01',109,212)
      c.fillRect(115,237,134,9)
      c.font="bold 46px monospace";c.fillText('EVERFEEL',114,310)
      for(let i=0;i<17;i++)c.fillRect(478+i*10,604,i%3?4:8,42)
      for(let i=0;i<5;i++){c.beginPath();c.moveTo(106+i*28,646);c.lineTo(123+i*28,606);c.lineTo(139+i*28,606);c.lineTo(122+i*28,646);c.fill()}
      for(let i=0;i<7;i++)c.fillRect(648,278+i*33,i===3?35:16,8)
    }else{
      c.strokeStyle=foil;c.lineWidth=10;c.beginPath();c.arc(384,384,90,0,tau);c.stroke()
      for(let i=0;i<4;i++){c.translate(384,384);c.rotate(Math.PI/2);c.translate(-384,-384);c.fillRect(380,246,8,72)}
    }
  })
}
export function cubePanel(side=0,drawFace){
  return mat(0xffffff,.23,.35,{map:panel(side,drawFace),emissive:0x15171a,emissiveIntensity:.12})
}
export function cube(p,size=1.6,drawFace){
  const [f,s,t]=[0,1,2].map(side=>cubePanel(side,drawFace))
  return mesh(p,new RoundedBoxGeometry(size,size,size,5,size*.066),[s,s,t,t,f,f])
}
function plate(){
  return paint(1536,(c,n)=>{
    const g=c.createRadialGradient(768,768,0,768,768,768)
    ;['#242b32','#424b55','#242b33','#48505a','#343a45'].forEach((v,i)=>g.addColorStop([0,.66,.83,.88,1][i],v))
    c.fillStyle=g;c.fillRect(0,0,n,n);grain(c,n,16);c.translate(768,768)
    function circle(r,w,col,a=0,len=tau){
      c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.arc(0,0,r,a,a+len);c.stroke()
    }
    for(let r of [320,486,611,744]){circle(r,5,'#111720');circle(r+4,2,'#828c98')}
    circle(590,6,'#ffcb65');circle(570,2,'#b78341')
    for(let i=0;i<192;i++){
      c.rotate(tau/192);c.fillStyle=i%8===0?'#e0e5e8':'#87919e';c.fillRect(-1.6,500,3.3,i%8===0?41:17)
      if(i%16===0){
        c.fillStyle='#161b21';c.fillRect(-4,612,8,160);c.fillRect(1,614,4,150)
        c.fillStyle='#95a2ac';c.fillRect(4,620,2,126)
        c.fillStyle='#080d14';c.beginPath();c.arc(60,678,15,0,tau);c.fill()
        c.fillStyle='#75808b';c.beginPath();c.arc(60,676,9,0,tau);c.fill()
        c.fillStyle='#20242b';c.fillRect(54,673,12,5)
        circle(706,16,'#171d22',1.31,.17)
        circle(706,9,'#ffce6e',1.32,.15)
      }
      if(i%48===0){
        c.fillStyle='#ffd47a';c.beginPath();c.moveTo(0,398);c.lineTo(-35,455);c.lineTo(35,455);c.fill()
        c.fillRect(-6,110,12,120)
      }
    }
    c.fillRect(-58,-4,116,8);c.fillRect(-4,-58,8,116)
  })
}
function platform(p){
  const r=2.12
  cyl(p,r-.05,.13,mat(0x151922,.5),0,-.215,0,128,r+.03)
  cyl(p,r,.08,0x090c11,0,-.135,0,128)
  cyl(p,r+.02,.085,mat(0x56606d,.46),0,-.076,0,128)
  cyl(p,r-.035,.04,mat(0x78818c,.55),0,-.021,0,128,r+.02)
  const top=mesh(p,new T.CircleGeometry(r-.035,160),mat(0xffffff,.16,.57,{map:plate()}))
  top.rotation.x=-Math.PI/2
  for(let j=0;j<12;j++){
    const light=mesh(p,new T.CylinderGeometry(r+.003,r+.003,.04,16,1,true,tau*j/12+.06,.27),flat(gold))
    light.position.y=-.144
  }
  haze(p,3.3,-.296,0x000000,1,true)
  haze(p,3.65,-.29,gold,.12)
  ring(p,2.43,.009,flat(0x879497,{transparent:true,opacity:.55}),-.288)
  for(let i=0;i<4;i++) ring(p,2.46,.035,flat(gold),-.287,i*tau/4+.68,.21)
  ring(p,2.92,.007,flat(0x56626d,{transparent:true,opacity:.45}),-.289)
}
function floor(p){
  const shader=new T.ShaderMaterial({
    vertexShader:`varying vec3 v;void main(){vec4 pos=modelMatrix*vec4(position,1.);v=pos.xyz;gl_Position=projectionMatrix*viewMatrix*pos;}`,
    fragmentShader:`
    varying vec3 v;
    void main(){
      vec2 uv=v.xz/0.82;
      vec2 d=max(fwidth(uv),vec2(.0001));
      vec2 a=abs(fract(uv-.5)-.5)/d;
      float grid=1.-min(min(a.x,a.y),1.);
      float pin=1.-smoothstep(.5,1.65,length(a));
      float dist=length(v.xz);
      float fade=1.-smoothstep(2.,16.,dist);
      vec3 color=vec3(.06667,.08235,.10588)+vec3(.10,.115,.13)*exp(-dist*.19);
      color+=(grid*.076+pin*.21)*fade;
      color*=mix(.45,1.,smoothstep(2.0,2.65,dist));
      gl_FragColor=vec4(mix(color/12.92,pow((color+.055)/1.055,vec3(2.4)),step(vec3(.04045),color)),1.);
      #include <colorspace_fragment>
    }`})
  const ground=mesh(p,new T.PlaneGeometry(400,400),shader,0,-.30,0)
  ground.rotation.x=-Math.PI/2
}
// Some hosts reject the high-performance context but accept a default one.
// Probe on fresh surfaces so a failed WebGL request never locks the 2D canvas.
function openRenderer(){
  for(const attributes of [{antialias:true,powerPreference:'high-performance'},{antialias:false}]){
    const canvas=document.createElement('canvas')
    try{
      const context=canvas.getContext('webgl2',attributes)
      if(context&&!context.isContextLost())return new T.WebGLRenderer({canvas,context,alpha:false,...attributes})
    }catch(error){console.warn('EverFeel renderer initialization',error)}
  }
  return canvasRenderer(T)
}

export function previewError(root,error){
  const panel=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('span')
  const retry=document.createElement('button')
  panel.className='preview-error';panel.setAttribute('role','alert')
  title.textContent='The preview couldn’t start.'
  detail.textContent=String(error?.message||error).slice(0,240)
  retry.textContent='Reload preview';retry.onclick=()=>location.reload()
  panel.append(title,detail,retry);root.replaceChildren(panel);root.dataset.renderer='error'
}
export function rig(root,signal,surface){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.08,220)
  // The main workspaces share one canvas. Separate overlays own their renderer.
  let renderer=surface?.renderer||openRenderer()
  function attach(){
    if(surface)surface.renderer=renderer
    const canvas=renderer.domElement
    const mode=renderer.isSoftwareRenderer?'canvas':'webgl2'
    root.dataset.renderer=mode
    root.replaceChildren(canvas)
    canvas.setAttribute('aria-label',(mode==='canvas'?'Canvas preview. ':'')+'Orbit the scene by dragging. Pinch or scroll to zoom.')
    if(mode==='webgl2')canvas.addEventListener('webglcontextlost',lost,{signal,once:true})
  }
  function lost(){
    const previous=renderer
    try{renderer=canvasRenderer(T)}catch(error){previewError(root,error);return}
    pointers.clear();attach();resize()
    previous.dispose()
    root.dispatchEvent(new Event('rendererchange'))
  }
  attach()
  scene.background=new T.Color(0x11151b)
  const hemi=place(scene,new T.HemisphereLight(0xe8efff,0xc3ae91,1.64))
  const key=place(scene,new T.DirectionalLight(0xfffef6,2.08),-4,7,7)
  const rim=place(scene,new T.DirectionalLight(0xe2eaff,2.25),3,5,-6)
  const deck=group(scene)
  floor(deck);platform(deck)
  const dustGeom=new T.BufferGeometry(),dust=[],random=rng(31)
  for(let i=0;i<120;i++)dust.push((random()-.5)*13,.1+random()*4.5,(random()-.5)*8)
  dustGeom.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const motes=place(scene,new T.Points(dustGeom,new T.PointsMaterial({color:0xffdc93,size:.016,transparent:true,opacity:.56,depthWrite:false})))
  let yaw,pitch,zoom,w,h,px,phone,sizedRenderer,base=1.225
  const home=()=>{yaw=.605;pitch=undefined;zoom=1}
  home()
  const pointers=new Map()
  const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  root.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)},{signal})
  root.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return
    const prev=pointers.size===2?pinch():0
    pointers.set(e.pointerId,e)
    if(prev>0){zoom=clamp(zoom*pinch()/prev,.58,2.15);return}
    yaw-=(e.x-old.x)*.006;pitch=clamp((pitch??.306)+(e.y-old.y)*.005,.095,1.42)
  },{signal})
  root.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId),{signal})
  root.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.58,2.15)},{passive:false,signal})
  function resize(){
    const width=root.clientWidth,height=root.clientHeight
    if(!width||!height)return
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(3400000/(width*height)))
    // The first ResizeObserver notification must not clear the newly drawn preview.
    if(sizedRenderer===renderer&&w===width&&h===height&&px===ratio)return
    w=width;h=height;px=ratio;sizedRenderer=renderer
    renderer.setPixelRatio(px);renderer.setSize(w,h,false)
    camera.aspect=w/h;phone=w<700;camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize()
  function render(time,effects,scale=1){
    if(!w||!h)return
    // Leave room below the deck for the action button at shorter viewport heights.
    const height=effects.studio?Math.max(5.76,5.96/camera.aspect,h<290?7.16:0)*scale:Math.max(6.58,5.8/camera.aspect,phone?7.55:0,4.45/Math.max(.43,1-198/h))*scale
    const dist=height/(2*Math.tan(Math.PI/12))/zoom
    const aim=effects.studio?1.18:base+(phone?.25:0)-(h<730&&!phone?.08:0)
    camera.fov=30;camera.zoom=1;camera.near=.08;camera.far=220
    pitch??=effects.homePitch??.306
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,aim+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist)
    camera.lookAt(0,aim,0)
    if(effects.shake){
      const phase=time*(effects.freq||14.2)*Math.PI*2
      camera.translateX(effects.shake*Math.sin(phase))
      camera.translateY(effects.shake*Math.cos(phase*1.27))
      camera.rotateZ(effects.shake*.11*Math.sin(phase*.91))
    }
    motes.visible=effects.motion
    motes.rotation.y=time*.032
    hemi.intensity=1.64*effects.light;key.intensity=2.08*effects.light;rim.intensity=2.25*effects.light
    const active=effects.camera?.(camera,dist,height/zoom,aim)||camera
    active.updateProjectionMatrix()
    if(renderer.isSoftwareRenderer)renderer.render(scene,active,effects)
    else if(effects.post)effects.post(renderer,scene,active)
    else renderer.render(scene,active)
  }
  return {scene,camera,get renderer(){return renderer},home,flipSide(){yaw+=Math.PI},render,dispose(){
    observer.disconnect();free(scene);renderer.domElement.remove()
    if(surface)renderer.renderLists?.dispose()
    else renderer.dispose()
  }}
}
