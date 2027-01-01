// Shared human motion resource. Column-major rigid frames, metres, Z up, +Y forward.
// A source joint S and the reference joint A share the same deformation D:
// D = S * inverseBindS = A * inverseBindA. Precompute both frame changes
// for each local track. Only the 68-joint tree goes through forward kinematics.
export function humanMotion(createPoseWriter,calibration){
 const {names,parents,hash}=calibration
 const index=Object.fromEntries(names.map((k,i)=>[k,i]))
 const bind=new Float32Array(Uint8Array.from(atob(calibration.bind),c=>c.charCodeAt(0)).buffer)
 if(names.length!==68||parents.length!==68||bind.length!==1088||!bind.every(Number.isFinite)||
    hash!=='56b3da7853ef0e5b0ba46ac6ae6d42776bcd7c26d6b39fe78fa2a97668a9daec')throw Error('Unrecognized human calibration')
 const matrix=()=>new Float64Array(16),unit=matrix()
 for(let i=0;i<16;i+=5)unit[i]=1
 function mul(o,a,b){
  for(let k=0;k<16;k+=4){
   const x=b[k],y=b[k+1],z=b[k+2],w=b[k+3]
   for(let r=0;r<3;r++)o[k+r]=a[r]*x+a[r+4]*y+a[r+8]*z+a[r+12]*w
   o[k+3]=w
  }
  return o
 }
 function inverse(m){
  const a=unit.slice()
  for(let i=0;i<3;i++){
   for(let k=0;k<3;k++)a[i*4+k]=m[k*4+i]
   a[12+i]=-m[i*4]*m[12]-m[i*4+1]*m[13]-m[i*4+2]*m[14]
  }
  return a
 }
 // Decompose by largest quaternion component, including 180 degree twists.
 function local(p,k,m){
  const t=m[0]+m[5]+m[10]
  let x,y,z,w
  if(t>0){
   w=1+t;x=m[6]-m[9];y=m[8]-m[2];z=m[1]-m[4]
  }else if(m[0]>=m[5]&&m[0]>=m[10]){
   x=1+2*m[0]-t;y=m[4]+m[1];z=m[8]+m[2];w=m[6]-m[9]
  }else if(m[5]>=m[10]){
   x=m[4]+m[1];y=1+2*m[5]-t;z=m[6]+m[9];w=m[8]-m[2]
  }else{
   x=m[8]+m[2];y=m[6]+m[9];z=1+2*m[10]-t;w=m[1]-m[4]
  }
  const a=1/Math.sqrt(x*x+y*y+z*z+w*w)
  p[k]=m[12];p[k+1]=m[13];p[k+2]=m[14]
  p[k+3]=x*a;p[k+4]=y*a;p[k+5]=z*a;p[k+6]=w*a
 }
 const inv=parents.map((_,i)=>bind.subarray(i*16,i*16+16)),reference=inv.map(inverse)
 const rest=new Float32Array(476)
 parents.forEach((p,i)=>local(rest,i*7,mul(matrix(),inv[p]||unit,reference[i])))
 const rig={hash,parents,bind,names,index,n:68,rest,up:'Z',forward:'+Y',unit:1}
 function native(){
  const writer=createPoseWriter(parents,bind)
  return {...writer,rig}
 }
 // Source indices are retained only as compressed mesh palette / socket addresses.
 function adapter(source,slots,swizzle=false,sockets=[],matrices){
  const tree=source.parents,n=tree.length
  if(slots.length!==n||source.bind.length!==16*n||!source.bind.every(Number.isFinite)||
     !tree.every((p,i)=>Number.isInteger(p)&&p<i&&p>=(i?0:-1))||
     !sockets.every(i=>i>=0&&i<n&&Number.isInteger(i)))throw Error('Invalid source skeleton')
  const map=slots.map(k=>k==null?-1:index[k])
  if(map.some(j=>j===undefined)||new Set(map.filter(i=>i>=0)).size!==map.filter(i=>i>=0).length)throw Error('Invalid human joint map')
  const axes=swizzle?[-1,3,2]:[1,2,3]
  const basis=matrix()
  axes.forEach((a,i)=>basis[(Math.abs(a)-1)*4+i]=Math.sign(a))
  basis[15]=1
  const sourceBind=tree.map((_,i)=>source.bind.subarray(i*16,i*16+16))
  const orig=sourceBind.map(inverse)
  const dst=native(),buffer=new Float64Array(1088),pose=new Float64Array(rest)
  const scratch=matrix(),tmp=matrix(),m=matrix()
  const at=map.map((j,i)=>j<0?null:mul(matrix(),mul(tmp,sourceBind[i],basis),reference[j]))
  const pre=[],post=[],extra=[],records=[]
  matrices??=tree.map(matrix)
  if(matrices.length!==n||matrices.some(m=>m.length!==16))throw Error('Invalid socket output')
  for(let i=0;i<n;i++){
   const j=map[i]
   if(j<0){extra.push(i);continue}
   let p=tree[i],helper=-1
   if(p>=0&&map[p]<0){helper=p;p=tree[p]}
   let a=parents[j]
   while(a>=0&&!map.includes(a))a=parents[a]
   if(a!==(p<0?-1:map[p]))throw Error('Unexpected human parent '+slots[i])
   pre[i]=mul(matrix(),mul(tmp,inv[parents[j]]||unit,basis),orig[p]||unit)
   post[i]=inverse(at[i])
   records.push({i,k:7*j,helper})
  }
  function frame(out,p,k){
   const x=p[k+3],y=p[k+4],z=p[k+5],w=p[k+6],d=x*x+y*y+z*z+w*w
   const a=d>0?2/d:0
   out[0]=1-a*(y*y+z*z);out[1]=a*(x*y+w*z);out[2]=a*(x*z-w*y)
   out[4]=a*(x*y-w*z);out[5]=1-a*(x*x+z*z);out[6]=a*(y*z+w*x)
   out[8]=a*(x*z+w*y);out[9]=a*(y*z-w*x);out[10]=1-a*(x*x+y*y)
   out[12]=p[k];out[13]=p[k+1];out[14]=p[k+2];out[15]=1
   return out
  }
  function convert(p,off=0,out=pose){
   if(!Number.isInteger(off)||off<0||off+7*n>p.length||out.length!==476)throw RangeError('Human motion frame')
   if(out!==pose)out.set(rest)
   for(const {i,k,helper} of records){
    frame(m,p,off+7*i)
    if(helper>=0)mul(m,frame(tmp,p,off+7*helper),m)
    mul(scratch,pre[i],m)
    local(out,k,mul(tmp,scratch,at[i]))
   }
   return out
  }
  const stride=(n+sockets.length)*16
  function project(out,row,canonical,offset=0,sourcePose,off=0){
   const start=row*stride
   if(!Number.isSafeInteger(row)||row<0||start+stride>out.length)throw RangeError('Human palette')
   dst.write(buffer,0,canonical,offset)
   if(!swizzle&&n===68){out.set(buffer,start);return out}
   for(const {i,k} of records){
    const j=k/7
    mul(matrices[i],mul(tmp,basis,dst.matrices[j]),post[i])
    const b=j*16,o=start+i*16
    // (-X,Z,Y) is its own inverse. Convert at the mesh boundary only.
    for(let c=0;c<4;c++){
     const a=b+[0,8,4,12][c],s=c===0?-1:1,r=o+4*c
     out[r]=-s*buffer[a];out[r+1]=s*buffer[a+2];out[r+2]=s*buffer[a+1];out[r+3]=buffer[a+3]
    }
   }
   for(const i of extra){
    const p=tree[i]
    const rel=sourcePose?frame(m,sourcePose,off+7*i):mul(tmp,sourceBind[p],orig[i])
    mul(matrices[i],matrices[p],rel)
    out.set(mul(tmp,matrices[i],sourceBind[i]),start+i*16)
   }
   for(let k=0;k<sockets.length;k++)out.set(matrices[sockets[k]],start+(n+k)*16)
   return out
  }
  function write(out,row,p,off=0){return project(out,row,convert(p,off),0,p,off)}
  const pivots=swizzle?null:post.flatMap(m=>[-m[12],-m[13],-m[14]])
  return {rig,pivots,matrices:swizzle?matrices:dst.matrices,convert,write,writeHuman:project,stride,map,pose}
 }
 return {rig,native,adapter}
}
