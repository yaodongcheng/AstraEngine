// Units in metres. Match the sixteen vertices at the outer rim of wardrobe's
// wooden pail and choose the lowest point at release, before the arms recover.
export function bucketLip(a,socket){
 const m=a.palette,k=socket*16,s=Math.sin(a.angle),c=Math.cos(a.angle)
 if(!m||a.suit?.prop!=='bucket'||!Number.isInteger(k)||k<0||k+16>m.length)
  return [a.x+.62*c+.21*s,a.y+.62*s-.21*c,a.z+1.29*a.height]
 let result=null
 for(let i=0;i<16;i++){
  const t=Math.PI*i/8,u=.264+.133*Math.cos(t),v=-.086,w=.739-.133*Math.sin(t)
  const coord=j=>m[k+j]*u+m[k+4+j]*v+m[k+8+j]*w+m[k+12+j]
  const x=coord(0),y=coord(1),z=a.z+a.height*coord(2)
  if(!result||z<result[2])result=[a.x+a.width*(s*x+c*y),a.y+a.width*(-c*x+s*y),z]
 }
 return result
}

// Short ballistic ribbons break up into droplets on arrival. The front is
// authoritative for water delivery. Never accelerate the burn or delay the
// animation just because the camera is distant.
export function createPailFlights(onHit){
 const active=[],pours=[],flight=.51,duration=.26
 const arc=(start,end,t)=>start+(end-start)*t
 function release(uid,from,to,age){
  if(active.length===4)return false
  const q={uid,from,to,release:age,impact:null}
  pours.push(q);if(pours.length>24)pours.shift()
  active.push(q)
  return true
 }
 function tick(age,emit){
  let count=0
  for(let i=active.length-1;i>=0;i--){
   const q=active[i],t=age-q.release
   if(t>=flight&&q.impact===null){q.impact=age;onHit(q)}
   if(t>flight+duration+.56){active.splice(i,1);continue}
   const [x,y,z]=q.from,[u,v,w]=q.to
   const run=Math.hypot(u-x,v-y),yaw=Math.atan2(v-y,u-x)
   for(let j=0;j<54;j++){
    const core=j<40,a=core?j/39:(j-40)/13,frac=(t-duration*a)/flight
    if(frac<0||frac>1)continue
    const r=core?.008+.044*frac**2:.014+.205*frac
    const wide=(core?.05:.012)*(.87+.13*Math.sin(j*1.54))*(1.18-.68*a)
    const dz=4.905*flight*flight*frac*(1-frac)
    const vz=w-z+4.905*flight*flight*(1-2*frac)
    const axis=Math.round((Math.atan2(vz,run)+Math.PI/2)*512)*8+yaw+Math.PI
    const length=Math.hypot(run,vz)*duration/(39*flight)
    const theta=core?j*.66:j*2.41
    emit(arc(x,u,frac)+Math.sin(theta)*r,arc(y,v,frac)+Math.cos(theta)*r,
     arc(z,w,frac)+dz+Math.sin(theta*1.46)*r*.7,core?length*1.12:.026,wide,-3,core?.57:.69,axis)
    count++
   }
   for(let j=0;j<21;j++){
    const f=t-flight-duration*j/21
    if(f<0||f>.5)continue
    const d=f*(1.06+.85*Math.sin(j*19)),h=(1.78+.56*Math.sin(j*3))*f-4.905*f*f
    emit(u+Math.cos(j*2.4)*d,v+Math.sin(j*2.4)*d,w+h,.015,.03,-2,.78*(1-f*2),j+60)
    count++
   }
  }
  return count
 }
 return {release,tick,pours,clear(){active.length=0;pours.length=0},get size(){return active.length}}
}
