// Controller contact in metres. Keep the proposed stride, attempt a shallow
// tangent along a passerby, and stop at a blocked door rather than push an NPC.
// Do not change either the actor's path or the player's yaw.
export function shoulderRoom(){
 const {hypot,min,max,abs,sin,cos}=Math
 let side=0,target=null
 const around=[]
 function step(eye,a,b,people,ground,free,gate){
  const dx=a-eye[0],dy=b-eye[1],d=hypot(dx,dy)
  if(d<.00001||!people?.length)return null
  const ux=dx/d,uy=dy/d,g=ground(eye[0],eye[1])
  let which=null,urgency=0
  around.length=0
  for(const p of people){
   if(abs(p.x-eye[0])>3||abs(p.y-eye[1])>3||abs(p.z-g)>.89)continue
   function block(x,y,r){
    const X=x-eye[0],Y=y-eye[1],ahead=X*ux+Y*uy
    if(ahead<-.07||ahead>r+.58)return
    const offset=X*uy-Y*ux,miss=r+.037-abs(offset)
    if(miss<=0)return
    const distance=hypot(X,Y)
    const limit=min(r,distance-.000001)
    const hit={p,X,Y,r,offset,limit,ahead}
    around.push(hit)
    if(ahead<0)return
    const risk=miss*(r+.58-ahead)
    if(risk>urgency){urgency=risk;which=hit}
   }
   block(p.x,p.y,(p.hat?.48:p.restWeight>.64?.385:.437)+.032*((p.width||1)-1))
   if(p.cart){
    const c=cos(p.angle),s=sin(p.angle)
    block(p.x+1.02*c,p.y+1.02*s,.67)
    block(p.x+1.64*c,p.y+1.64*s,.57)
   }
  }
  if(!which){target=null;return null}
  if(target!==which.p||abs(which.offset)>.18){
   target=which.p
   side=which.offset>.013?1:which.offset<-.013?-1:1
  }
  const valid=(x,y)=>free(x,y)&&gate(x,y)
  function clear(x,y){
   for(const other of around){
    if((other.X-x)**2+(other.Y-y)**2<other.limit**2)return false
   }
   return true
  }
  const tight=which.ahead<which.r+.045
  if(!tight&&abs(which.offset)>which.r-.015&&clear(dx,dy))return null
  // The outside edge of each disc is a soft approach zone, not a wall.
  const angle=min(1.46,max(0,Math.atan2(max(0,which.r+.038-abs(which.offset)),max(.085,which.ahead-.18))))
  const choices=angle>.05?[angle,0,max(angle,1.01),1.35,1.56,-.32,-.72,-1.24,-1.56]:[0,.29,.62,1.15,1.56,-.29,-.62,-1.15,-1.56]
  for(const offset of choices){
   const f=d*cos(offset),s=d*sin(offset)*side
   const x=ux*f-uy*s,y=uy*f+ux*s
   if(!clear(x,y)||!valid(eye[0]+x,eye[1]+y))continue
   return [eye[0]+x,eye[1]+y]
  }
  return [eye[0],eye[1]]
 }
 return step
}
