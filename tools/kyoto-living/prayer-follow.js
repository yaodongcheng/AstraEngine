// Orbit the worshipper from the current follow position, keeping a
// clear view without cutting through a shoulder or building.
export function prayerOrbit(){
 const {atan2,cos,sin,min,max,hypot}=Math
 let person=null,side=0
 const clamp=(x,r)=>min(r,max(-r,x))
 const wrap=t=>atan2(sin(t),cos(t))
 return (a,eye,dt,free,sight,floor)=>{
  if(a.rite?.kind!=='chant'){person=null;return null}
  const dx=eye[0]-a.x,dy=eye[1]-a.y
  const r=hypot(dx,dy),q=atan2(dy,dx)
  if(r<.35||r>4.7)return null
  if(person!==a){
   person=a
   side=wrap(q-a.angle)>0?1:-1
   const clear=sign=>{
    const u=wrap(a.angle+sign*.59-q)
    for(let j=1;j<=16;j++){
     const k=j/16,z=q+k*u,d=r+(1.52-r)*k
     const x=a.x+d*cos(z),y=a.y+d*sin(z)
     if(!free(x,y)||!sight(a,x,y))return j
    }
    return 17
   }
   if(clear(side)<clear(-side))side=-side
  }
  const step=min(.055,dt)*min(1,2*a.rite.elapsed)
  const angle=wrap(a.angle+side*.59-q)
  const turn=q+clamp(angle*step*2.4,step*1.29/max(1.23,r))
  const radius=r+clamp((1.52-r)*step*2.08,.78*step)
  for(const theta of [turn,q]){
   const x=a.x+radius*cos(theta),y=a.y+radius*sin(theta)
   if(!free(x,y)||!sight(a,x,y))continue
   eye[0]=x;eye[1]=y;break
  }
  eye[2]+=(floor(eye[0],eye[1])+1.42-eye[2])*min(1,dt*5)
  return [a.x,a.y]
 }
}
