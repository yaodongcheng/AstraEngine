function marketEmergency(sim){
 const {createFireWorld,fireAppearance}=firePhysics
 const b=sim.eight[0]
 const sites=[b.at(2.71,7.2),b.at(2.68,5.31),b.at(1.68,5.31)].map(([x,y],i)=>({
  x,y,z:ground(x,y)+(i?1.4:.65),material:i?'timber':'stall'
 }))
 const events=[],ember=sim.ember=new Float32Array(4)
 const forge=forgeSignals(sim)
 let scene,world,age=0,remainder=0,manual=false
 const sprays=createPailFlights(q=>{
  q.burning=Array.from(world.burning)
  for(const i of q.burning)world.water(i,i===0?.92:.63,q.uid)
 })
 function start(){
  sprays.clear()
  if(!scene)scene=lanternPass()
  age=0;remainder=0;events.length=0;manual=false
  world=createFireWorld({sites,materials:{stall:{duration:84,growth:2.8,output:.8},timber:{duration:116,growth:7,threshold:1.6}},
   range:2.7,transfer:.15,wind:[.2,.36],emit:e=>{events.push(e);if(events.length>128)events.shift()}},firePhysics)
  world.ignite(0,'四条')
  sim.fire=[sites[0].x,sites[0].y]
 }
 function douse(a,x,y){
  if(!world||!sim.fire||hypot(x-sim.fire[0],y-sim.fire[1])>4)return
  const {z}=sites[0]
  sprays.release(a.uid,bucketLip(a,sim.rig.human.index.ik_hand_gun),[x,y,z],age)
 }
 sim.douse=douse
 function work(eye){
  if(!world&&scene)scene.sprites.length=0
  if(!forge.sample(eye))return
  if(!scene)scene=lanternPass()
  if(!world)scene.setTime(sim.clock)
  forge.scatter(scene.emit)
 }
 function tick(dt){
  if(!world)return
  age+=dt;remainder+=dt
  const {sprites,emit}=scene
  sprites.length=0;scene.setTime(age)
  sim.info.drops=sprays.tick(age,emit)
  while(remainder>=world.dt){
   if(weather.rain>.15)for(const i of world.burning)world.water(i,.006*weather.rain,'雨')
   world.step();remainder-=world.dt
  }
  let peak=0,idx=0
  for(const a of world.states){
   const {x,y,z}=sites[a.i]
   const f=a.power
   if(f>peak){peak=f;idx=a.i}
   if(f>.001){
    const heat=fireAppearance(a,{surface:a.i?'wall':'fabric'}).intensity
    const h=a.i?2.8:1.64
    emit(x,y,z+h*.42,.78,h*.65,5,f*.99,a.i+3)
    emit(x+.47,y-.19,z+h*.24,.46,h*.44,5,f*.88,a.i+11)
    emit(x-.32,y-.22,z,.78,.46,8,f*.9,a.i+28)
    emit(x,y,z+.6,1.68,1.85,2,f*.51,0)
    if(a.i)emit(x-.26,y,z+1.55,1.4,.64,6,heat,a.i+75)
    for(let j=0;j<27;j++){
     const q=(age*(.29+.11*cos(j))+j*.371)%1
     emit(x+.39*sin(j*12+q*8)+.82*q*q,y+.33*cos(j*4+q),z+q*4,.017,.037,3,(1-q)*f*2.53,j+1)
    }
   }
   for(let k=0;k<14;k++){
    const v=(age*.124+k/14+a.i*.23)%1,t=v*8.06
    if(t>age||a.start<0||age-t<a.start*.1)continue
    const steam=a.steam,weight=f||max(0,1-(age-a.end*.1)*.38)
    const size=.79+v*3.68
    emit(x+.4*sin(t*1.7)+v*v*5,y+.4*cos(k*3)+v*1.73,z+1.23+t*1.85,size,size*1.14,steam>.1?-1:0,(1-v)*min(1,v*10)*.71*weight,k)
   }
  }
  if(!peak&&world.tick>0)sim.fire=null
  const s=sites[idx]
  ember.set([s.x,s.y,s.z+.84,peak*(.97+.03*cos(age*21.7))])
  sim.info.firePower=peak;sim.info.burning=world.burning.size;sim.info.sprites=sprites.length
  if(world.tick>0&&!peak&&!sprites.length&&!sprays.size)world=null
 }
 function watch(){
  follow(null);release();fixed=null;air=false
  const a=sites[0]
  eye=[a.x-6.9,a.y-6.4,ground(a.x-6.9,a.y-6.4)+1.61]
  yaw=Math.atan2(6.4,6.9);pitch=.052;focal=25;sync()
 }
 function observeThrow(uid){
  const r=sim.byId.get(uid)
  if(!r?.rescue||!r.throwAt)return false
  const [u,v]=r.throwAt,a=sites[0],x=(u+a.x)*.5,y=(v+a.y)*.5
  const angle=Math.atan2(a.y-v,a.x-u)
  for(const turn of [-1.57,1.57,-1.95,1.95,-1.2,1.2,-2.42,2.42]){
   for(const d of [4.08,3.72,3.37]){
    const px=x+d*cos(angle+turn),py=y+d*sin(angle+turn)
    if(!sightline({x:u,y:v},px,py))continue
    follow(null);release();fixed=null;air=false
    eye=[px,py,ground(px,py)+1.41]
    yaw=Math.atan2(y-py,x-px);pitch=Math.atan2(a.z+.43-eye[2],d);focal=22;sync()
    return true
   }
  }
  return false
 }
 const extinguish=()=>{
  if(!world)return
  manual=true
  sprays.clear()
  for(const a of world.states)world.water(a.i,1,'手动复位')
 }
 return {events,sites,start,tick,work,blows:forge.blows,watch,observeThrow,extinguish,pours:sprays.pours,get age(){return age},get manual(){return manual},
  state:()=>world?.states,draw:(...args)=>{if(scene?.sprites.length)scene.draw(...args)}}
}
