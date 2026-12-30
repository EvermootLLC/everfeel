import {T,clamp,group,cube,box,mat,flat,ball,cyl,haze,place,black,steel,gold,cubePanel,white,tau,paint} from './rig.js'
import {gunmetal,goldInk,darkInk} from './palette.js'
const {sin,cos,exp,PI}=Math
export function exhibit(root){
 if(root.userData.studio){
   const base=group(root),g=group(base,0,1.45),body=group(g)
   base.rotation.y=.605
   body.material=[mat(white)]
   root.userData.pose={g,body,base}
   return {base,g,body}
 }
 const base=group(root);base.rotation.y=.605
 const g=group(base,0,1.45)
 const body=cube(g,1.51);body.rotation.y=-.56
 haze(base,1.37,.012,0,.84,true)
 return {base,g,body}
}
function posePlayer({root,id,say}){
 const stage=group(root);stage.rotation.y=.29
 const pivot=group(stage,0,1.5)
 const parts=[]
 box(pivot,.85,.85,.48,cubePanel(),0,.08,0,.16)
 box(pivot,1,.74,.72,gunmetal,0,.97,0,.2)
 box(pivot,.87,.38,.16,0x101114,0,.97,.31,.08)
 for(const sign of [-1,1]){
  box(pivot,.09,.17,.04,flat(gold),sign*.2,.97,.402)
  for(const leg of [true,false]){
    const j=group(pivot,sign*(leg?.23:.595),leg?-.31:.32)
    box(j,.286,leg?.98:.83,.35,leg?black:gold,0,leg?-.51:-.43,0,.11)
    box(j,.305,.22,.43,leg?gold:gunmetal,0,leg?-1.05:-.85,.06,.06)
    parts.push({j,leg,sign})
  }
 }
 const axes=[new T.VectorKeyframeTrack('.position',[0,.25,.5,.75,1],[0,1.5,0,0,1.55,0,0,1.5,0,0,1.55,0,0,1.5,0])]
 const clip=new T.AnimationClip('stride',1,axes)
 const mixer=new T.AnimationMixer(pivot),walk=mixer.clipAction(clip).play()
 const jump=mixer.clipAction(new T.AnimationClip('hop',1,[new T.VectorKeyframeTrack('.position',[0,.25,.5,.75,1],[0,1.5,0,0,2.08,0,0,2.3,0,0,2.08,0,0,1.5,0])])).play()
 return {draw({u,time,m,value,active,reduce}){
   const blend=id===1?m:id===3&&active&&value===1?1:0
   walk.weight=1-blend;jump.weight=blend
   const speed=id===4?1+2.4*m:1
   const clock=reduce?.27:active?u*2*speed:time%1
   mixer.setTime(clock)
   const stride=(id===2?.24+m*1.16:.48)*(id===3&&value===2&&active?0:1)
   for(const {j,leg,sign} of parts){
     j.rotation.x=sign*sin(tau*clock)*stride*(leg?1:-1)*(1-blend)
     j.rotation.z=leg?0:sign*(.16+blend*2.35+(id===3&&value===0&&active?1.14:0))
   }
   say(id===1?'Hop weight '+Math.round(blend*100)+'%':id===2?'Stride '+stride.toFixed(2):id===3?['Salute','Jump','Stand'][value]:speed.toFixed(2)+'× speed')
 },dispose(){mixer.stopAllAction();mixer.uncacheRoot(pivot)}}
}
function atlas({root,say}){
 const tile=paint(512,c=>{
  for(let i=0;i<16;i++){
   const x=i%4*128,y=Math.floor(i/4)*128
   c.fillStyle=darkInk;c.fillRect(x,y,128,128)
   c.fillStyle=goldInk;c.fillRect(x+10,y+112,108,3)
   c.save();c.translate(x+64,y+89-48*Math.abs(sin(i*PI/16)));c.rotate(i*PI/8)
   c.fillRect(-18,-18,36,36);c.fillStyle=darkInk;c.fillRect(-9,-9,18,18);c.restore()
  }
 })
 tile.repeat.set(.25,.25)
 const sprite=place(root,new T.Sprite(new T.SpriteMaterial({map:tile})),0,1.65,0);sprite.scale.setScalar(2.44)
 return {draw({u,value,reduce}){
   const n=Math.floor(u*value*16*(reduce?.45:1))%16
   tile.offset.set(n%4/4,(3-Math.floor(n/4))/4);say('Frame '+(n+1)+' / 16')
 }}
}
function camera({id,root,say,overlay}){
 const {base}=exhibit(root)
 if(!root.userData.studio)for(let i=-1;i<=1;i+=2){
  cyl(base,.195,2,gunmetal,i*1.63,1,-i,12)
  ball(base,.261,flat(gold),i*1.63,2.1,-i)
 }
 const ortho=new T.OrthographicCamera()
 const veil=document.createElement('div');veil.style.cssText='position:absolute;inset:0;pointer-events:none'
 if(id===34||id===36)overlay.append(veil)
 return {draw({fx,age,u,env,m,active,reduce,power}){
  const phase=Math.max(0,age),kick=active&&!reduce?power*exp(-u*4)*sin(phase*43):0
  const amp=reduce?0:env
  if(id===26){fx.shake=amp*.245;fx.freq=13}
  if(id===34||id===36){
   veil.style.background=id===34?'#01040a':'#fffae2'
   veil.style.opacity=id===34?env:reduce?0:power*.63*Math.max(0,1-u*5)*Number(active)
  }
  fx.camera=(cam,dist,height,aim)=>{
   switch(id){
    case 27:cam.zoom=1+m*1.12;break
    case 28:cam.rotateZ(m*.72);break
    case 29:cam.translateY(kick*.62);cam.rotateX(kick*.042);break
    case 30:if(u<.36)cam.translateX(amp*sin(phase*70)*.72);break
    case 31:cam.translateX(kick*.72);cam.rotateZ(kick*.104);break
    case 32:cam.position.sub(new T.Vector3(0,aim,0)).applyAxisAngle(new T.Vector3(0,1,0),-m*2.6).multiplyScalar(1-m*.27);cam.position.y+=aim+m*1.8;cam.lookAt(0,aim,0);break
    case 33:cam.near=.08+m*dist*1.34;break
    case 35:cam.fov=30+36*m;break
    case 37:{
     const h=height*(1-.53*m)*.5
     const aspect=cam.isOrthographicCamera?(cam.right-cam.left)/(cam.top-cam.bottom):cam.aspect
     Object.assign(ortho,{left:-h*aspect,right:h*aspect,top:h,bottom:-h,near:.08,far:220,zoom:cam.zoom})
     ortho.position.copy(cam.position);ortho.quaternion.copy(cam.quaternion)
     return ortho
    }
   }
  }
  say(id===30&&u>=.36?'Impulse cleared':id===35?(30+36*m).toFixed(1)+'° FOV':id===28?(m*41.25).toFixed(1)+'° roll':Math.round(u*100)+'% played')
 }}
}
function physics({root,id,say}){
 const scene=group(root);scene.rotation.y=.605
 const blast=id<77,is2d=id===76||id===79
 const bodies=Array.from({length:blast?18:1},(_,i)=>{
  const size=blast?.26:.72
  const b=box(scene,size,size,is2d?.08:size,blast?(i%2?gunmetal:gold):cubePanel())
  const a=i*2.4
  const reset=new T.Vector3(blast?cos(a)*.48:-1.34,blast?.84+sin(a)*.46:2.56,is2d?0:blast?sin(a*3)*.51:-.53)
  return {b,reset,velocity:new T.Vector3(),r:size/2}
 })
 if(is2d)box(scene,4.2,3.1,.055,0x37383b,0,1.57,-.11)
 if(blast)ball(scene,.163,flat(0xff9134),0,.83,0)
 // Fixed steps keep identical trajectories across refresh rates.
 let previous=-1,setting=-1
 return {draw({u,active,power,age,duration,reduce}){
   const now=Math.min(1.85,Math.max(0,age)*1.85/duration)
   const steps=active?Math.floor(now*120):0
   if(steps<previous||previous<0||setting!==power){
    previous=0;setting=power
    for(const {b,reset,velocity} of bodies){
     b.position.copy(reset);b.rotation.set(0,0,0)
     if(blast)velocity.copy(reset).sub(new T.Vector3(0,.84,0)).normalize().multiplyScalar(3.4*power).add(new T.Vector3(0,2.58*power,0))
     else velocity.set(id===77?1.23:2.6*power,id===77?0:1.69*power,is2d?0:1.05*power)
    }
   }
   const gravity=id===77?power*14:7.4
   for(;previous<steps;previous++)for(const {b,r,velocity:v} of bodies){
    v.y-=gravity/120;b.position.addScaledVector(v,1/120)
    if(b.position.y<r){b.position.y=r;v.y*= -.54;v.x*=.77;v.z*=.77}
    for(const k of ['x','z'])if(Math.abs(b.position[k])>1.94-r){
      b.position[k]=Math.sign(b.position[k])*(1.94-r);v[k]*=-.71
    }
    if(!reduce){b.rotation.z-=v.x/94;b.rotation.x+=v.z/100}
   }
   say(id===77?gravity.toFixed(1)+' m/s²':bodies.length+' '+(is2d?'planar':'3D')+' · '+bodies[0].velocity.length().toFixed(2)+' m/s')
 }}
}
function transform({id,root,say}){
 const {base,body,g}=exhibit(root)
 const parent=group(base)
 const target=group(base,1.68,1.1,-.71)
 if([151,152,156,163].includes(id)){
   ball(target,.16,flat(0xffa335));cyl(target,.02,1.1,steel,0,-.55)
   if(id===152)box(g,.18,.18,1.04,0xffac4b,0,.03,.77)
 }
 const color=new T.Color(0xffffff),end=new T.Color(gold)
 const spring=x=>1-exp(-5*x)*cos(17*x)
 return {draw({u,age,m,power,active,env,reduce,value,time,duration,spring:impulse}){
   if(!reduce&&impulse!==undefined)m=impulse
   const r=reduce?m:impulse??power*spring(u),a=reduce?0:impulse??env,phase=Math.max(0,age),w=impulse??sin(phase*61)*a
   if(id!==163)g.position.set(0,1.45,0)
   g.rotation.set(0,0,0);g.scale.setScalar(1)
   switch(id){
    case 129:body.material.forEach(b=>{b.color.copy(color).lerp(end,clamp(r));b.emissive.copy(end).multiplyScalar(r*.63)});break
    case 130:g.position.y+=r*1.08;break
    case 131:g.position.add(new T.Vector3(1.31,.69,0).multiplyScalar(r));break
    case 132:g.position.add(new T.Vector3(-1.31,.55,.99).multiplyScalar(r));break
    case 133:g.scale.set(1+r*.39,1-r*.36,1+r*.26);g.rotation.y=r*1.45;break
    case 149:case 150:{
     const elapsed=Math.min(duration,Math.max(0,age))
     let phaseTime=elapsed
     if(active)phaseTime=id===149?elapsed-Math.min(duration*.63*power,Math.max(0,elapsed-duration*.16)):elapsed*(1-.94*power)
     const a=reduce?.2:phaseTime*3.6
     g.position.set(1.3*sin(a),1.35+.67*Math.abs(sin(a*1.55)),.28*cos(a));g.rotation.y=a
     say('Local time '+phaseTime.toFixed(2)+' s');return
    }
    case 151:g.position.lerp(target.position,m);break
    case 152:g.rotation.y=m*Math.atan2(target.position.x,target.position.z);break
    case 153:g.position.y+=1.12*m;break
    case 154:g.position.x+=.39*w;g.position.y+=.19*a*cos(phase*73);break
    case 155:g.position.x+=r*1.4;break
    case 156:g.position.set(1.28*cos(tau*m),1.42,1.28*sin(tau*m));target.position.set(0,1.1,0);break
    case 157:g.rotation.y=PI*1.43*m;break
    case 158:g.rotation.z=w*.37;g.rotation.x=a*.26*sin(phase*42);break
    case 159:g.rotation.z=r*1.66;break
    case 160:g.scale.setScalar(1+m*.64);break
    case 161:g.scale.setScalar(1+w*.29);break
    case 162:g.scale.setScalar(Math.max(.05,1+r*.55));break
    case 163:{
     const next=active?parent:base
     if(g.parent!==next)next.add(g)
     parent.position.set(m*1.39,.31*m,0);parent.rotation.z=m*.31
     target.position.copy(parent.position);target.position.y+=.14
     say('Parent · '+(active?'Carrier':'Deck'));return
    }
    case 164:case 165:{
     const y=impulse!==undefined&&!reduce?Math.max(.1,1-impulse*.67):id===164?1-sin(u*tau)*a*.67:1+(reduce?0:sin(u*24)*exp(-3.4*u)*power*.83)
     g.scale.set(1/Math.sqrt(y),y,1/Math.sqrt(y));g.position.y=.76*y+.24;break
    }
    case 166:g.rotation.z=.36*sin(u*PI*7)*a;g.rotation.x=.24*sin(u*17)*a;g.position.x=.28*cos(u*21)*a
   }
   say(id<134?'Spring '+r.toFixed(2):Math.round(u*100)+'% played')
 }}
}
export function registerMotion(d){
 const rows=(i,list,fn)=>list.forEach(([a,c,n],j)=>d(i+j,a,fn,c,n))
 rows(1,[
  ['Blend the stride clip into a hop.',['Blend',95]],['Drive the stride length parameter.',['Stride',85]],
  ['Enter a different animation state.',['State',1,['Salute','Jump','Stand']]],['Accelerate the stride clip.',['Speed gain',70]],
 ],posePlayer)
 d(5,'Step through a 4 × 4 texture atlas.',atlas,['Cycles',2,{min:1,max:5,unit:''}])
 rows(26,[
  ['Shake the camera around its current pose.'],['Magnify the view using lens zoom.',['Zoom',65]],['Roll the camera around the viewing axis.',['Roll',65]],
  ['Send a damped upward kick.'],['Clear a sustained shake early.'],['Kick sideways from a directional source.'],
  ['Blend to a second camera pose.'],['Move the near plane through the cube.',['Near plane',80]],
  ['Fade the viewport to black and back.'],['Widen the perspective lens.',['Angle gain',60]],['Apply one short light wash.',['Brightness',55]],
  ['Change the scale of an orthographic view.']
 ],camera)
 rows(75,[
  ['Apply outward impulses to a cluster of rigid bodies.'],['Restrict the explosion to a vertical plane.'],['Drop a body in adjustable local gravity.',['Gravity',66]],
  ['Launch a tumbling body in three dimensions.'],['Apply velocity and spin in two dimensions.']
 ],physics)
 rows(129,[
  ['Spring from graphite to a warm gold tint.'],['Spring a single height value.'],['Drive X and Y with one damped response.'],['Offset all three spatial axes.'],['Drive three scale axes and a rotation together.']
 ],transform)
 d(149,'Stop the local motion clock, then resume.',transform,['Hold',75],1800)
 d(150,'Slow only the test object’s clock.',transform,['Slowdown',82],1800)
 rows(151,[
  ['Move toward the orange destination.',['Distance',100]],['Turn the pointer toward the target.',['Turn',100]],['Animate the local height.'],
  ['Add a decaying position disturbance.'],['Spring into a lateral offset.'],['Orbit around the orange pivot.'],
  ['Turn around the vertical axis.'],['Add an angular disturbance.'],['Rotate with damped overshoot.'],['Resize the object uniformly.'],
  ['Vary size rapidly around its starting scale.'],['Expand past the target and settle.'],['Attach the cube to a moving carrier.'],
  ['Compress and stretch at constant volume.'],['Oscillate around the resting shape.'],['Rock around two axes with lateral sway.']
 ],transform)
}

