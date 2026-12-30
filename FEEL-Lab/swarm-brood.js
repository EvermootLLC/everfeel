import {T,flat,group,mat,place,tau} from './rig.js'

const {sin,cos}=Math
const vec=([x,y,z])=>new T.Vector3(x,y,z)

// A tapered, curved spine. Parallel-transported rings let the hooks bend in 3D.
function spine(points,start,end=.002){
 const path=new T.CatmullRomCurve3(points.map(vec)),n=10,sides=6
 const {normals,binormals}=path.computeFrenetFrames(n,false)
 const pos=[],idx=[]
 for(let i=0;i<=n;i++){
  const u=i/n,p=path.getPointAt(u),r=start+(end-start)*u
  for(let j=0;j<sides;j++){
   const a=tau*j/sides,k=i*sides+j,l=i*sides+(j+1)%sides
   pos.push(...p.clone().addScaledVector(normals[i],r*cos(a)).addScaledVector(binormals[i],r*sin(a)).toArray())
   if(i<n)idx.push(k,l,k+sides,l,l+sides,k+sides)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 return geo
}

// One articulated skeleton supplies all the insects. Batch matching parts across
// the whole flock, including both eyes, both wings and the moving jaws.
export function brood(parent){
 const nest=group(parent),body=new T.Group(),joints=[],sets=[],size=10
 const orb=new T.SphereGeometry(1,12,8),wingShape=new T.SphereGeometry(1,10,6)
 const shell=mat(0x592294,.27,.36),edge=mat(0xad52ee,.26,.32)
 const black=mat(0x170b2b,.19,.36),mouth=mat(0x0d0322,.04,.55)
 const bone=mat(0xffdaaa,.12,.38),amber=flat(0xffac32),pupil=flat(0x301028)
 const iris=flat(0xfff696),pulse=flat(0xff79fb),vein=flat(0xe4a5ff)
 const foil=mat(0x9e35dc,.24,.31,{emissive:0x620dbe,emissiveIntensity:.53})
 const skin=mat(0xc051fa,.08,.38,{emissive:0xa225df,emissiveIntensity:.5})
 function part(parent,geo,m,x=0,y=0,z=0){
  const bone=group(parent,x,y,z)
  let batch=sets.find(s=>s.geo===geo&&s.m===m)
  if(!batch){batch={geo,m,bones:[]};sets.push(batch)}
  batch.bones.push(bone)
  return bone
 }
 function oval(p,m,x,y,z,w,h,d,angle=0,geo=orb){
  const o=part(p,geo,m,x,y,z)
  o.scale.set(w,h,d);o.rotation.z=angle
  return o
 }
 // Plated abdomen, round mask, overlapping brow and three luminous forehead pits.
 for(let i=0;i<4;i++){
  const r=.32-i*.052
  oval(body,i%2?shell:black,0,.02+i*.034,-.15-i*.18,r,r*.83,.22)
  oval(body,edge,0,.23+i*.011,-.17-i*.18,r*.67,.11,.18)
 }
 oval(body,black,0,-.025,.14,.37,.32,.324)
 oval(body,shell,0,.093,.11,.37,.295,.33)
 oval(body,edge,0,.21,.205,.155,.215,.174)
 oval(body,mouth,0,-.17,.373,.16,.12,.082)
 for(let i=-1;i<=1;i++)oval(body,pulse,i*.086,.265-.05*Math.abs(i),.385,.023,.038,.024,-i*.26)
 for(const s of [-1,1]){
  const curve=(p,m,points,r,e)=>part(p,spine(points.map(([x,y,z])=>[s*x,y,z]),r,e),m)
  const wing=group(body,s*.24,.109,-.16),jaw=group(body,s*.248,-.157,.246)
  joints.push({s,wing,jaw})
  // Two scalloped petals sweep back from a joint, with a rib and luminous markings.
  oval(wing,foil,s*.37,.156,-.17,.525,.177,.085,s*.51,wingShape).rotation.y=s*.34
  oval(wing,skin,s*.315,-.025,-.205,.399,.131,.069,s*.075,wingShape).rotation.y=s*.43
  curve(wing,black,[[0,0,0],[.24,.235,-.065],[.62,.39,-.216],[.91,.53,-.33]],.047)
  curve(wing,vein,[[.04,.03,.04],[.21,.14,-.018],[.62,.318,-.18],[.79,.428,-.29]],.016)
  for(let j=0;j<3;j++)oval(wing,pulse,s*(.35+j*.104),.093+j*.059,-.072-j*.028,.027,.041,.024,-s*.38)
  // Broad separated amber eyes, slit pupils and a hooked double mandible.
  oval(body,mouth,s*.185,.016,.36,.173,.136,.116,s*.26)
  oval(body,amber,s*.177,.018,.405,.141,.104,.09,s*.26)
  oval(body,iris,s*.172,.025,.428,.113,.078,.083,s*.26)
  oval(body,pupil,s*.158,.025,.503,.025,.067,.012,s*.21)
  oval(body,iris,s*.247,-.106,.431,.036,.027,.032)
  curve(body,edge,[[.018,.101,.41],[.179,.157,.395],[.308,.213,.285],[.456,.32,.117]],.045)
  curve(body,shell,[[.14,.257,.09],[.235,.392,.04],[.24,.58,-.06],[.358,.68,-.19]],.064)
  oval(body,pulse,s*.357,.681,-.189,.037,.052,.04)
  oval(jaw,edge,s*.033,-.048,.069,.107,.131,.105,s*.38)
  curve(jaw,bone,[[.06,-.06,.118],[.064,-.163,.203],[-.017,-.247,.256],[-.145,-.197,.313]],.073)
  curve(body,bone,[[.084,-.113,.437],[.076,-.205,.48],[.041,-.235,.477]],.04)
  for(let j=0;j<2;j++)curve(body,j?edge:shell,[[.215,-.092,-j*.19],[.401+j*.074,-.136,-j*.21],[.51+j*.068,-.302,-j*.26],[.47+j*.06,-.442,-.12-j*.23]],.042)
 }
 for(const set of sets){
  const o=set.instances=place(nest,new T.InstancedMesh(set.geo,set.m,size*set.bones.length))
  o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 // Pairs approach from different depths. The nearest pair flanks the lettering.
 const lanes=[[2.51,.08,.68,1.02],[1.85,1.26,-.75,.66],[3.92,-1,.08,.6],[4.22,.68,-.84,.55],[1.85,-1.03,-.6,.49]]
 nest.visible=false
 return (show,t,fit,impact)=>{
  nest.visible=show
  if(!show)return
  skin.emissiveIntensity=.58+.25*sin(t*6)+.26*impact
  for(let i=0;i<size;i++){
   const s=i%2?1:-1,k=i>>1,[x,y,z,scale]=lanes[k],p=t*3.3+i*2.19
   const a=sin(6*p)*.44,b=sin(p*3.25),dip=impact*.1
   // Pull the outside pairs in and stagger their flight vertically on phones.
   const narrow=(1-fit)/.27
   const reach=x-(k===2?.93:k===3?1.21:k===1?.44:0)*narrow
   const lift=(k===1?.49:k===2?-.52:k===3?.6:0)*narrow
   body.position.set(s*(reach+.18*cos(p)-dip)*fit,y+lift+.16*sin(p*1.7)+a*.047,z+.35*sin(p))
   body.scale.setScalar(scale*fit)
   body.rotation.set(-.22+.09*b,-s*(.31+.14*cos(p)),-s*.16+.18*sin(p))
   for(const {s,wing,jaw} of joints){
    wing.rotation.set(.12+.11*b,s*(.22+.37*sin(p*6+.8)),s*(.19+a))
    jaw.rotation.z=s*(.16+.34*b+.31*impact)
   }
   body.updateMatrixWorld(true)
   for(const set of sets){
    let j=i*set.bones.length
    for(const bone of set.bones)set.instances.setMatrixAt(j++,bone.matrixWorld)
   }
  }
  for(const set of sets)set.instances.instanceMatrix.needsUpdate=true
 }
}
