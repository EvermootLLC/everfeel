import {T,clamp,mat,mesh,flat,group,gold} from './rig.js'
import {truckRun,ease} from './vehicle-timing.js'

// A packed earth takeoff with a timber face and two painted edges. Clip
// the moving cross section at the ends of the lab's cutaway, never at a tire.
export function truckRamp(p,soil,spec){
 const length=2.35,deck=2.98
 const {front,speed,landing}=truckRun
 const root=group(p)
 root.name='Takeoff ramp'
 let height=0,lip=0
 const surface={half:length,height:x=>x>0?0:height*Math.max(0,1+x/length)}
 const faces=[]
 function strip(z1,z2,top1,top2,material){
  const geo=new T.BufferGeometry()
  const points=new T.BufferAttribute(new Float32Array(12),3)
  const uv=new T.BufferAttribute(new Float32Array(8),2)
  geo.setAttribute('position',points);geo.setAttribute('uv',uv)
  geo.setIndex([0,1,2,2,1,3])
  material.side=T.DoubleSide
  const o=mesh(root,geo,material)
  o.frustumCulled=false
  faces.push(()=>{
   for(let i=0;i<4;i++){
    const z=i%2?z2:z1,x=clamp(i<2?lip-length:lip,-deck,deck)
    points.setXYZ(i,x,(i%2?top2:top1)*surface.height(x-lip),z)
    uv.setXY(i,.56+(x-lip)/12,.5-z/soil.width)
   }
   points.needsUpdate=true;uv.needsUpdate=true;geo.computeVertexNormals()
  })
  return o
 }
 const dirt=mat(0xffe3c6,0,.95,{map:soil.map})
 strip(-1.245,1.245,1,1,dirt).name='Ramp surface'
 for(const side of [-1,1]){
  strip(side*1.245,side*1.302,1,1,flat(gold))
  strip(side*1.302,side*1.393,1,.92,mat(0x593a28,.04,.81))
  strip(side*1.393,side*1.49,.92,0,mat(0x915d38,.02,.94))
 }
 const end=group(root)
 mesh(end,new T.BoxGeometry(.025,1,2.77),mat(0x493427,.06,.94),-.013,.5)
 for(const y of [.18,.52,.84])mesh(end,new T.BoxGeometry(.028,.23,2.76),mat(0x966740,0,.86),-.011,y)
 // The end plate is visible only after its leading edge reaches the deck.
 function position(motion,power){
  lip=motion.lip;height=.5*power
  root.visible=height>0&&lip>-deck&&lip-length<deck
  if(!root.visible)return
  end.visible=lip<=deck
  end.position.x=lip;end.scale.y=height
  for(const update of faces)update()
 }
 function axle(t,x,power){
  const at=front+(x<0?2*spec.axle/speed:0)
  const d=x*spec.axle-lip,r=spec.radius
  // The support point of a circle on the incline is forward of the axle.
  const slope=height/length
  const tangent=Math.min(0,d+r*slope/Math.hypot(1,slope))
  const rise=d<=0?Math.max(0,surface.height(tangent)+Math.sqrt(r*r-(tangent-d)**2)-r):0
  const q=clamp((t-at)/(landing-at))
  const air=t>=at&&t<landing&&power>0
  // Staggered release, then a shallow nose-down approach to touchdown.
  const arc=(1-q)*(height+4*(x>0?.65:.58)*power*q)
  // Keep tread pressure until the axle passes the lip. Blend out the
  // last bit of deflection as the departing wheel leaves the incline.
  const unload=power>0?ease(t,at-.036,.072)*(1-ease(t,landing-.013,.026)):0
  return {surface,d,rise:air?arc:rise,unload,air}
 }
 return {position,axle}
}
