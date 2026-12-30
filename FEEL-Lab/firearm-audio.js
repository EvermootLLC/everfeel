// Original sounds for the three Station 23 demonstrations.
// Pressure pulse, turbulent discharge, receiver travel and outdoor reflections.
import {source,hz,lowpass,resonator,ramp} from './audio-synthesis.js'
const {PI,exp,sin,tanh}=Math
const decay=(t,start,length)=>t<start?0:exp((start-t)/length)

function report(ctx,k,seed){
 const rifle=k===1,heavy=k===2
 const bass=lowpass(178),mid=lowpass(1200),air=lowpass(7300)
 const chest=resonator([153,126,87][k],.012),bore=resonator([680,944,392][k],.003)
 const action=resonator(2420,.0023),body=resonator(1020,.0048)
 const rate=[85,72,52][k],length=[.061,.057,.098][k]
 const dry=source(ctx,[.91,.78,1.21][k],seed,(t,r,noise)=>{
  const lo=bass(noise),m=mid(noise),hi=air(noise)
  const crack=(hi-m)*2.25*exp(-t*(rifle?99:142))
  const blast=(1.66*(m-lo)+.47*bore(noise))*exp(-t/(length*.54))
  const thrust=sin(2*PI*(rate*t+1.21*(1-exp(-97*t))))*exp(-t/(length*.62))
  const punch=(2.5*lo+.51*chest(noise))*exp(-t/length)
  const discharge=tanh(crack+blast+punch+1.56*thrust)
  // The pistol slide and rifle bolt close in the gap before the target hit.
  const latch=.58*decay(t,.021,.007)+decay(t,rifle?.054:.074,.01)
  const cycle=heavy?0:latch*(.35*action(noise)+.3*body(noise)+.42*hi)
  return discharge+.49*cycle
 })
 // Early returns are discrete. Distant, dark reflections disperse into a tail.
 const pcm=dry.getChannelData(0),original=pcm.slice()
 const wall=lowpass(2300),far=lowpass(920)
 const taps=[.027,.049,.083,.137,.183,.27,.341,.463].map(t=>Math.round(t*hz))
 for(let i=0;i<pcm.length;i++){
  const hit=j=>i>=taps[j]?original[i-taps[j]]:0
  const early=wall(.37*hit(0)-.27*hit(1)+.22*hit(2))
  const late=far(.16*hit(3)+.113*hit(4)-.092*hit(5)+.055*hit(6)+.033*hit(7))
  pcm[i]=.97*tanh(1.25*pcm[i]+early+(heavy?1.58:1)*late)
 }
 return dry
}

const pistol=ctx=>report(ctx,0,461)
const rifleA=ctx=>report(ctx,1,81)
const rifleB=ctx=>report(ctx,1,238)
const rifleC=ctx=>report(ctx,1,715)
const shotgun=ctx=>report(ctx,2,931)
const burst=[rifleA,rifleB,rifleC]

function steelPlate(ctx){
 const bell=resonator(1137,.062),rim=resonator(2731,.043),mount=resonator(406,.039)
 const strike=lowpass(4900)
 return source(ctx,.46,77,(t,r,n)=>{
  const hit=n*exp(-370*t)
  return tanh(1.68*strike(n)*exp(-83*t)+1.26*mount(hit)+1.84*bell(hit)+1.33*rim(hit))
 })
}

function pump(ctx){
 const rail=lowpass(3200),stop=resonator(710,.009),lock=resonator(1624,.005)
 return source(ctx,.466,196,(t,r,n)=>{
  const slide=ramp(t,0,.035)*ramp(t,.137,.096)+.72*ramp(t,.154,.192)*ramp(t,.295,.248)
  const clicks=.65*decay(t,0,.012)+decay(t,.109,.017)+.54*decay(t,.153,.009)+1.25*decay(t,.265,.016)+.82*decay(t,.287,.009)
  const friction=slide*(.29+.14*sin(740*t+33*sin(18*t)))
  return tanh(rail(n)*(friction+clicks)+(.82*stop(n)+.4*lock(n))*clicks)
 })
}

function casing(ctx,shell){
 const rim=resonator(shell?1240:3948,.014),edge=resonator(shell?684:5600,.009)
 const grit=lowpass(shell?1020:6200)
 return source(ctx,.39,402,(t,r,n)=>{
  const hits=decay(t,0,.006)+.55*decay(t,.084,.006)+.34*decay(t,.133,.007)+.18*decay(t,.164,.009)
  return tanh(.8*rim(n*hits)+.68*edge(n*hits)+1.6*grit(n)*hits)
 })
}
const brass=ctx=>casing(ctx,false),spentShell=ctx=>casing(ctx,true)

export function fireSound(play,k,i,at,t){
 const heavy=k===2,rapid=k===1
 // A long frame can cross two shot times. Do not stack a stale report on its successor.
 if(!rapid||t-at<.188)play('shot'+i,at,heavy?shotgun:rapid?burst[i]:pistol,
  heavy?1.52:rapid?1.11:1.24,-.16,rapid?[1.02,.982,1][i]:1)
 if(!rapid||t-at<.28)play('strike'+i,at+.092,steelPlate,heavy?.54:.42,.55,heavy?.83:1-.035*i)
 if(heavy)play('pump',at+.318,pump,.86,-.25)
 play('brass'+i,at+(heavy?1.15:.79),heavy?spentShell:brass,heavy?.32:.195,-.49,1-.063*i)
}
