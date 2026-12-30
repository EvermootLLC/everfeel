// Sweep the actual render meshes, with no WebGL or wall-clock timing.
// Wheel clearance is measured in the sprung body's local space. The
// arch test covers the full width, including the edges of the fender.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {esbuild,modules}=require('./dependencies.cjs')
process.chdir(__dirname)
const script=esbuild.buildSync({absWorkingDir:__dirname,stdin:{resolveDir:__dirname,contents:
 "export {Group,Matrix4} from 'three';export {vehicles} from './vehicle-station.js'"},
 bundle:true,write:false,format:'cjs',platform:'node',nodePaths:[modules]})
const api={}
const canvas={getContext(){return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}}}
new Function('module','require','document',script.outputFiles[0].text)(api,require,{createElement:()=>canvas})
const T=api.exports,tests=[]
for(const [k,action] of ['Boost','Run trail','Drift'].entries()){
 const root=new T.Group(),scene=api.exports.vehicles(root,null,k)
 const vehicle=root.getObjectByName('Vehicle'),shell=root.getObjectByName('Body with wheel wells')
 const hubs=vehicle.children.filter(d=>d.getObjectByName('Flexible tire'))
 assert.equal(hubs.length,4)
 const body=vehicle.getObjectByName('Sprung body')
 const tops=body.children.filter(d=>d.name==='Upper mount')
 const pins=vehicle.children.filter(d=>d.name==='Axle pin')
 const legs=vehicle.children.filter(d=>d.name==='Coilover')
 assert.equal(legs.length,4)
 assert.equal(tops.length,4)
 const dampers=legs.map((leg,j)=>({
  pin:pins[j],leg,top:tops[j],
  head:leg.getObjectByName('Damper head'),coil:leg.getObjectByName('Coil spring')
 }))
 const outline=shell.geometry.parameters.shapes.getPoints()
 // Both flared arches use five lower segments on either side of a
 // 24-segment crown. Measure the actual shell, independently of the rig.
 const lowContour=outline.slice(1,71)
 const springBody=shell.parent
 const arches=hubs.map(h=>{
  const pts=lowContour.filter(v=>v.x*h.position.x>0).slice(5,-5)
  assert.equal(pts.length,25)
  const top=Math.max(...pts.map(v=>v.y)),r=Math.max(...pts.map(v=>Math.abs(v.x-h.position.x)))
  assert(r>.54&&r<.78)
  return {center:top-r,r}
 })
 const inverse=new T.Matrix4(),local=new T.Matrix4()
 const result={action,samples:0,vertices:0,archGap:1,inside:1,groundGap:1,lowestBody:1,compression:0,patch:0}
 const toLeg=new T.Matrix4()
 result.coilGap=1
 result.turnGap=1
 result.wellGap=1
 const halfWidth=shell.geometry.parameters.options.depth/2
 const rad=k===1?.638:.5
 const surfaces=[]
 root.traverse(obj=>{if(obj.name==='Road surface')surfaces.push(obj)})
 assert.equal(surfaces.length,k===1?2:0)
 const ramp=root.getObjectByName('Ramp surface')
 const curve=root.getObjectByName('Curved asphalt')
 assert.equal(!!ramp,k===1)
 assert.equal(!!curve,k===2)
 function terrain(h){
  if(!ramp)return null
  if(ramp?.parent.visible){
   const v=ramp.geometry.attributes.position
   const a=v.getX(0),b=v.getX(2)
   return x=>{
    const u=(x+h.position.x-a)/(b-a)
    return u>=0&&u<=1?(1-u)*v.getY(0)+u*v.getY(2):0
   }
  }
  const pad=surfaces.find(m=>m.parent.position.z===h.position.z)
  const {position:pos,scale,visible}=pad.parent
  if(!visible)return null
  const verts=pad.geometry.attributes.position
  const step=verts.getX(5)-verts.getX(1),x0=pos.x+verts.getX(1)-h.position.x
  if(x0>rad||x0+verts.getX(verts.count-3)*2 < -rad)return null
  return x=>{
   const u=(x-x0)/step,i=Math.floor(u)
   if(i<0||4*i+5>=verts.count)return 0
   return scale.y*(verts.getY(4*i+1)*(1+i-u)+verts.getY(4*i+5)*(u-i))
  }
 }
 const still=[]
 const round=x=>+x.toFixed(6)
 function sample(t,amount=100,mode='on',force=100,elapsed=t){
  const moving=mode==='on'
  scene.draw({t,elapsed,p:[force,amount,80],fx:{motion:moving},reduce:mode==='reduced',feel:mode!=='off',play(){}})
  root.updateMatrixWorld(true)
  result.samples++
  inverse.copy(springBody.matrixWorld).invert()
  const heights=[],areas=[],strokes=[],footprints=[]
  for(const [j,h] of hubs.entries()){
   const tire=h.getObjectByName('Flexible tire'),rim=h.getObjectByName('Alloy')
   assert.deepEqual(rim.scale.toArray(),[1,1,1])
   const {pin,leg,top,head,coil}=dampers[j]
   // Neither end can slip off its pin as the body tilts and the wheels steer.
   for(const [a,b] of [[leg,pin],[head,top]]){
    for(let i=12;i<15;i++)assert(Math.abs(a.matrixWorld.elements[i]-b.matrixWorld.elements[i])<1e-6)
   }
   const wire=coil.geometry.attributes.position
   const span=wire.getY(wire.count-8)-wire.getY(0)
   strokes.push(span)
   const pitch=wire.getY(16*8)-wire.getY(0)
   const thickness=wire.getY(2)-wire.getY(6)
   assert(Math.abs(thickness-(k===1?.036:.030))<1e-6)
   result.turnGap=Math.min(result.turnGap,pitch-thickness)
   // Test the full helix inside the arch and between the liner and fender.
   const arch=arches[j],clear=arch.r*Math.cos(Math.PI/48)-.022
   const w=local.multiplyMatrices(inverse,coil.matrixWorld).elements
   for(let i=0;i<wire.count;i++){
    const x=wire.getX(i),y=wire.getY(i),z=wire.getZ(i)
    const dx=w[0]*x+w[4]*y+w[8]*z+w[12]-h.position.x
    const dy=Math.max(0,w[1]*x+w[5]*y+w[9]*z+w[13]-arch.center)
    const side=Math.abs(w[2]*x+w[6]*y+w[10]*z+w[14])
    result.wellGap=Math.min(result.wellGap,clear-Math.sqrt(dx*dx+dy*dy),side-.196,halfWidth-side)
   }
   const seat=coil.parent.position.y,seatR=k===1?.122:.1
   toLeg.copy(leg.matrixWorld).invert().multiply(tire.matrixWorld)
   const s=toLeg.elements
   local.multiplyMatrices(inverse,tire.matrixWorld)
   const m=local.elements,positions=tire.geometry.attributes.position.array
   if(!still[j]){
    // Only the raised tread rotates. Compare the carcass to its resting
    // cross section in hub space, independent of steering and axle travel.
    const end=tire.geometry.groups[0].count
    const last=Math.max(...tire.geometry.index.array.subarray(0,end))
    still[j]=positions.slice(0,3*last+3)
   }
   const reference=still[j]
   const road=terrain(h)
   let left=Infinity,right=-Infinity
   let low=1,patch=0,gap=1,inside=1
   for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1],z=positions[i+2]
    if(i<reference.length&&reference[i+1]>-.55*rad){
     if(x!==reference[i]||y!==reference[i+1]||z!==reference[i+2])throw Error(action+' deformation away from road')
    }
    const cx=m[0]*x+m[4]*y+m[8]*z+m[12]-h.position.x
    const cy=m[1]*x+m[5]*y+m[9]*z+m[13]-arch.center
    const cz=m[2]*x+m[6]*y+m[10]*z+m[14]
    // The tire can safely pass beside the bare piston below the wider
    // spring seat. Test both cylinders with their respective extents.
    const sx=s[0]*x+s[4]*y+s[8]*z+s[12],sz=s[2]*x+s[6]*y+s[10]*z+s[14]
    const sy=s[1]*x+s[5]*y+s[9]*z+s[13],dist=Math.sqrt(sx*sx+sz*sz)
    result.coilGap=Math.min(result.coilGap,Math.max(-sy,dist-.056),Math.max(seat-.046-sy,dist-seatR))
    // Reserve the wheel well liner and the 24 chords of the arch.
    const v=Math.min(1,-cy/(arch.center-outline[0].y))
    gap=Math.min(gap,clear-(cy>=0?Math.sqrt(cx*cx+cy*cy):Math.abs(cx)+.041*v*v))
    inside=Math.min(inside,Math.abs(cz))
    const level=h.position.y+y+vehicle.position.y-(road?road(x):0)
    low=Math.min(low,level)
    if(level<.00001){
     patch++;left=Math.min(left,x);right=Math.max(right,x)
    }
   }
   result.vertices+=positions.length/3
   result.archGap=Math.min(result.archGap,gap);result.inside=Math.min(result.inside,inside)
   result.groundGap=Math.min(result.groundGap,low);result.patch=Math.max(result.patch,patch)
   assert(low>=-2e-6,action+' tire below road '+t+' '+low)
   const flight=k===1&&mode!=='reduced'&&force>0&&t>=(h.position.x>0?6.16:6.16+2.3/6.2)&&t<7.17
   if(!flight){
    assert(low<.00001,action+' floating at '+t+' gap '+low)
    if(!road)assert(left<0&&right>0,action+' missing centered tread contact at '+t)
   }
   footprints.push(patch?right-left:0)
   heights.push(h.position.y);areas.push(patch)
  }
  if(moving&&vehicle.position.y===0){
   result.compression=Math.max(result.compression,1-Math.min(...heights)/rad)
  }
  const vertices=shell.geometry.attributes.position.array,e=shell.matrixWorld.elements
  for(let i=0;i<vertices.length;i+=3)result.lowestBody=Math.min(result.lowestBody,e[1]*vertices[i]+e[5]*vertices[i+1]+e[9]*vertices[i+2]+e[13]-vehicle.parent.position.y)
  return {heights,areas,strokes,footprints}
 }
 const at=[.359,7.229,2.191][k],idle=sample(-1)
 const on=sample(at),off=sample(at,100,'off'),reduced=sample(at,100,'reduced')
 assert.deepEqual(off.heights,idle.heights);assert.deepEqual(reduced.heights,idle.heights)
 assert.deepEqual(sample(at,0).heights,idle.heights)
 assert(Math.min(...on.heights)<Math.min(...idle.heights)-.017)
 assert(Math.max(...on.areas)>Math.max(...idle.areas))
 if(k===0){
  assert(on.heights[0]<on.heights[2])
  const pavement=root.getObjectByName('Straight asphalt')
  const marks=[],smoke=[]
  root.traverse(obj=>{
   if(obj.name==='Brake mark')marks.push(obj)
   if(obj.name==='Tire smoke')smoke.push(obj)
  })
  assert.equal(marks.length,4)
  const wheels=()=>hubs.map(h=>h.getObjectByName('Alloy').rotation.z)
  const roadPhase=()=>pavement.geometry.attributes.uv.getX(1)
  const speed=t=>{
   sample(t)
   const a=wheels()[0]
   sample(t+.01)
   return round((a-wheels()[0])*rad*100)
  }
  result.speeds=[.84,1.66,2.49,3.07,4.56,5.71].map(speed)
  for(let i=1;i<=4;i++)assert(result.speeds[i]>result.speeds[i-1])
  assert(result.speeds[4]>1.6*result.speeds[3]&&result.speeds[5]===0)
  sample(4.58)
  assert(!marks.some(m=>m.visible)&&!smoke.some(s=>s.visible))
  sample(4.73)
  const partial=wheels()
  sample(4.82)
  const locked=wheels(),phase=roadPhase()
  assert.equal(partial[0],locked[0])
  assert(partial[2]>locked[2])
  sample(5.13)
  assert.deepEqual(wheels(),locked)
  assert.notEqual(roadPhase(),phase)
  assert(smoke.some(s=>s.visible))
  for(const m of marks){
   assert(m.visible)
   m.geometry.computeBoundingBox()
   const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrix)
   const wheel=hubs.find(h=>Math.abs(h.position.x-box.max.x)<.001&&Math.abs(h.position.z-m.position.z)<.001)
   assert(wheel&&box.min.x>=-3.39&&box.max.x-box.min.x>1)
   assert(Math.abs(box.max.z-box.min.z-.33)<.001)
  }
  sample(5.7)
  const rest=roadPhase()
  assert.deepEqual(sample(-1,100,'on',100,6.9).strokes,idle.strokes)
  assert.deepEqual(wheels(),locked)
  assert.equal(roadPhase(),rest)
  assert(marks.every(m=>m.visible)&&!smoke.some(s=>s.visible))
  for(const mode of ['off','reduced']){
   assert.deepEqual(sample(5.13,100,mode).strokes,idle.strokes)
   assert(!marks.some(m=>m.visible)&&!smoke.some(s=>s.visible))
  }
  sample(0)
  assert(marks.every(m=>!m.visible))
 }
 if(k===1){
  assert(sample(.34).areas.every(n=>n>0))
  const lip=sample(6.29)
  assert(lip.areas.every((n,i)=>i<2?n>0:n===0))
  assert(sample(6.75).areas.every(n=>n===0))
  assert(sample(6.75,100,'off').areas.every(n=>n===0))
  assert.deepEqual(sample(6.75,100,'reduced'),idle)
  assert(sample(7.27).areas.every(n=>n>0))
  assert(sample(8.02).heights[2]<sample(8.02).heights[0])
  assert.deepEqual(sample(8.92).strokes,idle.strokes)
  assert.deepEqual(sample(-1,100,'on',100,9.3).strokes,idle.strokes,'truck lifted after playback')
 }
 if(k===2)assert(on.heights[1]<on.heights[0])
 // Steering pivots independently of the inboard carrier.
 assert.deepEqual(off.strokes,sample(at,0).strokes)
 assert.deepEqual(off.strokes,idle.strokes)
 for(const quiet of [reduced,sample(scene.duration)])assert.deepEqual(quiet.strokes,idle.strokes)
 const response=(at,force,amount)=>sample(at,amount,'on',force).strokes.map((length,i)=>round(length-idle.strokes[i]))
 const defaults=[[87,84],[84,81],[79,83]][k]
 const atLoad=[.359,7.27,2.019][k]
 const loaded=sample(atLoad,defaults[1],'on',defaults[0])
 const neutral=sample(atLoad,defaults[1],'off',defaults[0])
 result.footprintOff=neutral.footprints.map(round)
 result.footprintOn=loaded.footprints.map(round)
 for(const j of [[0,1],[0,1,2,3],[1,3]][k]){
  assert(loaded.footprints[j]>neutral.footprints[j]*1.3,action+' footprint failed to spread')
 }
 // Compare both axles and both sides at the same instants used in the
 // browser. Values are the actual helix lengths, independent of body pose.
 result.rest=idle.strokes.map(round)
 result.loaded=response(atLoad,...defaults)
 result.rebound=response([5.946,7.485,3.344][k],...defaults)
 if(k===0){
  result.braking=response(4.82,...defaults)
  const contact=sample(4.82,defaults[1],'on',defaults[0])
  result.brakeFootprint=contact.footprints.map(round)
  for(const j of [0,1]){
   assert(result.braking[j]>.08&&result.braking[j+2]<-.06)
   assert(contact.footprints[j+2]>neutral.footprints[j+2]*1.3)
   assert(result.rebound[j]<-.008&&result.rebound[j+2]>.008)
  }
 }
 if(k===1){
  result.air=response(6.75,...defaults)
  assert(result.air.every(v=>v>.05),'no airborne extension')
  assert(result.loaded.every(v=>v<-.14),'insufficient landing compression')
  assert(result.rebound.every(v=>v>.055),'missing truck rebound')
 }else{
  const loaded=k===0?[0,1]:[1,3]
  for(let j=0;j<4;j++){
   const sign=loaded.includes(j)?-1:1
   assert(sign*result.loaded[j]>(k===0?.06:.021),action+' load at wheel '+j)
   if(k===2)assert(sign*result.rebound[j]<-.008,action+' recovery at wheel '+j)
  }
 }
 // Rapid replay or interruption at peak travel must leave no stored force.
 const replay=sample(at)
 sample(at+.017,100,'off')
 sample(.01)
 assert.deepEqual(sample(at),replay)
 // At each crest exactly one wheel should be high. After the crest its
 // spring must extend beyond rest and settle without dragging a tire.
 result.crossings=[]
 if(k===2){
  sample(1.5)
  assert.equal(vehicle.rotation.y,0)
  sample(2.13)
  assert(vehicle.rotation.y>.75)
  const mesh=curve.geometry.attributes.position
  assert(mesh.getZ(2)<mesh.getZ((mesh.count-4)/2+2)-1)
  for(const t of [2.98,3.5,4.02,4.54])assert.deepEqual(sample(t,100,'off').heights,idle.heights)
 }
 if(k===1)for(const [i,j] of [3,2,1,0].entries()){
  const time=2.98+.52*i
  const crossing=sample(time,defaults[1],'on',defaults[0])
  const baseline=sample(time,defaults[1],'off',defaults[0])
  const recovery=sample(time+.315,defaults[1],'on',defaults[0])
  const rise=crossing.heights[j]-idle.heights[j]
  const squash=idle.strokes[j]-crossing.strokes[j]
  const extension=recovery.strokes[j]-idle.strokes[j]
  result.crossings.push([hubs[j].name,time,round(rise),round(squash),round(extension)])
  assert(rise>.1,action+' wheel missed its crest '+j)
  if(k===1)assert(rise>.17)
  assert(squash>.046,action+' missing independent compression '+j+' '+squash)
  assert(extension>.019,action+' missing independent rebound '+j+' '+extension)
  assert(baseline.heights[j]>crossing.heights[j]+.015,action+' missing tire flex on bump')
  for(let other=0;other<4;other++)if(other!==j){
   assert(Math.abs(crossing.heights[other]-idle.heights[other])<.018,action+' cross-wheel lift')
   assert(crossing.strokes[other]>crossing.strokes[j]+.02,action+' coupled spring travel')
  }
  assert.deepEqual(sample(time,100,'reduced'),idle)
 }
 for(const [force,amount] of [[100,100],[100,0],[50,100],[0,100],[87,84]]){
  for(let i=0;i<=Math.ceil(scene.duration*60);i++)sample(i/60,amount,'on',force)
 }
 assert.deepEqual(sample(-1),idle)
 for(const key of Object.keys(result))if(typeof result[key]==='number')result[key]=round(result[key])
 console.log(result)
 tests.push(result)
}
for(const r of tests){
 assert(r.archGap>.01,r.action+' insufficient arch clearance')
 assert(r.coilGap>.012,r.action+' tire enters coilover')
 assert(r.wellGap>.004,r.action+' spring outside wheel well')
 assert(r.turnGap>.004,r.action+' spring coils bind')
 assert(r.inside>.366,r.action+' enters underbody')
 assert(r.lowestBody>.03,r.action+' insufficient deck clearance')
}
fs.mkdirSync('../review/everfeel-boost',{recursive:true})
fs.writeFileSync('../review/everfeel-boost/geometry.json',JSON.stringify(tests,null,2)+'\n')
