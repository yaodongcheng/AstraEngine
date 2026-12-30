// A two-person camera for actual visits. Pick the near side of the line of
// conversation from the previous orbit. Use actors and the actual trunks,
// never remove a passer-by to clear a shot.
export function pairFollow(trees){
 const {hypot,abs,max,min,sin,cos,atan2}=Math
 const grid=new Map()
 for(const tree of trees){
  const k=key(tree[0],tree[1])
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(tree)
 }
 function key(x,y){return (Math.floor(x/12)+8192*Math.floor(y/12))}
 let leader=null,blend=0,previous=null,stepX=0,stepY=0,nx=0,ny=0,dx=0,dy=0
 return function update(a,peer,near,eye,dt,free,sight,ground){
  if(leader!==a){leader=a;previous=null;nx=ny=blend=stepX=stepY=0}
  const range=peer&&hypot(peer.x-a.x,peer.y-a.y)
  if(range>.41&&range<3.25&&abs(a.z-peer.z)<.8){
   previous=peer;blend=min(1,blend+dt*1.65)
  }else blend=max(0,blend-dt*1.96)
  if(!blend){previous=null;stepX=stepY=nx=ny=0;return null}
  const b=previous,d=hypot(b.x-a.x,b.y-a.y)
  if(!d||d>4.2)return null
  const cx=.5*(b.x+a.x),cy=.5*(b.y+a.y),ex=eye[0]-cx,ey=eye[1]-cy
  if(hypot(ex,ey)>5.9)return null
  const obstacles=[]
  for(const p of near)if(p!==a&&p!==b&&abs(p.x-cx)<5&&abs(p.y-cy)<5&&abs(p.z-a.z)<.9)
   obstacles.push([p.x,p.y,p.cart?.56:p.hat?.395:.345])
  const cell=key(cx,cy)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const group=grid.get(cell+i+8192*j)
   if(group)for(const row of group)if(abs(row[0]-cx)<5&&abs(row[1]-cy)<5)obstacles.push(row)
  }
  function obstruction(p,x,y){
   let cost=0
   const u=x-p.x,v=y-p.y,r=u*u+v*v
   for(const [sx,sy,w] of obstacles){
    const t=((sx-p.x)*u+(sy-p.y)*v)/(r||1)
    if(t<.025||t>1.24)continue
    const mx=sx-p.x-min(1,t)*u,my=sy-p.y-min(1,t)*v
    cost+=max(0,w+.14-Math.sqrt(mx*mx+my*my))*(1+t)
   }
   return cost
  }
  const side=atan2(b.y-a.y,b.x-a.x)+Math.PI/2
  let best=Infinity,tx=0,ty=0
  for(const turn of [0,.38,-.38,.72,-.72,Math.PI,Math.PI-.45,Math.PI+.45]){
   const c=cos(side+turn),s=sin(side+turn)
   for(const r of [2.92,2.32]){
    const x=c*r+cx,y=s*r+cy
    let cost=.205*hypot(x-eye[0],y-eye[1])+.31*(2.92-r)+.74*abs(sin(turn))
    if(c*nx+s*ny<-.1)cost+=.8
    if(cost>=best||!free(x,y)||!sight(a,x,y)||!sight(b,x,y))continue
    cost+=obstruction(a,x,y)+obstruction(b,x,y)
    if(cost>=best)continue
    best=cost;tx=c*r;ty=s*r
   }
  }
  if(!Number.isFinite(best))return null
  nx=tx;ny=ty
  const oldX=eye[0],oldY=eye[1],x=tx-ex,y=ty-ey
  const drive=min(5.1,2.75/max(.00001,hypot(x,y)))
  let vx=x*drive,vy=y*drive
  // If a change of slope takes the chord through a participant, follow
  // the orbit until enough clearance is available.
  for(const p of [a,b]){
   const u=oldX-p.x,v=oldY-p.y,r=hypot(u,v)
   if(r>=1.36||r<.001)continue
   const close=(u*vx+v*vy)/r,limit=(1.36-r)*3
   if(close>=limit)continue
   const towards=u*vy-v*vx>0?1:-1
   vx+=((limit-close)*u-.93*v*towards)/r
   vy+=((limit-close)*v+.93*u*towards)/r
  }
  const f=min(1,dt*9),length=max(1,hypot(vx,vy)/2.75)
  stepX+=(vx/length-stepX)*f;stepY+=(vy/length-stepY)*f
  const scale=dt*min(1,.32+blend*2)
  const safe=(x,y)=>free(x,y)&&sight(a,x,y)&&sight(b,x,y)
  if(safe(oldX+stepX*scale,oldY))eye[0]+=stepX*scale
  if(safe(eye[0],oldY+stepY*scale))eye[1]+=stepY*scale
  eye[2]+=(ground(eye[0],eye[1])+1.54-eye[2])*min(1,dt*8)
  dx+=(b.x-a.x-dx)*f;dy+=(b.y-a.y-dy)*f
  return [a.x+dx*blend*.5,a.y+dy*blend*.5]
 }
}
