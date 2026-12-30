const people=await livingRenderer(ACTOR_DATA,anim)
let npcPrint=0
const frontTrees=meta.placements.filter(([key])=>/^sho_(?:maple|blackpine|sakura|bigcanopypine)/.test(key))
 .map(([,x,y,,,size=1])=>[x,y,.11+.36*size])
const framedPair=pairFollow(frontTrees)
const shelterView=paramsK.has('treeLens')||paramsK.has('trunkAudit')?clearOrbit(frontTrees):null
const life=window.life=marketLife(shopSites,modules["/astra/navigation.js"],free,ground,(a,side)=>{
 if(air||!roadOn||weather.s.ice>=.5||weather.s.snow>=4)return false
 const reach=.309*a.width*a.strength,across=side*.103*a.width
 const x=a.x+reach*cos(a.angle)+across*sin(a.angle),y=a.y+reach*sin(a.angle)-across*cos(a.angle)
 if(bed.blocked(x,y)||abs(ground(x,y)-bed.height(x,y))>.016)return false
 const depth=depthAt(x,y)
 if(depth>.001&&weather.s.water>2){
  if(paramsK.has('damp')&&muddyStep(a,depth,weather.s.water,onDeck(x,y)))life.wetSteps=(life.wetSteps||0)+1
  wake.hit(x,y,a.angle,a.speed,level,side);return true
 }
 stamps.set([x,y,a.angle,1+stepTime],4*((npcPrint++%8)*2+1))
 return false
},depthAt,{frontTrees,deck:onDeck,dampen:paramsK.has('damp')?dampen:null,shift:paramsK.has('shift'),bundle:paramsK.has('bundle'),parasols:paramsK.has('parasols'),showers:paramsK.has('showers'),yoke:paramsK.has('yoke'),rites:paramsK.has('rites'),sliding:paramsK.has('sliding'),legacy872:paramsK.has('legacy872'),legacy1364:paramsK.has('legacy1364'),paths:city.paths,roads:city.roads,bridges,wells:city.wells,alleys:city.alleys,shopdoors:city.shopdoors})
if(!paramsK.has('weather'))while(weather.index!==1)weather.next()
life.walkStride=people.walkStride
life.reset(paramsK.has('fit')?1:paramsK.has('people')?+paramsK.get('people'):null,paramsK.get('mode')||'life')
if(!paramsK.has('fit')&&paramsK.has('errands'))merchantErrands(life,walkingBill)
if(paramsK.has('passage'))life.shoulder=shoulderRoom()
life.ward=people.ward;life.rig=people.rig
if(!paramsK.has('seatedOnly'))life.restingRoom=sleepingRooms(life,free,ground)
life.incident=marketEmergency(life)
life.followResident=uid=>{
 const a=life.byId.get(uid)
 if(!a)return false
 follow(a)
 return life.trail===a
}
life.wheels=wheelMarks(life,bed,ground)
life.track=a=>{if(roadOn&&weather.s.ice<.5&&weather.s.snow<4)life.wheels.track(a)}
life.focus=(i,d=1.7,lens=34)=>{
 const a=life.eight[i]?.owner
 if(!a)return false
 let x=a.x+d*cos(a.angle),y=a.y+d*sin(a.angle)
 if(!free(x,y)){x=a.x-a.biz.v*d;y=a.y-a.biz.c*d}
 // The resident may still have the last off-screen height. Ask the same
 // indoor surface used by the camera before changing the active district.
 const head=ground(a.x,a.y)+(1.535-.603*(a.restWeight||0))*a.height
 release();air=false;fixed=null;eye=[x,y,ground(x,y)+1.61];yaw=Math.atan2(a.y-y,a.x-x)
 pitch=Math.atan2(head-eye[2],hypot(a.x-x,a.y-y));focal=lens;sync()
 return true
}
const card=document.createElement('div')
card.style.cssText='position:fixed;bottom:5%;left:50%;transform:translateX(-50%);text-align:center;color:#fff1ce;background:linear-gradient(90deg,transparent,#161614ee 12%,#161614ee 88%,transparent);font:17px/1.8 SimSun,serif;padding:9px 64px;white-space:pre;pointer-events:none;z-index:12'
document.body.append(card)
card.style.bottom='83px'
life.counter=tradingPost(life,card)
life.lamplight=lightShops(life)
if(paramsK.has('floorAudit')){
 life.floorAudit=(id,u,v)=>{
  const b=life.byId.get(id).biz,[x,y]=b.at(u,v),floor=b.floorZ
  const g=deskGeometry(clusters,[x,y,floor])
  const checks=[]
  for(const dx of [-.15,0,.15])for(const dy of [-.15,0,.15]){
   const X=x+dx,Y=y+dy
   checks.push({x:X,y:Y,walk:ground(X,Y),support:g.support(X,Y,floor+.152,floor-.18),free:free(X,Y)})
  }
  return {id,type:b.type,set:b.set,scale:b.s,triangles:g.triangles,checks,floor,x,y,u,v}
 }
}
life.watch=(a,side=0)=>{
 if(!a)return
 follow(null);life.counter.end();release();fixed=null;air=false
 life.observer=a
 if(!placeNear(a,true,true,side))placeNear(a,true)
 sync()
}
life.lookCart=i=>{
 const b=life.vehicles[i]?.parked
 if(!b)return
 follow(null);life.counter.end();release();fixed=null;air=false
 const x=b.x+cos(b.angle)*.98,y=b.y+sin(b.angle)*.98,side=y>-198?-1:1
 const points=[-2.6,2.6,-1.2,1.2,0].map(dx=>{
  const u=x+dx,v=y+side*(4.2-.16*abs(dx))
  let score=free(u,v)?0:60
  if(!sightline({x,y},u,v))score+=20
  for(const q of life.near){
   const f=clamp(((q.x-u)*(x-u)+(q.y-v)*(y-v))/((x-u)**2+(y-v)**2),0,1)
   if(f<.93)score+=max(0,1.2-hypot(q.x-u-f*(x-u),q.y-v-f*(y-v)))
  }
  return {u,v,score}
 }).sort((a,b)=>a.score-b.score)
 const {u,v}=points[0]
 eye=[u,v,ground(u,v)+1.58]
 yaw=Math.atan2(y-v,x-u);pitch=Math.atan2(ground(x,y)+.72-eye[2],hypot(x-u,y-v));focal=29
 sync()
}
life.checkoutView=(i=0,d=4.05,high=.761,lens=22)=>{
 const b=i===9?life.shops.find(x=>x.n==='铁匠铺'):i===8?life.horse:life.eight[i]
 if(!b)return
 follow(null);life.counter.end();release();fixed=null;air=false
 life.observer=b.owner
 const station=({1:-1.96,28:-.58,60:-.56,8:1.26,56:1.12})[b.set]
 const [x,y]=b.at(station,d),[tx,ty]=b.at(station,2.47)
 eye=[x,y,b.floorZ+(.799+high)*b.s]
 yaw=Math.atan2(ty-y,tx-x);pitch=Math.atan2(.235-high,d-2.47);focal=lens
 sync()
}
life.shiftView=uid=>{
 const c=life.byId.get(uid)?.shift
 if(!c)return false
 const start=performance.now()
 const camera=composeShift(c,free,t=>deskGeometry(clusters,t),life.actors)
 stats.shiftLens={...camera,uid,ms:performance.now()-start}
 if(!camera){
  life.stationView(c.b.id);return false
 }
 follow(null);life.counter.end();release();fixed=null;air=false
 life.observer=c.owner
 eye=camera.eye.slice();yaw=camera.yaw;pitch=camera.pitch;focal=camera.focal
 sync()
 return true
}
life.stationView=i=>{
 const b=typeof i==='string'?life.byId.get(i)?.biz:i===9?life.shops.find(x=>x.n==='铁匠铺'):i===8?life.horse:life.eight[i]
 if(!b?.worksite)return
 if(typeof i==='string'){
  follow(null);life.counter.end();release();fixed=null;air=false
  life.observer=b.owner
  placeNear(b.owner,true,true)
  sync()
 }else life.checkoutView(i)
 const [x,y,z]=b.worksite.top,[u,v]=b.worksite.spot
 if(paramsK.has('deskLens')&&b.production?.kind==='silk'){
  const start=performance.now(),view=frameDesk(clusters,b,free,life.actors)
  stats.deskLens={...view,uid:b.id,ms:performance.now()-start}
  if(view){
   eye=view.eye.slice();yaw=view.yaw;pitch=view.pitch;focal=view.focal
   sync();return
  }
 }
 if(b.production?.kind==='silk'){
  // A waist-high sales counter blocks passage but need not block a
  // view over it. Stay inside the same storefront and in free space.
  const q=b.worksite.yaw+(b.set===1?1:-1)*1.04
  for(const d of [1.74,1.56,1.35,1.16]){
   const ax=x+d*cos(q),ay=y+d*sin(q)
   if(!free(ax,ay))continue
   eye=[ax,ay,ground(ax,ay)+1.61]
   yaw=Math.atan2(.78*y+.22*v-ay,.78*x+.22*u-ax)
   pitch=Math.atan2(z+.075-eye[2],d)
   focal=26;sync();return
  }
 }
 const xx=(x+u)*.5,yy=(y+v)*.5
 for(const d of [1.49,1.26,1.06,1.78,1.94]){
  const ax=xx-b.v*d,ay=yy-b.c*d
  if(!free(ax,ay)||typeof i==='string'&&!sightline({x:u,y:v},ax,ay))continue
  eye=[ax,ay,b.floorZ+1.61]
  yaw=Math.atan2(yy-ay,xx-ax);pitch=Math.atan2(z+.24-eye[2],d)
  focal=clamp(d*13.7,16,31)
  sync();break
 }
}
const shopPicker=document.createElement('select')
shopPicker.title='走访商家'
shopPicker.add(new Option('访店 · 选一家',''))
for(const b of life.eight)shopPicker.add(new Option(b.type+' · '+b.owner?.name,b.id))
$('tour').before(shopPicker)
$('help').textContent='WASD 行走　拖动环视　J 访店　X 招呼 / 告辞　T 时辰　Y 天气　R 四条　H 净景'
life.visit=(index=0,d=8.75)=>{
 const b=typeof index==='object'?index:life.eight[index]
 if(!b)return
 life.counter.end()
 follow(null)
 release();air=false;fixed=null
 d=min(d,b.set===56?5.42:d)
 const [x,y]=b.at(b.entry,d)
 eye=[x,y,ground(x,y)+1.61];yaw=Math.atan2(b.c,b.v);pitch=-.14;focal=25;session=b.type;sync()
}
shopPicker.onchange=()=>{if(shopPicker.selectedIndex)life.visit(shopPicker.selectedIndex-1);shopPicker.selectedIndex=0}
let shopIdx=-1
life.hour=h=>{weather.s.minutes=h*60;$('flow').checked=false;solar=null}
life.threshold=(i,outside=false)=>{
 const b=life.eight[i]
 if(!b?.shutter)return false
 follow(null);life.counter.end();release();fixed=null;air=false
 life.observer=b.owner
 const [u,v]=b.at(-.98,4.29)
 const cameras=outside?[[-1.5,8.47],[-2.4,7.92]]:[[.68,1.72],[.91,2.1],[-.06,1.58],[-2.28,1.27],[-1.51,1.39]]
 for(const [across,along] of cameras){
  const [x,y]=b.at(across,along)
  if(!free(x,y))continue
  eye=[x,y,ground(x,y)+1.51]
  yaw=Math.atan2(v-y,u-x)
  pitch=Math.atan2(b.floorZ+1.13-eye[2],hypot(v-y,u-x))
  focal=outside?26:21;sync();return true
 }
 return false
}
life.alarm=()=>{
 if(life.fire)life.incident.extinguish()
 else{life.incident.start();life.incident.watch()}
}
addEventListener('keydown',e=>{
 if(e.repeat||life.fitting)return
 if(e.code==='KeyJ')life.visit(shopIdx=(shopIdx+1)%life.eight.length)
 if(e.code==='KeyT')life.hour([5.5,10.9,17.5,21].find(h=>h>weather.s.minutes/60+.01)??5.5)
 if(e.code==='KeyY')weather.next()
 if(e.code==='KeyI')life.alarm()
 if(e.code==='KeyX'&&life.closest){
  const a=life.closest
 if(life.talk)life.counter.end()
  else if(weather.s.minutes/60>=a.biz.open&&weather.s.minutes/60<a.biz.close){life.talk=a;a.visits++;a.replyTime=0}
 }
 if(e.code==='Escape')life.counter.end()
})
function lifeUI(dt){
 if(paramsK.has('skyAudit')){
  const q=weather.preset
  life.skySample={time:life.clock,mode:weather.index,cloud:q.cloud,light:q.light,rain:weather.rain,fall:q.fall,fog:weather.sky().fog,water:weather.s.water}
 }
 const parcelTrip=life.parcelTrip
 if(parcelTrip){
  const a=life.trail
  if(a!==parcelTrip.a||life.fire||weather.index!==parcelTrip.sky||life.clock>296)life.parcelTrip=null
  else if(life.clock>=parcelTrip.when){
   if(parcelTrip.step===0){
    $('sky').click();parcelTrip.sky=2;parcelTrip.step=1
   }else if(parcelTrip.step===1&&a.pack?.phase==='worn'&&a.parasol?.phase==='open'){
    parcelTrip.when=life.clock+13.6;parcelTrip.step=2
   }else if(parcelTrip.step===2){
    life.hour(16.5);parcelTrip.when=life.clock+2;parcelTrip.step=3
   }else if(parcelTrip.step===3){
    $('sky').click();life.parcelTrip=null
   }
  }
 }
 const cue=life.rainCue
 if(cue){
  if(life.trail!==cue.actor||weather.index!==cue.index||life.fire)life.rainCue=null
  else if(life.clock>=cue.when){
   $('sky').click()
   life.rainCue=cue.index===1?{actor:cue.actor,index:2,when:life.clock+(cue.duration||20)}:null
  }
 }
 if(life.doorCue&&life.clock>=life.doorCue.when){
  const {actor,hour}=life.doorCue
  if(life.observer===actor)life.hour(hour)
  life.doorCue=null
 }
 updateLiving(dt)
 life.counter.update()
 life.encounters?.tick()
 life.playHud?.()
}
function launchReview(){
if(paramsK.has('hour')&&!paramsK.has('light'))solar=null
if(paramsK.has('fit'))life.fitting=fittingRoom(life,life.actors[0])
else if(paramsK.has('fire')){life.incident.start();life.incident.watch()}
else if(paramsK.has('door')&&life.threshold(+paramsK.get('door'),paramsK.has('outside'))){
 const b=life.observer.biz
 if(paramsK.has('closeTour')){
  life.hour(b.close-.12)
  life.doorCue={actor:b.owner,when:life.clock+5,hour:b.close+.04}
 }
}
else if(paramsK.has('letter')&&life.commissions){
 const job=life.commissions.list().find(r=>r.id===paramsK.get('letter'))
 if(job)life.visit(life.byId.get(job.issuerUid).biz,3.8)
}
else if(paramsK.has('shop'))life.visit(paramsK.get('shop')==='horse'?life.horse:+paramsK.get('shop'))
else if(paramsK.get('tour')==='4')tourKyoto(4)
else if(paramsK.has('counter'))life.checkoutView(+paramsK.get('counter'))
else if(paramsK.has('relay'))life.shiftView(paramsK.get('relay'))
else if(paramsK.has('station'))life.stationView(/^K/.test(paramsK.get('station'))?paramsK.get('station'):+paramsK.get('station'))
else if(paramsK.has('speak'))life.focus(+paramsK.get('speak'),1.16,29)
else if(paramsK.has('follow'))follow(life.byId.get(paramsK.get('follow')))
else if(paramsK.has('work'))life.watch(life.eight[+paramsK.get('work')]?.owner)
else if(paramsK.has('meet')){
 const a=life.byId.get(paramsK.get('meet'))
 if(a){placeNear(a,true);sync()}
}
if(paramsK.has('dress')&&life.byId.has('R10000')){
 try{
  const {outfit,profile,width,height,overrides}=JSON.parse(paramsK.get('dress'))
  if(!life.ward.presets.some(p=>p.id===outfit)||![0,1,2,3,4,5,6,7].includes(profile)||
     ![height,width].every(x=>Number.isFinite(x)&&x>=.88&&x<=1.12))throw Error('Unknown fit')
  const a=life.byId.get('R10000')
  life.ward.dress({...a,outfit},overrides)
  Object.assign(a,{outfit,profile,width,height,overrides,sex:[2,4,5,6].includes(profile)?'女':'男'})
  follow(a)
 }catch(e){console.warn('衣装参数无效',e.message)}
}
if(!life.fitting){life.book=townRegister();life.encounters=peopleInEarshot(life)}
if(!life.fitting){life.monitor=liveProfile();if(paramsK.has('monitor'))life.monitor.toggle(true)}
if(!life.fitting&&paramsK.has('wander'))life.playHud=streetHUD(life)
if(paramsK.has('flow')){$('flow').checked=true;solar=null}
if(paramsK.has('silkTour')&&life.trail&&life.bundleOwners?.includes(life.trail)&&weather.index===1)
 life.parcelTrip={a:life.trail,sky:1,step:0,when:life.clock+6}
if(paramsK.has('showerTour')&&life.trail&&weather.index===1)life.rainCue={actor:life.trail,index:1,when:life.clock+3}
if(paramsK.has('parasolTour')&&life.trail?.parasol&&weather.index===1)life.rainCue={actor:life.trail,index:1,when:life.clock+6,duration:paramsK.has('longRain')?54:18}
}
