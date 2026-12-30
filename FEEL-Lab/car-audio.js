// The launch, upshifts and throttle lift follow the sprung body's pitch cues.
// Generate once per AudioLab. Clock offsets support shortcuts and unmute.
import {hz,lowpass,source,ramp,resonator} from './audio-synthesis.js'
import {boostRun,runUp,driftEnd} from './vehicle-timing.js'
const {PI,sin,exp,tanh,floor}=Math
const tau=2*PI
const {shifts,boost,brake,stop:standstill,duration}=boostRun
const cut=(t,at)=>ramp(t,at-.029,at+.014)*ramp(t,at+.119,at+.031)

function coupeRate(t){
 let rate=61+203*ramp(t,.08,shifts[0])
 for(const [i,at] of shifts.entries()){
  const drop=113-14*i
  rate-=drop*ramp(t,at-.014,at+.102)
  rate+=(drop-(i===2?37:0))*ramp(t,at+.102,shifts[i+1]??boost)
 }
 return rate+114*ramp(t,boost,boost+.96)-273*ramp(t,brake,standstill-.27)
}

function rev(ctx,drift){
 const bass=lowpass(31),muffler=lowpass(drift?420:270),intake=lowpass(1290)
 const chamber=resonator(drift?432:308,.0031),air=lowpass(430)
 const bank=drift?[1,.81,.94,.74]:[1,.39,.95,.54,.59,.95,.43,.87]
 let phase=0,fire=1,jitter=0
 return source(ctx,drift?5.47:duration-.16,drift?623:119,(t,r,n)=>{
  const idle=drift?ramp(t,4.36,driftEnd):ramp(t,standstill-.32,standstill)
  const stop=drift?ramp(t,4.72,5.43):ramp(t,standstill+.14,duration-.2)
  const accelerate=ramp(t,.08,runUp),lift=drift?ramp(t,3.42,driftEnd):ramp(t,brake,brake+.176)
  const rpm=drift?47+139*accelerate+(18*sin(13*t)+7*sin(28*t))*ramp(t,runUp,runUp+.33)*(1-lift)-125*lift:
   coupeRate(t)
  const rate=rpm*(1-idle)+(drift?54:68)*idle-22*stop+1.4*sin(21*t)
  const previous=floor(phase)
  phase+=(rate+jitter)/hz
  if(floor(phase)!==previous){
   fire=bank[floor(phase)%bank.length]*(.83+.34*r())
   jitter=(r()-.5)*(drift?8:5)
  }
  const pressure=fire*exp(-5.5*(phase-floor(phase)))
  const combustion=pressure*(1+.88*n)
  const low=muffler(combustion+.37*n)
  const rasp=intake(combustion)-low
  const harmonics=.25*sin(tau*phase/2)+.135*sin(tau*phase/4+.49)
  const growl=tanh(4.2*(low-bass(low))+1.1*rasp+.36*chamber(combustion)+harmonics)
  const throttle=drift?1-.15*sin(t*19)**4-.19*cut(t,runUp+.92):
   1-.54*cut(t,shifts[0])-.59*cut(t,shifts[1])-.49*cut(t,shifts[2])
  const load=(.33+.67*ramp(t,.11,.411)-.67*lift)*throttle*(drift?.83:.88+.21*ramp(t,boost,boost+.19)*(1-lift))
  return (.592*growl+.44*air(n))*load*ramp(t,0,.083)*(1-stop)
 })
}
export const boostMotor=ctx=>rev(ctx,false)
export const driftMotor=ctx=>rev(ctx,true)

// A deep open exhaust with a short double crack on fuel cut, and a
// filtered rush of air that falls away as the throttle closes.
export function exhaust(ctx){
 const low=lowpass(213),pipe=resonator(122,.007),valve=lowpass(3280),high=lowpass(804)
 let spool=0
 return source(ctx,brake+.34,74,(t,r,n)=>{
  const surge=ramp(t,boost,boost+.14)*ramp(t,brake+.038,brake)
  const blow=ramp(t,.174,.402)*ramp(t,brake+.12,brake)*(.45+1.08*surge)
  const hot=low(n),hiss=valve(n)-high(n)
  spool+=(480+489*ramp(t,.2,boost)+773*ramp(t,boost,boost+.87)-1100*ramp(t,brake,brake+.32))/hz
  let pop=0,vent=0
  for(const at of shifts){
   const age=t-at
   if(age<0)continue
   pop+=exp(-30*age)+(age>.057?.54*exp(-48*(age-.057)):0)
   vent+=ramp(age,0,.031)*exp(-age*13)*(.78+.22*sin(107*age))
  }
  const rush=surge*(.27+.58*exp(-6*Math.max(0,t-boost)))+.48*ramp(t,brake,brake+.023)*ramp(t,brake+.3,brake)
  const bark=pipe(n)*.37+hot*2.3
  return tanh((.19*blow+1.48*pop)*bark+.34*pop*n+(.08*blow+.61*vent+rush)*hiss+.037*blow*sin(tau*spool))
 })
}

// Independent contact tones wander around a noisy rubber scrub. Break the
// sustained squeal momentarily as the car catches, then fade back to grip.
export function tireSqueal(ctx){
 const road=lowpass(410),rubber=lowpass(2910),surface=lowpass(6800)
 const grain=lowpass(56),whine=resonator(1520,.0016)
 let a=0,b=0
 return source(ctx,2.29,437,(t,r,n)=>{
  const slip=ramp(t,0,.407)*ramp(t,2.106,1.504)
  const bite=1-.57*cut(t,.942)-.37*cut(t,1.497)
  const chatter=grain(n)
  const pitch=786+slip*(339+88*sin(10.64*t)+32*sin(32*t))+chatter*240
  a+=(pitch+59*n)/hz
  b+=(pitch*1.153+63*sin(18.1*t)+95*n)/hz
  const howl=sin(tau*a)+.65*sin(tau*b)+.24*sin(tau*(2*a+.06*sin(72*t)))
  const lo=road(n),mid=rubber(n)-lo
  const scrape=.31*(surface(n)-mid-lo)+.49*mid+.58*lo+.11*whine(n)
  return tanh(scrape+howl*(.405+.08*sin(38*t)+chatter*.63)*bite)*slip*.86
 })
}

// Two tires catch at different rates. The squeal drops in pitch and
// breaks up into a short, low scrub as the car runs out of speed.
export function brakeSkid(ctx){
 const length=standstill-brake
 const road=lowpass(460),tread=lowpass(3260),grain=lowpass(72),rubber=resonator(1210,.0019)
 let a=0,b=0
 return source(ctx,length+.12,112,(t,r,n)=>{
  const speed=1-ramp(t,.12,length),grit=grain(n)
  const pitch=566+492*speed+46*sin(t*19)+213*grit
  a+=(pitch+91*n)/hz
  b+=(pitch*1.13+54*sin(31*t)+73*n)/hz
  const howl=.39*sin(tau*a)+.28*sin(tau*b)*ramp(t,.085,.17)+.087*sin(2*tau*a)
  const squeal=howl*ramp(t,.025,.125)*ramp(t,length-.025,length-.32)*(.89+.15*sin(37*t)+grit)
  const rasp=.44*tread(n)+.84*road(n)+.11*rubber(n)
  const bite=.52*sin(tau*(56*t+.51*(1-exp(-38*t))))*exp(-17*t)
  return tanh(bite+squeal+rasp*(.7+.36*speed))*ramp(t,length+.045,length-.119)
 })
}
