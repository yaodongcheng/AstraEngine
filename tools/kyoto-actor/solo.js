// Single resident for the art review. Player locomotion remains the R19e controller.
function resident(nav,site){
 const {atan2,exp}=Math
 const a={id:1,x:site.start[0],y:site.start[1],angle:PI,phase:0,speed:0,strength:0,work:0,greet:0,look:0,eyeLead:0,elevation:0,lod:0}
 a.z=ground(a.x,a.y)
 const info={steps:0,wet:0,printed:0,blocked:0,planned:0,arrivals:0,logic:1,local:1}
 const sim={actor:a,clock:0,info,following:false,running:false,path:[],target:0,mode:'idle',expression:0,expressive:true}
 let nextPlan=0,respond=0
 sim.replyTime=-1
 const walkable=(x,y)=>free(x,y)&&free(x+.18,y)&&free(x-.18,y)&&free(x,y-.18)&&free(x,y+.18)
 function clear(x,y,u,v){
  const count=Math.ceil(hypot(u-x,v-y)/.13)
  let h=ground(x,y)
  for(let i=1;i<=count;i++){
   const r=x+(u-x)*i/count,t=y+(v-y)*i/count,z=ground(r,t)
   if(!walkable(r,t)||abs(h-z)>.41)return false
   h=z
  }
  return true
 }
 function route(x,y,from=a){
  const step=.32,pad=10
  if(clear(from.x,from.y,x,y))return [[x,y]]
  const dx=x-from.x,dy=y-from.y
  if(hypot(dx,dy)>52)return []
  const sx=pad+max(0,Math.ceil(-dx/step)),sy=pad+max(0,Math.ceil(-dy/step))
  const w=2*pad+1+Math.ceil(abs(dx)/step),h=2*pad+1+Math.ceil(abs(dy)/step)
  const coords=k=>[from.x+((k%w)-sx)*step,from.y+(Math.floor(k/w)-sy)*step]
  const start=sy*w+sx,end=start+Math.round(dx/step)+Math.round(dy/step)*w
  const costs=new Float32Array(w*h)
  for(let k=0;k<w*h;k++){
   const [r,t]=coords(k)
   if(walkable(r,t))costs[k]=1+min(.8,depthAt(r,t)*18)
  }
  const result=nav.createGridPlanner(w,h,costs)(start,end,{budget:w*h*2,bias:1})
  if(result.status!=='found')return []
  const points=result.path.slice(1).map(coords).concat([[x,y]])
  let last=[from.x,from.y],waypoints=[]
  for(let i=0;i<points.length;i++){
   if(!clear(...last,...points[i])){
    if(i===0||!clear(...points[i-1],...points[i]))return []
    last=points[i-1];waypoints.push(last)
   }
  }
  waypoints.push([x,y])
  return waypoints
 }
 function plan(p){
  info.planned++
  sim.path=route(...p)
  if(!sim.path.length)info.blocked++
 }
 sim.travel=()=>{
  sim.following=false;respond=0
  sim.target=(sim.target+1)%site.stops.length
  const [x,y]=site.threshold
  const entry=route(x,y),destination=route(...site.stops[sim.target],{x,y})
  info.planned+=2
  if(entry.length&&destination.length)sim.path=entry.concat(destination)
  else plan(site.stops[sim.target])
 }
 sim.reply=()=>{
  if(hypot(a.x-eye[0],a.y-eye[1])>3.3||!clear(a.x,a.y,eye[0],eye[1]))return false
  sim.replyTime=0
  return true
 }
 sim.greet=()=>{
  if(hypot(a.x-eye[0],a.y-eye[1])>5.5||!clear(a.x,a.y,eye[0],eye[1]))return false
  respond=2.3;sim.reply()
  return true
 }
 sim.focus=(dist=2.85,offset=0,lens=27)=>{
  release();fixed=null;air=false
  const q=(!sim.path.length&&a.y>site.threshold[1]?-PI/2:a.angle)+offset,x=a.x+dist*cos(q),y=a.y+dist*sin(q)
  if(!free(x,y))return false
  eye=[x,y,ground(x,y)+1.61];yaw=q+PI;pitch=atan2(a.z+(dist>1.6?.9:1.526)-eye[2],dist)
  focal=lens;sync();return true
 }
 sim.hour=h=>{weather.s.minutes=h*60;solar=null}
 sim.tick=dt=>{
  const t=performance.now()
  sim.clock+=dt
  if(sim.replyTime>=0){sim.replyTime+=dt;if(sim.replyTime>1.45)sim.replyTime=-1}
  respond=max(0,respond-dt)
  const dx=eye[0]-a.x,dy=eye[1]-a.y,d=hypot(dx,dy)
  if(sim.following&&sim.clock>=nextPlan&&!air&&d>1.72&&d<48){
   nextPlan=sim.clock+.65
   plan(eye.slice(0,2))
  }
  if(sim.following&&d<1.52)sim.path.length=0
  let target=sim.path[0]
  const near=d<2.1,stop=respond>0
  if(target&&hypot(a.x-target[0],a.y-target[1])<.12){
   sim.path.shift();target=sim.path[0]
   if(!target)info.arrivals++
  }
  let course=target&&!stop?atan2(target[1]-a.y,target[0]-a.x):near||stop?atan2(dy,dx):a.y>site.threshold[1]?-PI/2:a.angle
  let delta=atan2(sin(course-a.angle),cos(course-a.angle))
  // Let the gaze lead. Do not pivot the feet for a small change in bearing.
  const attend=!target&&!stop&&near
  const turn=attend?Math.sign(delta)*max(0,abs(delta)-.38):delta
  const step=max(-dt*3.5,min(dt*3.5,turn))
  a.turnRate=dt>0?step/dt:0
  a.lastTick=sim.clock
  a.angle+=step
  const ahead=attend?delta-step:delta*.5
  a.look+=(min(.5,max(-.5,ahead))-a.look)*(1-exp(-dt*6))
  a.eyeLead=attend?ahead-.84*a.look:a.look*.4
  const elevation=attend?min(.19,max(-.23,atan2(eye[2]-a.z-1.575,d))):0
  a.elevation+=(elevation-a.elevation)*(1-exp(-dt*5))
  const limit=a.y>site.threshold[1]-.4?.82:sim.running?3.16:1.21
  let speed=target&&!stop?min(limit,3.2*hypot(target[0]-a.x,target[1]-a.y))*max(0,cos(delta)):0
  if(d<.68&&dx*cos(a.angle)+dy*sin(a.angle)>0)speed=0
  a.speed+=max(-dt*6,min(dt*3.4,speed-a.speed))
  const dist=a.speed*dt,x=a.x+cos(a.angle)*dist,y=a.y+sin(a.angle)*dist
  const phase=a.phase
  if(dist>0&&clear(a.x,a.y,x,y)){
   a.x=x;a.y=y
   const high=ground(x,y),left=ground(x-.11*cos(a.angle),y-.11*sin(a.angle)),right=ground(x+.11*cos(a.angle),y+.11*sin(a.angle))
   const desired=.55*high+.225*(left+right)
   a.z+=min(2.35*dt,max(-2.35*dt,desired-a.z))
   a.stride=1.24+max(0,a.speed-1.25)*.34
   a.phase+=dist/a.stride
  }else if(dist>0){a.speed=0;info.blocked++;sim.path.length=0}
  a.strength+=(min(1,a.speed/1.12)-a.strength)*(1-exp(-dt*9))
  a.greetTime=stop?2.3-respond:0
  a.greet+=((stop?1:0)-a.greet)*(1-exp(-dt*6))
  sim.mode=stop?'bow':a.speed>.05?a.speed>1.6?'run':'walk':abs(turn)>.04?'turn':'idle'
  if(Math.floor(phase*2)!==Math.floor(a.phase*2)){
   const side=Math.floor(a.phase*2)%2?1:-1
   const r=a.x+.18*cos(a.angle)-side*.103*sin(a.angle),u=a.y+.18*sin(a.angle)+side*.103*cos(a.angle)
   info.steps++
   if(!air&&roadOn&&d<15&&!bed.blocked(r,u)&&abs(ground(r,u)-bed.height(r,u))<.016&&weather.s.ice<.5&&weather.s.snow<4){
    if(depthAt(r,u)>.001&&weather.s.water>2){wake.hit(r,u,a.angle,a.speed,level,side);info.wet++}
    else stamps.set([r,u,a.angle,1+stepTime],4*((info.printed++%8)*2+1))
   }
  }
  info.aiMs=performance.now()-t
 }
 return sim
}
const people=await actorRenderer(ACTOR_DATA,anim)
const life=window.life=resident(modules["/astra/navigation.js"],ACTOR_SITE)
$('help').textContent='WASD 行走　拖动环视　J 找人　P 近看　N 表情　B 应答　X 行礼　C 往返　V 跟随　Z 跑步　T 时辰　Y 天气　H 净景'
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='KeyJ')life.focus()
 if(e.code==='KeyP')life.focus(.96,0,38)
 if(e.code==='KeyN')life.expression=(life.expression+1)%5
 if(e.code==='KeyB')life.reply()
 if(e.code==='KeyX')life.greet()
 if(e.code==='KeyC')life.travel()
 if(e.code==='KeyV'){life.following=!life.following;life.path.length=0}
 if(e.code==='KeyZ')life.running=!life.running
 if(e.code==='KeyT')life.hour([5.5,10.9,17.5,21].find(h=>h>weather.s.minutes/60+.01)??5.5)
 if(e.code==='KeyY')weather.next()
})
