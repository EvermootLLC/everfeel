import {T,clamp,group,box,mat,flat,ring,cyl,black,gold,cubePanel,steel,free} from './rig.js'
import {exhibit} from './motion.js'
import {gunmetal} from './palette.js'
function objects({root,id,say}){
 const stage=group(root);stage.rotation.y=.605
 const target=group(stage,0,1.46)
 const planar=id===50
 const collision=planar||id===49
 const makeModel=()=>box(target,1.1,1.1,1.1,collision?gold:cubePanel(),0,0,0,.087)
 const model=makeModel()
 const emitter=new T.EventDispatcher()
 const receivers=[]
 if(id===48||id===56){
  for(const x of [-1.51,1.51]){
   const receiver=cyl(stage,.26,1,steel,x,.5)
   receivers.push(receiver)
   emitter.addEventListener('level',e=>{
    receiver.scale.y=.5+e.value*2.45;receiver.position.y=receiver.scale.y*.5
   })
  }
 }
 const probe=collision?box(stage,.36,.36,planar?.035:.36,0xff9b28,-1.8,1.46):null
 if(collision){
   model.scale.set(.26,2,planar?.045:1)
   model.material.transparent=true
 }
 const spawned=[]
 function remove(){
   while(spawned.length)free(spawned.pop())
 }
 function rebuild(){
   if(id===51&&!target.children.length)makeModel()
   remove()
 }
 let destroyed=false
 return {reset(){rebuild();destroyed=false},draw({u,m,value,time,active,power,reduce,progress}){
   const enabled=active&&u>=value/100
   switch(id){
    case 48:case 56:{
     const v=id===48?m:power*(.5-.5*Math.cos(6*Math.PI*u))
     emitter.dispatchEvent({type:'level',value:v})
     target.rotation.y=v*Math.PI
     say('Channel A · '+v.toFixed(2)+' → '+receivers.length+' receivers');break
    }
    case 49:case 50:{
     const solid=!active||value===2
     model.material.opacity=solid?1:value===1?.5:.17
     const x=-1.86+progress*3.72
     const intersects=Math.abs(x)<=.323
     probe.position.x=solid?Math.min(-.323,x):x
     if(!planar)probe.rotation.z=-probe.position.x
     say((planar?'2D':'3D')+' · '+(solid?(x>=-.323?'Blocked':'Solid'):value===1?(intersects?'Trigger entered':'Trigger'):'Disabled'));break
    }
    case 51:
     if(enabled&&!destroyed){free(target.children[0]);destroyed=true}
     if(!enabled&&destroyed){rebuild();destroyed=false}
     say('Live objects · '+target.children.length);break
    case 52:
     if(!enabled&&!reduce)target.rotation.y=time*2.1
     say(enabled?'Rotation disabled':'Rotation enabled');break
    case 53:target.position.y=1.4+Math.sin(u*Math.PI)*power*1.16;say('Height '+target.position.y.toFixed(2));break
    case 54:{
     const count=active?Math.ceil(u*value):0
     while(spawned.length>count)free(spawned.pop())
     while(spawned.length<count){
       const a=spawned.length*2.4
       spawned.push(box(stage,.31,.31,.31,steel,1.58*Math.sin(a),1.46+Math.cos(a)*.91,.65*Math.cos(a)))
     }
     say(count+' spawned');break
    }
    case 55:model.layers.set(enabled?1:0);say(enabled?'Layer 1 · excluded':'Layer 0 · visible');break
    case 57:model.material.roughness=1-m;model.material.metalness=m;model.material.emissive.set(gold).multiplyScalar(m*.52);model.material.emissiveIntensity=1;say('Metalness '+m.toFixed(2));break
    case 58:target.visible=!enabled;say(target.visible?'Object active':'Hidden · object retained')
   }
 }}
}
function debug({root,id,say,overlay}){
 const {g}=exhibit(root)
 const label=document.createElement('div')
 label.className='badge';overlay.append(label)
 let angle=0
 return {fire({value}){
    if(id===40)console[value?'info':'log']('EverFeel · debug cue received')
 },draw({u,value,dt,active,reduce,studio,age,duration}){
   const paused=id===38&&active&&u>0&&u<value/100
   if(studio)angle=reduce?0:Math.max(0,age-(id===38?duration*value/100:0))*1.94
   else if(!paused&&!reduce)angle+=dt*1.94
   g.rotation.y=angle
   label.hidden=!active
   label.textContent=id===38?(paused?'Local clock paused':'Running'):id===39?['Note · check timing','Note · review camera','Note · compare mix'][value]:'Logged to browser console'
   say(label.textContent)
 }}
}
function relay({root,id,say}){
 const stage=group(root);stage.rotation.y=.605
 const hub=new T.EventDispatcher(),players=[]
 let route=0
 for(let i=0;i<3;i++){
  const x=(i-1)*1.36
  cyl(stage,.52,.25,black,x,.14)
  const shape=box(stage,.84,.84,.84,mat(gunmetal),x,.91,0,.084)
  const light=ring(stage,.47,.039,flat(steel),.267);light.position.x=x
  const player={
   shape,light,at:Infinity,until:Infinity,
   run(at,until=at+.28){this.at=at;this.until=until},
   reset(){this.at=Infinity;this.until=Infinity},
   draw(t,reduce){
    const on=t>=this.at&&t<this.until
    const u=on?clamp((t-this.at)/(this.until-this.at)):0
    const gain=on?Math.sin(Math.PI*u):0
    shape.position.y=.91+(reduce?0:gain*1.25)
    shape.rotation.y=reduce?0:Math.PI*gain*.56
    light.material.color.set(on?gold:steel)
    shape.material.color.set(on?gold:gunmetal)
    return on
   }
  }
  players.push(player)
  hub.addEventListener(['ready','collect','finish'][i],()=>player.run(0,1))
 }
 let plan=[]
 function reset(){players.forEach(x=>x.reset());plan=[]}
 function fire({value}){
   reset()
   const [a,b,c]=players
   switch(id){
    case 41:hub.dispatchEvent({type:['ready','collect','finish'][value]});break
    case 42:{
     const random=root.userData.random||Math.random
     route=random()<value/100?0:1+Math.floor(random()*2)
     hub.dispatchEvent({type:['ready','collect','finish'][route]});break
    }
    case 43:{
     const order=['ready','collect','finish']
     if(value)order.reverse()
     plan=order.map((type,i)=>[.31*i,()=>hub.dispatchEvent({type})]);break
    }
    case 44:players.filter((_,i)=>i<=value).forEach(x=>x.run(0,.99));break
    case 45:players.forEach((x,i)=>x.run(i*value/100,i*value/100+.27));break
    case 46:a.run(0,1);b.run(0,value/100);c.run(0,1);break
    case 47:{const holder={target:players[value]};holder.target.run(.2,1);break}
    case 67:case 68:{
      const sequence=[0,1,2]
      for(let i=1;i<value;i++)sequence.push(...(id===68?[1,2]:[0,1,2]))
      plan=sequence.map((j,i)=>[i/sequence.length,()=>players[j].run(i/sequence.length,(i+1)/sequence.length)])
      break
    }
    case 73:case 74:{
      a.run(0,.45)
      const at=(id===73?.45:0)+value/100
      b.run(at,at+.21);c.run(at+.13,at+.32);break
    }
   }
 }
 return {reset,fire,draw({u,active,reduce}){
   while(active&&plan.length&&plan[0][0]<=u)plan.shift()[1]()
   const rows=players.map((x,i)=>x.draw(active?u:-1,reduce)?'ABC'[i]:'·')
   say((id===42?'Picked '+('ABC'[route])+' · ':'')+rows.join('  ')+'   '+Math.round(u*100)+'%')
 }}
}
export function registerFlow(d){
 d(38,'Pause the exhibit clock while the lab keeps running.',debug,['Resume at',58],2300,'Local debugger')
 d(39,'Display an annotation without changing the animation.',debug,['Note',0,['Timing','Camera','Mix']])
 d(40,'Write one entry to the browser console.',debug,['Level',0,['Log','Info']])
 const descriptions=[
  ['Dispatch a named event to one listener.',['Event',0,['Ready · A','Collect · B','Finish · C']]],
  ['Choose a listener with a weighted draw.',['Chance of A',50]],
  ['Dispatch three ordered callbacks.',['Order',0,['A → B → C','C → B → A']]],
  ['Run a group of feedback players together.',['Group',2,['A','A + B','All']]],
  ['Schedule three players with an adjustable gap.',['Step interval',31,{min:12,max:36,unit:'%'}]],
  ['Stop the center player while its neighbors continue.',['Stop B at',35]],
  ['Resolve a target reference, then play a dependent cue.',['Target',1,['A','B','C']]]
 ]
 descriptions.forEach(([desc,c],i)=>d(41+i,desc,relay,c,2200,'Local event graph'))
 const names=['Broadcast a float to both receivers.','Test a 3D collision, trigger or pass-through.','Test a planar collision, trigger or pass-through.','Dispose the mesh and free its resources.','Disable the rotation behavior.','Drive height with a one-shot float envelope.','Instantiate copies around the target.','Move the mesh to a hidden camera layer.','Send a repeating signal to two listeners.','Set material properties over time.','Hide the target without destroying it.']
 names.forEach((desc,i)=>{
   const id=48+i
   d(id,desc,objects,[49,50].includes(id)?['Collision',0,['Disable','Trigger','Solid']]:[51,52,55,58].includes(id)?['Switch at',32]:id===54?['Copies',7,{min:1,max:12,unit:''}]:['Amount',85])
 })
 d(67,'Repeat the complete A → B → C sequence.',relay,['Repeats',3,{min:2,max:6,unit:''}],3200)
 d(68,'Play A once and loop from the B marker.',relay,['Repeats',3,{min:2,max:6,unit:''}],3200)
 const pause=['Pause',17,{min:4,max:22,unit:'%'}]
 d(73,'Wait for A to finish before starting the pause.',relay,pause,2700)
 d(74,'Pause the sequence while A is still playing.',relay,pause,2700)
}
