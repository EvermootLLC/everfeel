// Offline Canvas 2D renderer for the same Three.js scene graph. All buffers,
// lights and texture samples belong to this view, including after a mode switch.

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const vertexSize=7  // screen x/y, depth, reciprocal w, lighting, u/w, v/w

export function canvasRenderer(T){
 const domElement=document.createElement('canvas')
 const ctx=domElement.getContext('2d',{alpha:false,willReadFrequently:true})
 if(!ctx)throw Error('The browser could not open either a WebGL 2 or a Canvas 2D surface.')
 const info={render:{calls:0}}
 const pv=new T.Matrix4(),mvp=new T.Matrix4(),world=new T.Matrix4(),instance=new T.Matrix4()
 const normals=new T.Matrix3(),pos=new T.Vector3(),normal=new T.Vector3(),shade=new T.Color()
 const tint=new T.Color(),emission=new T.Color(),lights=[],sprites=[],transparent=[],overlays=[]
 let ratio=1,w=0,h=0,image,depth,background,backgroundKey,buffer=new Float32Array(0)
 const samples=new WeakMap()
 const sampler=document.createElement('canvas')
 const read=sampler.getContext('2d',{willReadFrequently:true})
 const scratch=document.createElement('canvas'),blur=scratch.getContext('2d')
 function setSize(width,height){
  // Bound both fill cost and memory on high DPI screens.
  const scale=Math.min(ratio,1.35,Math.sqrt(480000/(width*height)))
  const x=Math.max(1,Math.round(width*scale)),y=Math.max(1,Math.round(height*scale))
  if(x===w&&y===h)return
  domElement.width=w=x;domElement.height=h=y
  scratch.width=Math.ceil(w/4);scratch.height=Math.ceil(h/4)
  image=ctx.createImageData(w,h);depth=new Float32Array(w*h);backgroundKey=null
 }
 function project(x,y,z){
  pos.set(x,y,z).applyMatrix4(pv)
  return [(pos.x+1)*w*.5,(1-pos.y)*h*.5,pos.z]
 }
 function backdrop(scene,sky){
  const color=scene.background?.isColor?scene.background.getStyle():'#11151b'
  const key=pv.elements.join(',')+color+sky
  if(key!==backgroundKey){
   const [x,y]=project(0,0,0)
   const bg=ctx.createRadialGradient(x,y,0,x,y,Math.hypot(w,h)*.63)
   bg.addColorStop(0,sky?'#785134':'#282d33');bg.addColorStop(1,color)
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
   ctx.lineWidth=.9
   for(let i=-14;i<=14;i++){
    ctx.strokeStyle='rgba(174,185,198,'+(.115*(1-Math.abs(i)/15))+')'
    ctx.beginPath()
    for(let j=-14;j<14;j++)for(let axis=0;axis<2;axis++){
     const point=v=>project((axis?i:v)*.82,-.3,(axis?v:i)*.82)
     const a=point(j),b=point(j+1)
     if(Math.abs(a[2])>1||Math.abs(b[2])>1)continue
     ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])
    }
    ctx.stroke()
   }
   background=ctx.getImageData(0,0,w,h).data
   backgroundKey=key
  }
  image.data.set(background);depth.fill(Infinity)
 }
 function readTexture(map){
  const canvas=map?.image
  if(!canvas?.getContext)return null
  const old=samples.get(map)
  if(old?.version===map.version)return old
  // Downsample large procedural textures once. Keep readback off the drawing surfaces.
  const scale=Math.min(1,512/Math.max(canvas.width,canvas.height))
  sampler.width=Math.max(1,Math.round(canvas.width*scale));sampler.height=Math.max(1,Math.round(canvas.height*scale))
  read.imageSmoothingQuality='high';read.drawImage(canvas,0,0,sampler.width,sampler.height)
  const tex=read.getImageData(0,0,sampler.width,sampler.height)
  const sample={version:map.version,width:tex.width,height:tex.height,data:tex.data}
  samples.set(map,sample);return sample
 }

 function drawMesh(node,matrix,instanceColor,light){
  const geo=node.geometry,{position,normal:n,uv}=geo.attributes
  if(!position)return
  if(buffer.length<position.count*vertexSize)buffer=new Float32Array(position.count*vertexSize)
  const v=buffer,m=mvp.multiplyMatrices(pv,matrix).elements
  normals.getNormalMatrix(matrix)
  for(let i=0,k=0;i<position.count;i++,k+=vertexSize){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const inv=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   v[k]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*inv)*w*.5
   v[k+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*inv)*h*.5
   v[k+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])*inv
   v[k+3]=inv
   if(n){
    normal.fromBufferAttribute(n,i).applyNormalMatrix(normals)
    const {x,y,z}=normal
    const key=Math.max(0,-.46*x+.79*y+.4*z),rim=Math.max(0,.58*x+.58*y-.57*z)
    v[k+4]=(.6+.58*key+.37*rim+.17*y)*light
   }else v[k+4]=1
   v[k+5]=uv?uv.getX(i)*inv:0;v[k+6]=uv?uv.getY(i)*inv:0
  }
  const indices=geo.index?.array,limit=indices?.length??position.count
  const pixels=image.data
  function faces(material,start,end){
   if(!material?.visible||!material.color||material.opacity<=0)return
   const map=material.map,tex=readTexture(map),opacity=clamp(material.opacity)
   const additive=material.blending===T.AdditiveBlending
   const lit=material.isMeshStandardMaterial||material.isMeshPhongMaterial
   tint.copy(material.color)
   if(instanceColor)tint.multiply(instanceColor)
   tint.convertLinearToSRGB()
   emission.set(0)
   if(material.emissive)emission.copy(material.emissive).multiplyScalar(material.emissiveIntensity).convertLinearToSRGB()
   if(lit&&lights.length){
    pos.setFromMatrixPosition(matrix)
    for(const lamp of lights){
     const strength=lamp.power/(1+lamp.position.distanceToSquared(pos))
     emission.r+=strength*lamp.color.r;emission.g+=strength*lamp.color.g;emission.b+=strength*lamp.color.b
    }
   }
   const gain=material.userData.previewGain?.value||0
   const er=emission.r*168+gain*154,eg=emission.g*168+gain*94,eb=emission.b*168+gain*20
   const uMax=tex?tex.width-1:0,vMax=tex?tex.height-1:0
   for(let j=start;j+2<end;j+=3){
    const a=(indices?indices[j]:j)*vertexSize,b=(indices?indices[j+1]:j+1)*vertexSize,c=(indices?indices[j+2]:j+2)*vertexSize
    if(v[a+3]<=0||v[b+3]<=0||v[c+3]<=0)continue
    const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1]
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(Math.abs(area)<1e-6||area>0&&material.side===T.FrontSide||area<0&&material.side===T.BackSide)continue
    const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)))
    const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)))
    const dx=(cy-ay)/area,dy=(ax-cx)/area,ex=(ay-by)/area,ey=(bx-ax)/area
    for(let y=top;y<=bottom;y++){
     let s=dx*(left+.5-ax)+dy*(y+.5-ay),t=ex*(left+.5-ax)+ey*(y+.5-ay)
     for(let x=left;x<=right;x++,s+=dx,t+=ex){
      const r=1-s-t
      if(s<0||t<0||r<0)continue
      const z=r*v[a+2]+s*v[b+2]+t*v[c+2],offset=y*w+x
      if(z>depth[offset]||z< -1||z>1)continue
      const diffuse=lit?(r*v[a+4]+s*v[b+4]+t*v[c+4])*(1-.23*material.metalness):1
      let red=255,green=255,blue=255,alpha=opacity
      if(tex){
       const q=1/(r*v[a+3]+s*v[b+3]+t*v[c+3])
       const u=(v[a+5]*r+v[b+5]*s+v[c+5]*t)*q
       const f=(v[a+6]*r+v[b+6]*s+v[c+6]*t)*q
       const tx=Math.round(clamp(u)*uMax),ty=Math.round(clamp(map.flipY?1-f:f)*vMax)
       const pixel=(ty*tex.width+tx)*4
       red=tex.data[pixel];green=tex.data[pixel+1];blue=tex.data[pixel+2];alpha*=tex.data[pixel+3]/255
       if(!alpha)continue
      }
      if(material.depthWrite)depth[offset]=z
      const dst=offset*4,keep=additive?1:1-alpha
      pixels[dst]=pixels[dst]*keep+alpha*(red*diffuse*tint.r+er)
      pixels[dst+1]=pixels[dst+1]*keep+alpha*(green*diffuse*tint.g+eg)
      pixels[dst+2]=pixels[dst+2]*keep+alpha*(blue*diffuse*tint.b+eb)
     }
    }
   }
  }
  if(Array.isArray(node.material)){
   for(const g of geo.groups)faces(node.material[g.materialIndex],g.start,Math.min(limit,g.start+g.count))
  }else faces(node.material,geo.drawRange.start,Math.min(limit,geo.drawRange.start+geo.drawRange.count))
 }
 function drawObject(node,light){
  info.render.calls++
  if(!node.isInstancedMesh){drawMesh(node,node.matrixWorld,null,light);return}
  for(let i=0;i<node.count;i++){
   node.getMatrixAt(i,instance)
   if(node.instanceColor)node.getColorAt(i,shade)
   drawMesh(node,world.multiplyMatrices(node.matrixWorld,instance),node.instanceColor?shade:null,light)
  }
 }
 function lines(node){
  const material=node.material,attr=node.geometry.attributes.position
  ctx.save();ctx.globalAlpha=material.opacity;ctx.fillStyle=ctx.strokeStyle=material.color.getStyle()
  if(material.isLineDashedMaterial)ctx.setLineDash([5,5])
  ctx.lineWidth=1.6;ctx.beginPath()
  mvp.multiplyMatrices(pv,node.matrixWorld)
  const indices=node.geometry.index?.array
  const stop=Math.min(indices?.length??attr.count,node.geometry.drawRange.start+node.geometry.drawRange.count)
  for(let j=node.geometry.drawRange.start;j<stop;j++){
   pos.fromBufferAttribute(attr,indices?indices[j]:j).applyMatrix4(mvp)
   if(Math.abs(pos.z)>1)continue
   const x=(pos.x+1)*w*.5,y=(1-pos.y)*h*.5
   if(node.isPoints){
    if(pos.z<=depth[Math.floor(y)*w+Math.floor(x)])ctx.fillRect(x,y,1.2,1.2)
   }else if(material.isLineDashedMaterial&&j>0){
    const z=pos.z
    pos.fromBufferAttribute(attr,j-1).applyMatrix4(mvp)
    const x0=(pos.x+1)*w*.5,y0=(1-pos.y)*h*.5
    const steps=Math.ceil(Math.hypot(x-x0,y-y0))
    let drawing=false
    for(let i=0;i<=steps;i++){
     const f=i/steps,u=x0+(x-x0)*f,v=y0+(y-y0)*f
     if(pos.z+(z-pos.z)*f>depth[Math.floor(v)*w+Math.floor(u)]){drawing=false;continue}
     if(drawing)ctx.lineTo(u,v);else ctx.moveTo(u,v)
     drawing=true
    }
   }
   else if(node.isLineSegments?j%2===0:material.wireframe?j%3===0:j===0)ctx.moveTo(x,y)
   else {ctx.lineTo(x,y);if(material.wireframe&&j%3===2)ctx.closePath()}
  }
  if(!node.isPoints)ctx.stroke()
  ctx.restore()
 }
 function sprite(node,camera){
  const mat=node.material,map=mat.map
  if(!map?.image||mat.opacity<=0)return
  pos.setFromMatrixPosition(node.matrixWorld)
  const [x,y,z]=project(pos.x,pos.y,pos.z)
  if(Math.abs(z)>1)return
  const size=h*camera.projectionMatrix.elements[5]*.5/(camera.isOrthographicCamera?1:-pos.setFromMatrixPosition(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z)
  const scale=pos.setFromMatrixScale(node.matrixWorld)
  ctx.save();ctx.globalAlpha=clamp(mat.opacity)
  ctx.translate(x,y);ctx.rotate(-mat.rotation);ctx.scale(size*scale.x,size*scale.y)
  if(mat.blending===T.AdditiveBlending){
   ctx.globalCompositeOperation='lighter'
   const halo=ctx.createRadialGradient(0,0,0,0,0,.5)
   halo.addColorStop(0,mat.color.getStyle());halo.addColorStop(1,'transparent')
   ctx.fillStyle=halo;ctx.fillRect(-.5,-.5,1,1)
  }else{
   ctx.beginPath();ctx.rect(-.5,-.5,1,1);ctx.clip()
   const rx=Math.max(1,map.repeat.x),ry=Math.max(1,map.repeat.y)
   for(let row=0;row<=ry;row++)for(let col=0;col<=rx;col++)
    ctx.drawImage(map.image,(col-map.offset.x%1)/rx-.5,(row-map.offset.y%1)/ry-.5,1/rx,1/ry)
   ctx.globalCompositeOperation='multiply';ctx.fillStyle=mat.color.getStyle();ctx.fillRect(-.5,-.5,1,1)
  }
  ctx.restore()
 }

 // Use Canvas compositing and image samples for the preview passes. The GPU
 // shader implementations and game exports remain independent of this path.
 function filter(uniforms){
  const amount=clamp(uniforms.strength.value),kind=uniforms.kind.value
  if(!amount)return
  ctx.save()
  if(kind===0||kind===5||kind===10){
   blur.drawImage(domElement,0,0,scratch.width,scratch.height)
   ctx.globalAlpha=amount*(kind===5?.78:.52)
   if(kind===0)ctx.globalCompositeOperation='screen'
   ctx.filter=kind===0?'brightness(125%) blur(7px)':kind===5?'blur(5px)':'blur(1px)'
   ctx.drawImage(scratch,kind===10?amount*w*.016:0,0,w,h)
  }else if([3,4,6,8,14].includes(kind)){
   ctx.filter=kind===3?'contrast(151%) saturate(54%)':kind===4?'sepia(44%) contrast(118%)':
    kind===6?'brightness(210%)':kind===8?'sepia(52%) saturate(140%) contrast(116%)':'sepia(75%) saturate(182%)'
   ctx.globalAlpha=amount
   ctx.drawImage(domElement,0,0)
   if(kind===8){
    const edge=ctx.createRadialGradient(w/2,h/2,h*.13,w/2,h/2,Math.hypot(w,h)*.5)
    edge.addColorStop(0,'transparent');edge.addColorStop(1,'#100912da')
    ctx.filter='none';ctx.fillStyle=edge;ctx.fillRect(0,0,w,h)
   }
  }else if(kind===12||kind===13){
   const x=w*uniforms.progress.value
   const wash=kind===12?ctx.createLinearGradient(x-.18*w,0,x+.18*w,0):ctx.createRadialGradient(w/2,h/2,h*.12,w/2,h/2,Math.hypot(w,h)*.52)
   wash.addColorStop(0,'transparent')
   if(kind===12)wash.addColorStop(.5,'#ffc860aa')
   wash.addColorStop(1,kind===12?'transparent':'black')
   ctx.globalAlpha=amount;ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
  }else{
   const live=ctx.getImageData(0,0,w,h),data=live.data
   const src=[2,9,11].includes(kind)?data.slice():data
   for(let j=0;j<data.length;j+=4){
    const r=src[j],g=src[j+1],b=src[j+2]
    if(kind===1){
     const flip=uniforms.variant.value>0
     data[j]+=amount*((flip?g:b)-r);data[j+1]+=amount*((flip?b:r)-g);data[j+2]+=amount*((flip?r:g)-b)
    }else if(kind===7){
     const seed=Math.imul((j>>>2)+Math.floor(uniforms.clock.value*21),0x45d9f3b)
     const noise=(((seed^(seed>>>16))&255)-128)*amount*.29
     data[j]+=noise;data[j+1]+=noise;data[j+2]+=noise
    }else{
     const x=(j>>2)%w,y=Math.floor((j>>2)/w)
     if(kind===2){
      const offset=Math.round((x-w*.5)*amount*.055)
      data[j]=src[(y*w+clamp(x+offset,0,w-1))*4]
      data[j+2]=src[(y*w+clamp(x-offset,0,w-1))*4+2]
     }else{
      const factor=1-amount*(kind===9?.71*((x/w-.5)**2+(y/h-.5)**2):.87*(x/w-.5)**2)
      const at=4*(Math.round((y-h/2)*factor+h/2)*w+Math.round((x-w/2)*factor+w/2))
      data[j]=src[at];data[j+1]=src[at+1];data[j+2]=src[at+2]
     }
    }
   }
   ctx.putImageData(live,0,0)
  }
  ctx.restore()
 }
 function render(scene,camera,effects){
  if(!image)return
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  info.render.calls=0
  lights.length=sprites.length=transparent.length=overlays.length=0
  const solid=[]
  let sky=0
  scene.traverseVisible(node=>{
   if(!node.layers.test(camera.layers))return
   if(node.isPointLight&&node.intensity>0){
    lights.push({position:new T.Vector3().setFromMatrixPosition(node.matrixWorld),power:node.intensity*.14,color:node.color})
   }else if(node.isSprite)sprites.push(node)
   else if(node.isLine||node.isPoints||node.material?.wireframe)overlays.push(node)
   else if(node.material?.isShaderMaterial)sky+=node.material.uniforms.amount?.value||0
   else if(node.isMesh)(node.material.transparent?transparent:solid).push(node)
  })
  backdrop(scene,sky)
  const light=Math.sqrt(Math.max(.03,effects.light))
  for(const node of solid)drawObject(node,light)
  for(const node of transparent)drawObject(node,light)
  ctx.putImageData(image,0,0)
  for(const node of overlays)lines(node)
  for(const node of sprites)sprite(node,camera)
  if(scene.fog){
   ctx.save();ctx.fillStyle=scene.fog.color.getStyle();ctx.globalAlpha=clamp(scene.fog.density*6)
   ctx.fillRect(0,0,w,h);ctx.restore()
  }
  for(const pass of effects.passes||[])filter(pass.uniforms)
 }
 return {domElement,info,isSoftwareRenderer:true,setPixelRatio(value){ratio=value},setSize,render,
  dispose(){image=depth=background=null;domElement.width=scratch.width=sampler.width=0}}
}
