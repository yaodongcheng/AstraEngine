// Keep the view on the same side of a trunk while the carrier passes it.
// Use the placed tree cylinders and ordinary collision field. No scenery,
// actors, or world-space waypoints are removed or repositioned.
export function clearOrbit(trees){
 const {sin,cos,hypot,abs,min,max,ceil}=Math
 let last=null,cx=0,cy=0,near=[],bias=0,hold=0,prevX=0,prevY=0
 const clamp=t=>min(1,max(0,t))
 return function steer(a,eye,dt,free,ground,locked=false){
  const dx=eye[0]-a.x,dy=eye[1]-a.y,d=hypot(dx,dy)
  if(a!==last||abs(cx-a.x)>1.8||abs(cy-a.y)>1.8){
   if(a!==last){bias=hold=0;prevX=a.x;prevY=a.y}
   cx=a.x;cy=a.y;last=a
   near=trees.filter(([x,y])=>abs(x-cx)<8&&abs(y-cy)<8)
  }
  const u=a.x-prevX,v=a.y-prevY
  prevX=a.x;prevY=a.y
  const ahead=min(.45/max(.001,dt),.59/max(.001,hypot(u,v)))
  const vx=u*ahead,vy=v*ahead
  const gap=(x,y,s=0)=>{
   const X=a.x+s*vx,Y=a.y+s*vy
   let z=5
   for(const [tx,ty,r] of near){
    const ox=tx-X,oy=ty-Y
    const t=clamp((ox*x+oy*y)/max(.001,x*x+y*y))
    const dist=hypot(ox-t*x,oy-t*y)-r
    z=min(z,dist)
   }
   return z
  }
  hold=max(0,hold-dt)
  const before=gap(dx,dy)
  if(locked||d<1.17||d>4.65||!near.length)return {before,after:before,shift:0}
  const risk=(x,y)=>min(gap(x,y),gap(x,y,1)+.135)
  const danger=risk(dx,dy)
  if(danger>=.32)return {before,after:before,shift:0}
  const clear=(x,y,p,q)=>{
   const n=ceil(hypot(p-x,q-y)/.093)
   for(let j=1;j<=n;j++)if(!free(x+(p-x)*j/n,y+(q-y)*j/n))return false
   return true
  }
  let best=danger,X=eye[0],Y=eye[1]
  for(const scale of [1,.83,.67])for(const theta of [0,.19,-.19,.38,-.38,.61,-.61,.87,-.87]){
   const x=scale*(cos(theta)*dx-sin(theta)*dy),y=scale*(cos(theta)*dy+sin(theta)*dx)
   const change=hypot(dx-x,dy-y)
   const score=min(.39,risk(x,y))-.103*change-(hold&&theta*bias<0?.24:0)
   if(score<=best+.009||!clear(eye[0],eye[1],a.x+x,a.y+y)||!clear(a.x,a.y,a.x+x,a.y+y))continue
   X=a.x+x;Y=a.y+y;best=score
  }
  const length=hypot(X-eye[0],Y-eye[1]),t=min(1,dt*6,2.17*dt/max(.001,length))
  const x=eye[0]+(X-eye[0])*t,y=eye[1]+(Y-eye[1])*t
  if(length>.01&&free(x,y)){
   const side=dx*(Y-a.y)-dy*(X-a.x)
   if(abs(side)>.03){bias=side;hold=.41}
   eye[0]=x;eye[1]=y;eye[2]+=(ground(x,y)+1.61-eye[2])*min(1,dt*6)
  }
  return {before,after:gap(eye[0]-a.x,eye[1]-a.y),shift:t*length}
 }
}
