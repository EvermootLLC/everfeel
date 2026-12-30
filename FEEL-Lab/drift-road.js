import {T,group,mat,mesh,paint,rng} from './rig.js'
import {curvature} from './vehicle-timing.js'

const half=3.39,steps=54
// Position along the centerline and offset across it. The tangent stays
// aligned with the direction of travel beneath the center of the car.
function point(s,z,k){
 if(!k)return [s,z]
 const angle=s*k
 return [(1/k+z)*Math.sin(angle),z*Math.cos(angle)-2*Math.sin(angle/2)**2/k]
}

export function skidPoint(x,z,distance,k){
 // Invert the road coordinates at the original contact patch and carry
 // that rubber back around the bend rather than drawing straight off the edge.
 const angle=Math.atan2(k*x,1+k*z)
 const s=(k?angle/k:x)-distance
 const lateral=k?(2*z+k*(x*x+z*z))/(1+Math.hypot(k*x,1+k*z)):z
 const [px,pz]=point(Math.max(-half,s),lateral,k)
 return {x:px,z:pz,room:s+half}
}

function asphalt(bend){
 return paint(512,(ctx,n)=>{
  const r=rng(810)
  ctx.fillStyle='#565b63';ctx.fillRect(0,0,n,n)
  for(let i=0;i<14000;i++){
   ctx.fillStyle=i%2?'#0c101431':'#b4b6b627'
   const x=256*r(),y=n*r(),w=.5+3*r(),h=1+2*r()
   ctx.fillRect(x,y,w,h);ctx.fillRect(x+256,y,w,h)
  }
  for(const y of [0,n-27]){
   if(!bend){
    ctx.fillStyle='#262932';ctx.fillRect(0,y,n,27)
    ctx.fillStyle='#e4b866';ctx.fillRect(0,y?y-5:27,n,5)
    ctx.fillStyle='#f2e3ca'
    for(let j=0;j<4;j++)ctx.fillRect(j*128+11,y?y-25:46,49,6)
    continue
   }
   for(let j=0;j<32;j++){
    ctx.fillStyle=j%2?'#292b2f':'#e5ad50';ctx.fillRect(j*16,y,16,27)
   }
   ctx.fillStyle='#f4e4c5';ctx.fillRect(0,y?y-8:31,n,4)
   for(let j=0;j<8;j++)ctx.fillRect(j*64+5,y?y-26:48,30,3)
  }
 })
}

export function pavedRoad(parent,bend){
 const root=group(parent)
 const width=bend?1.92:1.51
 root.name=bend?'Drift circuit':'Acceleration strip'
 const geo=new T.BufferGeometry(),top=[],sides=[]
 const pos=new T.BufferAttribute(new Float32Array((steps+1)*12),3)
 const uv=new T.BufferAttribute(new Float32Array((steps+1)*8),2)
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 for(let i=0;i<steps;i++){
  for(let side=0;side<3;side++){
   const a=i*4+side
   const indices=side===1?top:sides
   indices.push(a,a+1,a+4,a+4,a+1,a+5)
  }
 }
 // Group the tread and the vertical edges into one draw per material.
 sides.push(0,2,1,0,3,2)
 const last=steps*4
 sides.push(last,last+1,last+2,last,last+2,last+3)
 geo.setIndex(top.concat(sides))
 geo.addGroup(0,top.length,0);geo.addGroup(top.length,sides.length,1)
 const road=mesh(root,geo,[mat(0xffffff,.04,.91,{map:asphalt(bend)}),mat(0x191c23,.19,.61,{side:T.DoubleSide})])
 road.name=bend?'Curved asphalt':'Straight asphalt';road.frustumCulled=false
 let oldK,oldDistance
 return ({t,travel,reduce})=>{
  const k=reduce||!bend?0:curvature(t)
  if(oldDistance!==travel||oldK!==k){
   for(let i=0;i<=steps;i++){
    const s=(2*i/steps-1)*half
    for(let j=0;j<4;j++){
     const side=j<2?-1:1
     const [x,z]=point(s,side*width,k)
     pos.setXYZ(i*4+j,x,j===0||j===3?-.19:0,z)
     uv.setXY(i*4+j,((s+half+travel%(2*half))/(4*half)),.5-side*.5)
    }
   }
   pos.needsUpdate=true;uv.needsUpdate=true
   if(k!==oldK)geo.computeVertexNormals()
   oldDistance=travel;oldK=k
  }
  return {heave:0,pitch:0,roll:0}
 }
}
