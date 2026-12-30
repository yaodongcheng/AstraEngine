const statusLine=document.createElement('output')
statusLine.style.cssText='position:fixed;left:24px;top:64px;color:#fff2d3;background:#131b1ada;font:14px/1.75 system-ui;padding:6px 14px;border-left:2px solid #cda56e;z-index:6;pointer-events:none;white-space:pre'
document.body.append(statusLine)
let trailPoints=[]
const steerShoulder=followShoulder()
const stepInside=paramsK.has('aisles')?counterFollow(
 t=>deskGeometry(clusters,t),r=>{stats.aisleLens=r}
):counterFollow()
const prayerView=prayerOrbit(),goAlongside=followParcel()
let lensAtDoor=null,ankleLens=null
function releaseAnkleLens(){
 if(ankleLens==null)return
 focal=ankleLens;ankleLens=null
 eye[2]=ground(eye[0],eye[1])+1.61
 pitch=-.13
}
function sightline(a,x,y){
 const dx=x-a.x,dy=y-a.y,n=Math.ceil(hypot(dx,dy)/.118)
 for(let j=n;j>0;j--)if(!free(a.x+dx*j/n,a.y+dy*j/n))return false
 return true
}
function placeNear(a,front=false,watch=false,side=0){
 if(!a)return
 const b=!a.rank&&a.biz,angle=(watch&&b?Math.atan2(-b.c,-b.v):a.angle)+(front?0:Math.PI)+side
 for(const d of watch?[1.96,1.78,1.53,1.24]:front?[1.85,1.48,1.13,.86]:[2.85,2.26,1.73,1.27,.92]){
  for(const bias of [0,.4,-.4,.82,-.82,1.21,-1.21,1.57,-1.57,2,-2,2.54,-2.54,Math.PI]){
   if(watch&&abs(bias)>1&&d>1.24)continue
   const x=a.x+cos(angle+bias)*d,y=a.y+sin(angle+bias)*d
   if(watch&&b&&(-(x-b.x)*b.v-(y-b.y)*b.c)>b.s*4.08)continue
   if(!sightline(a,x,y))continue
   eye=[x,y,ground(x,y)+(watch?1.47:1.61)];yaw=Math.atan2(a.y-y,a.x-x)
   pitch=Math.atan2(ground(a.x,a.y)+((watch?1.12:front?1.37:1.11)-.51*(a.restWeight||0))*a.height-eye[2],d)
   focal=watch?clamp(12.2*d,19,26):front?32:24
   return true
  }
 }
 return false
}
// The unloading spot is parallel to the shopfront. Move around the carrier
// on the street side rather than crossing their path or a hanging basket.
let siteAnchor=null,sideOffset=1.08
function yokeView(a,dt){
 const k=a.yoke
 if(!k?.goal||hypot(k.x-a.x,k.y-a.y)>2.85)return null
 const dx=eye[0]-a.x,dy=eye[1]-a.y,r=hypot(dx,dy)
 if(r<.68||r>5.4)return null
 if(siteAnchor?.rack!==k||siteAnchor.mode!==k.goal){
  siteAnchor={rack:k,mode:k.goal}
  const c=cos(k.angle),s=sin(k.angle)
  let best=Infinity
  const near=frontTrees.filter(t=>abs(t[0]-k.x)<4&&abs(t[1]-k.y)<4)
  for(const offset of [1.21,1.54,1.83,2.09,.87,.61,2.34,2.64]){
   const ax=k.x+2.56*cos(offset+k.angle),ay=k.y+2.56*sin(offset+k.angle)
   if(!free(ax,ay)||!sightline(k,ax,ay))continue
   let score=abs(1.32-offset)
   for(const [tx,ty,radius] of near)for(const rear of [-.88,0,.66]){
    const x=k.x+c*rear,y=k.y+s*rear,u=ax-x,v=ay-y
    const t=clamp(((tx-x)*u+(ty-y)*v)/(u*u+v*v),0,1)
    const clearance=hypot(tx-x-u*t,ty-y-v*t)-radius
    score+=max(0,.45-clearance)*4
   }
   if(score<best){best=score;sideOffset=offset}
  }
 }
 const q=Math.atan2(dy,dx),theta=k.angle+sideOffset-q
 const step=min(.055,dt)
 const shift=clamp(Math.atan2(sin(theta),cos(theta))*step*2.9,-2.7*step/r,2.7*step/r)
 const radius=max(.68,r+clamp((2.56-r)*step*3,-1.65*step,1.65*step))
 for(const turn of [q+shift,q]){
  const x=a.x+radius*cos(turn),y=a.y+radius*sin(turn)
  if(!free(x,y)||!sightline(a,x,y))continue
  eye[0]=x;eye[1]=y
  eye[2]+=(ground(x,y)+1.32-eye[2])*min(1,step*5)
  return [a.x+.21*cos(k.angle),a.y+.21*sin(k.angle)]
 }
 return null
}
function walkBehind(a,dt){
 const low=paramsK.has('groundLens')&&!life.fire&&a.rank&&!a.inside&&!a.arriveShop
 if(!low)releaseAnkleLens()
 const last=trailPoints.at(-1)
 if(!last||hypot(a.x-last[0],a.y-last[1])>.087)trailPoints.push([a.x,a.y])
 if(trailPoints.length>64)trailPoints.shift()
 let d=hypot(a.x-eye[0],a.y-eye[1])
 const companion=a.rite?.peer?life.byId.get(a.rite.peer):a.eaveUntil>life.clock||a.bond&&['交谈','同行','告别'].includes(a.bond.phase)?life.social(a)?.peer:null
 const worship=a.rank&&!life.fire&&paramsK.has('attend')&&prayerView(a,eye,dt,free,sightline,ground)
 const interior=a.rank&&!life.fire&&!paramsK.has('streetOnly')&&stepInside(a,eye,dt,free,sightline,ground)
 const unload=!interior&&a.yoke&&!life.fire&&paramsK.has('attend')&&yokeView(a,dt)
 const parcel=!low&&!interior&&!unload&&!life.fire&&paramsK.has('attend')&&paramsK.has('bundle')&&goAlongside(a,eye,dt,free,sightline,ground)
 if(interior||unload||parcel){
  lensAtDoor??=focal
  const corridor=interior&&paramsK.has('treeLens')?clamp(hypot(a.x-eye[0],a.y-eye[1])*11.8,12.6,16.4):16.4
  focal+=((unload?21.3:parcel?parcel[2]<1?19.1:21:corridor)-focal)*min(1,dt*6)
 }else if(lensAtDoor!=null){
  focal+=(lensAtDoor-focal)*min(1,dt*4)
  if(abs(lensAtDoor-focal)<.05){focal=lensAtDoor;lensAtDoor=null}
 }
 const focus=low?null:parcel||interior||worship||unload||a.rank&&!life.fire&&!paramsK.has('singleFollow')&&framedPair(a,companion,life.near,eye,dt,free,sightline,ground)
 if(focus){
  // The paired tracking step has already moved the camera.
 }else if(!a.rank&&a.biz&&!a.displaced&&!life.fire){
  // Work and sleeping stations share an aisle. Keep the camera toward the
  // entrance on both legs of the journey, without cutting across a counter.
  const b=a.biz,dir=Math.atan2(-b.c,-b.v),z=1.61-.39*(a.restWeight||0)-.22*(a.lying||0)
  let best=null,cost=Infinity
  for(const r of [2.44,1.97,1.56])for(const side of [0,.37,-.37,.78,-.78,1.24,-1.24]){
   const x=a.x+r*cos(dir+side),y=a.y+r*sin(dir+side)
   if(!free(x,y))continue
   const s=hypot(x-eye[0],y-eye[1])
   let score=.31*s+abs(side)*.47+2.44-r
   if(score>=cost||!sightline(a,x,y))continue
   for(const b of life.near){
    if(b===a||abs(b.x-x)>3.1||abs(b.y-y)>3.1)continue
    const dx=x-a.x,dy=y-a.y
    const t=clamp(((b.x-a.x)*dx+(b.y-a.y)*dy)/(r*r),0,1)
    if(t>.2&&hypot(b.x-a.x-t*dx,b.y-a.y-t*dy)<.45)score+=1.35
   }
   if(score<cost){cost=score;best=[x,y,s]}
  }
  if(best){
   const [x,y,s]=best
   if(d>6||d<.65||!sightline(a,...eye)&&s>3)eye=[x,y,ground(x,y)+z]
   else{
    const k=min(1,dt*6,dt*3.3/max(.001,s)),u=eye[0]+(x-eye[0])*k,v=eye[1]+(y-eye[1])*k
    if(free(u,eye[1]))eye[0]=u
    if(free(eye[0],v))eye[1]=v
    eye[2]=ground(eye[0],eye[1])+z
   }
  }
 }else if(d>8||!sightline(a,eye[0],eye[1])&&d>4.85){
  placeNear(a);trailPoints.length=0
 }else if(d>2.43){
  let x=a.x,y=a.y
  // Past points on the walked path are safe waypoints at doors and corners.
  if(!sightline(a,...eye)){
   for(let i=trailPoints.length-1;i>=0;i--){
    const [u,v]=trailPoints[i]
    if(sightline({x:u,y:v},...eye)){x=u;y=v;break}
   }
  }
  const step=min(d-2.43,dt*max(2.85,a.speed+.86)),target=Math.atan2(y-eye[1],x-eye[0])
  const u=eye[0]+cos(target)*step,v=eye[1]+sin(target)*step
  if(free(u,eye[1]))eye[0]=u
  if(free(eye[0],v))eye[1]=v
  eye[2]+=(ground(eye[0],eye[1])+1.61-eye[2])*min(1,dt*9)
 }else if(d<1.22&&d>.01){
  const t=dt*min(2,(1.23-d)*4)/d,x=eye[0]+(eye[0]-a.x)*t,y=eye[1]+(eye[1]-a.y)*t
  if(free(x,y)){eye[0]=x;eye[1]=y}
 }
 if(a.rank&&!focus&&!paramsK.has('straightTrail')){
  life.blocking=steerShoulder(a,life.near,eye,dt,free,sightline)
  eye[2]+=(ground(eye[0],eye[1])+1.61-eye[2])*min(1,dt*7)
 }
 if(shelterView)life.orbit=shelterView(a,eye,dt,free,ground,!paramsK.has('treeLens')||!!interior||!!worship||!!parcel||low||!a.rank||life.fire||focus&&!unload)
 const targetX=focus?focus[0]:a.x,targetY=focus?focus[1]:a.y
 d=hypot(targetX-eye[0],targetY-eye[1])
 const delta=Math.atan2(targetY-eye[1],targetX-eye[0])-yaw
 yaw+=Math.atan2(sin(delta),cos(delta))*min(1,dt*12)
 if(low){
  ankleLens??=focal
  focal=clamp(28*d,31,75)
  eye[2]=ground(eye[0],eye[1])+.39
  pitch+=(Math.atan2(a.z+.293*a.height-eye[2],max(.1,d))-pitch)*min(1,dt*10)
  return
 }
 pitch+=(Math.atan2(a.z+((parcel?parcel[2]:interior||worship?1.28:unload?.84:1.08)-.49*(a.restWeight||0)-.29*(a.lying||0))*a.height-eye[2],max(1,d))-pitch)*min(1,dt*9)
}
function updateLiving(dt){
 if(life.talk?.replyTime>=0)life.talk.replyTime+=dt
 if(life.trail)walkBehind(life.trail,dt)
 life.book?.tick()
 statusLine.hidden=$('panel').hidden||life.book?.open||!$('guide').hidden
 if(!statusLine.hidden&&stats.frames%10===0){
  const p=stats.people,k=stats.performance,a=life.trail||life.observer||life.closest
  const stamp=[Math.floor(weather.s.minutes/60),Math.floor(weather.s.minutes%60)].map(x=>String(x).padStart(2,'0')).join(':')
  statusLine.textContent=stamp+'  '+['阴','晴','雨','雪'][weather.index]+'　全城 '+life.actors.length+' 人　入镜 '+(p.visible||0)+'　'+(k.fps||0).toFixed(1)+' FPS　GPU '+(k.gpuMs||0).toFixed(1)+' ms'+
  (a?'\n'+a.name+'　'+a.role+'　'+a.activity:'\nJ 访店　V 跟随送货人　L 町人录　H 净景')+
  (life.basket.parcel?'\n托物 · '+life.basket.parcel.item+'　送往'+life.basket.parcel.target+'　Z 定位':'')
 }
}
function follow(a){
 releaseAnkleLens()
 life.observer=null;life.trail=a||null;trailPoints.length=0
 if(lensAtDoor!=null){focal=lensAtDoor;lensAtDoor=null}
 if(a){release();fixed=null;air=false;life.talk=null;placeNear(a,!a.rank,!a.rank);sync()}
}
canvas.addEventListener('pointerdown',()=>follow(null))
document.querySelector('nav').addEventListener('click',e=>{if(e.target.id!=='ui')follow(null)},true)
$('guide').addEventListener('click',()=>follow(null),true)
addEventListener('keydown',e=>{
 if(e.repeat||life.fitting)return
 if(e.code==='KeyV')follow(life.trail?null:life.byId.get('R10000'))
 else if(/^(Key[WASDJRFQE]|Arrow.+|Escape|Digit[1-9])$/.test(e.code))follow(null)
})
