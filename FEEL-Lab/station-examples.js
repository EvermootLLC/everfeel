import {T,black,steel,white,gold,cubePanel,clamp,rng,tau,place,group,mat,flat,mesh,cyl,box,ball,haze,glow,ring} from './rig.js'
import {brass,champagne,gunmetal} from './palette.js'
import {actionStations} from './action-stations.js'
import {advancedStations} from './advanced-stations.js'
import {stations,smooth,pulse,rebound,burst,shock,integer,stand,badge,robotRig,sampleMaterials,cueTracks,crowd} from './stations.js'

const {sin,cos,sqrt,exp,PI}=Math
const coal=0x111318,ember=0xff8732,ice=0x78dbfc
const finishes=[gold,ember,ice,0xb66aff]
const sides=[-1,1]
const windowed=(t,start,end,rise=.3,fall=.45)=>smooth((t-start)/rise)-smooth((t-end)/fall)
const stage=(p,y=.605)=>{const g=group(p);g.rotation.y=y;return g}
const front=(p,...pos)=>{const g=group(p,...pos);g.rotation.x=PI/2;return g}
const halo=(p,r,color=gold)=>mesh(p,new T.TorusGeometry(r,.023,8,64),flat(color))
const timeFields=(names,ms)=>names.map((name,i)=>[name,ms[i],integer(1800,0,50,' ms')])
function landing(p){
 const pod=stage(p,.27),hull=group(pod)
 cyl(hull,.64,.78,black,0,.85,0,12,.79)
 cyl(hull,.39,.44,gunmetal,0,1.46,0,12,.65)
 for(const [r,y] of [[.81,.46],[.65,1.24],[.41,1.68]])cyl(hull,r,.059,gold,0,y,0,12)
 cyl(hull,.32,.08,black,0,1.74)
 ring(hull,.25,.033,flat(gold),1.782)
 const legs=[]
 for(let j=0;j<4;j++){
  const q=stage(pod,.785+j*PI/2)
  const leg=box(q,.15,.75,.16,steel,0,.44,.93);leg.rotation.x=-.55;legs.push(leg)
  cyl(q,.23,.12,black,0,.07,1.11);cyl(q,.21,.04,gold,0,.14,1.11)
  const thruster=stage(hull,j*PI/2)
  box(thruster,.54,.31,.12,coal,0,.9,.71,.085)
  box(thruster,.43,.14,.05,flat(gold),0,.92,.774)
  cyl(thruster,.13,.24,gunmetal,0,.33,.54,12,.21)
 }
 const light=glow(pod,2.6,ember,0,0,.23,0),shadow=haze(p,1.68,.019,0,.75,true)
 const emit=burst(p),wave=shock(p)
 return {duration:2.6,draw({t,p:[force,kick,shake],fx,play}){
  const age=t-.68,up=smooth((t-1.8)/.7),f=force/100
  const h=1.54*(1-clamp(t/.68)**1.55+up)
  const crush=fx.motion?.38*f*rebound(age,.8):0
  pod.position.y=h+(fx.motion?Math.max(0,-rebound(age,.77))*kick*.009:0)
  hull.position.y=-crush
  for(const leg of legs)leg.scale.y=1-crush
  light.material.opacity=fx.motion?windowed(t,0,.68,.25,.23)+sin(up*PI):0
  shadow.material.opacity=.92-.32*h
  emit(age,fx.motion?Math.round(force):0,champagne,.76,1.1,.74)
  wave(age,fx.motion?f:0);fx.shake=fx.motion?shake*.003*pulse(age,.18):0
  play('engine',.12,'whoosh',.48,0,.65);play('touch',.68,'thud',.45+f)
 }}
}
function press(p){
 const g=stage(p,.32),head=group(g),emit=burst(group(g,0,.73,.14))
 box(g,3.31,.37,1.45,black,0,.215,0,.07)
 box(g,3.14,.08,1.32,brass,0,.44,0)
 for(const x of sides){
  cyl(g,.135,2.6,steel,1.34*x,1.75)
  for(const y of [.65,2.85])cyl(g,.22,.36,gunmetal,1.34*x,y)
  cyl(head,.23,.35,brass,1.34*x,.18)
 }
 box(g,3.28,.46,1.36,black,0,3.12,0,.08)
 box(g,1.42,.13,1.43,gunmetal,0,.53)
 const piston=cyl(g,.31,1,steel,0,2.4)
 box(head,2.96,.31,1.22,gunmetal,0,.24)
 box(head,1.69,.2,1.07,black,0,.1)
 for(let j=-5;j<=5;j++)box(head,.108,.25,.035,flat(gold),j*.22,.244,.612,.005).rotation.z=-.46
 const billet=box(g,1.13,.37,.77,mat(ember,.32,.51,{emissive:0xff4800}),0,.78)
 const glowBar=glow(g,2.6,ember,0,0,.73,.33)
 return {duration:2.1,draw({t,p:[force,kick,shake],fx,play}){
  const age=t-.5,f=force/100,hit=clamp(t/.5)**3-smooth((t-.81)/.69)
  const size=1-.43*f*windowed(t,.46,1.6,.08,.4)
  billet.scale.set(1/sqrt(size),size,1/sqrt(size));billet.position.y=.595+.185*size
  head.position.y=2.13+hit*(.595+.37*size-2.13)+(fx.motion?Math.abs(rebound(age,1.12))*kick*.005:0)
  const tip=head.position.y+.38;piston.scale.y=3-tip;piston.position.y=(tip+3)/2
  glowBar.material.opacity=fx.motion?f*pulse(age,.34):0
  emit(age,fx.motion?force:0,ember,1.27,1.13,.76)
  fx.shake=fx.motion?shake*.004*pulse(age,.13):0
  play('hit',.5,'clank',.4+f,0,.71);play('lift',.84,'whoosh',.32)
 }}
}

function springOffset(t,[mass,stiff,damping]){
 const w=sqrt((160+stiff*6)/mass),d=.66+.052*damping
 const b=sqrt(Math.max(.01,w*w-d*d)),u=Math.max(0,t)
 return exp(-d*u)*(cos(b*u)+d/b*sin(b*u))
}
function gauge(p){
 const g=stage(p,.48)
 stand(g,0,0,.81);box(g,.48,.51,.38,gunmetal,0,.52)
 const face=front(g,0,1.78)
 for(const [r,y,c] of [[1.39,0,black],[1.32,.16,brass],[1.26,.2,coal]])cyl(face,r,.23,c,0,y,0,72)
 ring(face,1.18,.016,steel,.323)
 for(let j=0;j<41;j++){
  const tick=stage(face,(.74-j*.037)*PI),major=j%5===0
  box(tick,major?.055:.022,.025,major?.23:.115,j>33?ember:major?gold:steel,0,.336,-1.02,.005)
 }
 const pivot=stage(face,0)
 box(pivot,.057,.04,1.28,flat(gold),0,.38,-.42)
 cyl(pivot,.163,.16,brass,0,.392);cyl(pivot,.102,.16,black,0,.427)
 for(const x of sides)box(face,.26,.04,.055,flat(gold),x*.23,.35,.66)
 return {duration:3.42,draw({t,p,fx,play}){
  const v=fx.motion?1-springOffset(t,p):smooth(t/.24)
  pivot.rotation.y=2.12-3.21*clamp(v,-.05,1.46)*(1-smooth((t-2.64)/.7))
  play('rev',0,'charge',.66,0,1.4);play('tap',.16,'tick',.58)
 }}
}
function roundTarget(p,r){
 const g=front(p)
 cyl(g,r,.16,black,0,0,0,48)
 for(let j=0;j<5;j++)cyl(g,r*(.93-.19*j),.046,[brass,black,champagne,gunmetal,ember][j],0,.094+j*.023)
 return g
}
function targetSpring(p){
 const g=stage(p,.22);stand(g,0,0,1.04)
 const hinged=group(g,0,.53,0)
 cyl(g,.2,1.65,gunmetal,0,.53).rotation.z=PI/2
 for(const x of sides)cyl(g,.25,.12,gold,x*.78,.53).rotation.z=PI/2
 box(hinged,.22,1.41,.18,brass,0,.76)
 roundTarget(hinged,.84).position.y=1.74
 const emit=burst(group(g,0,2.27,.22))
 return {duration:3.25,draw({t,p,fx,play}){
  const age=t-.39
  hinged.rotation.x=-1.28*smooth(t/.29)*(fx.motion?springOffset(age,p):1-smooth(age/.45))*(1-smooth((t-2.86)/.33))
  emit(t,fx.motion?32:0,gold,.76,.36,.72)
  play('trip',0,'clank',.69);play('return',.39,'spring',.67,0,1.56/sqrt(p[0]))
 }}
}

function cannon(p){
 const g=stage(p,.2),barrel=group(g,-.55,1.21,0)
 barrel.rotation.z=-1.26
 const slide=group(barrel)
 cyl(slide,.31,2.36,black,0,.71,0,32,.44)
 for(const [y,r] of [[-.29,.49],[.15,.45],[1.39,.36],[1.88,.4]]){
  cyl(slide,r,.17,gunmetal,0,y);cyl(slide,r+.01,.042,gold,0,y+.043)
 }
 cyl(slide,.237,.03,coal,0,1.97)
 const fire=group(slide,0,2,0),flash=glow(fire,2.42,ember,0)
 const sparks=burst(fire),shot=ball(barrel,.168,gunmetal)
 box(g,2.42,.25,.69,black,-.62,.66).rotation.z=.36
 for(const side of sides){
  const wheel=front(g,-.48,.77,.64*side)
  cyl(wheel,.76,.23,black);cyl(wheel,.61,.27,gunmetal)
  for(let j=0;j<6;j++)box(stage(wheel,j*PI/3),.083,.31,.54,brass,0,0,.29)
  cyl(wheel,.19,.42,black);cyl(wheel,.117,.45,gold)
 }
 return {duration:2.4,draw({t,p:[amp,freq,decay],fx,play}){
  const age=t-.32
  slide.position.y=fx.motion?-.43*pulse(age,.32):0
  shot.visible=age>=0&&age<.28;shot.position.y=2.1+8*age
  flash.material.opacity=fx.motion?1.2*pulse(age,.097):0
  sparks(age,fx.motion?71:0,ember,.94,.52,.74)
  fx.freq=freq;fx.shake=fx.motion?amp*.005*pulse(age,.12+decay*.006):0
  play('blast',.32,'boom',1.05)
 }}
}
function charges(p){
 const g=stage(p,.49)
 const cells=[-1,0,1].map((x,i)=>{
  const q=group(g,x*1.28,0,x===0?-.45:.17)
  stand(q,0,0,.57)
  const charge=group(q)
  for(let j=0;j<6;j++){
   const a=stage(charge,j*PI/3)
   cyl(a,.146,.87,gunmetal,0,.77,.291)
   cyl(a,.14,.06,brass,0,1.22,.291)
  }
  for(const y of [.5,1.03])cyl(charge,.45,.095,black,0,y)
  const fuse=cyl(charge,.155,.21,gold,0,1.29)
  const site=group(q,0,.36,0)
  return {charge,fuse,at:.32+i*.39,emit:burst(site),wave:shock(site),light:glow(q,2.78,ember,0,0,.7,0)}
 })
 return {duration:2.74,draw({t,p:[amp,freq,decay],fx,play}){
  let shake=0
  cells.forEach(({charge,fuse,at,emit,wave,light},i)=>{
   const age=t-at
   charge.scale.setScalar(1-windowed(t,at,2.13,.08,.41))
   fuse.material.emissive.set(ember).multiplyScalar(fx.motion?2*windowed(age,-.23,.01,.18,.1):0)
   const v=fx.motion?pulse(age,.09+decay*.004):0
   shake+=v
   light.material.opacity=v;wave(age,fx.motion?.72:0)
   emit(age,fx.motion?72:0,ember,1.09,.56,1.19)
   play(i,at,'boom',.75,(i-1)*.64,1.18-i*.14)
  })
  fx.freq=freq;fx.shake=amp*.0044*Math.min(1.3,shake)
 }}
}
function archery(p){
 const g=stage(p,.06)
 stand(g,.65,0,.56);cyl(g,.074,1.56,brass,.65,.96)
 const board=group(g,.65,1.76,0)
 roundTarget(board,1.06)
 const arrow=group(board,0,.03,0)
 cyl(arrow,.027,1.98,brass,0,0,1.11).rotation.x=PI/2
 cyl(arrow,.005,.29,steel,0,0,.165,6,.103).rotation.x=-PI/2
 for(let j=0;j<3;j++){
  const flight=group(arrow);flight.rotation.z=j*tau/3
  box(flight,.024,.16,.39,gold,0,.083,1.82,.007).rotation.x=.21
 }
 const emit=burst(group(board,0,0,.23)),spark=glow(board,1.74,gold,0,0,0,.27)
 return {duration:2.15,draw({t,p:[power,kick,n],fx,play}){
  const age=t-.43,f=power/100
  arrow.position.z=1.24*(1-clamp(t/.43)**2)+.136
  arrow.scale.setScalar(1-windowed(t,1.42,1.79,.25,.31))
  arrow.rotation.x=fx.motion?.143*f*rebound(age,2.6):0
  board.rotation.x=fx.motion?-.009*kick*rebound(age,.72):0
  spark.material.opacity=fx.motion?f*pulse(age,.12):0
  emit(age,fx.motion?n:0,champagne,.76,.4,.63)
  play('arrow',.09,'whoosh',.64);play('hit',.43,'wood',.36+f)
 }}
}
function boxing(p){
 const g=stage(p,.44)
 stand(g,1.44,0,.46)
 box(g,.18,3.06,.23,black,1.44,1.79)
 box(g,1.62,.17,.25,gunmetal,.79,3.35)
 box(g,.29,.2,.3,gold,.31,3.35)
 const bag=group(g,.31,3.32,0)
 for(const x of sides)cyl(bag,.023,.83,steel,.21*x,-.35).rotation.z=x*.55
 cyl(bag,.5,1.64,black,0,-1.54,0,40)
 for(const y of [-.77,-2.31])cyl(bag,.51,.1,brass,0,y)
 box(bag,.55,.49,.06,cubePanel(),0,-1.47,.493)
 const glove=group(g,-1.53,1.8)
 box(glove,.64,.69,.7,gold,0,0,0,.23)
 ball(glove,.226,brass,-.04,-.19,.28)
 box(glove,.37,.49,.55,black,-.42,0,0,.1)
 box(glove,.09,.51,.57,brass,-.51,0,0)
 const dust=burst(group(g,-.18,1.85,.15))
 return {duration:2.58,draw({t,p:[power,kick,n],fx,play}){
  const age=t-.37,f=power/100
  const swing=age>0?sin(age*6.7)*exp(-1.93*age):0
  bag.rotation.z=swing*(fx.motion?kick*.012:.1)
  glove.position.x=-1.55+1.04*windowed(t,.13,.38,.24,.36)
  glove.scale.x=1-(fx.motion?.42*f*rebound(age,1.4):0)
  dust(age,fx.motion?n:0,champagne,.67,.39,.53,6)
  fx.shake=fx.motion?.104*f*pulse(age,.09):0
  play('swing',.15,'whoosh',.6);play('punch',.37,'thud',.41+f)
 }}
}

// Keep each material attached to the scene so the lab can free all its maps.
function contactSample(p,walk){
 const slabs=sampleMaterials().map(material=>{
  const slab=group(p)
  if(walk)for(let i=-1;i<=1;i++)box(slab,1.13,.31,1.52,material,1.16*i,.37,0,.041)
  else cyl(slab,1.11,.65,material,0,.68,0,16)
  return slab
 })
 return (i,age,strength,n,fx,play,emit,id,at)=>{
  const power=strength*.01
  slabs.forEach((s,j)=>{
   s.visible=i===j
   if(id===0||age>=0)s.scale.y=1-(fx.motion?[.18,.032,.046,.094][j]*power*rebound(age):0)
  })
  emit(age,fx.motion?n:0,[0xf4ae6d,ember,0xd4ccbf,ice][i],.43+.62*power,walk?.53:.34,i===1?.57:1.11)
  play(id,at,['wood','clank','thud','glass'][i],.22+power,0,walk?.82:1.38)
 }
}
function footsteps(p){
 const g=stage(p,.12),touch=contactSample(g,true)
 box(g,3.62,.18,1.64,black,0,.118)
 for(const x of [-1,0,1])box(g,1.02,.045,.04,gold,x*1.16,.135,.814)
 const feet=sides.map(side=>{
  const boot=group(g,0,.525,side*.34)
  box(boot,.97,.13,.48,black,.09,.073,0,.06)
  box(boot,.9,.32,.45,gunmetal,.09,.222,0,.12)
  box(boot,.51,.49,.43,gunmetal,-.106,.484,0,.087)
  for(const y of [.41,.61])box(boot,.54,.087,.46,brass,-.099,y)
  cyl(boot,.173,.61,black,-.113,1)
  cyl(boot,.21,.085,gold,-.113,1.29)
  return boot
 })
 const impacts=[0,1,2].map(j=>burst(group(g,(j-1)*1.08,.54,j%2?.33:-.33)))
 return {duration:2.52,draw({t,p:[i,power,n],fx,play}){
  feet.forEach((boot,j)=>{
   const age=t-.46*j,step=smooth(age/.42),again=j?0:smooth((age-.92)/.42)
   const lift=sin(PI*step)+sin(PI*again)
   boot.position.x=-1.34+j*.16+((.26+.92*j)*step+2.16*again)*(1-smooth((t-1.8)/.67))
   boot.position.y=.525+lift*.72+sin(PI*smooth((t-1.8)/.67))*.71
   boot.rotation.z=fx.motion?-.28*lift+.21*rebound(age-.42):0
  })
  impacts.forEach((emit,j)=>{const at=.42+.46*j;touch(i,t-at,power,n,fx,play,emit,j,at)})
 }}
}
function drill(p){
 const g=stage(p,.34),touch=contactSample(g,false)
 stand(g,0,0,1.26)
 const tool=group(g)
 cyl(tool,.46,.69,black,0,1.24,0,12);cyl(tool,.47,.12,brass,0,1.02,0,12)
 cyl(tool,.18,.34,gunmetal,0,.81,0,12,.3)
 const bit=group(tool)
 cyl(bit,.113,.72,steel,0,.36,0,12,.016)
 for(let j=0;j<8;j++)box(bit,.27,.041,.071,gunmetal,0,.133+j*.067,0,.01).rotation.y=.57*j
 const hits=Array.from({length:5},()=>burst(group(g,0,1.03,0)))
 return {duration:2.4,draw({t,p:[i,power,n],fx,play}){
  const press=windowed(t,0,1.43,.45,.7)
  tool.position.y=1.65-.72*press+(fx.motion?.025*sin(t*87)*press:0)
  bit.rotation.y=fx.motion?Math.max(t,0)*25:0
  hits.forEach((emit,j)=>{const at=.42+j*.21;touch(i,t-at,power,n,fx,play,emit,j,at)})
  play('motor',.06,'charge',.44,0,.83)
 }}
}

function fracture(p,ceramic){
 const g=stage(p,.26),parts=[],random=rng(49)
 function piece(obj){
  parts.push({obj,origin:obj.position.clone(),pose:obj.rotation.clone(),a:random(),b:random(),c:random()})
 }
 if(ceramic){
  // Split each band into open sectors so every shard keeps the vessel profile.
  const profile=[.56,.51,.83,1.03,1.08,.9,.47,.43,.62]
  for(let row=0;row<8;row++)for(let i=0;i<10;i++){
   const angle=(i+.5*(row%2))*tau/10,r=(profile[row]+profile[row+1])/2
   const x=sin(angle)*r,z=cos(angle)*r
   const shard=group(g,x,.164+row*.327,z)
   const color=[0,4,7].includes(row)?brass:row===3?gunmetal:black
   const geo=new T.CylinderGeometry(profile[row+1],profile[row],.326,6,1,true,angle-PI/10,PI/5-.006)
   geo.translate(-x,0,-z)
   mesh(shard,geo,mat(color,.29,.36,{side:T.DoubleSide}))
   if(row===3)ball(shard,.055,gold,.08*sin(angle),0,.08*cos(angle))
   piece(shard)
  }
 }else{
  for(let j=0;j<9;j++)for(let k=-1;k<=1;k++){
   const even=j%2===0,x=even?0:k*.58,z=even?k*.58:0
   const plank=box(g,1.74,.312,.56,k===0?brass:j%3===0?gunmetal:black,x,.161+.32*j,z,.034)
   if(!even)plank.rotation.y=PI/2
   for(const i of sides)box(plank,.053,.315,.564,brass,.68*i,0,0,.008)
   piece(plank)
  }
 }
 const dust=burst(group(p,0,.43,0)),wave=shock(p)
 return {duration:3.1,draw({t,p:[force,n,kick],fx,play}){
  const age=t-.31,f=force*.01,ret=1-smooth((t-2.22)/.76)
  for(const {obj,origin:v,pose,a,b,c} of parts){
   const dt=Math.max(0,age-v.y*(ceramic?.017:.125))
   const w=(1-exp(-3.1*dt))*ret
   const angle=ceramic?Math.atan2(v.x,v.z):a*tau
   const radius=(ceramic?.6:1.06)+(.71*b+.33)*f
   const y=v.y+(ceramic?2.7:.65)*a*f*dt-6.7*dt*dt
   const floor=(ceramic?.164:.21)+.23*c
   const bounce=fx.motion?Math.max(0,sin(14*dt))*pulse(dt,.62)*f:0
   obj.position.set(v.x+sin(angle)*radius*w,v.y+(Math.max(Math.min(v.y,floor),y)-v.y)*ret+bounce*w,v.z+cos(angle)*radius*w)
   obj.rotation.set(pose.x+(c-.5)*5*w,pose.y+(a-.5)*6*w,pose.z+(b-.5)*(ceramic?6:1.37)*w)
  }
  wave(age,fx.motion?f:0)
  dust(age,fx.motion?n:0,ceramic?champagne:gold,1.2,1.11,1.12)
  fx.shake=fx.motion?.0038*kick*pulse(age,.2):0
  play('break',.31,ceramic?'glass':'thud',.51+f)
  for(let i=0;i<4;i++)play(i,.55+i*.115,ceramic?'clank':'wood',.34-i*.05,(i-1.5)*.26,.86+i*.12)
 }}
}
const urn=p=>fracture(p,true),tower=p=>fracture(p,false)

function traverse(p,hurdle){
 const g=stage(p,hurdle?.23:.605),{robot,pelvis,head,limbs}=robotRig(g)
 robot.scale.setScalar(.77);robot.rotation.y=1.16
 const shadow=haze(g,.88,.035,0,.9,true)
 for(let j=-5;j<=5;j++)box(g,.13,.024,.29,j===0?gold:gunmetal,j*.35,.028,.65,.008)
 if(hurdle){
  for(const side of sides){
   box(g,.42,.095,.2,gunmetal,0,.069,side*.66)
   box(g,.088,.9,.096,black,0,.48,side*.66)
  }
  box(g,.16,.15,1.56,gold,0,.94)
  for(let j=-2;j<=2;j++)box(g,.169,.157,.14,black,0,.94,.294*j)
 }
 const dust=group(g),emit=burst(dust),launchDust=burst(group(g,-1.39,.064,0))
 const trails=[0,1,2].map(j=>box(g,1,.021,.026,flat(gold),0,.64+j*.24,-.11,.006))
 return {duration:2.56,draw({t,time,p:[power,prep,weight],fx,play}){
  const span=hurdle?.92:.51,age=t-.36-span,run=clamp((t-.36)/span),flight=sin(PI*run)
  const moving=fx.motion?flight:0,back=smooth((t-1.74)/.72)
  const anticipation=fx.motion?sin(PI*clamp(t/.36))*prep*.008:0
  const brake=fx.motion?weight*.008*sin(PI*clamp(age/.39)):0
  const stride=fx.motion?(hurdle?flight:sin(PI*run*4)*sqrt(flight)):0
  const end=hurdle?1.48:.43+power*.012
  robot.position.x=-1.4+(1.4+end)*(smooth(run)-back)-.32*anticipation
  shadow.position.x=robot.position.x;shadow.material.opacity=.95-(hurdle?.63:0)*flight
  const bend=.11+.94*anticipation+brake+.34*moving
  pelvis.position.y=.11+.96*cos(bend)+(hurdle?flight*(1.46+.009*power):.093*Math.abs(stride))
  pelvis.rotation.x=.09+anticipation*.4+.49*moving-brake*.51
  head.rotation.x=-pelvis.rotation.x*.8+(fx.motion?.033*sin(3*time):0)
  for(const {arm,thigh,shin,i} of limbs){
   arm.rotation.x=i*stride*1.15+anticipation-brake
   arm.rotation.z=i*(.16+moving*.39)
   thigh.rotation.x=-bend-pelvis.rotation.x-i*stride*.92
   shin.rotation.x=2*bend+.54*Math.max(0,-i*stride)
  }
  trails.forEach((line,j)=>{
   line.visible=moving>.01&&!hurdle
   line.scale.x=(1.8-j*.4)*moving;line.position.x=robot.position.x-line.scale.x/2-.2
  })
  dust.position.x=end;emit(age,fx.motion?weight:0,champagne,.76,.61,.62)
  launchDust(t-.36,fx.motion?36:0,gold,.59,.59,.68)
  fx.shake=fx.motion?weight*.0012*pulse(age,.13):0
  play('move',.36,'whoosh',.81,0,hurdle?.87:1.28)
  play('brake',.36+span,'thud',.27+weight*.008)
 }}
}
const dash=p=>traverse(p,false),vault=p=>traverse(p,true)

function reward(p,overlay,health){
 const g=stage(p,.28),item=group(g)
 stand(g,0,0,1.1)
 if(health){
  box(item,2.07,1.31,.76,black,0,0,0,.13)
  box(item,2.09,.13,.78,brass,0,.39)
  for(const x of sides)box(item,.1,.39,.15,steel,x*.36,.73)
  box(item,.83,.13,.18,gunmetal,0,.91)
  for(const x of sides)box(item,.2,.25,.11,gunmetal,.78*x,.37,.4)
  box(item,.67,.22,.06,flat(gold),0,-.11,.398)
  box(item,.22,.67,.066,flat(gold),0,-.11,.4)
 }else{
  for(const x of [-1,0,1]){
   const pile=group(item,x*.65,-.82,x===0?.34:-.19)
   for(let j=0;j<(x===0?5:x===1?8:11);j++){
    cyl(pile,.346,.095,mat(gold,.45,.32),0,.056+j*.112,0,24)
    ring(pile,.314,.026,brass,.106+j*.112)
   }
  }
  const coin=front(item,0,.81)
  cyl(coin,.52,.096,gold,0,0,0,32)
  ring(coin,.46,.047,flat(champagne),.051)
  box(coin,.37,.034,.37,brass,0,.058).rotation.y=PI/4
 }
 const meter=document.createElement('div')
 meter.className='badge reward'
 meter.innerHTML='<span></span><div><i></i></div>'
 overlay.append(meter)
 const label=meter.firstChild,bar=meter.querySelector('i')
 const light=glow(item,3.21,gold,0,0,.34,.11)
 const emit=burst(group(item,0,.56,0))
 let total=0,before=0
 return {duration:2.21,begin([value]){before=total;total+=value},draw({t,p:[amount,speed,highlight],feel,fx,play}){
  const age=t-.22,u=t<0?1:fx.motion?smooth(age/(.2+speed*.01)):Number(age>=0)
  const progress=health?25+(t<0?0:amount*u):before+(total-before)*u
  const amountShown=Math.round(progress)
  label.textContent=health?'Health   '+amountShown+' / 100':'Wallet   '+amountShown+' gold'
  bar.style.width=(health?progress:100*u)+'%'
  const bump=fx.motion?rebound(age,.88):0
  meter.style.scale=String(1+.21*bump)
  meter.style.boxShadow='0 0 '+(feel?highlight*.51*pulse(age,.47):0)+'px #ffc55788'
  item.position.y=1.41+.21*bump;item.rotation.y=health?.18*bump:tau*u
  light.material.opacity=fx.motion?highlight*.012*pulse(age,.34):0
  emit(age,fx.motion?44:0,gold,.91,.83,.57)
  play('change',.22,health?'charge':'coin',.87)
 }}
}
const heal=(p,o)=>reward(p,o,true),coins=(p,o)=>reward(p,o,false)

function lightScene(p,alarm){
 const g=stage(p,.34)
 const source=group(g,0,alarm?1.77:1.56)
 if(alarm){
  stand(g,0,0,.76)
  cyl(g,.47,.92,black,0,.75,0,12,.64)
  for(let j=0;j<4;j++)cyl(g,.55,.048,brass,0,.51+j*.172,0,12)
  for(let j=0;j<10;j++){
   const post=stage(g,j*tau/10),h=.46+.86*(1-cos(post.rotation.y-.265))
   box(post,.34,h,.27,gunmetal,0,h/2,1.87)
   box(post,.35,.056,.29,gold,0,h,1.87)
  }
 }else{
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)if(x*x+z*z<7)
   box(g,.682,.137,.682,(x+z)%2?gunmetal:black,x*.703,.079,z*.703)
  cyl(g,.74,.41,black,0,.35,0,8,.91)
  cyl(g,.59,.31,brass,0,.657,0,8,.71)
  cyl(g,.18,.52,black,0,.9)
  cyl(source,.11,.54,black,0,1.07)
  halo(group(source,0,1.42,0),.24)
 }
 const r=alarm?.61:.71
 for(const y of [-.55,.55]){
  cyl(source,r,.15,gunmetal,0,y,0,8)
  cyl(source,r+.014,.046,brass,0,y+.021,0,8)
 }
 cyl(source,.21,.35,black,0,.76,0,8,r)
 for(let j=0;j<8;j++)cyl(stage(source,tau*j/8),.034,1.11,brass,0,0,r*.94)
 const bulb=cyl(source,.38,.96,mat(gold,.17,.42),0,0,0,16)
 const light=place(source,new T.PointLight(gold,0,5,1.48))
 const glowBulb=glow(source,3.81,gold,0)
 const pool=haze(source,2.26,alarm?-1.74:-1.4,gold,0)
 const beam=stage(source)
 const lens=cyl(beam,.44,1.49,flat(gold,{transparent:true,opacity:.12,depthWrite:false}),0,0,1.12,24,.081)
 lens.rotation.x=PI/2
 return {duration:3.34,draw({t,p:[choice,brightness,tail],fx,feel,play}){
  const power=windowed(t,.14,1.42,.23,.26+tail*.013)
  const col=finishes[choice],gain=feel?power*brightness*.01:0
  const a=fx.motion?Math.max(t,0)*4.41:0
  const flicker=alarm?1:fx.motion?.91+.09*sin(a*4.6):1
  const direct=alarm?.45+.55*Math.max(0,cos(a-.265)):1
  beam.rotation.y=a;lens.visible=alarm&&fx.motion
  lens.material.color.set(col);lens.material.opacity=.24*gain
  bulb.material.color.set(col).multiplyScalar(.23+power*.48)
  bulb.material.emissive.set(col).multiplyScalar(gain*direct*1.93)
  light.color.set(col);light.position.set(alarm?1.14*sin(a):0,0,alarm?1.14*cos(a):.52)
  light.intensity=gain*flicker*10.8
  for(const [m,k] of [[pool,.62],[glowBulb,.88]]){m.material.color.set(col);m.material.opacity=k*gain*flicker*direct}
  fx.light=.24+gain*.13
  play('lamp',.14,alarm?'ping':'glass',.51,0,alarm?1.13:.72)
 }}
}
const beaconLight=p=>lightScene(p,true),lantern=p=>lightScene(p,false)

function stream(p,party){
 const g=stage(p),random=rng(33),max=800,tubes=[]
 if(party){
  for(const i of sides){
   stand(g,i*1.23,0,.46)
   const tube=group(g,i*1.23,.36)
   tubes.push(tube);tube.rotation.z=i*.44
   cyl(tube,.3,1.07,black,0,.54)
   for(const y of [.12,.36,.95])cyl(tube,.318,.076,brass,0,y)
   cyl(tube,.252,.03,coal,0,1.08)
  }
 }else{
  stand(g,0,0,.64)
  cyl(g,.39,.68,gunmetal,0,.64,0,12,.51)
  cyl(g,.95,.59,black,0,1.12,0,16,.44)
  cyl(g,.963,.077,brass,0,1.43,0,16)
  for(let j=0;j<14;j++){
   const a=j*2.4,r=sqrt(j/14)*.76
   mesh(g,new T.IcosahedronGeometry(.19),mat(j%2?brass:ember,.17),r*sin(a),1.46,r*cos(a))
  }
 }
 const motes=new T.InstancedMesh(new T.BoxGeometry(),flat(white),max)
 const o=new T.Object3D(),color=new T.Color()
 motes.frustumCulled=false;g.add(motes)
 const seeds=Array.from({length:max},(_,i)=>{
  color.set((party?[gold,champagne,brass,white,ember]:[gold,ember,champagne])[i%(party?5:3)])
  motes.setColorAt(i,color)
  return [random(),random(),random(),random()*tau]
 })
 const aura=glow(g,2.41,ember,0,0,1.45)
 return {duration:3.12,draw({t,p:[count,spread,speed],fx,play}){
  const age=t-.19,v=.62+speed*.0066,w=.21+spread*.0084
  let n=0
  for(let i=0;fx.motion&&i<count;i++){
   const [a,b,c,theta]=seeds[i],s=age-a*(party?.23:1.33)
   if(s<0||s>1.61)continue
   if(party){
    const side=i%2?1:-1
    const y=1.32+s*v*(3.1+2.6*b)-4.74*s*s
    if(y<.1)continue
    o.position.set(side*(.77-s*(1.58+1.93*cos(theta)*w))+.13*sin(theta+9*s),y,s*w*1.62*sin(theta))
    o.scale.set(.077,.151,.018).multiplyScalar(1-s*.44)
   }else{
    const r=(.08+.73*b)*w*(1-.57*s),a=theta+4.2*s
    o.position.set(r*sin(a),1.5+s*v*(.67+.71*c),r*cos(a))
    o.scale.set(.04,.094,.04).multiplyScalar((1-s/1.62)*(.64+.83*b))
   }
   o.rotation.set(theta+s*6,s*8,c*4+s*7);o.updateMatrix();motes.setMatrixAt(n++,o.matrix)
  }
  motes.count=n;motes.instanceMatrix.needsUpdate=true
  aura.material.opacity=party?0:.14+(fx.motion?.86:.22)*windowed(age,0,1.3,.19,1.11)
  for(const i of sides){
   if(party)tubes[i===-1?0:1].rotation.z=i*(.44+(fx.motion?.25*rebound(age):.046*windowed(age,0,.08,.08)))
   play(i,.19,party?'whoosh':'charge',.47,i*.51,party?1.33:.68)
  }
 }}
}
const confetti=p=>stream(p,true),embers=p=>stream(p,false)

function acoustic(p,overlay,flying){
 const g=stage(p),label=badge(overlay),right=new T.Vector3(),axis=new T.Vector3()
 const drone=group(g),fans=[],towers=[]
 if(flying){
  box(drone,.86,.42,.73,black,0,0,0,.134)
  box(drone,.66,.12,.07,flat(gold),0,.03,.36)
  for(const x of sides){
   box(drone,.93,.082,1.13,gunmetal,.58*x,.12,0,.045)
   for(const z of sides){
    const fan=group(drone,.66*x,.19,.51*z)
    ring(fan,.358,.039,flat(gold),.066)
    cyl(fan,.077,.22,black)
    fans.push(box(fan,.62,.027,.087,steel,0,.054))
   }
  }
  for(const x of [-1,0,1]){
   stand(g,x*1.42,0,.39)
   cyl(g,.047,.41,gold,x*1.42,.48)
  }
 }else{
  for(const x of sides){
   const tower=group(g,1.46*x,0,0)
   stand(tower,0,0,.52)
   cyl(tower,.237,1.62,gunmetal,0,1.08,0,8,.39)
   for(let j=0;j<4;j++)cyl(tower,.36,.062,gold,0,1.46+.13*j,0,8)
   ball(tower,.236,brass,0,2.14)
   cyl(tower,.034,.67,steel,0,2.51)
   ball(tower,.077,flat(gold),0,2.86)
   towers.push(glow(tower,2.6,gold,0,0,2.14))
  }
 }
 const signal=group(g),aura=glow(signal,1.79,gold,0)
 const wave=halo(signal,.32);wave.rotation.y=.91
 if(!flying)ball(signal,.121,flat(gold))
 return {duration:3.1,draw({t,p:[dir,dist,vol],fx,feel,play,view,audio}){
  const u=clamp(t/2.64),sign=dir?-1:1
  const x=sign*(flying?2*u-1:-cos(u*PI*4))
  const distance=dist+(flying?6*x*x:0)
  const pan=clamp(right.set(1,0,0).applyQuaternion(view.camera.quaternion).dot(axis.set(1,0,0).applyQuaternion(g.quaternion))*x,-1,1)
  drone.position.set(x*1.49,1.85+.33*sin(PI*u),.27-.65*x*x)
  drone.rotation.z=fx.motion?-.23*sign*sin(PI*u):0
  fans.forEach((fan,i)=>fan.rotation.y=fx.motion?Math.max(0,t)*25*(i%2?1:-1):0)
  if(flying)signal.position.copy(drone.position)
  else signal.position.set(x*1.46,2.14,0)
  aura.material.opacity=feel?.55/(1+distance*.05):0
  wave.visible=fx.motion&&t>=0&&u<1
  wave.position.x=flying?-sign*.9:0
  wave.scale.setScalar(.73+2.41*((u*8)%1))
  towers.forEach((m,i)=>m.material.opacity=feel&&t>=0?Math.max(0,(i?x:-x))**5:0)
  const len=flying?15:4
  for(let i=0;i<=len;i++){
   const volume=vol*.013/(1+distance*.19)*(flying?.42:.84**i)
   play(i,2.64*i/len,flying?'whoosh':'ping',volume,flying?pan:sign*(i%2?1:-1)*Math.abs(right.dot(axis)),flying?1.4-u*.92:1.11-i*.041)
  }
  label(!feel?'Baseline · silent':audio.muted?'Sound muted':(pan<-.07?'Left':pan>.07?'Right':'Center')+'  ·  '+Math.round(distance)+' m')
 }}
}
const flyby=(p,o)=>acoustic(p,o,true),echo=(p,o)=>acoustic(p,o,false)

function launch(p,overlay){
 const g=stage(p,.24),rocket=group(g)
 stand(g,0,0,1.08)
 cyl(rocket,.368,1.41,gunmetal,0,1.33)
 cyl(rocket,.019,.82,gold,0,2.445,0,36,.369)
 cyl(rocket,.23,.31,black,0,.51,0,28,.31)
 for(const y of [.74,1.87])cyl(rocket,.38,.074,brass,0,y)
 for(let i=0;i<3;i++){
  const fin=stage(rocket,tau*i/3)
  box(fin,.074,.77,.31,brass,0,.72,.413).rotation.x=-.43
 }
 const port=front(rocket,0,1.4,.35)
 cyl(port,.216,.085,gold);cyl(port,.157,.09,coal,0,.034)
 const flare=glow(rocket,2.4,ember,0,0,.3)
 const exhaust=group(rocket,0,.43,0);exhaust.rotation.x=PI
 const emit=burst(exhaust)
 return cueTracks(overlay,['Ignition','Liftoff','Roar'],({t,p:delays,fx,play,feel},[burn,rise,sound])=>{
  const lift=clamp(rise/1.06)
  rocket.position.y=lift*lift*7
  rocket.rotation.z=fx.motion&&burn>=0?.012*sin(72*t):0
  flare.material.opacity=feel?windowed(burn,0,.72,.11,.31):0
  emit(burn,fx.motion?92:0,ember,.81,.34,.88,1.5)
  fx.shake=fx.motion?.11*pulse(rise,.29):0
  if(sound>=0)play('roar',delays[2]/1000,'boom',.88,0,.73)
 },3.14)
}
function vaultDoor(p,overlay){
 const g=stage(p,.34),hinge=group(g,-1.04,1.29,.51)
 box(g,2.57,2.55,1.02,black,0,1.29,0,.14)
 box(g,2.23,2.23,.076,gunmetal,0,1.29,.514)
 box(g,1.93,1.91,.071,coal,0,1.29,.562)
 for(let j=0;j<4;j++)for(let k=0;k<4-j;k++){
  box(g,.41,.18,.121,gold,(k-(3-j)/2)*.43,.6+j*.19,.636)
 }
 box(hinge,2.14,2.19,.197,gunmetal,1.054,0,.279,.061)
 box(hinge,1.94,1.98,.055,black,1.054,0,.38)
 for(const y of [-.71,.71])cyl(hinge,.128,.38,brass,0,y,.24)
 const wheel=group(hinge,1.054,0,.53)
 halo(wheel,.56);halo(wheel,.61)
 for(let j=0;j<3;j++)box(wheel,1.14,.059,.078,brass).rotation.z=j*PI/3
 cyl(front(wheel),.19,.23,gold)
 const beam=glow(g,2.73,gold,0,0,1.3,.71)
 return cueTracks(overlay,['Unlock','Door','Chime'],({p:delays,fx,feel,play},[unlock,open,sound])=>{
  wheel.rotation.z=PI*1.6*smooth(unlock/.54)
  hinge.rotation.y=-1.56*windowed(open,0,.96,.52,.51)
  beam.material.opacity=feel?.8*pulse(open-.31,.64):0
  if(fx.motion)hinge.rotation.y-=.21*rebound(open-.52)
  if(sound>=0)play('chime',delays[2]/1000,'coin',.84)
 },3.32)
}

function bridge(p){
 const g=stage(p,.32)
 const planks=Array.from({length:13},(_,i)=>{
  const x=(i-6)*.289
  const plank=box(g,.269,.122,1.44,i%2?0x704938:0x865637,x,.84,0,.021)
  for(const side of sides)ball(plank,.029,brass,0,.063,.55*side)
  return plank
 })
 const rails=[]
 for(const side of sides){
  for(const x of sides){
   const post=group(g,x*1.79,0,side*.69)
   box(post,.14,1.59,.144,black,0,.8)
   box(post,.175,.12,.175,gold,0,1.6)
  }
  for(let i=0;i<12;i++){
   const a=(i/12-.5)*PI,b=((i+1)/12-.5)*PI
   const y=1.47-.41*cos((a+b)/2)
   const rope=cyl(g,.026,.328,brass,(i-5.5)*.296,y,.69*side,8)
   rope.rotation.z=-PI/2+Math.atan2(.41*(cos(a)-cos(b)),.296)
   rails.push({rope,side})
  }
 }
 const rock=group(g)
 ball(rock,.411,mat(gunmetal,.47,.31))
 for(let j=0;j<3;j++)halo(rock,.41).rotation.y=PI*j/3
 return {duration:3.13,draw({t,p:[speed,flex,sway],fx,play}){
  const length=2.02-speed*.01,u=clamp(t/length),reset=smooth((t-2.43)/.63)
  rock.position.set(-1.53+3.06*(u-reset),1.31+.78*sin(reset*PI),0)
  rock.rotation.z=-7.46*(u-reset)
  const sag=fx.motion?.28*flex*.01*sin(PI*u):0
  rock.position.y-=sag
  planks.forEach((plank,i)=>{
   const at=length*i/12,age=t-at
   plank.position.y=.84-sag*exp(-4*(plank.position.x-rock.position.x)**2)-(fx.motion?.0013*flex*rebound(age):0)
   play(i,at,'wood',.34,(i-6)/9,1-.03*i)
  })
  for(const {rope,side} of rails){
   const age=t-(rope.position.x/3.56+.5)*length
   rope.position.z=side*(.69+(fx.motion?sway*.004*rebound(age,.57):0))
  }
 }}
}
function gust(p){
 const g=stage(p,.31)
 for(const side of sides){
  stand(g,1.52*side,0,.32)
  box(g,.141,2.74,.144,black,1.52*side,1.59)
  cyl(g,.12,.21,brass,1.52*side,2.86)
 }
 box(g,3.5,.16,.21,gunmetal,0,2.81)
 const sign=group(g,-.68,2.72,0)
 for(const x of sides)cyl(sign,.023,.49,brass,x*.38,-.24)
 box(sign,1.3,.93,.175,brass,0,-.91,0,.058)
 box(sign,1.23,.86,.188,cubePanel(),0,-.91)
 const cloth=mesh(g,new T.PlaneGeometry(1.16,1.96,20,26),mat(brass,.15,.69,{side:T.DoubleSide}),.72,1.74,0)
 const vertices=cloth.geometry.attributes.position,rest=vertices.array.slice()
 for(let i=0;i<3;i++)cyl(g,.065,.17,gold,.24+i*.48,2.73)
 const leaves=Array.from({length:21},(_,i)=>box(g,.135,.013,.059,i%2?gold:brass,0,0,0,.006))
 return {duration:3.17,draw({t,p:[speed,swing,ripple],fx,play}){
  const u=Math.max(0,t)*(.81+speed*.007),wind=windowed(u,.04,1.19,.41,.94)
  sign.rotation.z=fx.motion?-.0072*swing*(wind+.59*rebound(u-1.12,.43)):0
  sign.rotation.x=fx.motion?.32*wind:0
  for(let i=0;i<vertices.count;i++){
   const x=rest[i*3],y=rest[i*3+1],drop=.98-y
   const bend=fx.motion?wind*(.36+sin(9*u-4*drop+x)*.14)*ripple*.01:0
   vertices.setXYZ(i,x+drop*bend,y+drop*bend*bend,.58*drop*bend)
  }
  vertices.needsUpdate=true;cloth.geometry.computeVertexNormals()
  leaves.forEach((leaf,j)=>{
   const v=u-j*.041
   leaf.visible=v>0&&v<1.31
   leaf.position.set(-2.18+3.34*v,.82+.54*sin(j*8)+v*.84,.49+.39*cos(j))
   leaf.rotation.set(v*6,j+v*4,v*5)
  })
  play('wind',.06,'whoosh',.84,0,.56);play('sign',.44,'wood',.33)
 }}
}

const alt={
 Impact:[
  ['Land pod','Touch down on the landing gear and watch the suspension absorb the impact.',landing],
  ['Forge ingot','Drive a press into hot metal. Compare the compression, recoil and sparks.',press]
 ],
 Spring:[
  ['Rev engine','Snap a tachometer needle toward redline and tune its overshoot.',gauge],
  ['Trip target','Knock down a hinged target and watch it spring upright.',targetSpring]
 ],
 'Camera Impulse':[
  ['Fire cannon','Compare the kick of a single shot with the camera recovery.',cannon],
  ['Detonate','Fire three charges in quick succession. Watch the camera impulses overlap.',charges]
 ],
 Hit:[
  ['Shoot arrow','Hit the bullseye and watch the target rock on its pivot.',archery,[['Strike power',85],['Target recoil',60],['Splinters',42]]],
  ['Punch bag','Strike a hanging bag and compare the swing and leather dust.',boxing,[['Strike power',75],['Bag swing',75],['Dust',35]]]
 ],
 Material:[
  ['Step across','Compare footsteps and loose fragments on four different floors.',footsteps],
  ['Drill sample','Bore into the sample and compare the sound and chips under load.',drill]
 ],
 Destruction:[
  ['Shatter urn','Fracture a ceramic vessel into curved shards that scatter across the deck.',urn],
  ['Topple tower','Knock the base out of a timber tower and watch the upper courses fall.',tower]
 ],
 'Character Motion':[
  ['Dash','Lean into a sprint, accelerate and skid to a stop.',dash,[['Dash distance',80],['Anticipation',60],['Braking weight',80]]],
  ['Vault','Clear the barrier with a running jump and a staggered landing.',vault,[['Clearance',60],['Anticipation',60],['Landing weight',75]]]
 ],
 UI:[
  ['Heal','Use a medical kit and compare the delayed health fill and pulse.',heal,[['Heal amount',35,integer(75,5,5,'%')],['Fill time',58],['Highlight',85]]],
  ['Earn coins','Bank a reward and follow the animated wallet total.',coins,[['Reward',25,integer(100,5,5)],['Count time',60],['Highlight',85]]]
 ],
 Lighting:[
  ['Run beacon','Sweep a warning light across the surrounding pillars.',beaconLight],
  ['Light lantern','Watch the lantern cast a pool of warm light across the paving stones.',lantern]
 ],
 Particles:[
  ['Celebrate','Fire paired confetti cannons and compare the flutter and spread.',confetti],
  ['Stoke fire','Lift curling embers from a brazier with a rising current of air.',embers]
 ],
 'Spatial Audio':[
  ['Fly past','Track a drone by ear as its pitch changes on approach and departure.',flyby],
  ['Echo call','Send a signal between two towers and listen for the fading reflections.',echo]
 ],
 'Sequence Editor':[
  ['Launch','Time the ignition, launch and roar. Tap a track to mute it.',launch,timeFields(['Ignition','Liftoff','Roar'],[100,650,550])],
  ['Open vault','Line up the lock, door and chime. Tap a track to mute it.',vaultDoor,timeFields(['Unlock','Door','Chime'],[50,650,1200])]
 ],
 'Environment Reaction':[
  ['Roll across','Roll a heavy ball across a bridge and watch the planks flex in sequence.',bridge,[['Roll speed',55],['Plank flex',80],['Rail sway',65]]],
  ['Send gust','Blow through a street stall and compare the hanging sign and cloth.',gust,[['Wind speed',65],['Sign swing',70],['Fabric ripple',85]]]
 ],
 Crowds:[
  ['Start cheer','Send a cheer along the rows of a banked grandstand.',(p,o)=>crowd(p,o,1)],
  ['Clear path','Watch the crowd part and regroup around a passing convoy.',(p,o)=>crowd(p,o,2)]
 ]
}
// Reuse station controls where the adjustment has the same meaning. Settings
// are keyed by example in the lab so experiments never overwrite one another.
export const examples=stations.map(base=>{
 const choices=alt[base[0]]
 if(choices.length!==2||choices.some(option=>typeof option[2]!=='function'))throw Error('Incomplete examples for '+base[0])
 return [base,...choices.map(([action,desc,make,fields])=>[base[0],base[1],desc,action,fields||base[4],make])]
}).concat(advancedStations,actionStations)

