import {createMeshQuery} from '../../src/mesh-query.js'
// Station selection only. Cast short, two-sided segments against opaque
// building geometry, including curtains and screens omitted from navigation.
// Keep driver buffers and their lifetimes unchanged. Use highest detail at a desk.
export function deskGeometry(groups,at){
 const {abs,min,max}=Math
 const [x,y,z]=at,faces=[]
 for(const g of groups)for(const obj of g.items){
  if(Math.hypot(x-obj.center[0],y-obj.center[1])>obj.radius+3.2)continue
  const [tx,ty,tz,s]=obj.pose,[c,d]=obj.rotation
  for(const {test,q} of obj.parts){
   if(abs(test.center[0]-x)>test.half[0]+3||abs(test.center[1]-y)>test.half[1]+3||abs(test.center[2]-z)>test.half[2]+1.36)continue
   const r=(q.levels||q.ranges)[0],e=r.e,step=r.table?6:9
   const v=new Float32Array(r.v.buffer,r.v.byteOffset,r.v.length)
   for(let i=0;i<e.length;i+=3){
    const a=e[i]*step,b=e[i+1]*step,h=e[i+2]*step
    const az=tz+s*v[a+2],bz=tz+s*v[b+2],cz=tz+s*v[h+2]
    if(max(az,bz,cz)<z-.19||min(az,bz,cz)>z+1.36)continue
    const ax=tx+s*(c*v[a]-d*v[a+1]),bx=tx+s*(c*v[b]-d*v[b+1]),cx=tx+s*(c*v[h]-d*v[h+1])
    if(max(ax,bx,cx)<x-2.94||min(ax,bx,cx)>x+2.94)continue
    const ay=ty+s*(d*v[a]+c*v[a+1]),by=ty+s*(d*v[b]+c*v[b+1]),cy=ty+s*(d*v[h]+c*v[h+1])
    if(max(ay,by,cy)<y-2.94||min(ay,by,cy)>y+2.94)continue
    faces.push(ax,ay,az,bx,by,bz,cx,cy,cz)
   }
  }
 }
 const indices=new Uint32Array(faces.length/3)
 for(let i=0;i<indices.length;i++)indices[i]=i
 const mesh=createMeshQuery(faces,indices)
 return {clear:(start,end)=>!mesh.cast(start,end,.988),triangles:mesh.triangles,
  support:(x,y,top,bottom)=>{
   const hit=mesh.cast([x,y,top],[x,y,bottom])
   return hit?top+hit.t*(bottom-top):null
  }}
}
export function frameDesk(groups,b,free,actors=[]){
 const {cos,sin,hypot,atan2,abs,min,max}=Math
 const [x,y,z]=b.worksite.top,[u,v]=b.worksite.spot
 const {clear,triangles}=deskGeometry(groups,[x,y,z])
 const side=b.set===1?1:-1,yaw=b.worksite.yaw,c=cos(yaw),s=sin(yaw)
 const targets=[[x,y,z+.072],[u,v,b.floorZ+1.46*b.owner.height],
  [x-s*.16,y+c*.16,z+.115],[x+s*.16,y-c*.16,z+.115],
  [u-s*.23,v+c*.23,b.floorZ+1.22],[u+s*.23,v-c*.23,b.floorZ+1.22]]
 const tx=x*.64+u*.36,ty=y*.64+v*.36,tz=(z+b.floorZ+1.43)*.5
 const visitors=actors.filter(a=>a!==b.owner&&abs(a.x-tx)<3.4&&abs(a.y-ty)<3.4&&abs(a.z-b.floorZ)<.65)
 let best=null,checked=0
 for(const offset of [1.04,.79,1.32,1.54,.47,-1.04,-.76,-1.32,-1.54,-.47,0,1.87,-1.87]){
  const a=yaw+offset*side
  for(const d of [1.76,2.04,1.53,1.33,2.26]){
   const ax=x+d*cos(a),ay=y+d*sin(a)
   if(hypot(ax-u,ay-v)<1.08||!free(ax,ay))continue
   const eye=[ax,ay,b.floorZ+1.61],hit=targets.map(t=>clear(eye,t))
   checked++
   let faces=0
   for(const a of visitors){
    const du=tx-ax,dv=ty-ay,dx=a.x-ax,dy=a.y-ay
    const t=min(1,max(0,(du*dx+dv*dy)/(du*du+dv*dv)))
    const gap=hypot(dx-t*du,dy-t*dv)
    faces+=max(0,.51-gap)*(1.32-t)*14
   }
   const cost=faces+hit.reduce((n,v,i)=>n+(v?0:i<2?10:2),0)+abs(offset-1.04)*.28+abs(d-1.76)
   if(best&&best.cost<=cost)continue
   const range=hypot(tx-ax,ty-ay)
   best={eye,yaw:atan2(ty-ay,tx-ax),pitch:atan2(tz-eye[2],range),focal:max(16,min(31,range*13.8)),hit,cost,faces}
   if(cost<.001)return {...best,checked,triangles}
  }
 }
 return best&&{...best,checked,triangles}
}
