// Shared test scenes. The trigger clock drives the same action and outcome
// in both modes. No simulation, background timers or external assets.
import {T,black,gold,steel,white,clamp,rng,tau,group,mat,flat,mesh,box,cyl,ball,glow,haze,ring} from './rig.js'
import {vehicles} from './vehicle-station.js'
import {fireSound} from './firearm-audio.js'
import {gunmetal,brass,champagne} from './palette.js'
import {smooth,pulse,burst,shock} from './stations.js'
const {PI,sin,cos,exp,sqrt,max,min}=Math
const ink=0x111419, honey=0xf6ac30, amber=0xff8434, cherry=0xb5233c, ruby=0xff4651
const pair=[-1,1],many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
function stage(p,angle=.32){
 const g=group(p);g.rotation.y=angle;return g
}
function disc(p,r,w,m,x,y,z,n=24){
 const o=cyl(p,r,w,m,x,y,z,n);o.rotation.x=PI/2;return o
}
function barrel(p,r,w,m,x,y,z=0){
 const o=cyl(p,r,w,m,x,y,z,20);o.rotation.z=PI/2;return o
}
function color(o,a,b,t){
 o.material.color.setHex(a).lerp(tint.setHex(b),clamp(t))
}
const tint=new T.Color()
const windowAt=(t,end,tail=.36)=>t<0?0:1-smooth((t-end)/tail)
const spring=(t,hz=4,damping=6)=>t<0?0:sin(t*hz*tau)*exp(-t*damping)
function badgeLine(p,w,x,y,z){
 box(p,w,.035,.016,flat(gold),x,y,z,0)
 for(let i=0;i<3;i++)box(p,.04,.1,.016,flat(gold),x-w*.42+i*.083,y+.111,z,0).rotation.z=-.45
}

// 23 · Gun silhouettes share a grip pivot and distinct moving upper pieces.
function firearmModel(p,k){
 const pistol=k===0,rifle=k===1
 const arm=group(p),upper=group(arm),muzzle=pistol?1.06:rifle?1.57:1.68
 const dark=mat(black,.48,.36),trim=mat(brass,.6,.31),grip=group(arm,-.4,-.57)
 grip.rotation.z=-.28
 box(grip,.43,.99,.35,dark,0,0,0,.074)
 box(grip,.49,.095,.38,trim,0,-.466,0,.022)
 for(const side of pair){
  box(grip,.34,.708,.024,gunmetal,0,-.022,.18*side,.011)
  for(let i=0;i<7;i++)box(grip,.28,.031,.028,ink,0,-.272+.082*i,.194*side,0).rotation.z=-.14
 }
 box(arm,1.31,.242,.38,dark,0,-.137)
 box(arm,.624,.075,.22,gunmetal,.053,-.54)
 box(arm,.082,.326,.224,gunmetal,.329,-.39).rotation.z=-.13
 box(arm,.071,.19,.105,trim,.006,-.324).rotation.z=.33
 box(upper,1.5,.37,.42,dark,-.006,.149,0,.047)
 box(upper,1.42,.05,.435,trim,-.006,.023)
 box(upper,.51,.148,.04,ink,.147,.159,.202,.012)
 box(upper,.325,.087,.049,steel,.206,.162,.211,.014)
 for(let j=0;j<6;j++)box(upper,.047,.22,.022,gunmetal,-.682+j*.073,.184,.211,0).rotation.z=-.18
 for(const x of [-.47,.235])disc(arm,.044,.021,trim,x,-.133,.193,10)
 box(upper,.18,.091,.155,gunmetal,-.58,.37)
 if(pistol){
  box(upper,.15,.37,.405,gunmetal,.786,.149)
  box(upper,.069,.089,.077,flat(gold),.78,.37)
  barrel(arm,.129,.49,steel,.82,.16)
  barrel(arm,.142,.089,trim,1.003,.16)
 }else{
  const back=group(arm,-.68,.085)
  box(back,1.02,.244,.298,dark,-.46,0)
  box(back,.67,.434,.322,rifle?gunmetal:brass,-.77,-.095,0,.065).rotation.z=.2
  box(back,.154,.587,.369,dark,-1.07,-.123).rotation.z=.083
  badgeLine(back,.45,-.78,-.15,.168)
  barrel(arm,.114,1.08,steel,1.12,.16)
  if(rifle){
   const mag=group(arm,.537,-.239)
   mag.rotation.z=.16
   box(mag,.348,.713,.316,gunmetal,0,-.273)
   for(const x of [-.076,.076])box(mag,.034,.486,.02,ink,x,-.289,.16,0)
   box(mag,.39,.116,.329,trim,0,-.612)
   box(arm,.463,.316,.39,ink,.919,.093)
   for(let j=0;j<6;j++)box(arm,.032,.29,.409,brass,.757+.069*j,.093,0,.008)
   barrel(arm,.151,.317,dark,1.433,.16)
   box(arm,.558,.129,.24,trim,-.059,.366)
   barrel(arm,.145,.741,dark,-.098,.556)
   for(const x of [-.475,.255])barrel(arm,.185,.15,gunmetal,x,.556)
   barrel(arm,.14,.01,flat(champagne),.335,.556)
  }else{
   barrel(arm,.112,.86,dark,1.042,-.081)
   barrel(arm,.161,.165,trim,1.595,.16)
   for(let j=0;j<7;j++)box(upper,.076,.24,.387,brass,.682+j*.09,-.085,0,.019)
   box(arm,.082,.073,.06,flat(gold),1.536,.305)
  }
 }
 barrel(arm,.092,.028,ink,muzzle+.012,.16)
 return {arm,upper,muzzle}
}
function firearms(p,overlay,k){
 const g=stage(p,.3),rack=group(g,k===0?-1.13:-.917,1.91)
 const {arm,upper,muzzle}=firearmModel(rack,k)
 const shots=k===1?[.31,.498,.686]:[.38]
 const muzzlePoint=group(arm,muzzle,.16)
 const flame=glow(muzzlePoint,1.92,amber,0,.193,0,0)
 const blades=many(9,i=>{
  const streak=group(muzzlePoint)
  streak.rotation.x=i*tau/9
  const ray=mesh(streak,new T.ConeGeometry(i?.071:.122,1,6),flat(i?gold:white))
  ray.rotation.z=-PI/2+(i?.22+(i%3)*.21:0)
  ray.position.set(.297,i?.133:0,0)
  return streak
 })
 // The target sits on an outrigger just beyond the platform.
 box(g,1.861,.179,1.113,black,1.702,-.103,0,.068)
 box(g,1.782,.043,1.125,brass,1.702,-.119,0,.019)
 const target=group(g,2.013,0)
 target.rotation.y=-.806
 cyl(target,.67,.19,black,0,.108,0,36,.74)
 cyl(target,.634,.064,brass,0,.228,0,36)
 cyl(target,.548,.049,gunmetal,0,.273,0,36)
 box(target,.163,1.625,.19,gunmetal,0,1.04)
 for(let j=0;j<4;j++)box(target,.176,.071,.201,brass,0,.49+j*.16)
 const hinge=group(target,0,1.207)
 const plate=group(hinge,0,.864,.09)
 disc(plate,.817,.169,black,0,0,0,48)
 const edge=disc(plate,.782,.064,flat(brass),0,0,.081,48)
 for(let i=0;i<5;i++)disc(plate,.746-.146*i,.03,[ink,steel,ink,white,honey][i],0,0,.117+i*.018,48)
 const impact=group(plate,0,0,.24),flash=glow(impact,2.09,champagne,0)
 const sparks=burst(impact,62)
 const random=rng(86)
 const pellets=many(k===2?9:shots.length,i=>{
  const a=tau*i/8,r=k===2&&i?.24+random()*.31:k===1?.152:0
  const x=r*cos(a),y=r*sin(a)
  const mark=disc(impact,k===2?.069:.098,.026,ink,x,y,0,14)
  const trace=box(g,.515,.032,.031,flat(champagne),0,0,0,.008)
  const at=shots[k===1?i:0]
  return {mark,trace,x,y,at}
 })
 const shells=shots.map(()=>{
  const body=group(g)
  cyl(body,.06,k===2?.317:.193,k===2?cherry:gold,0,0,0,14)
  cyl(body,.071,.029,champagne,0,k===2?-.151:-.088,0,14)
  return body
 })
 const wash=haze(g,1.74,.018,amber,0)
 haze(g,1.63,.013,0,.73,true).position.x=-1
 return {duration:2.25,draw({t,p:[kick,flare,shake],fx,feel,play}){
  let recoil=0,light=0,slide=0,hit=0,age=-1
  const f=kick*.01,b=flare*.01
  shots.forEach((at,i)=>{
   const a=t-at
   if(a>=0){
    recoil+=spring(a,2.64,9)*1.86
    slide+=pulse(a,.072)
    light+=pulse(a,.055)*windowAt(a,.061,.058)
   }
   if(a>=.092){age=a-.092;hit+=spring(age,2.3,5.6)}
   const shell=shells[i],u=a-(k===2?.37:.021)
   shell.visible=fx.motion&&u>=0&&u<.805
   if(shell.visible){
    shell.position.set(rack.position.x+.08-u*(1.11+.14*i),2.085+u*(3.8-7.94*u),.19+u*1.76)
    shell.rotation.set(13*u,3*u,2+u*19)
    shell.scale.setScalar(1-smooth((u-.71)/.09))
   }
   fireSound(play,k,i,at,t)
  })
  for(const {mark,trace,x,y,at} of pellets){
   const u=(t-at)/.092
   mark.visible=u>=1&&t<1.94
   trace.visible=u>=0&&u<1
   trace.position.set(rack.position.x+muzzle+u*(2-rack.position.x-muzzle)+.14,2.07+y*u,x*u)
   trace.rotation.z=y*.52
   trace.scale.x=feel?1.46:.49
  }
  const motion=fx.motion?f:0
  arm.position.x=-.285*motion*slide
  arm.rotation.z=motion*recoil*(k===2?.527:k===0?.416:.212)
  upper.position.x=-motion*(k===2?.33*max(0,spring(t-.698,1.79,3)):.18*slide)
  hinge.rotation.x=-hit*(.156+.66*motion)
  const bright=fx.motion?light*b:0
  blades.forEach((c,i)=>{
   c.visible=bright>.01
   c.scale.setScalar(bright*(i===0?1.54:1.05+.34*sin(i*3.8))*(k===2?1.32:1))
  })
  flame.material.opacity=1.45*bright
  wash.material.opacity=.59*bright
  flash.material.opacity=fx.motion?.81*b*pulse(age,.1):0
  color(edge,brass,white,feel?windowAt(age,.18)*b:0)
  sparks(age,fx.motion?Math.round(58*b):0,amber,1.03,.78,.73,13)
  fx.shake=fx.motion?shake*.0023*slide:0
  fx.light=1+bright*.28
 }}
}

// 25 · Fixed results keep replays comparable when changing the treatment.
function payout(p){
 const random=rng(25)
 const coins=many(19,i=>{
  const coin=group(p)
  cyl(coin,.132,.041,brass,0,0,0,14)
  cyl(coin,.101,.046,flat(gold),0,0,0,12)
  return {coin,side:i%2?1:-1,v:random(),w:random(),delay:random()*.417}
 })
 return (age,strength)=>{
  coins.forEach(({coin,side,v,w,delay},i)=>{
   const u=age-delay
   const y=u*(4.9+v*2.24)-8.65*u*u
   coin.visible=i<coins.length*strength&&u>=0&&y>=-.09
   if(!coin.visible)return
   coin.position.set(side*(.369+u*(.91+w*1.76)),y,.561+v*u)
   coin.rotation.set(u*11,v+u*7,u*17)
   coin.scale.setScalar(clamp(y*4+.39))
  })
 }
}
function slots(p){
 const g=stage(p,.413),cab=group(g),handle=group(cab,1.559,1.461,0)
 box(cab,3.192,.375,1.489,black,0,.263,0,.145)
 box(cab,3.116,.075,1.472,brass,0,.431,0,.034)
 box(cab,2.965,2.647,1.205,gunmetal,0,1.706,0,.18)
 box(cab,2.862,2.508,1.218,black,0,1.72,.086,.156)
 box(cab,2.741,1.377,.247,brass,0,1.846,.723,.062)
 box(cab,2.617,1.254,.284,ink,0,1.846,.742,.053)
 for(const s of pair){
  box(cab,2.624,.238,.403,black,0,1.846+s*.631,.824)
  box(cab,2.587,.034,.075,flat(gold),0,1.846+s*.553,1.032,.009)
  box(cab,.09,.912,.02,flat(ruby),s*1.205,1.846,.977)
 }
 box(cab,2.645,.396,.66,black,0,.835,.848,.097)
 box(cab,1.747,.114,.035,ink,0,.777,1.175)
 box(cab,1.74,.036,.064,brass,0,.71,1.18,.009)
 for(let i=0;i<3;i++)cyl(cab,.102,.068,i===1?cherry:brass,.282*(i-1),1.041,1.007,18)
 barrel(cab,.211,.332,brass,1.506,1.461)
 cyl(handle,.056,1.333,steel,0,.641)
 ball(handle,.201,mat(cherry,.39,.248),0,1.323)
 box(cab,2.326,.608,.693,brass,0,3.169,.232,.111)
 box(cab,2.225,.482,.726,ink,0,3.165,.232,.111)
 for(const side of pair){
  const loop=mesh(cab,new T.TorusGeometry(.185,.04,7,28),flat(gold),side*.177,3.178,.638)
  loop.scale.y=.786;loop.rotation.z=side*.373
 }
 const bulbs=many(12,i=>disc(cab,.046,.052,flat(gold),Math.floor(i/6)*1.23-.851+i%6*.094,3.165,.613,10))
 const reels=many(3,i=>{
  const reel=group(cab,(i-1)*.781,1.846,.453)
  barrel(reel,.418,.703,ink,0,0)
  for(let j=0;j<4;j++){
   const face=group(reel);face.rotation.x=j*PI/2
   box(face,.717,.913,.064,white,0,0,.434,.024)
   if(j===0||j===3){
    const m=flat(j===0?cherry:ink)
    box(face,.469,.119,.04,m,0,.231,.48,.016)
    box(face,.128,.585,.04,m,.013,-.041,.48,.019).rotation.z=-.52
   }else if(j===2){
    disc(face,.253,.038,brass,0,0,.485)
    disc(face,.19,.045,flat(honey),0,0,.492)
    box(face,.146,.146,.026,champagne,0,0,.52).rotation.z=.785
   }else box(face,.363,.363,.05,flat(cherry),0,0,.487).rotation.z=.785
  }
  return reel
 })
 const win=glow(cab,3.12,amber,0,0,3.166,.953),coins=payout(group(cab,0,.761,.829))
 return {duration:3.75,draw({t,p:[gap,brake,pay],fx,feel,play,reduce}){
  const delay=gap*.001,final=.842+2*delay,age=t-final
  handle.rotation.x=reduce?0:1.24*sin(PI*clamp(t/.527))
  reels.forEach((reel,i)=>{
   const at=final-(2-i)*delay,u=clamp((t-.188)/(at-.188))
   const turn=reduce?(u>=1?1:0):1-(1-u)**1.42
   reel.rotation.x=(1-turn)*(i===1?PI:PI*.5)+turn*tau*(i+1)+(fx.motion?.0061*brake*spring(t-at,5,10):0)
   play('reel'+i,at,'clack',.86,(i-1)*.41,.85+i*.11)
  })
  const gain=feel?windowAt(age,1.04)*pay*.01:0
  bulbs.forEach((lamp,i)=>color(lamp,brass,champagne,gain*(fx.motion?.56+.48*cos(i*2+age*17):1)))
  cab.position.y=fx.motion?.137*gain*spring(age,2.5,4):0
  win.material.opacity=.65*gain
  coins(age,fx.motion?gain:0)
  play('pull',.08,'clack',.73)
  play('spin',.258,'whoosh',.67)
  play('prize',final+.053,'coin',pay*.009)
  play('fall',final+.277,'clank',pay*.004,0,1.414)
 }}
}
function die(p,body,dots){
 const g=group(p)
 box(g,1.106,1.106,1.106,body,0,0,0,.134)
 const uv=[[-1,-1],[1,1],[1,-1],[-1,1],[1,0],[-1,0],[0,0]]
 const faces=[[6,0,0],[1,0,PI],[2,0,PI/2],[5,0,-PI/2],[4,-PI/2,0],[3,PI/2,0]]
 for(const [count,x,y] of faces){
  const face=group(g);face.rotation.set(x,y,0)
  const indices=[[6],[0,1],[0,1,6],[0,1,2,3],[0,1,2,3,6],[0,1,2,3,4,5]][count-1]
  for(const i of indices)disc(face,.085,.014,dots,uv[i][0]*.281,uv[i][1]*.281,.555,16)
 }
 return g
}
function dice(p){
 const g=stage(p,.483),wave=shock(group(g,0,.321,0))
 cyl(g,1.968,.245,black,0,.136,0,64,2.046)
 cyl(g,1.867,.064,0x452333,0,.286,0,64)
 ring(g,1.912,.098,brass,.318)
 ring(g,1.698,.012,flat(champagne),.322)
 const dice=[die(g,white,ink),die(g,black,gold)]
 const dust=pair.map(x=>burst(group(g,x*.794,.331,0),40))
 const shadows=pair.map(x=>haze(g,.962,.33,0,.78,true))
 return {duration:2.667,draw({t,p:[height,kick,sparks],fx,play,reduce}){
  dice.forEach((d,i)=>{
   const side=pair[i],at=.738+i*.118,age=t-at,progress=clamp(t/at)
   const rebound=fx.motion?kick*.01:0
   const flight=4*progress*(1-progress)
   const lift=reduce?0:flight*(.911+.012*height)+rebound*.562*max(0,spring(age,1.82,3.85))
   d.position.set(side*(.798+.174*flight),.886+lift,side*.252)
   d.rotation.set(reduce?0:tau*(i+1)*progress+.21*rebound*spring(age,3.46,5.4),side*.207+tau*(reduce?0:progress),reduce?0:side*tau*progress)
   shadows[i].position.z=d.position.z
   shadows[i].material.opacity=.82/(1+lift*2)
   dust[i](age,fx.motion?sparks*.373:0,gold,.676,.74,.79)
   play('die'+i,at,'clack',.84,side*.451,1.22)
   play('bounce'+i,at+.251,'tick',.481*rebound,side*.46)
  })
  wave(t-.856,fx.motion?kick*.009:0)
  fx.shake=fx.motion?kick*.00132*pulse(t-.856,.135):0
  play('throw',.111,'whoosh',.53)
  play('pair',1.235,'coin',.538)
 }}
}
function roulette(p){
 const g=stage(p,.605),rack=group(g,0,1.19,0)
 rack.rotation.x=.481
 cyl(g,.942,1.094,gunmetal,0,.548,0,40,1.247)
 cyl(g,1.339,.144,brass,0,.083,0,48)
 cyl(rack,2.04,.291,black,0,0,0,64,1.918)
 ring(rack,2.032,.131,brass,.157)
 const platter=group(rack,0,.161,0)
 cyl(platter,1.827,.094,ink,0,0,0,64)
 cyl(platter,.926,.237,gunmetal,0,.117,0,54,1.116)
 ring(platter,.944,.041,flat(gold),.243)
 const sectors=many(24,i=>{
  const holder=stage(platter,tau*i/24)
  const m=i%2?cherry:0x242934
  const tile=box(holder,.324,.041,.548,flat(m),0,.063,1.443,.013)
  const ridge=stage(holder,PI/24)
  box(ridge,.026,.073,.587,brass,0,.093,1.441,0)
  box(holder,.047,.029,.121,champagne,0,.101,1.641,0)
  return {tile,m}
 })
 cyl(platter,.273,.352,brass,0,.39,0,28,.471)
 cyl(platter,.117,.438,steel,0,.621)
 ball(platter,.148,gold,0,.876)
 for(let i=0;i<2;i++){
  const spoke=stage(platter,i*PI/2)
  barrel(spoke,.049,1.36,brass,0,.709)
  for(const x of pair)ball(spoke,.097,champagne,x*.637,.709,0)
 }
 const marble=ball(rack,.114,white)
 const glowBall=glow(rack,1.323,amber,0)
 const dust=burst(group(rack,0,.302,0),59)
 return {duration:3.47,draw({t,p:[speed,bounce,shine],feel,fx,play,reduce}){
  const end=2.034,age=t-end,v=clamp(t/end),travel=1-(1-v)**2
  const turns=1+speed*.01
  const angle=(reduce?0:(1-travel)*tau*(turns+1))+PI/4
  platter.rotation.y=reduce?0:tau*turns*(travel-1)
  const radius=1.802-.415*smooth((v-.613)/.387)
  const skip=fx.motion?bounce*.0047*max(0,spring(age,4.78,6.88)):0
  marble.position.set(sin(angle)*radius,.374+skip,cos(angle)*radius)
  glowBall.position.copy(marble.position)
  const win=feel?shine*.01*windowAt(age,.791):0
  glowBall.material.opacity=win
  sectors.forEach(({tile,m},i)=>color(tile,m,gold,i===3?win:0))
  dust(age,fx.motion?win*56:0,gold,.93,.72,.77)
  play('roll',0,'whoosh',.65)
  for(let i=0;i<13;i++)play(i,.233+1.76*(1-sqrt(1-i/12)),'tick',.42,sin(i*1.41)*.64,1.565-.035*i)
  play('drop',end,'clack',.692)
  play('win',end+.19,'coin',shine*.008)
 }}
}

function station(name,icon,actions){
 return actions.map(([action,description,controls,make],k)=>[name,icon,description,action,controls,(p,o,params,view,reading,triggerFrom)=>make(p,o,k,view,triggerFrom)])
}
const gunControls=[['Recoil',76],['Flash & sparks',87],['Camera kick',48]]
export const actionStations=[
 station('Firearms','pistol',[
  ['Fire pistol','Watch the slide kick back, a casing spin away and the plate ring on impact.',gunControls,firearms],
  ['Fire burst','Compare three rapid rifle shots as recoil and impacts overlap.',gunControls,firearms],
  ['Fire shotgun','Follow the spread across the plate and listen for the pump on recovery.',gunControls,firearms]
 ]),
 station('Vehicles','car',[
  ['Boost','Run through four gears, hit boost, then watch the nose dive as the tires skid to a stop.',[['Throttle',87],['Weight shift',84],['Exhaust',92]],vehicles],
  ['Run trail','Climb the dirt ridges, take a small jump off the ramp and brake to a stop.',[['Jump height',84],['Compression',81],['Dust',86]],vehicles],
  ['Drift','Build speed on the straight, slide through the bend and catch the rear tires on the way out.',[['Speed',79],['Body roll',83],['Tire smoke',91]],vehicles]
 ]),
 station('Casino','dice',[
  ['Spin reels','Stop the reels in sequence and compare the jackpot lights and coin shower.',[['Stop interval',223,{min:115,max:365,step:1,unit:' ms'}],['Reel bounce',72],['Payout',92]],slots],
  ['Roll dice','Compare the two landings, second bounce and gold sparks on a matching pair.',[['Throw height',75],['Bounce',76],['Sparks',84]],dice],
  ['Spin wheel','Watch the ball slow into the winning pocket and feel the ticks spread apart.',[['Spin speed',85],['Ball bounce',78],['Pocket glow',87]],roulette]
 ])
]
