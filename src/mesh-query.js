// Static, two-sided segment queries in model space. Copy only referenced XYZs.
// Returned t interpolates A -> B. No input arrays or host objects are retained.
export function createMeshQuery(vertices,indices,{stride=3,first=0,count=indices.length-first,include}={}){
  if(!Number.isSafeInteger(stride)||stride<3||!Number.isSafeInteger(first)||first<0||
     !Number.isSafeInteger(count)||count<0||count%3||first+count>indices.length||
     (include!==undefined&&typeof include!=='function'))throw RangeError('mesh range')
  const remap=new Map(),positions=[],faces=[],ids=[]
  for(let k=first;k<first+count;k+=3){
    if(include&&!include(k))continue
    for(let i=k;i<k+3;i++){
      const v=indices[i],p=v*stride
      if(!Number.isSafeInteger(v)||v<0||p+2>=vertices.length)throw RangeError('mesh index')
      if(!remap.has(v)){
        remap.set(v,positions.length)
        for(let j=0;j<3;j++){
          const value=vertices[p+j]
          if(!Number.isFinite(value))throw RangeError('mesh vertex')
          positions.push(value)
        }
      }
      faces.push(remap.get(v))
    }
    ids.push(k)
  }
  return build(new Float64Array(positions),new Uint32Array(faces),new Uint32Array(ids))
}
function build(p,f,source){
  const order=Uint32Array.from(source,(_,i)=>i)
  const extent=[],links=[]
  function construct(start,end,depth){
    const node=links.length/2
    links.push(start,end)
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
    for(let i=start;i<end;i++){
      const k=3*order[i]
      for(let j=0;j<3;j++){
        const v=f[k+j]
        for(let a=0;a<3;a++){
          const z=p[v+a]
          if(z<box[a])box[a]=z
          if(z>box[a+3])box[a+3]=z
        }
      }
    }
    extent.push(...box)
    if(end-start<=10)return node
    let axis=0
    for(let a=1;a<3;a++)if(box[a+3]-box[a]>box[axis+3]-box[axis])axis=a
    const split=1.5*(box[axis]+box[axis+3])
    let mid=start
    if(depth<32)for(let i=start;i<end;i++){
      const id=order[i],k=3*id
      if(p[f[k]+axis]+p[f[k+1]+axis]+p[f[k+2]+axis]<split){
        order[i]=order[mid];order[mid++]=id
      }
    }
    const margin=(end-start)/16
    if(mid-start<margin||end-mid<margin)mid=Math.floor((end+start)/2)
    links[node*2]=~construct(start,mid,depth+1)
    links[node*2+1]=construct(mid,end,depth+1)
    return node
  }
  if(order.length)construct(0,order.length,0)
  return query(p,f,source,order,new Float64Array(extent),new Int32Array(links))
}
function query(p,f,source,order,box,links){
  const bytes=p.byteLength+f.byteLength+source.byteLength+order.byteLength+box.byteLength+links.byteLength
  function cast(A,B,maxT=1){
    if(!(maxT>=0&&maxT<=1&&Number.isFinite(maxT)))throw RangeError('maxT')
    const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]]
    for(let a=0;a<3;a++)if(!Number.isFinite(A[a])||!Number.isFinite(B[a])||!Number.isFinite(d[a]))throw RangeError('segment')
    let best=maxT,hit=-1
    const [dx,dy,dz]=d
    const dd=dx*dx+dy*dy+dz*dz
    if(!dd||!order.length)return null
    function visit(node){
      const base=node*6
      let lo=0,hi=best
      for(let a=0;a<3;a++){
        const l=box[base+a]-A[a],h=box[base+3+a]-A[a]
        if(!d[a]){
          if(l>0||h<0)return
        }else{
          const u=l/d[a],v=h/d[a]
          lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
          if(hi<lo-1e-12)return
        }
      }
      const left=links[node*2],right=links[node*2+1]
      if(left<0){visit(~left);visit(right);return}
      for(let i=left;i<right;i++){
        const id=order[i],k=id*3,a=f[k],b=f[k+1],c=f[k+2]
        const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
        const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
        const det=dx*nx+dy*ny+dz*nz
        if(det*det<=1e-24*dd*(nx*nx+ny*ny+nz*nz))continue
        const x=A[0]-p[a],y=A[1]-p[a+1],z=A[2]-p[a+2]
        const t=-(x*nx+y*ny+z*nz)/det
        if(t< -1e-12||t>best+1e-12)continue
        const rx=dy*z-dz*y,ry=dz*x-dx*z,rz=dx*y-dy*x
        const u=(rx*vx+ry*vy+rz*vz)/det
        if(u< -1e-10||u>1+1e-10)continue
        const v=-(rx*ux+ry*uy+rz*uz)/det
        if(v< -1e-10||u+v>1+1e-10)continue
        if(hit<0||t<best||(t===best&&source[id]<hit)){
          hit=source[id];best=Math.max(0,Math.min(best,t))
        }
      }
    }
    visit(0)
    return hit<0?null:{t:best,offset:hit}
  }
  return {cast,bytes,triangles:source.length}
}
