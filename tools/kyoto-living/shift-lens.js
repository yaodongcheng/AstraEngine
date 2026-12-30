// A quiet observation point, selected once on entry. The simulation owns
// the actors, handover timing, work position and seating spot.
export function composeShift(shift,free,geometry,visitors=[]){
 const {sin,cos,abs,hypot,atan2,min,max}=Math
 const {meet:m,spot:w,seat:r,owner,worker,b}=shift
 const z=b.floorZ,[cx,cy,cz]=b.worksite.top
 const u=(w[0]+m[0]+r[0]+cx)*.25,v=(w[1]+m[1]+r[1]+cy)*.25
 const targets=[[...w,z+1.52*owner.height],[...m,z+1.52*worker.height],[...r,z+1.13*owner.height],
  [cx,cy,cz+.105],[...w,z+.935],[...m,z+.915],[...r,z+.43]]
 const {clear,triangles}=geometry([u,v,z+.94])
 const bystanders=visitors.filter(a=>a!==owner&&a!==worker&&hypot(a.x-u,a.y-v)<4)
 let best=null,checked=0
 for(const radius of [2.47,2.76,2.18])for(let i=0;i<28;i++){
  const a=b.worksite.yaw+Math.PI*i/14
  const x=u+radius*cos(a),y=v+radius*sin(a)
  // Never back the lens through the wall or onto a stool.
  if(!free(x,y)||!free(x+.12,y)||!free(x-.12,y)||!free(x,y+.12)||!free(x,y-.12))continue
  if([m,w,r].some(([tx,ty])=>hypot(tx-x,ty-y)<1.26))continue
  const dx=x-b.x,dy=y-b.y
  if(abs((dx*b.c-dy*b.v)/b.s)>4.14||abs((-dx*b.v-dy*b.c)/b.s)>4.46)continue
  const eye=[x,y,z+1.6],yaw=atan2(v-y,u-x),pitch=atan2(-.56,radius),c=cos(yaw),s=sin(yaw)
  const project=([tx,ty,tz])=>{
   const forward=(tx-x)*c+(ty-y)*s
   const scale=forward*cos(pitch)+(tz-eye[2])*sin(pitch)
   return [(-(tx-x)*s+(ty-y)*c)/scale,((tz-eye[2])*cos(pitch)-forward*sin(pitch))/scale,scale]
  }
  const screen=targets.map(project)
  if(screen.some(([x,y,d])=>d<.9))continue
  const limit=min(...screen.map(([x,y,d])=>min(15.85/(abs(x)+.24/d),9.1/(abs(y)+.17/d))))
  const focal=min(28,max(15,limit))
  const hit=targets.map(t=>clear(eye,t))
  const gap=(i,j)=>abs(screen[i][0]-screen[j][0])*min(screen[i][2],screen[j][2])
  const blocked=hit.reduce((n,q,i)=>n+(q?0:i<3?26:i===3?12:4),0)
  let cost=blocked+max(0,15-limit)*4+max(0,.86-gap(0,1))*9+max(0,.66-gap(0,2))*7
  for(const person of bystanders){
   const [p,,d]=project([person.x,person.y,z+1.34])
   if(d>.01&&d<radius+.6&&screen.slice(0,3).some(([t,,far])=>d<far&&abs(t-p)*d<.41))cost+=4
  }
  // A view across the bench reads better than looking over an apron.
  cost+=abs(radius-2.47)*.75+.36*abs(focal-21)+1.8*max(0,cos(yaw-b.worksite.yaw))
  checked++
  if(!best||cost<best.cost)best={eye,yaw,pitch,focal,hit,triangles,cost}
 }
 return best&&{...best,checked}
}
