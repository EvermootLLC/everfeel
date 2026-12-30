import {T,black,steel,white,gold,engraving,cubePanel,clamp,rng,tau,place,group,mat,flat,mesh,cyl,box,ball,haze,glow,ring,cube,paint} from './rig.js'
import {brass,champagne,gunmetal} from './palette.js'
const {sin,cos,exp,pow,PI,sqrt}=Math
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const pulse=(x,length)=>x<0?0:exp(-x/length)
const rebound=(x,k=1)=>x<0?0:sin(x*21*k)*exp(-5*x)
const hot=0xff9940,cyan=0x78dbfc
const integer=(max,min=1,step=1,unit='')=>({min,max,step,unit})
export const stations=[
 ['Impact','cube','Drop the cube to compare impact and rebound.','Drop cube',[['Impact force',75],['Rebound',55],['Camera shake',35]],impact],
 ['Spring','spring','Release a suspended weight and tune how it settles.','Release weight',[['Mass',4,integer(10,1,1,' kg')],['Stiffness',65],['Damping',34]],spring],
 ['Camera Impulse','camera','Fire a shockwave and compare camera displacement and recovery.','Fire pulse',[['Amplitude',65],['Frequency',22,integer(40,2,1,' Hz')],['Decay',45]],impulses],
 ['Hit','swords','Compare recoil, sparks and steel contact.','Strike shield',[['Strike power',85],['Shield recoil',55],['Sparks',42,integer(100,0)]],combat],
 ['Material','layers','Strike different surfaces with the same hammer.','Strike sample',[['Material',0,['Wood','Steel','Stone','Glass']],['Strength',70],['Debris',58]],materials],
 ['Destruction','break','Break a brick wall and compare fragment scatter and dust.','Break wall',[['Blast force',66],['Debris',78],['Camera shake',45]],destroy],
 ['Character Motion','run','Jump and land to compare anticipation, posture and footfall.','Jump',[['Jump height',62],['Anticipation',54],['Landing weight',76]],character],
 ['UI','bag','Collect a crystal and compare feedback in the inventory.','Collect item',[['Item travel',65],['Slot bounce',55],['Highlight',80]],inventory],
 ['Lighting','sun','Power up the reactor and watch colored light spill across the deck.','Power up',[['Light color',0,['Gold','Amber','Ice blue','Violet']],['Brightness',75],['Afterglow',65]],lighting],
 ['Particles','particles','Launch a burst to test spread, speed and particle density.','Emit burst',[['Particles',240,integer(800,10,10)],['Spread',65],['Velocity',63]],particles],
 ['Spatial Audio','wave','Send a sound across the stage. Use headphones to hear stereo position.','Play sweep',[['Direction',0,['Left to right','Right to left']],['Distance',3,integer(12,1,1,' m')],['Volume',82]],spatial],
 ['Sequence Editor','timeline','Set cue times below. Click a track to mute it.','Play sequence',[['Light',100,integer(1800,0,50,' ms')],['Sparks',550,integer(1800,0,50,' ms')],['Sound',950,integer(1800,0,50,' ms')]],sequence],
 ['Environment Reaction','chair','Test door swing, hinge sounds and furniture sway.','Open door',[['Door speed',60],['Hinge spring',62],['Furniture sway',55]],furniture],
 ['Crowds','crowd','Send a signal through the crowd and compare live frame rates.','Send wave',[['Agents',400,integer(2500,100,100)],['Wave speed',55],['Response',80]],crowd]
]
function badge(overlay){
 const el=document.createElement('div');el.className='badge';overlay.append(el)
 return value=>{if(el.textContent!==value)el.textContent=value}
}
function shock(p,color=gold){
 const m=flat(color,{transparent:true,opacity:0,depthWrite:false})
 const r=ring(p,1,.024,m,.035)
 return (x,amount=1)=>{
  r.visible=x>=0&&x<.54&&amount>0
  if(!r.visible)return
  r.scale.setScalar(.48+3.25*(1-(1-x/.54)**2));m.opacity=(1-x/.54)*amount
 }
}
function burst(p,max=120){
 const model=new T.InstancedMesh(new T.BoxGeometry(),flat(white),max)
 model.frustumCulled=false;p.add(model)
 const random=rng(27),o=new T.Object3D(),shade=new T.Color()
 const seeds=Array.from({length:max},()=>[random()*tau,random(),random(),random(),random()]),tint=new T.Color(white)
 return (t,count,color,speed=1,spread=1,size=1,gravity=10)=>{
   let n=0
   if(t>=0&&t<2.4)for(let i=0;i<Math.min(count,max);i++){
     const [a,b,c,d,e]=seeds[i],age=t-d*.085
     if(age<0||age>.55+.82*b)continue
     const s=(.025+c*.045)*size*(1-age/(.55+.82*b)),v=speed*(1+b*4.6)
     const r=(.65+age*v)*spread*(.28+e)
     const y=age*v*(1.35-.45*spread)-.5*gravity*age*age
     if(y<-.05)continue
     o.position.set(sin(a)*r,y,cos(a)*r)
     o.rotation.set(a+age*8,c*5,age*11+b*5)
     o.scale.set(s,s*(1+2*d),s);o.updateMatrix()
     model.setMatrixAt(n,o.matrix)
     shade.set(color).lerp(tint,e*.6)
     model.setColorAt(n,shade);n++
   }
   model.count=n;model.instanceMatrix.needsUpdate=true
   if(model.instanceColor)model.instanceColor.needsUpdate=true
 }
}
function impact(p){
 const body=cube(p,1.63)
 const shadow=haze(p,1.76,.012,0x000000,.98,true)
 const reflection=haze(p,1.8,.017,gold,.25)
 const wave=shock(p),emit=burst(p)
 const lines=[]
 for(const i of [-1,1])for(const j of [-1,1]){
  const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(.78*i,.05,.78*j),new T.Vector3(.78*i,1.58,.78*j)])
  const line=new T.Line(geo,new T.LineDashedMaterial({color:gold,dashSize:.062,gapSize:.07,transparent:true,opacity:.54}))
  line.computeLineDistances();lines.push(line);p.add(line)
 }
 return {duration:2.15,draw({time,t,p:[force,kick,shake],fx,play}){
   const hit=t-.46,f=force/100,k=kick/100
   const drop=t<0?0:t<.46?(t/.46)**2:1-smooth((t-1.57)/.55)
   const u=hit/(.32+.45*k)
   let bounce=0
   if(fx.motion&&u>0&&u<1)bounce=k*1.5*4*u*(1-u)
   if(fx.motion&&u>=1&&u<1.45)bounce=k*.23*4*(u-1)*(1.45-u)/(.45**2)
   const squish=fx.motion?-.38*f*rebound(hit,1.28):0
   const height=(1-drop)*(1.49+(fx.motion?.042*sin(time*1.8):0))+bounce
   body.scale.set(1/sqrt(1+squish),1+squish,1/sqrt(1+squish))
   body.position.y=height+.815*(1+squish)
   shadow.scale.setScalar(.83+height*.15)
   reflection.material.opacity=.11+height*.09+(fx.motion?.86*pulse(hit,.15)*f:0)
   lines.forEach(l=>{l.visible=height>.15;l.scale.y=height/1.55})
   fx.shake=fx.motion?shake*.0036*pulse(hit,.14):0
   wave(hit,fx.motion?f:0)
   emit(hit,fx.motion?Math.floor(f*90):0,gold,1.3,1.15,.84)
   play('impact',.46,'thud',.3+f*.95)
   if(k>.18)play('land',.78+.45*k,'thud',k*.55)
 }}
}

function stand(p,x=0,z=0,r=.64){
 const g=group(p,x,0,z)
 cyl(g,r,.12,black,0,.06,0,64,r*1.09)
 cyl(g,r*.85,.13,steel,0,.18,0,64,r)
 cyl(g,r*.82,.07,black,0,.277,0,64,r*.86)
 ring(g,r*.77,.042,flat(gold),.314)
 haze(g,r*1.65,.015,0,.85,true)
 return g
}
function spring(p){
 const frame=group(p);frame.rotation.y=.4
 stand(frame,-1.16,0,.4);stand(frame,1.16,0,.4)
 for(const x of [-1.16,1.16]){
  box(frame,.15,3.12,.19,gunmetal,x,1.78,0)
  box(frame,.24,.68,.26,black,x,.61,0)
  box(frame,.052,1.8,.025,flat(gold),x,2.15,.1)
 }
 box(frame,2.58,.25,.42,black,0,3.38,0)
 box(frame,1.8,.04,.04,flat(gold),0,3.38,.214)
 cyl(frame,.36,.15,steel,0,3.18,0)
 const weight=group(frame)
 cyl(weight,.61,.53,black,0,0,0,64)
 cyl(weight,.625,.34,mat(gunmetal,.34,.32))
 for(const y of [-.158,.158])cyl(weight,.629,.024,flat(gold),0,y,0,64)
 for(const y of [-.29,.29])cyl(weight,.565,.07,gold,0,y,0)
 const coilPoints=[]
 for(let j=0;j<=240;j++)coilPoints.push(new T.Vector3(.253*cos(tau*j/24),j/240,.253*sin(tau*j/24)))
 const coil=mesh(frame,new T.TubeGeometry(new T.CatmullRomCurve3(coilPoints),240,.042,10,false),mat(champagne,.32,.31))
 const mark=box(frame,2.12,.02,.02,flat(gold),0,1,-.3)
 return {duration:3.2,draw({t,p:[mass,stiff,damp],fx,play}){
   const equilibrium=1.65-.09*mass+.004*stiff
   mark.position.y=equilibrium
   const u=Math.max(0,t),w=sqrt((180+stiff*7)/mass),d=.75+damp*.049
   const damped=sqrt(Math.max(.1,w*w-d*d))
   const response=fx.motion?exp(-d*u)*(cos(damped*u)+d/damped*sin(damped*u)):1-smooth(u/.26)
   weight.position.y=Math.max(.36,equilibrium+(2.48-equilibrium)*(response+(1-response)*smooth((u-2.65)/.51)))
   weight.scale.x=weight.scale.z=.73+mass*.052
   coil.position.y=weight.position.y+.32;coil.scale.y=3.14-coil.position.y
   play('release',0,'spring',.88,0,w/13)
 }}
}
function beacon(p,col=gold){
 const g=group(p)
 stand(g,0,0,.8)
 cyl(g,.42,.57,black,0,.57,0)
 for(let i=0;i<4;i++)cyl(g,.49,.042,i===3?flat(col):gunmetal,0,.44+i*.116,0)
 const core=mesh(g,new T.IcosahedronGeometry(.62,0),mat(gunmetal,.24,.26,{flatShading:true}),0,1.83,0)
 const wire=mesh(g,new T.IcosahedronGeometry(.685,0),flat(col,{wireframe:true}),0,1.83,0)
 const aura=glow(g,3,col,.34,0,1.83,0)
 return {core,wire,aura,update(time,fx,power=0){
   core.rotation.y=fx.motion?time*.54:.5
   wire.rotation.copy(core.rotation)
   core.position.y=wire.position.y=1.83+(fx.motion?.052*sin(time*2):0)
   core.material.emissive.copy(wire.material.color);core.material.emissiveIntensity=power
   aura.material.opacity=.24+power*.5
   wire.scale.setScalar(1+(fx.motion?power*.32:0))
 }}
}
function impulses(p){
 const core=beacon(p),wave=shock(p)
 for(let i=0;i<4;i++){
  const mount=group(p);mount.rotation.y=i*PI/2+.15
  box(mount,.29,1.34,.35,black,1.39,.67)
  box(mount,.31,.1,.36,flat(gold),1.39,1.31)
  for(let j=0;j<4;j++)box(mount,.11,.038,.02,steel,1.39,.51+j*.15,.184)
 }
 return {duration:2.5,draw({time,t,p:[amp,freq,decay],fx,feel,play}){
   const u=t-.24,v=pulse(u,.1+decay*.0075)*amp/100
   core.update(time,fx,feel?v*2:0)
   core.core.scale.setScalar(1-.23*smooth(t/.24)+.23*smooth(u/.25))
   wave(u,t>=0?1:0)
   fx.freq=freq;fx.shake=fx.motion?.43*v:0
   play('wave',.24,'boom',.4+amp/130)
 }}
}
function blade(p){
 const g=group(p)
 cyl(g,.074,.68,black,0,0,0,12)
 for(let j=0;j<6;j++)cyl(g,.078,.022,brass,0,-.24+j*.09,0,12)
 cyl(g,.119,.14,steel,0,-.37,0,8,.06)
 box(g,.84,.117,.18,mat(gold,.42),0,.36,0,.038)
 const geo=new T.BufferGeometry(),faces=[]
 const a=[-.158,.41,0],b=[.158,.41,0],c=[-.119,2.05,0],d=[.119,2.05,0],e=[0,2.48,0]
 for(const z of [-.088,.088]){
  const f=[0,.41,z],h=[0,2.05,z*.9]
  faces.push(...a,...c,...h,...a,...h,...f,...c,...e,...h,...f,...h,...b,...h,...d,...b,...h,...e,...d)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(faces,3));geo.computeVertexNormals()
 mesh(g,geo,mat(0xe6e3dc,.24,.26,{side:T.DoubleSide}))
 box(g,.048,1.34,.182,flat(gold),0,1.2,0,.01)
 return g
}
function combat(p){
 const stage=group(p);stage.rotation.y=.605
 const sword=blade(stage),shield=group(stage,1,1.52,0)
 const face=group(shield);face.rotation.z=PI/2
 cyl(face,1,.16,black,0,0,0,12)
 cyl(face,1.028,.07,mat(gold,.44),0,.1,0,12)
 cyl(face,.927,.06,gunmetal,0,.16,0,12)
 cyl(face,.75,.044,0x181a1f,0,.206,0,12)
 ring(face,.68,.033,flat(gold),.235)
 cyl(face,.38,.17,mat(black,.28,.34),0,.29,0,12,.52)
 cyl(face,.12,.06,gold,0,.404,0,6,.24)
 for(let j=0;j<12;j++)ball(face,.043,champagne,.84*sin(tau*j/12),.195,.84*cos(tau*j/12))
 const contact=group(stage,.63,1.51,.32),emit=burst(contact)
 const flash=glow(contact,2,hot,0)
 return {duration:1.8,draw({t,p:[power,kick,n],fx,play}){
   const u=t-.42,k=smooth((t-.14)/.28)-smooth((t-.56)/.68),f=power/100
   sword.position.set(-1.6-.18*(1-k),1.03,.34)
   sword.rotation.z=-.31-1.07*k+(fx.motion?.24*sin(clamp(t/.23)*PI)+.24*f*rebound(u):0)
   const recoil=fx.motion?rebound(u,.83)*kick/100:0
   shield.rotation.y=.82+.4*recoil
   shield.position.x=1+.49*recoil
   flash.material.opacity=fx.motion?pulse(u,.105)*1.9:0
   emit(u,fx.motion?n:0,hot,1.08,1.03,.72)
   fx.shake=fx.motion?.117*f*pulse(u,.13):0
   play('swing',.13,'whoosh',f);play('block',.42,'clank',.4+f)
 }}
}

function sampleMaterials(){
 const wood=paint(512,(c,n)=>{
  c.fillStyle='#7a4829';c.fillRect(0,0,n,n)
  const rnd=rng(82)
  for(let i=0;i<330;i++){
   const y=rnd()*n
   c.strokeStyle=i%2?'#f7bc7765':'#50290a60';c.lineWidth=rnd()*3
   c.beginPath()
   for(let j=0;j<=n;j+=4)c.lineTo(j,y+sin(j*.023+y*.07)*5+sin(j*.048)*2)
   c.stroke()
  }
 })
 const rock=paint(512,(c,n)=>{
  const random=rng()
  c.fillStyle='#87838a';c.fillRect(0,0,n,n)
  for(let j=0;j<17000;j++){
   c.fillStyle=j%2?'#c6c9cb66':'#2c2d3c66'
   c.fillRect(random()*n,random()*n,random()*6,random()*5)
  }
 })
 return [mat(white,0,.8,{map:wood}),mat(steel,.53,.29),mat(white,0,.95,{map:rock}),mat(cyan,.25,.12,{transparent:true,opacity:.44})]
}
function materials(p){
 const sample=group(p);sample.rotation.y=.12
 stand(p,0,0,1.06)
 const samples=sampleMaterials()
 const tiles=samples.map(m=>box(sample,2.35,.85,1.49,m,0,.74,0,.07))
 const pivot=group(p,-1.53,1.57,0)
 cyl(pivot,.084,1.94,0x5d402d,0,.74,0)
 cyl(pivot,.104,.64,black,0,.025,0)
 box(pivot,.81,.52,.59,mat(gunmetal,.36),0,1.56,0,.08)
 box(pivot,.6,.55,.621,black,0,1.56)
 box(pivot,.61,.11,.635,gold,0,1.56)
 const emit=burst(group(p,0,1.17,0))
 return {duration:1.85,draw({t,p:[i,strength,n],fx,play}){
   const f=strength/100,u=t-.41
   tiles.forEach((o,j)=>{o.visible=i===j})
   pivot.rotation.z=-.12-1.45*(smooth(t/.41)-smooth((t-.57)/.77))+(fx.motion?.22*f*rebound(u):0)
   const scale=1-(fx.motion?[.12,.026,.018,.042][i]*rebound(u)*f:0)
   sample.scale.y=scale;sample.position.y=.31*(1-scale)
   emit(u,fx.motion?n:0,[0xf4ae6d,hot,0xbbbdc1,cyan][i],.6+f*.58,.86,i===1?.52:1.22)
   play('knock',.41,['wood','clank','thud','glass'][i],.3+f)
 }}
}
function destroy(p){
 const bricks=[],stage=group(p);stage.rotation.y=.32
 const random=rng(5)
 // Project the seal once in the wall's rest pose. Each fragment keeps its own part.
 const seal=paint(768,(c,n)=>{
   c.fillStyle='#45474d';c.fillRect(0,0,n,n)
   c.fillStyle='#e7bd73'
   for(const y of [36,n-44])c.fillRect(14,y,n-28,8)
   c.translate(0,-76.8);c.scale(1,1.2)
   engraving(c)
 })
 const blocks=[0xc5c4c4,0xfafafa,0xedecea,0xd8d7d6].map(c=>mat(c,.13,.64,{map:seal}))
 for(let j=0;j<7;j++)for(let i=0;i<6+(j%2);i++){
   const end=j%2&&(i===0||i===6)
   const x=(i-2.5-(j%2)*.5)*.575+(end?(i===0?.14:-.14):0),y=.202+j*.41
   const brick=box(stage,end?.267:.562,.397,.453,blocks[Math.floor(random()*4)],x,y,0,.028)
   const {position,uv}=brick.geometry.attributes
   const front=brick.geometry.groups[4]
   for(let v=0;v<uv.count;v++){
     if(v>=front.start&&v<front.start+front.count)uv.setXY(v,.5+(x+position.getX(v))/3.45,(y+position.getY(v))/2.87)
     else uv.setXY(v,.01,.01)
   }
   bricks.push({brick,x,y,a:random(),b:random(),c:random()})
 }
 const dust=burst(group(stage,0,.28,0)),wave=shock(p,hot)
 const flash=glow(stage,3,hot,0,0,1,.27)
 return {duration:3,draw({t,p:[force,count,shake],fx,play}){
   const u=Math.max(t-.22,0),back=smooth((t-2.32)/.56)
   const f=force*.01
   for(const {brick,x,y,a,b,c} of bricks){
    const step=Math.max(0,u-.094*Math.abs(x)-.04*y)
    const h=y+step*(1+f*2)*b-8*step*step
    const travel=1-exp(-3*step)
    const target=Math.min(1.65,Math.abs(x)+f*.46)*Math.sign(x||b-.5)
    brick.position.set(x+(target-x)*travel,Math.max(.24+.16*c,h)*(1-back)+y*back,(c-.48)*travel*(.88+f*2))
    if(step===0)brick.position.y=y
    if(fx.motion)brick.position.y+=.19*a*Math.max(0,sin((step-.48)*11))*pulse(step-.48,.6)
    brick.rotation.set(travel*(a-.5)*3,b*travel*3,(c-.5)*travel*1.5)
    brick.rotation.x*=1-back;brick.rotation.y*=1-back;brick.rotation.z*=1-back
    brick.position.x+=(x-brick.position.x)*back;brick.position.z*=1-back
   }
   dust(t-.22,fx.motion?count:0,gold,1.37,1.1,1.42)
   wave(t-.22,fx.motion?1:0)
   flash.material.opacity=fx.motion?pulse(t-.22,.13):0
   fx.shake=fx.motion?shake*.004*pulse(t-.22,.28):0
   play('break',.22,'boom',.5+f);play('rock',.8,'thud',.7)
 }}
}
function robotRig(p){
 const robot=group(p);robot.rotation.y=.12
 const dark=mat(black),light=mat(gunmetal,.23,.34),accent=mat(gold,.25,.32)
 const pelvis=group(robot)
 box(pelvis,.62,.39,.45,dark,0,.09,0,.12)
 box(pelvis,.79,.73,.49,cubePanel(),0,.53,0,.14)
 const head=group(pelvis,0,1.235,0)
 box(head,.84,.69,.696,light,0,0,0,.23)
 box(head,.725,.39,.2,0x101114,0,0,.281,.095)
 const limbs=[]
 for(const i of [-1,1]){
   box(head,.078,.156,.04,flat(gold),.166*i,0,.387)
   cyl(head,.173,.079,accent,.405*i,0,-.03).rotation.z=PI/2
   const arm=group(pelvis,.515*i,.704,0)
   ball(arm,.139,dark);box(arm,.247,.54,.31,accent,0,-.235,0,.11)
   box(arm,.255,.326,.342,dark,0,-.602,0,.113)
   const thigh=group(pelvis,.212*i,0,0)
   box(thigh,.29,.48,.34,dark,0,-.24,0,.106)
   const shin=group(thigh,0,-.48,0)
   box(shin,.31,.46,.35,light,0,-.23,0,.105)
   box(shin,.36,.225,.54,dark,0,-.47,.072,.073)
   box(shin,.365,.046,.48,accent,0,-.54,.08,.016)
   limbs.push({arm,thigh,shin,i})
 }
 return {robot,pelvis,head,limbs}
}
function character(p){
 const {pelvis,head,limbs}=robotRig(p)
 const shade=haze(p,1.12,.02,0,.96,true),emit=burst(p),wave=shock(p)
 return {duration:2.15,scale:1.09,draw({t,time,p:[height,prep,weight],fx,play}){
   const f=weight/100,u=clamp((t-.4)/.77),flight=4*u*(1-u),age=t-1.17
   const crouch=fx.motion?.84*prep/100*sin(clamp(t/.4)*PI)+.96*f*sin(clamp(age/.38)*PI):0
   const bend=.085+crouch+(fx.motion?.35*flight+.03*sin(time*3):0)
   pelvis.position.y=.11+.96*cos(bend)+flight*(.38+height*.012)
   pelvis.rotation.x=-.04+crouch*.36
   head.rotation.x=-pelvis.rotation.x*.75
   for(const {arm,thigh,shin,i} of limbs){
    arm.rotation.x=fx.motion?crouch-.69*flight:.03
    arm.rotation.z=i*(.15+flight*(fx.motion?1.94:.1))
    thigh.rotation.x=-bend-pelvis.rotation.x;shin.rotation.x=2*bend
   }
   shade.material.opacity=.95-.66*flight
   emit(age,fx.motion?Math.floor(f*58):0,gold,.82,1.3,.65)
   wave(age,fx.motion?f:0);fx.shake=fx.motion?f*.09*pulse(age,.12):0
   play('jump',.4,'whoosh');play('land',1.17,'thud',f)
 }}
}
function inventory(p,overlay){
 const chest=group(p);chest.rotation.y=.21
 box(chest,2.04,.99,1.34,0x33353a,0,.55,0,.06)
 const lid=group(chest,0,1.04,-.64)
 box(lid,2.08,.43,1.36,gunmetal,0,.215,.64,.08)
 box(lid,1.99,.032,1.37,brass,0,.076,.64)
 box(chest,1.96,.05,1.352,brass,0,.16,0)
 for(const x of [-.77,.77]){
  box(chest,.16,1.07,1.396,black,x,.535,0)
  box(lid,.163,.463,1.399,black,x,.215,.64)
  for(let j=0;j<3;j++)ball(chest,.034,gold,x,.21+.31*j,.702)
 }
 box(chest,.351,.38,.13,gold,0,.87,.69)
 box(chest,.091,.191,.16,black,0,.87,.7)
 const gem=mesh(chest,new T.OctahedronGeometry(.484),mat(gold,.25,.235,{flatShading:true}),0,2.32,0)
 const aura=glow(chest,2.36,gold,.31,0,2.32,0)
 const slot=document.createElement('div');slot.className='badge slot';overlay.append(slot)
 const token=document.createElement('div');token.className='token';overlay.append(token)
 const pos=new T.Vector3()
 let count=0,fly=0,lift=0
 return {duration:1.94,begin(){count++},draw({t,time,p:[travel,bounce,intensity],fx,feel,play}){
   const u=t-.84,power=fx.motion?rebound(u):0
   fly=fx.motion?smooth((t-.26)/.58):0
   lift=travel*.01
   lid.rotation.x=-(smooth(t/.28)-smooth((t-1.15)/.47))*1.14
   gem.rotation.y=fx.motion?time*1.9:.3
   gem.scale.setScalar(t<0?1:fx.motion?1-smooth((t-.26)/.22)+smooth((t-1.41)/.5):u<0||t>1.7?1:0)
   aura.visible=feel;aura.position.y=gem.position.y;aura.material.opacity=.37*gem.scale.x
   slot.textContent='◆  Crystals   × '+(count-(t>=0&&u<0?1:0))
   slot.style.transform='translateX(-50%) scale('+(1+bounce*.005*power)+')'
   slot.style.color=feel?'var(--accent)':'#fff'
   slot.style.boxShadow='0 0 '+(feel?intensity*.43*pulse(u,.4):0)+'px #ffc55766'
   play('loot',.84,'coin')
 },afterRender({camera}){
   token.hidden=fly<=0||fly>=1
   if(token.hidden)return
   gem.getWorldPosition(pos);pos.project(camera)
   const b=overlay.getBoundingClientRect(),to=slot.getBoundingClientRect()
   const x=(1+pos.x)*b.width/2,y=(1-pos.y)*b.height/2
   token.style.left=x+(to.x-b.x+20-x)*fly+'px'
   token.style.top=y+(to.y-b.y+to.height/2-y)*fly-sin(PI*fly)*lift*b.height*.21+'px'
   token.style.transform='translate(-50%,-50%) rotate(45deg) scale('+(1.5-fly)+')'
 }}
}

function lighting(p){
 const colors=[gold,0xff7726,cyan,0xb66aff]
 const core=beacon(p),lamp=place(p,new T.PointLight(gold,0,6,1.65),0,1.84,0)
 const shade=haze(p,2,.035,gold,0)
 for(let j=0;j<9;j++){
  const h=group(p);h.rotation.y=j*tau/9-.29
  const height=1.42-.93*cos(h.rotation.y-.605)
  box(h,.523,height,.372,mat(0x747477,.3),0,height*.5,1.62,.052)
  box(h,.46,.071,.31,black,0,height,1.62)
  box(h,.19,height*.52,.05,brass,0,height*.49,1.81)
 }
 return {duration:3.18,draw({t,time,p:[color,gain,len],fx,play,feel}){
   const power=smooth(t/.3)*(1-smooth((t-.84)/(.35+len*.017)))
   const c=colors[color],energy=power*gain/100
   core.core.material.color.set(c);core.wire.material.color.set(c);core.aura.material.color.set(c)
   core.update(time,fx,feel?energy*2.2:power*.28)
   lamp.color.set(c);lamp.intensity=feel?energy*12:0
   shade.material.color.set(c);shade.material.opacity=feel?energy*.76:0
   fx.light=.22+power*.095
   play('on',0,'charge',.75)
 }}
}
function nozzle(p){
 stand(p,0,0,.95)
 for(let i=0;i<5;i++)cyl(p,.67-i*.041,.15,i%2?gunmetal:black,0,.38+i*.14,0,12)
 cyl(p,.65,.25,black,0,1.12,0,12,.448)
 cyl(p,.53,.022,flat(gold),0,1.254,0,12)
 cyl(p,.474,.023,0x040710,0,1.258,0,12)
 const gas=glow(p,1.5,gold,.35,0,1.29,0)
 return gas
}
function particles(p){
 const gas=nozzle(p),head=group(p,0,1.28,0),emit=burst(head,800)
 const dot=ball(p,.092,flat(champagne))
 return {duration:2,draw({t,p:[n,spread,velocity],fx,play}){
   const age=t-.16
   dot.visible=age>=0&&age<.74
   dot.position.y=1.31+age*(.74-age)*10
   gas.material.opacity=.24+pulse(age,.21)
   emit(age,fx.motion?n:0,gold,.61+velocity*.009,.11+spread*.011,.74,13)
   play('blast',.16,'whoosh',.9)
 }}
}
function spatial(p,overlay){
 const label=badge(overlay),stage=group(p)
 stage.rotation.y=.605
 const orb=ball(stage,.265,mat(gold,.24,.29)),aura=glow(stage,1.65,gold,.42)
 const speakers=[]
 for(const x of [-1.54,1.54]){
  const boxGroup=group(stage,x,0,0)
  boxGroup.rotation.y=-x*.16
  box(boxGroup,.84,2.063,.78,black,0,1.047,0,.094)
  box(boxGroup,.71,1.9,.05,0x101114,0,1.04,.391)
  for(const [y,r] of [[.68,.304],[1.55,.182]]){
   const speaker=group(boxGroup,0,y,.41);speaker.rotation.x=PI/2
   cyl(speaker,r,.048,steel)
   cyl(speaker,r*.902,.06,0x343537,0,.046)
   ring(speaker,r*.84,.026,flat(gold),.08)
   cyl(speaker,r*.24,.09,black,0,.115,0,32,r*.75)
   speakers.push({speaker,x})
  }
 }
 const local=new T.Vector3(),right=new T.Vector3()
 return {duration:3.03,draw({t,p:[dir,dist,vol],view,fx,feel,play,audio}){
   const u=clamp(t/2.64),x=(dir?-1:1)*(u*2-1)
   orb.position.set(x*1.56,2.56+.28*sin(PI*u),0);aura.position.copy(orb.position)
   aura.visible=feel
   const pan=right.set(1,0,0).applyQuaternion(view.camera.quaternion).dot(local.set(1,0,0).applyQuaternion(stage.quaternion))*x
   for(let i=0;i<=10;i++)play(i,.264*i,'ping',vol*.013/(1+dist*.19),pan,1.25-dist*.035)
   for(const {speaker,x:side} of speakers)speaker.scale.y=1+(fx.motion&&t>=0?sin(40*t)*.45*(1+Math.sign(side)*x):0)
   label(!feel?'Baseline · silent':audio.muted?'Sound muted':(pan<-.06?'Left':pan>.06?'Right':'Center')+'  ·  '+dist+' m')
 }}
}
function sequence(p,overlay){
 const core=beacon(p),emit=burst(group(p,0,1.52,0))
 return cueTracks(overlay,['Light','Sparks','Sound'],({time,fx,feel,play,p:delays},times)=>{
   core.update(time,fx,feel?pulse(times[0],.32)*2:0)
   emit(times[1],fx.motion?81:0,gold,.94,.98,.71)
   if(times[2]>=0)play('cue',delays[2]/1000,'ping')
 })
}
function cueTracks(overlay,names,draw,duration=2.24){
 const boxEl=document.createElement('div');boxEl.className='tracks'
 boxEl.innerHTML='<div class="ruler"><span>0 s</span><span>1 s</span><span>2 s</span></div><div class="track"><div class="cursor"></div></div>'
 const track=boxEl.querySelector('.track'),cursor=boxEl.querySelector('.cursor')
 const cues=names.map((name,i)=>{
  const b=document.createElement('button');b.title='Toggle '+name.toLowerCase();b.setAttribute('aria-pressed','true')
  b.innerHTML='<span>'+name+'</span><i></i>'
  b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')
  track.append(b)
  return b
 })
 overlay.append(boxEl)
 return {duration,panel:'Cue timing',draw(frame){
   const {t,p:delays,feel}=frame
   const times=cues.map((b,i)=>{
    b.querySelector('i').style.left=delays[i]/20+'%'
    const age=t-delays[i]/1000
    const enabled=b.getAttribute('aria-pressed')==='true'
    b.classList.toggle('lit',enabled&&age>=0&&age<.24&&feel)
    return enabled?age:-1
   })
   cursor.style.left=clamp(t*.5)*100+'%'
   draw(frame,times)
 }}
}
function furniture(p){
 const stage=group(p);stage.rotation.y=.27
 const oak=0x69503e,dark=0x28282b
 for(let i=0;i<10;i++)box(stage,3.35,.117,.219,i%2?0x413a37:0x393334,0,.078,i*.224-1,.009)
 for(const x of [-1.39,.32,1.51])box(stage,.18,2.92,.21,dark,x,1.56,-.922)
 for(let i=0;i<8;i++)box(stage,1.06,.35,.139,i%2?0x775c45:oak,.91,.304+i*.36,-.92)
 box(stage,3.23,.225,.314,dark,.073,3.038,-.915)
 const door=group(stage,-1.29,.14,-.88)
 for(let i=0;i<6;i++)box(door,.239,2.744,.11,i%2?0x444044:0x514747,.126+i*.25,1.389,0,.016)
 for(const y of [.35,2.32]){
  box(door,1.45,.137,.132,black,.716,y,.037)
  for(let i=0;i<5;i++)ball(door,.027,gold,.16+.29*i,y,.111)
 }
 box(door,.142,.415,.067,black,1.26,1.32,.064)
 ball(door,.079,gold,1.26,1.33,.16)
 const table=group(stage,.898,.13,.15)
 for(let i=0;i<5;i++)box(table,1.27,.122,.186,i%2?oak:0x81634b,0,1.05,i*.19-.38,.015)
 for(const x of [-.45,.45])for(const z of [-.32,.32])box(table,.112,1,.112,dark,x,.5,z)
 const pot=group(table,.23,1.12,.1)
 cyl(pot,.214,.35,black,0,.175,0,14,.135)
 cyl(pot,.229,.047,gold,0,.34)
 cyl(pot,.185,.012,black,0,.367)
 const lamp=group(stage,.94,2.96,-.25)
 cyl(lamp,.017,.51,black,0,-.25)
 cyl(lamp,.19,.325,flat(0xffd772),0,-.659)
 for(const y of [-.854,-.485])cyl(lamp,.245,.074,brass,0,y)
 glow(lamp,1.5,hot,.75,0,-.68,.14)
 place(lamp,new T.PointLight(0xff9d48,1.54,3),0,-.73,0)
 const emit=burst(group(stage,-1.07,.18,.59))
 return {duration:3.36,draw({t,p:[speed,kick,sway],fx,play}){
   const length=.94-speed*.006,age=t-length,close=t-2.16-length
   const open=smooth(t/length)-smooth((t-2.16)/length)
   const bump=fx.motion?(rebound(age,.62)+rebound(close,.62)):0
   door.rotation.y=-open*1.38-bump*kick*.0035
   lamp.rotation.z=fx.motion?(rebound(age,.34)+rebound(close,.34))*sway*.008:0
   pot.rotation.z=bump*sway*.0045;table.rotation.z=bump*sway*.0007
   emit(age,fx.motion?29:0,0xffce96,.58,.52,.39)
   play('hinge',.02,'wood',.54,0,.65);play('open',length,'thud',.58);play('shut',2.16+length,'wood',.9)
 }}
}
export {smooth,pulse,rebound,burst,shock,integer,stand,badge,robotRig,sampleMaterials,cueTracks,crowd}
function crowd(p,overlay,formation=0){
 const status=badge(overlay),max=2500
 const agents=[],random=rng(37)
 for(let i=0;i<max;i++){
  const a=i*2.39996323
  agents.push({x:cos(a),z:sin(a),phase:random()*tau})
 }
 function batch(geo,m){
   const o=new T.InstancedMesh(geo,m,max)
   p.add(o);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);return o
 }
 const bodies=batch(new T.CylinderGeometry(.33,.51,1.44,6),mat(white)),heads=batch(new T.IcosahedronGeometry(.396,0),mat(0xd0b888))
 const o=new T.Object3D(),color=new T.Color()
 const wave=shock(p)
 const stage=group(p);stage.rotation.y=.605
 if(formation)stage.add(bodies,heads)
 const rows=12
 if(formation===1){
  for(let j=0;j<rows;j++){
   const h=.17+j*.14,z=1.51-.274*j
   box(stage,3.68,h,.274,j%2?black:gunmetal,0,h/2,z,.019)
   box(stage,3.66,.024,.018,brass,0,h-.03,z+.139,.004)
  }
 }
 const cart=formation===2?group(stage):null
 if(cart){
  for(const x of [-.47,.47])box(stage,.027,.023,4.02,brass,x,.026,0,.006)
  box(cart,.67,.29,.95,black,0,.27,0,.081)
  box(cart,.55,.28,.57,gold,0,.49,-.06,.08)
  box(cart,.47,.13,.043,gunmetal,0,.52,.223)
  for(const x of [-.33,.33])for(const z of [-.3,.3])cyl(cart,.161,.084,gunmetal,x,.18,z,16).rotation.z=PI/2
 }
 const stats=document.createElement('div');stats.className='metrics';overlay.append(stats)
 const data=['–','–']
 let frames=0,start=0,lastConfig,runMode,recording=false
 return {duration:3.54,begin(){frames=0;recording=true},draw({t,time,p:[count,speed,power],fx,feel,reduce,play,view}){
   const config=[count,speed,power,reduce,view.renderer.domElement.width,view.renderer.domElement.height].join('/')
   if(config!==lastConfig){data.fill('–');lastConfig=config;if(frames)recording=false}
   if(recording&&t>=0){
     if(frames===0){start=time;runMode=feel}
     if(feel!==runMode)recording=false
     else if(t>=3.2&&time>start){
       data[Number(feel)]=(frames/(time-start)).toFixed(1);recording=false
     }
     frames++
   }
   stats.textContent='Last run   ·   OFF '+data[0]+'   /   ON '+data[1]+' FPS'
   const perRow=Math.ceil(sqrt(count/400)),cols=Math.ceil(count/(rows*perRow))
   const size=formation===1?Math.min(.197,.261/perRow,3.36/cols):2.51/sqrt(count)
   const progress=t*(.36+speed*.008)
   if(cart)cart.position.z=3.16*clamp(progress)-1.58
   bodies.count=heads.count=count
   for(let i=0;i<count;i++){
    const a=agents[i],r=sqrt(i/count)
    let x=r*a.x*1.97,z=r*a.z*1.97,y=0,age=progress-r
    if(formation===1){
     const line=Math.floor(i/cols),row=Math.floor(line/perRow)
     x=3.5*((i%cols+.5)/cols-.5);z=1.51-.274*row+.274*(.5-(line%perRow+.5)/perRow);y=.17+row*.14
     age=progress-(x/3.5+.5)*.83-.008*row
    }else if(cart){
     x=x*.84+Math.sign(x||1)*.18
     const proximity=clamp(1-Math.abs(z-cart.position.z)/1.02)
     age=progress-(z+1.58)/3.16+.12
     x+=Math.sign(x||1)*proximity*(.49+(fx.motion?.005*power:0))*(1-Math.abs(x)/1.92)
    }
    const u=age>=0&&age<.22?sin(age/.22*PI):0
    const h=fx.motion?u*power*(cart?.005:.013)+.28*size*sin(time*4+a.phase):0
    o.position.set(x,y+h+size*.77,z)
    o.scale.setScalar(size);o.rotation.y=a.phase;o.updateMatrix();bodies.setMatrixAt(i,o.matrix)
    color.set(u>0?gold:i%3===0?0x68676a:0x393b40)
    if(feel&&u)color.multiplyScalar(1+power*.025*u)
    bodies.setColorAt(i,color)
    o.position.y+=size*1.056;o.updateMatrix();heads.setMatrixAt(i,o.matrix)
   }
   for(const m of [bodies,heads])m.instanceMatrix.needsUpdate=true
   bodies.instanceColor.needsUpdate=true
   wave(progress*.52,fx.motion&&!formation?1:0)
   status(count+' agents  ·  '+(count*2)+' instances  ·  '+view.renderer.info.render.calls+' draws')
   play('signal',0,'whoosh',.8);play('reply',.72,'thud',.47)
 }}
}
