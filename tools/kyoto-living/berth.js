// Reserve only level rear floors in the owner's own shop. Probe a padded
// sleeping rectangle, not just the character capsule at its centre.
export function sleepingRooms(sim,free,ground){
 const {PI,sin,cos,abs,atan2,hypot,min,max}=Math
 let roster,rooms
 function assigned(a){
  if(roster!==sim.actors||rooms?.n!==sim.actors.length||rooms.first!==sim.actors[0]){
   roster=sim.actors
   rooms=new Map()
   rooms.n=roster.length;rooms.first=roster[0]
   for(const p of roster)if(p.biz&&p.rank){
    if(!rooms.has(p.biz))rooms.set(p.biz,[])
    rooms.get(p.biz).push(p)
   }
  }
  return rooms.get(a.biz)||[]
 }
 function select(a){
  const b=a.biz,x=a.x,y=a.y,z=ground(x,y)
  if(!b||!Number.isFinite(z)||hypot(x-a.home[0],y-a.home[1])>.251)return null
  const base=atan2(-b.c,-b.v),w=a.width*.55,d=a.width*1.05
  const others=assigned(a)
  angle:for(const t of [-PI/2,PI/2,0,PI,-PI/4,PI/4,PI*.75,-PI*.75]){
   const theta=base+t,c=cos(theta),s=sin(theta)
   const overlaps=([u,v])=>abs((u-x)*s-(v-y)*c)<w+.337&&abs((u-x)*c+(v-y)*s)<d+.337
   for(const other of others)if(overlaps(other.home))continue angle
   for(const other of sim.near||[])if(other!==a&&overlaps([other.x,other.y]))continue angle
   for(let j=-5;j<=5;j++)for(let k=-2;k<=2;k++){
    const u=x+(j/5*d)*c+(k/2*w)*s,v=y+(j/5*d)*s-(k/2*w)*c
    if(!free(u,v)||!(abs(ground(u,v)-z)<.019))continue angle
   }
   return theta
  }
  return null
 }
 function update(a,settled,sleep,panic,dt){
  if(!settled&&!a.bedding){
   a.bedAngle=null;a.bedChosen=false;a.lying=a.bedWait=a.bedRoll=0
   return
  }
  if(sleep&&a.restStyle==='正坐'&&!a.bedChosen){
   a.bedChosen=true;a.bedWait=0;a.bedAngle=select(a)
  }
  if(!Number.isFinite(a.bedAngle))return
  const diff=a.angle-a.bedAngle
  if(sleep){
   // Migrate an already occupied bed from an earlier local save.
   a.bedRoll??=a.bedding?1:0
   if(a.bedRoll<1){
    a.sleep=0
    if(abs(atan2(sin(diff),cos(diff)))<.001){
     a.bedding=true
     a.bedRoll=min(1,a.bedRoll+dt/2.1)
    }
    return
   }
   a.bedWait+=dt
   a.lying=min(1,(a.lying||0)+(a.bedWait>.27?dt/(2.34+.13*(a.id%6)):0))
   a.sleep=min(1,max(0,(a.lying-.6)*2.8))
  }else if(a.bedding){
   if(a.lying>0){
    a.lying=max(0,a.lying-dt/(panic?.86:1.86))
    a.restPhase=a.restWeight=1
    a.sleep=min(1,max(0,(a.lying-.6)*2.8))
   }else if(a.bedRoll>0){
    a.bedRoll=max(0,a.bedRoll-dt/(panic?.42:1.7))
    a.restPhase=a.restWeight=1;a.sleep=0
   }else{
    a.bedding=false;a.bedAngle=null;a.bedChosen=false
    a.bedWait=a.bedRoll=0
   }
  }
 }
 update.select=select
 return update
}
