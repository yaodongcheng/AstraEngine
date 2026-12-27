// Offline route audit in Z-up coordinates. Closed flat caps, no step policy.
// Translate the triangle by minus the moving bottom centre. Its union is the
// convex hull of the two end positions. Clip the prism to 0 <= z <= height,
// project onto XY and test that convex polygon against the base disk.
function touches(a,b,c,p,q,r2,h){
  const points=[]
  const poly=[]
  for(const o of [p,q])for(const v of [a,b,c]){
    const x=v[0]-o[0],y=v[1]-o[1],z=v[2]-o[2]
    points.push([x,y,z])
    if(z>=0&&z<=h)poly.push([x,y])
  }
  // Six rim edges and three translation edges include all new vertices.
  for(let i=0;i<6;i++){
    const v=points[i]
    clip(v,points[i%3===2?i-2:i+1])
    if(i<3)clip(v,points[i+3])
  }
  function clip(v,w){
    for(const z of [0,h]){
      if((v[2]<z&&z<w[2])||(w[2]<z&&z<v[2])){
        const t=(z-v[2])/(w[2]-v[2])
        poly.push([v[0]+(w[0]-v[0])*t,v[1]+(w[1]-v[1])*t])
      }
    }
  }
  if(!poly.length)return false
  for(const [x,y] of poly)if(x*x+y*y<=r2)return true
  poly.sort((x,y)=>x[0]-y[0]||x[1]-y[1])
  const hull=[]
  for(let dir=1;dir>=-1;dir-=2){
    const start=hull.length
    for(let j=0;j<poly.length;j++){
      const v=poly[dir===1?j:poly.length-1-j]
      while(hull.length>=start+2){
        const m=hull[hull.length-2],n=hull[hull.length-1]
        if((n[0]-m[0])*(v[1]-m[1])>(n[1]-m[1])*(v[0]-m[0]))break
        hull.pop()
      }
      hull.push(v)
    }
    hull.pop()
  }
  let inside=hull.length>=3
  for(let i=0;i<hull.length;i++){
    const [x,y]=hull[i],v=hull[(i+1)%hull.length],dx=v[0]-x,dy=v[1]-y
    const cross=x*dy-y*dx
    if(cross<0)inside=false
    const dot=-(x*dx+y*dy),len=dx*dx+dy*dy
    if(dot>0&&dot<len&&cross*cross<=r2*len)return true
  }
  return inside
}

// Build bounds on the short path, so a large triangle soup needs one pass
// and no index, vertex copy or per-face storage. Hits are face ordinals in
// source order, not time of impact. A single point tests a stationary body.
export function sweepCylinderPath(points,radius,height,triangles){
  if(!Array.isArray(points)||!points.length||!Number.isFinite(radius)||radius<=0||
     !Number.isFinite(height)||height<=0||!Number.isSafeInteger(triangles?.length)||
     triangles.length<0||triangles.length/9>2147483648||triangles.length%9)throw RangeError('cylinder path')
  for(const p of points)if(!finite(p))throw RangeError('centre')
  function finite(v){return Number.isFinite(v?.[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2])}
  const end=Math.max(1,points.length-1)
  const hits=new Int32Array(end).fill(-1)
  function bounds(start,stop){
    if(stop===start+1){
      const p=points[start],q=points[start+1]??p
      return {start,p,q,x:Math.min(p[0],q[0])-radius,y:Math.min(p[1],q[1])-radius,z:Math.min(p[2],q[2]),
        X:Math.max(p[0],q[0])+radius,Y:Math.max(p[1],q[1])+radius,Z:Math.max(p[2],q[2])+height}
    }
    const mid=Math.floor((start+stop)/2),l=bounds(start,mid),r=bounds(mid,stop)
    return {l,r,x:Math.min(l.x,r.x),y:Math.min(l.y,r.y),z:Math.min(l.z,r.z),
      X:Math.max(l.X,r.X),Y:Math.max(l.Y,r.Y),Z:Math.max(l.Z,r.Z)}
  }
  const root=bounds(0,end),a=[],b=[],c=[]
  let x,y,z,X,Y,Z,id
  function visit(n){
    if(n.done||X<n.x||Y<n.y||Z<n.z||x>n.X||y>n.Y||z>n.Z)return
    if(n.l){
      visit(n.l);visit(n.r)
      n.done=n.l.done&&n.r.done
    }else if(touches(a,b,c,n.p,n.q,radius*radius,height)){
      hits[n.start]=id
      n.done=true
    }
  }
  for(let i=0;i<triangles.length;i+=9){
    for(let k=0;k<3;k++){a[k]=triangles[i+k];b[k]=triangles[i+3+k];c[k]=triangles[i+6+k]}
    if(!finite(a)||!finite(b)||!finite(c))throw RangeError('triangle')
    x=Math.min(a[0],b[0],c[0]);X=Math.max(a[0],b[0],c[0])
    y=Math.min(a[1],b[1],c[1]);Y=Math.max(a[1],b[1],c[1])
    z=Math.min(a[2],b[2],c[2]);Z=Math.max(a[2],b[2],c[2])
    id=i/9
    visit(root)
  }
  return hits
}
