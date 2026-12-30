import {T,rng,tau,flat,haze,gold,ring,glow,clamp} from './rig.js'
export const curves={
 'Linear':x=>x,'Ease in':x=>x*x,'Ease out':x=>1-(1-x)**2,
 'Ease in-out':x=>x*x*(3-2*x),'Quick rise':x=>1-(1-x)**4,'Pulse':x=>Math.sin(Math.PI*x)
}
// Keep the original depth attachment available while color passes alternate targets.
export function compositor(){
 const size=new T.Vector2(),targets=[]
 function draw(renderer,scene,cam,passes){
  renderer.getDrawingBufferSize(size)
  const count=Math.min(3,passes.length)
  for(let i=0;i<count;i++){
   targets[i]??=new T.WebGLRenderTarget(1,1,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
    depthBuffer:!i,depthTexture:i?null:new T.DepthTexture(1,1)
   })
   targets[i].setSize(size.x,size.y)
  }
  let input=targets[0]
  renderer.setRenderTarget(input);renderer.render(scene,cam)
  for(let i=0;i<passes.length;i++){
   const pass=passes[i],uniforms=pass.uniforms
   uniforms.frame.value=input.texture;uniforms.depthMap.value=targets[0].depthTexture
   uniforms.pixel.value.set(1/size.x,1/size.y)
   uniforms.nearClip.value=cam.near;uniforms.farClip.value=cam.far
   input=i===passes.length-1?null:targets[1+i%2]
   renderer.setRenderTarget(input);renderer.render(pass.stage,pass.camera)
  }
 }
 return {draw,dispose(){targets.forEach(t=>t.dispose())}}
}
export function burst(root,index,{accent=gold,halo=0xffedb2,hot=0xfff0bf,spark=0xffc14a,base=0xffcc54}={}){
 const random=rng(72+index),helper=new T.Object3D(),color=new T.Color()
 const data=Array.from({length:320},()=>[random()*tau,random(),random(),random(),random()])
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),flat(0xffffff),data.length)
 sparks.frustumCulled=false;root.add(sparks)
 const aura=haze(root,2.8,.03,accent,.38)
 const rings=[0,1].map(i=>ring(root,1,.014,flat(i?halo:accent,{transparent:true,depthWrite:false}),.065))
 const flash=glow(root,4.1,accent,.28,0,.6,0)
 return {draw({p,elapsed,reduce}){
   const u=clamp(elapsed/(p[1]/1000)),energy=p[0]/100
   rings.forEach((obj,i)=>{
    const k=clamp((u-i*.08)*1.5)
    obj.visible=!reduce&&k>0&&k<1
    obj.scale.setScalar(.5+k*4.3)
    obj.material.opacity=(1-k)*energy
   })
   flash.material.opacity=energy*Math.exp(-7*u)
   aura.material.opacity=.62*energy*(1-u)
   let n=0
   for(const [angle,r,h,length,jitter] of data){
    if(n>=Math.floor(energy*data.length))break
    const t=(reduce?.28:u)-jitter*.135
    if(t<0||t>.73+h*.27)continue
    const speed=1.25+5*r,vertical=.8+h*h*10
    const radius=.53+t*speed
    const y=.08+t*(vertical-10*t)
    if(y<.05)continue
    const dx=Math.cos(angle),dz=Math.sin(angle)
    helper.position.set(dx*radius,y,dz*radius)
    helper.lookAt(dx*(radius+speed),y+vertical-20*t,dz*(radius+speed))
    const w=.012+jitter*.019
    helper.scale.set(w,w,.022+length**3*.35)
    helper.scale.multiplyScalar(1-.65*t)
    helper.updateMatrix();sparks.setMatrixAt(n,helper.matrix)
    color.set(length>.74?hot:r>.31?spark:base)
    sparks.setColorAt(n++,color)
   }
   sparks.count=n;sparks.instanceMatrix.needsUpdate=true
   if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
 }}
}
