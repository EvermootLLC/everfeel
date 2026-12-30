// Each station owns only presentation objects. A play samples the same event
// and world positions in both modes. Motion, illumination and sound are additive.
import {T,black,steel,gold,clamp,rng,tau,group,mat,flat,mesh,cyl,box,ball,haze,glow,ring} from './rig.js'
import {brass,champagne,gunmetal} from './palette.js'
import {smooth,pulse,rebound,burst,shock,integer,stand,badge,robotRig} from './stations.js'
const {sin,cos,exp,PI,max,min}=Math
const ink=0x14161c,amber=0xff973c,cool=0xbed6fe
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i))
const stage=(p,angle=.39)=>{const g=group(p);g.rotation.y=angle;return g}
const disc=(p,r,h,c,x,y,z,n=32,base=r)=>{const o=cyl(p,r,h,c,x,y,z,n,base);o.rotation.x=PI/2;return o}
const hoop=(p,r,w,c,z=0)=>{
 const o=mesh(p,new T.TorusGeometry(r,w,7,56),c,0,0,z)
 return o
}
const shard=(p,size,color,x,y,z)=>mesh(p,new T.OctahedronGeometry(size),color,x,y,z)
const beam=(p,a,b,r,c)=>{
 const v=new T.Vector3(...a),w=new T.Vector3(...b),o=cyl(p,r,v.distanceTo(w),c,...v.clone().lerp(w,.5).toArray(),10)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize())
 return o
}
const windowed=(age,hold=.8,edge=.32)=>age<0?0:1-smooth((age-hold)/edge)
const sides=[-1,1]
const onColor=(o,f,color=gold,base=gunmetal)=>o.material.color.setHex(base).lerp(tint.setHex(color),clamp(f))
const tint=new T.Color()
function pad(p,r=1.46){
 cyl(p,r,.22,black,0,.13,0,56,r+.1)
 cyl(p,r,.08,brass,0,.26,0,56)
 cyl(p,r-.055,.09,ink,0,.33,0,56)
 ring(p,r-.17,.019,flat(gold),.38)
 haze(p,r*1.55,.016,0,.87,true)
}

// Drive different layers with independent response curves. Every example
// maintains the same approach time while input magnitude changes travel.
function intensity(p,overlay,k){
 const g=stage(p),body=group(g),status=badge(overlay)
 const hit=group(g,0,.41,0),emit=burst(hit,86),wave=shock(hit)
 const halo=haze(g,1.9,.39,gold,0)
 pad(g,1.49)
 const r=[.7,.82,.64][k]
 if(k===0){
  // A tethered load on toothed guide posts.
  for(const x of sides){
   cyl(g,.072,2.8,steel,x*1.07,1.76,0,14)
   for(let i=0;i<8;i++)box(g,.16,.046,.16,brass,x*1.07,.87+i*.25,0,0)
   box(body,.39,.36,.32,black,x*.92,0)
   cyl(body,.166,.55,gunmetal,x*1.07,0,0,16)
  }
  box(g,2.43,.22,.4,black,0,3.25)
  box(g,1.98,.05,.035,brass,0,3.25,.21)
  box(body,1.63,1.14,1.24,gunmetal,0,0,0,.11)
  for(const d of sides)box(body,1.58,.14,1.27,brass,0,.41*d)
  for(let i=-2;i<3;i++)box(body,.13,.4,.032,flat(gold),i*.25,0,.629,.01).rotation.z=-.46
 }else if(k===1){
  ball(body,r,mat(0x404653,.63,.28))
  for(let j=0;j<3;j++)hoop(body,r,.046,brass).rotation.y=j*PI/3
  disc(body,.28,.065,flat(gold),0,0,r)
  disc(body,.18,.068,black,0,0,r+.03)
  for(const x of sides)box(g,.36,.25,.82,steel,x*1.14,.48,0,.07)
 }else{
  const drill=group(body)
  cyl(drill,.52,.6,steel,0,-.32,0,8,.06)
  cyl(drill,.61,.5,gunmetal,0,.18,0,12)
  cyl(drill,.64,.13,brass,0,-.03,0,24)
  cyl(drill,.41,.56,ink,0,.67,0,12)
  cyl(drill,.24,.81,steel,0,1.1,0,12)
  for(let j=0;j<8;j++)box(stage(drill,j*tau/8),.13,.35,.064,flat(gold),0,.21,.605)
 }
 const lamps=many(9,i=>{
  const b=stage(g,(i-4)*.24)
  return box(b,.26,.09,.045,flat(ink),0,.134,1.55,.01)
 })
 const bottom=[.57,.82,.62][k]+.39
 return {duration:2.38,draw({t,p:[strength,threshold,curve],fx,feel,play}){
  const force=strength/100,contact=.55,age=t-contact
  const power=force**([1,2,.5][curve]),gate=strength>=threshold
  const travel=.54+force*(k===2?.72:1.19)
  const lift=1-clamp(t/contact)**2+smooth((age-1)/.67)
  const recoil=fx.motion?max(0,rebound(age, k===1?.48:.85))*power:0
  body.position.y=bottom+travel*lift+recoil*(k===1?1.08:.27)
  if(k===2)body.rotation.y=smooth(t/1.45)*tau
  if(k===1)body.rotation.z=fx.motion?-.28*power*sin(clamp(age/.62)*PI):0
  const response=feel?windowed(age,.7)*power:0
  halo.material.opacity=response*.66
  lamps.forEach((o,i)=>onColor(o,response>i/9?1:0,i<6?gold:amber,ink))
  emit(age,fx.motion&&gate?Math.round(86*power):0,k===2?amber:champagne,1.14,1,.82)
  wave(age,fx.motion?power:0)
  fx.shake=fx.motion&&gate?.073*power*pulse(age,.14):0
  status(Math.round(power*100)+'% response  ·  '+(!feel?'Bypassed':gate?'Burst armed':'Below threshold'))
  play('contact',contact,k===2?'clank':'thud',.17+.77*power,0,1.3-.53*power)
  if(gate)play('extra',contact+.035,k===2?'boom':'clank',.42*power)
 }}
}

function chain(p,overlay,k){
 const g=stage(p,k===0?.26:.57),status=badge(overlay),n=k===0?8:k===1?11:9
 if(k===0)box(g,5.12,.16,1.57,gunmetal,0,-.052,0,.04)
 const nodes=many(n,i=>{
  const a=k===1?i*tau/n:(i-1)*tau/(n-1),r=k===1?1.73:i?1.58:0
  const b=group(g,k===0?(i-4)*.505:r*sin(a),k===0?.03:0,k===0?.27*cos(i*.65):r*cos(a))
  const h=group(b),f=k===2?mat(brass,.34,.29):flat(brass)
  let light
  if(k===0){
   box(h,.204,1.66,.69,black,0,.84,0,.055)
   box(h,.218,.27,.71,f,0,1.31)
   box(h,.218,.07,.71,steel,0,.27)
   light=glow(h,1.1,gold,0,0,1.31,.36)
   haze(b,.58,.018,0,.85,true)
  }else if(k===1){
   const y=.59+i*.145
   cyl(b,.262,y,gunmetal,0,y/2,0,8,.32)
   cyl(b,.27,.1,ink,0,y,0,8)
   cyl(h,.16,1.18,f,0,y-.16,0,8)
   cyl(h,.203,.078,brass,0,y+.45,0,8)
   light=glow(h,1.26,gold,0,0,y+.23,0)
  }else{
   cyl(b,.42,.26,black,0,.14,0,7,.49)
   cyl(b,.38,.055,brass,0,.29,0,7)
   const gem=shard(h,i?.42:.68,f,0,i?1.03:1.44,0)
   gem.scale.y=1.52
   light=glow(h,i?1.38:2.15,gold,0,0,gem.position.y,-.11)
  }
  return {b,h,f,light}
 })
 if(k===1)ring(g,1.8,.12,brass,.04)
 if(k===2)for(let i=1;i<n;i++)beam(g,[0,.07,0],nodes[i].b.position.toArray(),.035,brass)
 const wave=shock(g)
 return {duration:3.32,draw({t,p:[delay,decay,limit],fx,feel,play}){
  let count=0
  nodes.forEach(({b,h,f,light},i)=>{
   const hop=k===2&&i?1+(i%2):i
   const at=.18+hop*delay*.001,age=t-at,energy=(1-decay*.01)**hop
   const pass=energy>=limit*.01
   const state=pass?windowed(age,2.53-at,.48):0
   if(state>0)count++
   const m=feel?state*energy:0
   const bounce=fx.motion&&pass?rebound(age,.65)*energy:0
   if(k===0)h.rotation.z=-state*smooth(age/.19)*(i===n-1?1.55:1.19)-bounce*.18
   if(k===1)h.position.y=state*.34+.32*bounce
   if(k===2){h.position.y=state*.4+.38*bounce;h.rotation.y=fx.motion?m*smooth(age/.7)*PI:0}
   f.color.setHex(pass?brass:gunmetal).lerp(tint.setHex(k===2?gold:champagne),m)
   light.material.opacity=m*(k===2?.45:.72)
   if(pass&&(k!==2||i<=2))play(i,at,k===0?'wood':k===1?'tick':'charge',energy*.6,b.position.x*.28,.82+i*.032)
  })
  wave(t-.18,k===2&&fx.motion?1:0)
  status(count+' / '+n+' triggered')
 }}
}

// Superpose closed-form velocity impulses, preserving displacement through
// the second impulse. Return exact rest after the demonstrator's release.
function procedural(p,overlay,k){
 const g=stage(p,.35),status=badge(overlay),car=group(g)
 let hinges=[]
 if(k===0){
  // A spring-loaded inspection lamp.
  pad(car,.92)
  const lower=group(car,0,.56)
  for(const z of [-.19,.19])beam(lower,[0,0,z],[-.74,1.28,z],.077,brass)
  disc(lower,.24,.58,gunmetal,0,0,0)
  const upper=group(lower,-.74,1.28)
  disc(upper,.22,.58,black,0,0,0)
  disc(upper,.132,.6,brass,0,0,0)
  beam(upper,[0,0,0],[1.47,.52,0],.136,steel)
  const shade=group(upper,1.47,.52)
  cyl(shade,.29,.72,black,0,-.25,0,24,.65)
  cyl(shade,.65,.08,brass,0,-.64)
  cyl(shade,.57,.06,flat(champagne),0,-.69)
  glow(shade,1.46,gold,.48,0,-.74,0)
  shade.rotation.x=-.47
  hinges=[lower,upper,shade]
 }else if(k===1){
  // A low rover stops. Its segmented antenna keeps travelling.
  box(car,2.05,.63,1.22,black,0,.77,0,.14)
  box(car,1.35,.4,1,gunmetal,-.19,1.24,0,.11)
  box(car,.11,.27,.8,flat(gold),.525,1.25)
  for(const x of sides)for(const z of sides){
   disc(car,.49,.34,ink,.66*x,.49,.61*z)
   disc(car,.31,.35,gunmetal,.66*x,.49,.64*z)
   disc(car,.132,.37,brass,.66*x,.49,.66*z)
  }
  let last=group(car,-.47,1.39)
  for(let i=0;i<5;i++){
   const tip=group(last)
   cyl(tip,.043,.34,steel,0,.17,0,10)
   ball(tip,.061,brass)
   hinges.push(tip);last=group(tip,0,.34)
  }
  ball(last,.163,flat(gold));glow(last,.78,gold,.42,0,0,0)
 }else{
  // The lantern's two moving links lag behind the carriage.
  for(const x of sides){
   box(g,.27,3.1,.44,black,x*1.89,1.55)
   box(g,.38,.12,.54,brass,x*1.89,2.9)
  }
  box(g,4.25,.21,.34,steel,0,3.17)
  box(car,.65,.43,.55,black,0,3.08)
  disc(car,.139,.64,brass,0,3.08,0)
  const pivot=group(car,0,2.89)
  cyl(pivot,.045,.81,steel,0,-.405,0,12)
  const lantern=group(pivot,0,-.81)
  for(const y of [-.15,-1.37])cyl(lantern,.55,.18,black,0,y,0,8,.6)
  cyl(lantern,.4,1.12,flat(gold),0,-.76,0,8)
  for(let j=0;j<6;j++)cyl(stage(lantern,j*tau/6),.043,1.2,brass,0,-.76,.51,10)
  glow(lantern,2.6,amber,.38,0,-.74,.48)
  hinges=[pivot,lantern]
 }
 return {duration:3.28,draw({t,p:[force,frequency,damping],fx,play}){
  const load=force*.01,w=tau*frequency,loss=.75+damping*.048
  const hit=(u)=>u<0?0:sin(u*w)*exp(-loss*u)*10/w
  const x=(smooth(t/.38)-smooth((t-1.02)/.36))
  car.position.x=(x-.5)*load*(k===0?.92:2.34)
  hinges.forEach((node,i)=>{
   const lag=i*(k===1?.04:.075)
   const spring=(hit(t-.33-lag)-hit(t-1.34-lag))*load*windowed(t,2.7,.51)
   const strength=k===1?.32:k===2?-.67:i===0?.32:i===1?-.61:.42
   node.rotation.z=(fx.motion?clamp(spring,-1,1)*strength:0)+(k===0&&i===2?-.24:0)
  })
  status(frequency.toFixed(1)+' Hz  ·  '+damping+'% damping')
  play('brake',.33,k===1?'thud':'clank',.23+.34*load,.2,.83)
  play('return',1.34,'tick',.46,-.25,.84)
 }}
}

// A silent analyser tap on the lab bus reads the same transients users hear.
// The trigger envelope supplies a quiet visual reference when the bus is muted.
function reactive(p,overlay,k){
 const g=stage(p,.49),status=badge(overlay),meters=[]
 let tap,bus,bins,cone
 if(k===0){
  box(g,2.39,2.99,1.23,black,0,1.53,0,.17)
  box(g,2.17,2.76,.08,ink,0,1.55,.62,.05)
  for(const x of sides){
   disc(g,.3,.1,gunmetal,x*.67,2.57,.68)
   disc(g,.21,.13,black,x*.67,2.57,.69)
   disc(g,.09,.14,brass,x*.67,2.57,.71)
  }
  cone=group(g,0,1.26,.68)
  disc(cone,.915,.146,gunmetal,0,0,0,56)
  disc(cone,.78,.166,ink,0,0,.08,56)
  hoop(cone,.87,.027,brass,.096)
  ball(cone,.39,mat(brass,.55,.24),0,0,.1)
  for(let i=0;i<16;i++)meters.push(box(g,.187,.073,.062,flat(brass),0,2.55,.699,.01))
 }else if(k===1){
  box(g,4.36,.37,1.14,black,0,.21,0,.086)
  box(g,4.1,.054,.07,flat(gold),0,.22,.575)
  for(let i=0;i<15;i++){
   const x=(i-7)*.262
   box(g,.19,2.12,.28,gunmetal,x,1.47,-.22,.018)
   meters.push(box(g,.183,1,.29,flat(brass),x,.91,.05,.015))
  }
 }else{
  pad(g,1.17)
  cyl(g,.26,1.48,steel,0,1)
  cone=group(g,0,1.93,.06)
  disc(cone,.967,.31,black,0,0,0,56)
  hoop(cone,.848,.035,brass,.169)
  shard(cone,.68,mat(brass,.43,.28),0,0,.21)
  for(let i=0;i<26;i++){
   const node=group(cone);node.rotation.z=i*tau/26
   meters.push(box(node,.15,1,.245,flat(gold),0,0,0,.035))
  }
 }
 const colors=[0xffb339,0xffce68,0xffe8bf]
 function detach(){if(tap){bus.disconnect(tap);tap.disconnect();tap=bus=bins=null}}
 return {duration:3.48,dispose:detach,draw({t,p:[tempo,gain,hold],audio,fx,feel,play}){
  if(audio.bus&&audio.bus!==bus){
   detach();bus=audio.bus;tap=audio.ctx.createAnalyser()
   tap.fftSize=1024;tap.smoothingTimeConstant=.38;bus.connect(tap)
   bins=new Uint8Array(tap.frequencyBinCount)
  }
  if(tap)tap.getByteFrequencyData(bins)
  const gap=30/tempo
  let peak=0,beat=0
  for(let i=0;i<10;i++){
   const at=.13+gap*i
   if(at>2.98)break
   play(i,at,['thud','tick','wood','tick'][i%4],i%2?.31:.63,0,k===2?.81:1)
   const latest=pulse(t-at,.055+.0028*hold)*(i%2?.68:1)
   if(latest>peak){peak=latest;beat=i}
  }
  let amp=0
  meters.forEach((o,i)=>{
   const bin=Math.round(2**(7*i/(meters.length-1)))
   const level=t>=0&&audio.muted===false&&bins?max(bins[bin-1],bins[bin],bins[bin+1])/255:0
   const env=peak*(.64+.36*cos(i*.73-beat*1.22))
   const power=feel&&t>=0?(fx.motion?clamp((env*.74+level*.82)*gain*.017):.57):0
   amp=max(amp,power)
   onColor(o,power*1.8,colors[i%3],0x514936)
   if(k===0){
    const a=(i-7.5)*.215
    o.rotation.z=a;o.position.set(-sin(a)*1.018,1.26+cos(a)*1.018,.71)
   }else{
    o.scale.y=(k===1?.18:.26)+power*(k===1?2.31:.77)
    o.position.y=(k===1?.411:1.035)+o.scale.y/2
   }
  })
  if(k===0)cone.position.z=.68+.29*amp
  if(k===2)cone.rotation.z=fx.motion?clamp(t/3.48)*tau:0
  status(tempo+' BPM  ·  '+(audio.muted?'Pulse':tap?'Live audio':'Ready'))
 }}
}

function interfaceMeter(p,overlay,k){
 const g=stage(p,.6),status=badge(overlay),blocks=[]
 const dial=group(g,0,1.68,.04);dial.rotation.x=-.145
 stand(g,0,0,.84)
 cyl(g,.16,1.15,steel,0,.68)
 if(k===0){
  box(dial,4.48,1.46,.41,black,0,0,0,.19)
  box(dial,4.21,.56,.1,ink,0,-.17,.22)
  for(const a of [0,PI/2])box(dial,.36,.131,.072,flat(gold),-1.83,.376,.22).rotation.z=a
  for(let i=0;i<5;i++)box(dial,.21,.058,.066,steel,.76+i*.27,.376,.22)
 }else if(k===1){
  disc(dial,1.494,.36,black,0,0,0,56)
  hoop(dial,1.403,.03,brass,.17)
  const bolt=group(dial,0,0,.22)
  for(const d of sides)box(bolt,.16,.67,.08,flat(gold),.074*d,.26*d,0).rotation.z=-.52
  box(bolt,.55,.12,.095,flat(gold))
 }else{
  box(dial,3.76,1.98,.39,black,0,.04,0,.2)
  for(let i=0;i<3;i++)box(dial,.56,.12,.06,flat(gold),0,.48-i*.16,.23).rotation.z=.55
  for(const x of sides)box(dial,.18,.8,.072,brass,x*1.54,.35,.22)
 }
 const n=[28,40,6][k]
 for(let i=0;i<n;i++){
  if(k===1){
   const pivot=group(dial);pivot.rotation.z=-tau*i/n
   blocks.push(box(pivot,.133,.322,.083,flat(gunmetal),0,1.057,.209,.017))
  }else{
   const w=k===0?.144:.524
   blocks.push(box(dial,w-.024,k===0?.38:.46,.083,flat(gunmetal),(i-(n-1)/2)*w,k===0?-.17:-.49,.236,.014))
  }
 }
 const halo=glow(g,4.8,gold,0,0,1.68,.45)
 return {duration:2.97,draw({t,p:[delta,delay,threshold],feel,fx,play}){
  const age=t-.36,old=k===1?0:1,final=k===1?delta*.01:1-delta*.01
  const state=age<0?0:1-smooth((age-1.93)/.54)
  const value=old+(final-old)*state
  const tail=fx.motion?old+(value-old)*smooth((age-delay*.001)/.7):value
  const alert=state>0&&(k===1?value>=threshold*.01:value<=threshold*.01)
  blocks.forEach((o,i)=>{
   const q=(i+.5)/n
   const live=q<=(k===1?tail:value),ghost=q>min(tail,value)&&q<=max(tail,value)
   o.material.color.setHex(ghost?champagne:live?(alert&&feel?amber:gold):ink)
   o.scale.y=1+(fx.motion&&ghost?.2:0)
  })
  dial.scale.setScalar(1+(fx.motion?.09*rebound(age,.71):0))
  halo.material.opacity=feel&&alert?(fx.motion?.4*pulse(age,.44):.12):0
  status((k===2?Math.round(value*n)+' / '+n:Math.round(value*100)+'%')+(feel&&alert?['  ·  Low health','  ·  Ready','  ·  Shield low'][k]:''))
  play('change',.36,k===1?'charge':'thud',.49)
  if(alert)play('alarm',.46+delay*.001,'ping',.38,0,k===1?1.12:.66)
 }}
}

// Dodge, guard and direct hit share a contact frame. The result is already
// known before any optional accent is applied.
function combat(p,overlay,k){
 const g=stage(p,.44),status=badge(overlay)
 const {robot,pelvis,head,limbs}=robotRig(g)
 robot.rotation.y=-.61;robot.position.x=.75
 const under=haze(g,1.2,.023,0,.8,true)
 const guard=group(g,.02,1.57,.18)
 if(k===1){
  guard.rotation.y=-1.09
  disc(guard,.93,.21,black,0,0,0,10)
  disc(guard,.9,.1,brass,0,0,.135,10)
  disc(guard,.778,.1,gunmetal,0,0,.179,10)
  disc(guard,.39,.145,black,0,0,.272,10)
  disc(guard,.175,.156,flat(gold),0,0,.285,10)
  for(let i=0;i<8;i++)disc(guard,.055,.14,brass,.65*cos(i*PI/4),.65*sin(i*PI/4),.23,8)
 }
 const weapon=group(g,0,1.56,.08)
 if(k===0){
  cyl(weapon,.067,1.73,brass,-.85,0,0,8).rotation.z=-PI/2
  cyl(weapon,.017,.44,steel,0,0,0,6,.18).rotation.z=-PI/2
  for(const x of [-1.5,-1.66])cyl(weapon,.154,.145,amber,x,0,0,6,.085).rotation.z=PI/2
 }else if(k===1){
  box(weapon,1.36,.135,.143,brass,-.82)
  box(weapon,.58,.89,.56,gunmetal,0,0,0,.083)
  for(const y of sides)box(weapon,.62,.137,.59,brass,0,y*.31)
 }else{
  box(weapon,.81,.2,.21,black,-1.97)
  box(weapon,.127,.75,.257,brass,-1.5)
  box(weapon,1.42,.243,.1,steel,-.75,0,0,.014)
  box(weapon,1.41,.042,.113,brass,-.75)
  cyl(weapon,.001,.34,steel,.1,0,0,4,.148).rotation.z=-PI/2
 }
 const contact=group(g,k===1?-.29:.36,1.49,.24)
 const matte=glow(contact,2.41,k===1?champagne:amber,0,0,0,.31)
 const sparks=burst(contact,72)
 const trail=many(3,i=>box(weapon,.54,.023,.019,flat(champagne),-1.92-i*.26,(i-1)*.205))
 return {duration:2.35,draw({t,p:[strength,recovery,scatter],fx,feel,play}){
  const u=t-.56,slash=smooth((t-.11)/.45),travel=slash-smooth((u-.09)/.72)
  const state=windowed(u,.55,.46),power=strength/100
  const dodge=k===0?sin(clamp((t-.2)/.96)*PI):0
  const kick=fx.motion?power*(k===0?dodge:rebound(u,1.4-.008*recovery)):0
  robot.position.z=-dodge*1.36
  robot.position.x=.75+(k===2?.22*kick:0)
  pelvis.position.y=1.065-dodge*.11
  pelvis.rotation.z=k===0?-.35*kick:k===1?-.145*kick:-kick*.57
  head.rotation.y=-.44+(k===2?.42*kick:0)
  for(const {arm,i,thigh,shin} of limbs){
   arm.rotation.x=k===1?-1.03:k===0?.41*kick:.14*kick
   arm.rotation.z=i*(.12+dodge*.24)
   thigh.rotation.x=-.22*dodge;shin.rotation.x=.43*dodge
  }
  under.position.set(robot.position.x,.024,robot.position.z)
  guard.position.x=.02+kick*.24
  const x=k===0?-2.01+smooth((t-.12)/1.06)*6.5:-1.76+travel*(k===1?1.19:1.95)
  weapon.position.x=x;weapon.rotation.z=k===0?0:(travel-1)*.32
  weapon.visible=k!==0||t<.99||t>1.96
  if(k===0&&t>1.96)weapon.position.x=-2.01
  trail.forEach(o=>o.visible=fx.motion&&t>.22&&t<.68)
  if(k===0){
   matte.material.opacity=0
   sparks(-1,0,gold)
   play('evade',.39,'whoosh',.32+power*.6,0,1.15)
   // Wake follows the missed projectile instead of marking a false contact.
   trail.forEach((o,i)=>{o.position.x=-1.02-i*.47;o.scale.x=1+scatter*.021;o.position.y=(i-1)*(.12+recovery*.002)})
  }else{
   matte.material.opacity=feel?(fx.motion?power*pulse(u,.23):state*.18):0
   sparks(u,fx.motion?Math.round(scatter*.72):0,k===1?champagne:amber,.95,.74,.73)
   play('hit',.56,k===1?'clank':'thud',.38+.52*power)
  }
  status(state?['Evaded  ·  0 damage','Guarded  ·  '+Math.round(power*28)+' damage','Hit  ·  '+Math.round(power*100)+' damage'][k]:'Ready')
 }}
}

function priority(p,overlay,k){
 const g=stage(p,.46),status=badge(overlay)
 const tower=group(g,0,1.5,0)
 stand(g,0,0,.75)
 cyl(g,.208,1,steel,0,.76)
 const beacon=k===0?mat(gold,.31,.34):flat(gold)
 if(k===0){
  shard(tower,.85,beacon,0,.24,0).scale.y=1.31
  hoop(tower,1.27,.045,brass,.01)
 }else if(k===1){
  disc(tower,.94,.42,black,0,.23,0,8)
  disc(tower,.83,.44,brass,0,.23,0,8)
  disc(tower,.75,.46,ink,0,.23,0,8)
  box(tower,.196,.76,.15,beacon,0,.46,.26)
  box(tower,.196,.18,.15,beacon,0,-.18,.26)
 }else{
  cyl(tower,.18,1.78,gunmetal,0,.44)
  for(const y of [0,.43,.86])cyl(tower,.52,.24,beacon,0,y)
  cyl(tower,.07,.44,brass,0,1.52)
  ball(tower,.12,flat(gold),0,1.76)
 }
 const center=glow(tower,3.08,k===1?amber:gold,0,0,.35,.4),wave=shock(g)
 const nodes=many(15,i=>{
  const angle=(i+1)*2.4,r=1.5+(i%3)*.23
  const node=group(g,r*cos(angle),0,r*sin(angle))
  const lamp=flat(brass)
  if(k===0){
   disc(node,.176,.069,lamp,0,.34,0,12)
   disc(node,.115,.074,black,0,.34,0,12)
  }else if(k===1){
   box(node,.17,.74,.17,gunmetal,0,.37)
   box(node,.194,.226,.194,lamp,0,.74)
  }else{
   cyl(node,.14,.47,gunmetal,0,.25,0,6)
   ball(node,.145,lamp,0,.53)
  }
  const halo=glow(node,1.05,gold,0,0,k===0?.34:.57,.09)
  return {node,lamp,halo}
 })
 return {duration:2.73,draw({t,p:[load,slots,rank],feel,fx,play}){
  const age=t-.43,gate=windowed(age,1.12,.6)
  // Stable queue order breaks equal ranks. The main event arrives last.
  const contenders=many(load,i=>({i,weight:10+(i*37)%81}))
  contenders.push({i:-1,weight:rank})
  const keep=new Set(contenders.sort((a,b)=>b.weight-a.weight).slice(0,slots).map(c=>c.i))
  const promoted=keep.has(-1),on=feel&&promoted
  nodes.forEach(({node,lamp,halo},i)=>{
   node.visible=i<load
   const m=feel&&keep.has(i)&&i<load?gate:0
   lamp.color.setHex(m?champagne:gunmetal)
   halo.material.opacity=m*.61
   node.position.y=fx.motion?m*(.55+.38*sin(i+t*4)):0
   if(m)play('soft'+i,.46+i*.056,'tick',.15,node.position.x*.37,.8+i*.028)
  })
  beacon.color.setHex(on&&gate?k===0?gold:champagne:k===1?amber:brass)
  tower.scale.setScalar(1+(fx.motion&&on?.27*gate+.13*rebound(age,.85):0))
  center.material.opacity=on?gate*(k===0?.24:.32):0
  wave(age,on&&fx.motion?.86:0)
  if(on)play('primary',.43,['coin','charge','ping'][k],.76)
  status(!feel?'Bypassed':(promoted?'Primary kept':'Primary cut')+'  ·  '+keep.size+' / '+(load+1))
 }}
}

function world(p,overlay,k){
 const g=stage(p,k===2?.59:.24),status=badge(overlay),random=rng(222)
 const near=[]
 let wagon,drops
 if(k===0){
  // A train crossing a low trestle. Loose signs hang on separate pivots.
  box(g,5.8,.18,1.47,black,0,.13,0,.046)
  for(const z of sides)box(g,5.8,.092,.11,steel,0,.26,.43*z)
  for(const x of sides)box(g,.19,.42,1.45,gunmetal,x*2.35,-.052,0)
  wagon=group(g,-1.94)
  box(wagon,1.91,.27,1.1,black,0,.82)
  box(wagon,.72,.91,.94,gunmetal,-.49,1.37,0,.09)
  box(wagon,.88,.12,1.09,black,-.49,1.88)
  box(wagon,.44,.28,.98,flat(gold),-.48,1.53)
  cyl(wagon,.42,1,black,.42,1.22,0,16).rotation.z=PI/2
  cyl(wagon,.17,.63,brass,.66,1.74,0,12,.12)
  cyl(wagon,.212,.08,ink,.66,2.06,0,12)
  for(const x of [-.63,0,.63])for(const z of sides){
   disc(wagon,.34,.12,gunmetal,x,.644,z*.46)
   disc(wagon,.156,.15,brass,x,.644,z*.48)
  }
  for(const x of [-1.55,0,1.55]){
   cyl(g,.059,2.75,brass,x,1.4,-1.22,12)
   box(g,1.11,.095,.18,black,x,2.79,-1.22)
   const sign=group(g,x,2.74,-1.19)
   for(const a of sides)cyl(sign,.024,.42,steel,.29*a,-.21,0,8)
   box(sign,.95,.57,.1,black,0,-.69)
   box(sign,.73,.12,.13,flat(gold),0,-.69)
   near.push(sign)
  }
 }else if(k===1){
  for(let i=0;i<3;i++){
   const x=(i-1)*1.53,z=i===1?-1.08:.51,h=i===1?2.28:1.53
   cyl(g,.184,h,steel,x,h/2,z,9,.45)
   cyl(g,.39,.24,brass,x,.2,z,9)
   const mill=group(g,x,h,z+.23)
   disc(mill,.262,.31,black,0,0,0)
   disc(mill,.117,.39,brass,0,0,.04)
   for(let j=0;j<4;j++){
    const vane=group(mill);vane.rotation.z=j*PI/2
    box(vane,.096,.92,.075,brass,0,.59)
    box(vane,.277,.72,.079,j%2?gunmetal:gold,.11,.74)
    box(vane,.092,.72,.086,black,.21,.74)
   }
   mill.rotation.z=.23+i*.45
   near.push(mill)
  }
  wagon=group(g)
  for(let i=0;i<7;i++)box(wagon,.54+random()*.81,.018,.018,flat(champagne),random()-.5,.5+random()*2,random()*1.23+.48)
 }else{
  cyl(g,1.94,.16,gunmetal,0,.1,0,48)
  cyl(g,1.83,.06,mat(0x334458,.33,.35),0,.18,0,48)
  ring(g,1.88,.033,brass,.221)
  drops=many(12,i=>{
   const angle=i*2.4,r=.46+random()*.85
   const b=group(g,cos(angle)*r,.224,sin(angle)*r)
   const splash=ring(b,1,.124,flat(champagne,{transparent:true,depthWrite:false}),.013+i*.001)
   const drop=ball(b,.065,flat(cool))
   drop.scale.y=2.6
   return {drop,splash}
  })
  for(const x of sides)for(let j=0;j<7;j++){
   const blade=group(g,x*(1.57+random()*.23),.13,random()-.54)
   const height=.94+random()*.98
   cyl(blade,.023,height,brass,0,height/2,0,8)
   cyl(blade,.075,.37,gold,0,height,0,8)
   near.push(blade)
  }
 }
 return {duration:3.64,scale:1.05,draw({t,p:[speed,weight,decay],fx,feel,play}){
  const travel=2.48-speed*.013
  let affected=0
  if(wagon){
   const u=smooth(t/travel)
   wagon.position.x=(u-.5)*(k===0?3.8:4.75)
   if(k===1)wagon.visible=t>=0&&t<travel
   for(let i=0;i<3;i++){
    const age=t-travel*(.14+.34*i)
    const response=fx.motion&&age>=0?weight*.01*exp(-age*(.72+decay*.019)):0
    if(response>.02)affected++
    if(k===0)near[i].rotation.z=sin(age*9)*response*.86
    else{
     const spin=fx.motion?(1-exp(-max(0,age)*(.54+decay*.018)))*weight*.085:0
     near[i].rotation.z=.23+i*.45+spin
    }
    play('area'+i,travel*(.14+.34*i),k===0?'clank':'whoosh',weight*.004,(i-1)*.56,k===0?.65:.87)
   }
  }else{
   let wave=0
   drops.forEach(({drop,splash},i)=>{
    const at=.41+i*travel*.084,age=t-at
    drop.visible=t<0?i%3===0:age>=-.49&&age<0
    drop.position.y=t<0?1.4+i*.14:2.78*(1-clamp((age+.49)/.49)**2)
    const life=.65+decay*.006
    splash.visible=fx.motion&&age>=0&&age<life
    if(splash.visible){
     affected++;wave+=pulse(age,.18)
     splash.material.opacity=(1-age/life)*.98
     splash.scale.setScalar(.052+Math.sqrt(age/life)*weight*.0061)
    }
    if(i%3===0)play(i,at,'tick',.35,drop.parent.position.x*.41,1.2)
   })
   near.forEach((stem,i)=>stem.rotation.z=.1*cos(i)+.21*wave*cos(i+8*t)*weight*.01)
  }
  status(!feel?'Bypassed':(affected+' '+(affected===1?['sign swinging','rotor driven','ripple']:['signs swinging','rotors driven','ripples'])[k]))
 }}
}

const limits=(label,start,min,max,step=1,unit='')=>[label,start,integer(max,min,step,unit)]
const impactControls=[['Input force',78],['Burst threshold',60],['Response',0,['Linear','Squared','Square root']]]
const chainControls=[limits('Relay interval',145,65,220,5,' ms'),['Loss per hop',9],['Cutoff',28]]
const motionControls=[['Impulse',82],limits('Frequency',1.9,1,5,.1,' Hz'),['Damping',47]]
const audioControls=[limits('Tempo',104,60,160,1,' BPM'),['Sensitivity',81],['Persistence',58]]
const priorityControls=[limits('Other events',11,3,15),limits('Available slots',4,1,12),limits('Primary rank',96,0,100)]
const worldControls=[['Travel speed',74],['Response',79],['Damping',44]]
function groupOf(name,icon,make,controls,items){
 return items.map(([label,desc,override],k)=>[name,icon,desc,label,override||controls,(p,o)=>make(p,o,k)])
}
export const advancedStations=[
 groupOf('Dynamic Intensity','sliders',intensity,impactControls,[
  ['Drop load','Change the input force. Sparks begin only above the burst threshold.'],
  ['Bounce ball','Choose a response curve and compare how high the ball returns.'],
  ['Drive punch','Watch a drill head transfer energy into the deck and eject hot flecks.']
 ]),
 groupOf('Chain Reactions','arrow',chain,chainControls,[
  ['Tip tiles','Each falling tile passes less energy to its neighbor. Raise the cutoff to interrupt the row.'],
  ['Relay signal','Follow a signal as it climbs the spiral of relay towers.'],
  ['Wake crystals','Send a pulse outward from the central crystal in two waves.']
 ]),
 groupOf('Procedural Motion','spring',procedural,motionControls,[
  ['Slide lamp','A desk lamp catches up with its base after two opposing impulses.'],
  ['Brake rover','Watch the rover’s flexible aerial bend from the base to the tip.'],
  ['Swing lamp','Move a suspended lantern. The two hinges settle at different times.']
 ]),
 groupOf('Audio Reactivity','wave',reactive,audioControls,[
  ['Drive woofer','Bass hits drive the cone. Mute audio to compare the trigger pulse alone.'],
  ['Read spectrum','Compare low and high frequencies across fifteen illuminated columns.'],
  ['Pulse dial','Follow the rhythm around the dial and tune the persistence of its rays.']
 ]),
 groupOf('Adaptive Interface','grid',interfaceMeter,null,[
  ['Take damage','The trailing fill preserves the previous health level. Watch for the low health cue.',[['Damage',78],limits('Hold',290,0,900,10,' ms'),['Warning below',30]]],
  ['Charge cell','Fill the power dial and listen for a readiness cue when it crosses the threshold.',[['Charge',89],limits('Hold',140,0,900,10,' ms'),['Ready above',80]]],
  ['Drain shield','Spend shield segments and see the reserve warning appear once.',[['Drain',70],limits('Hold',350,0,900,10,' ms'),['Warning below',40]]]
 ]),
 groupOf('Combat Readability','swords',combat,null,[
  ['Evade','A missed projectile leaves a wake without triggering a hit.',[['Lean',75],['Wake width',68],['Trail length',77]]],
  ['Guard','Compare a guarded blow with a direct hit. The shield absorbs most of the force.',[['Power',82],['Recovery',47],['Sparks',74]]],
  ['Strike','A direct hit transfers force to the torso and marks the contact point.',[['Power',82],['Recovery',47],['Sparks',74]]]
 ]),
 groupOf('Feedback Priority','layers',priority,priorityControls,[
  ['Collect cache','The main reward competes with smaller pickups. Lower its rank to hear it drop out.'],
  ['Raise alarm','Keep an urgent warning visible while nearby sensors compete for attention.'],
  ['Route signal','Limit the number of receivers and see which radio signals survive.']
 ]),
 groupOf('Living World','sun',world,worldControls,[
  ['Run train','Suspended signs swing as the engine rolls past each support.'],
  ['Send wind','A gust reaches three windmills in turn. Adjust how quickly the rotors settle.'],
  ['Start rain','Falling droplets disturb the water and move the reeds at its edges.',[['Rain speed',74],['Spread',79],['Ripple life',44]]]
 ])
]
