// Travel alongside a loaded pedestrian. Remain behind on narrow
// thresholds. The person still chooses every turn and stop.
export function followParcel(){
 const {min,max,hypot,cos,sin,atan2,abs}=Math
 let previous=null,side=0,held=0,lastHeading=0
 return (a,eye,dt,clear,sightline,floor)=>{
  const phase=a.pack?.phase
  const indoors=a.inside||a.arriveShop
  const unloading=phase==='unfasten'||phase==='store'||a.activity==='准备收纳'
  const delivered=a.putAway&&a.putAway.at
  const inside=unloading||delivered&&indoors&&a.restPhase
  if(!inside&&(!a.parasol||!(phase||a.purchaseItem)||a.arriveShop||a.destination||a.exchange))return null
  if(!inside&&a.biz&&hypot(a.x-a.biz.door[0],a.y-a.biz.door[1])<3.2)return null
  const dx=eye[0]-a.x,dy=eye[1]-a.y,dist=hypot(dx,dy)
  if(dist<.52||dist>4.2)return null
  if(a!==previous){previous=a;side=0;held=0;lastHeading=a.angle}
  const angle=atan2(dy,dx)
  const wrap=t=>atan2(sin(t),cos(t))
  const heading=inside?(a.pack?.yaw??a.putAway?.yaw??a.angle):a.angle
  if(abs(wrap(heading-lastHeading))>.84){held=0;lastHeading=heading}
  held-=dt
  const radius=inside?1.94:2.29
  if(held<=0){
   let best=Infinity
   for(const q of [1.02,-1.02,1.33,-1.33,.71,-.71,1.68,-1.68]){
    const r=heading+q
    const u=a.x+radius*cos(r),v=a.y+radius*sin(r)
    if(!clear(u,v)||!sightline(a,u,v))continue
    const diff=wrap(r-angle)
    const probe=angle+.28*diff
    if(!clear(a.x+cos(probe)*dist,a.y+sin(probe)*dist))continue
    const score=abs(abs(q)-(inside?1.33:1.02))+.24*abs(diff)+(q*side<0?.28:0)
    if(score<best){best=score;side=q}
   }
   if(best===Infinity){side=0;return null}
   held=.58
  }
  const t=min(dt,.056),diff=wrap(heading+side-angle)
  const r=angle+max(-2.7*t/dist,min(2.7*t/dist,diff*min(1,t*4)))
  const d=max(.79,dist+max(-t*1.5,min(t*1.5,(radius-dist)*t*3.6)))
  const u=a.x+d*cos(r),v=a.y+d*sin(r)
  if(!clear(u,v)||!sightline(a,u,v)){held=0;return null}
  eye[0]=u;eye[1]=v
  eye[2]+=(floor(u,v)+(inside?1.13:1.36)-eye[2])*min(1,t*4.1)
  const shift=inside?.26:.12
  return [a.x+shift*cos(heading),a.y+shift*sin(heading),inside?.825:1.04]
 }
}
