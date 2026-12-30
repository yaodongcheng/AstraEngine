// Steer along the current orbit. Do not move the subject, hide occluders or
// pull the camera through a doorway to get a clear frame.
export function followShoulder(){
 const {min,max,abs,hypot,cos,sin}=Math
 let lead=null,side=0,hold=0,rate=0
 function track(a,near,eye,dt,free,sight){
  if(a!==lead){lead=a;side=hold=rate=0}
  const ux=eye[0]-a.x,uy=eye[1]-a.y,r=hypot(ux,uy)
  if(!a.rank||r<.97||r>3.45||!sight(a,eye[0],eye[1])){rate=0;return 0}
  const nearby=[]
  for(const b of near){
   if(b===a||abs(b.x-a.x)>4.4||abs(b.y-a.y)>4.4||abs(b.z-a.z)>.85||b.restWeight>.75)continue
   nearby.push([b.x-a.x,b.y-a.y,b.hat?.37:.31])
  }
  const score=(x,y)=>{
   let result=0
   for(const [u,v,w] of nearby){
    const k=(u*x+v*y)/(r*r)
    if(k<.06||k>1.29)continue
    const d=hypot(u-min(1,k)*x,v-min(1,k)*y)
    result+=max(0,w+.125*k-d)*(1+k)
   }
   return result
  }
  const obstruction=score(ux,uy)
  hold-=dt
  let next=0
  if(obstruction>.032){
   let best=obstruction-.014
   for(const angle of [.19,-.19,.39,-.39,.64,-.64]){
    const c=cos(angle),s=sin(angle),x=ux*c-uy*s,y=uy*c+ux*s
    const cost=score(x,y)+.092*abs(angle)+(hold>0&&angle*side<0?.34:0)
    if(cost>=best||!free(a.x+x,a.y+y)||!sight(a,a.x+x,a.y+y))continue
    best=cost;next=angle
   }
  }
  if(next){side=next;hold=.43}
  const desired=next?Math.sign(next)*min(1.72,r*abs(next)*3.85):0
  rate+=max(-dt*7.2,min(dt*7.2,desired-rate))
  if(abs(rate)>.003){
   const c=cos(rate*dt/r),s=sin(rate*dt/r),x=a.x+ux*c-uy*s,y=a.y+uy*c+ux*s
   if(free(x,y)&&sight(a,x,y)){eye[0]=x;eye[1]=y}
   else rate=0
  }
  return obstruction
 }
 return track
}
