// Offline contact experiment for the city rig. Input is the unmodified town
// bank and the transferred skin. Geometry in mm, Astra IK in metres.
// Labels select scene objects only. No clip, material or object-specific fits.
const assert=require('node:assert/strict')
const {gunzipSync,gzipSync}=require('node:zlib')
const {createPoseWriter,createLimbIK,twoBoneIK}=require('../../src/animation.js')
const {createMeshQuery}=require('../../src/mesh-query.js')
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const len=a=>Math.sqrt(dot(a,a))
const unit=a=>mul(a,1/len(a))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mean=a=>mul(a.reduce(add),1/a.length)
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a))
const read=(s,T)=>new T(Uint8Array.from(gunzipSync(Buffer.from(s,'base64'))).buffer)
const point=(m,k,x)=>add(m[k][3],rotate(m[k],x))
const local=(m,k,x)=>unrotate(m[k],sub(x,m[k][3]))
const rotate=(r,v)=>add(add(mul(r[0],v[0]),mul(r[1],v[1])),mul(r[2],v[2]))
const unrotate=(r,v)=>[dot(r[0],v),dot(r[1],v),dot(r[2],v)]
const basis=r=>r.slice(0,3)
function quat([a,b,c]){
 const w=Math.sqrt(Math.max(0,1+a[0]+b[1]+c[2]))/2
 if(w>1e-4)return [(b[2]-c[1])/(4*w),(c[0]-a[2])/(4*w),(a[1]-b[0])/(4*w),w]
 const r=[a,b,c],i=[0,1,2].sort((i,j)=>r[j][j]-r[i][i])[0],j=(i+1)%3,k=(i+2)%3
 const q=[0,0,0,0]
 q[i]=Math.sqrt(1+r[i][i]-r[j][j]-r[k][k])/2
 q[j]=(r[i][j]+r[j][i])/(4*q[i])
 q[k]=(r[i][k]+r[k][i])/(4*q[i])
 q[3]=(r[j][k]-r[k][j])/(4*q[i])
 return q
}
function unpack(m){
 const v=read(m.v,Float32Array),idx=read(m.i,Uint16Array)
 const j=read(m.j,Uint8Array),w=read(m.w,Float32Array)
 const verts=Array.from({length:m.count},(_,i)=>{
  const skin=[]
  for(let k=i*m.width;k<(i+1)*m.width;k++)if(w[k])skin.push([j[k],w[k]])
  skin.sort((a,b)=>b[1]-a[1])
  return {p:Array.from(v.slice(12*i,12*i+3),x=>x*1000),joint:skin[0][0],skin}
 })
 return {verts,idx,v}
}
// The town prop exporter writes uncapped rods as two connected rings with
// duplicated seam vertices. Recover the actual axis, taper and radii.
function cylinders(verts,idx){
 const group=verts.map((v,i)=>i),result=[]
 function root(i){while(group[i]!==i)i=group[i];return i}
 for(let i=0;i<idx.length;i+=3){
  for(let j=1;j<3;j++)group[root(idx[i+j])]=root(idx[i])
 }
 const parts=new Map()
 verts.forEach((v,i)=>{
  const k=root(i)
  if(!parts.has(k))parts.set(k,[])
  parts.get(k).push(v)
 })
 for(const part of parts.values()){
  const n=part.length/2
  if(n<7||n%1||part.some(v=>v.skin.length!==1||v.joint!==part[0].joint))continue
  const p=part.map(v=>v.p)
  if(len(sub(p[0],p[n-1]))>.01||len(sub(p[n],p[2*n-1]))>.01)continue
  const a=mean(p.slice(0,n-1)),b=mean(p.slice(n,-1)),size=len(sub(b,a))
  const ra=len(sub(a,p[0])),rb=len(sub(b,p[n]))
  if(size<82||Math.min(ra,rb)<5||Math.max(ra,rb)>26||size<4*Math.max(ra,rb))continue
  const axis=unit(sub(b,a))
  if(p.some((x,i)=>{
   const q=sub(x,i<n?a:b)
   return Math.abs(dot(q,axis))>.02||Math.abs(len(q)-(i<n?ra:rb))>.02
  }))continue
  result.push({a,b,axis,size,ra,rb,g:part[0].joint,n:n-1})
 }
 return result
}
function shaft(matrices,h,wrist,rods){
 let best
 for(const rod of rods){
  const {a,b,g,size,ra,rb}=rod
  let origin,axis,score=0,drift=0
  for(const m of matrices){
   const A=local(m,h,point(m,g,a)),B=local(m,h,point(m,g,b))
   const y=unit(sub(B,A)),u=dot(sub(wrist,A),y)
   const x=add(A,mul(y,clamp(u,40,size-40)))
   score=Math.max(score,len(sub(x,wrist)))
   if(score>125||Math.abs(y[1])<.48){drift=Infinity;break}
   if(!origin){origin=x;axis=y}
   drift=Math.max(drift,len(sub(x,origin))+60*len(sub(y,axis)))
   if(drift>1)break
  }
  if(drift>1||best&&best.score<=score)continue
  const r=ra+(rb-ra)*dot(sub(origin,local(matrices[0],h,point(matrices[0],g,a))),axis)/size
  const y=mul(axis,Math.sign(axis[1])),z=unit(cross([1,0,0],y))
  if(Math.abs(z[2])<.45)continue
  best={kind:'shaft',g:h,origin,basis:[cross(y,z),y,z],score,radius:r,taper:(rb-ra)/size*Math.sign(axis[1]),drift}
 }
 return best
}
// Accept paired side support only when the two palms straddle a single
// rigid body and remain in its frame. Never fit a passing hand to a prop.
function sides(frames,hands,rest,mesh){
 const {verts,idx}=mesh,g=verts[0].joint
 if(verts.some(v=>v.joint!==g||v.skin.length!==1))return
 const lo=[],hi=[]
 for(let i=0;i<3;i++){
  const a=verts.map(v=>v.p[i])
  lo.push(Math.min(...a));hi.push(Math.max(...a))
 }
 const span=sub(hi,lo),center=mean([lo,hi])
 if(span.some(s=>s<70||s>560))return
 const poses=hands.map(h=>frames.map(m=>local(m,g,point(m,h,rest[h]))))
 const wrists=poses.map(mean),mid=mean(wrists),gap=sub(wrists[1],wrists[0])
 if(Math.abs(gap[0]-span[0])>110||gap[0]<90||Math.abs(mid[0]-center[0])>60)return
 const query=createMeshQuery(verts.flatMap(v=>v.p),idx)
 const out=[]
 for(const [i,h] of hands.entries()){
  const drift=Math.max(...poses[i].map(p=>len(sub(p,wrists[i]))))
  if(drift>5||len(sub(wrists[i],center))>span[0]/2+155)return
  const m=frames[frames.length>>1],u=unrotate(m[g],m[h][1])
  if(Math.abs(dot(m[g][0],m[h][0]))<.9)return
  const y=unit([0,u[1],u[2]]),z=cross([1,0,0],y),sign=i?1:-1
  const origin=add(center,mul([sign,0,0],span[0]/2))
  const basis=[[1,0,0],y,z]
  const ray=(v)=>{
   const p=add(origin,rotate(basis,[0,v[1],v[2]]))
   const hit=query.cast(add(p,[sign*20,0,0]),sub(p,[sign*(span[0]+20),0,0]))
   return hit?hit.t*(span[0]+40)-20:Infinity
  }
  if(!Number.isFinite(ray([0,0,0])))return
  out.push({kind:'support',basis,g,origin,ray,query,drift})
 }
 return out
}
// Solve a single canonical wrist offset and MCP rotations in the contact
// frame. Only the offsets are reused. Every frame retains its source motion.
const groups=['hand','index','middle','ring','pinky','thumb']
function fitHand(ctx,anchor,h,pose,{thumb=.24,shaftDepth=.88,palmGap=.65}={}){
 const {rig,rest,palette,mesh}=ctx
 const side=rig.names[h].slice(-1),s=side==='r'?1:-1
 const which=rig.names.map(n=>n.endsWith('_'+side)?groups.indexOf(n.split('_')[0]):-1)
 const used=mesh.verts.map(v=>which[v.joint])
 const ids=groups.map((_,i)=>used.flatMap((k,j)=>k===i?[j]:[]))
 const joints=groups.slice(1).map(k=>rig.index[k+'_01_'+side])
 const scale=len(sub(rest[h],rest[joints[1]]))
 const shaft=anchor.kind==='shaft'
 const v=rig.rest.slice()
 const digits=[]
 for(let j=0;j<rig.n;j++)if(which[j]>0){
  digits.push(j)
  v.set(pose.subarray(7*j+3,7*j+7),7*j+3)
 }
 // On a broad contact patch open the interphalangeal joints before
 // placing the proximal bones. Abduct the thumb away from the index.
 if(!shaft)for(const j of digits){
  if(!joints.includes(j))v.set([0,0,0,1],7*j+3)
   if(j===joints[4])v.set([Math.sin(thumb),0,0,Math.cos(thumb)],7*j+3)
 }
 const original=v.slice()
 const set=(i,rad)=>{
  const j=7*joints[i-1]+3,c=Math.cos(rad/2),b=s*Math.sin(rad/2)
  const [x,y,z,w]=original.subarray(j,j+4)
  v.set([c*x+b*z,c*y+b*w,c*z-b*x,c*w-b*y],j)
 }
 const skin=(m,id)=>{
  const v=mesh.verts[id]
  let x=0,y=0,z=0
  for(const [j,w] of v.skin){
   const q=point(m,j,v.p)
   x+=q[0]*w;y+=q[1]*w;z+=q[2]*w
  }
  return sub([x,y,z],rest[h])
 }
 const depth=scale*(shaft ? shaftDepth : 1.04)
 const gap=(p,x)=>{
  const a=p[0]*s+x,b=p[2]+depth
  if(shaft)return Math.hypot(a,b)-anchor.radius-anchor.taper*p[1]
  return a+anchor.ray([0,p[1],b])
 }
 const distance=(i,m,x)=>{
  let d=Infinity
  for(const id of ids[i])d=Math.min(d,gap(skin(m,id),x))
  return d
 }
 // Seat the palm heel first. Set a small clearance to allow for edges
 // between sampled vertices, then independently settle each digit.
 let x=0
 const angles=groups.map(()=>0)
 for(let pass=0;pass<2;pass++){
  const m=palette(v)
  let lo=0,hi=scale
  for(let n=0;n<14;n++){
   const mid=(lo+hi)/2
    if(distance(0,m,mid)<(shaft?palmGap:.65))lo=mid
   else hi=mid
  }
  x=hi
  if(!(x>0&&x<scale))return
  for(let i=1;i<groups.length;i++){
   let best=Infinity,angle=0
   const test=a=>{
    set(i,a)
    const d=distance(i,palette(v),x)-.65
    const cost=d*d*(d<0?30:1)+.03*a*a
    if(cost<best){best=cost;angle=a}
   }
   for(let k=-24;k<=16;k++)test(k*.05)
   for(const step of [.01,.002,.0004]){
    const c=angle
    for(let k=-5;k<=5;k++)test(c+k*step)
   }
   angles[i]=angle
   set(i,angle)
  }
 }
 let m=palette(v)
 if(!shaft){
  // Seams and raised trim can pass through a triangle between the
  // sampled vertices. Resolve the smallest separating translation.
  const p=mesh.verts.map((_,k)=>used[k]<0?null:add(anchor.origin,rotate(anchor.basis,
   add(skin(m,k),[s*x,0,depth]))))
  const edges=[]
  for(let k=0;k<mesh.idx.length;k+=3){
   for(let l=0;l<3;l++){
    const a=mesh.idx[k+l],b=mesh.idx[k+(l+1)%3]
    if(p[a]&&p[b])edges.push([a,b])
   }
  }
  function hit(u){
   const pts=p.map(q=>q&&add(q,[s*u,0,0]))
   return edges.some(([a,b])=>anchor.query.cast(pts[a],pts[b]))
  }
  if(hit(0)){
   let lo=0,hi=12
   if(hit(hi))return
   for(let step=0;step<10;step++){
    const u=(lo+hi)/2
    if(hit(u))lo=u
    else hi=u
   }
   x+=hi+.22
  }
  // Trim can contact one finger while the others are still open.
  // Re-seat each remaining digit against the same surface, rejecting
  // a step as soon as a vertex or an edge enters the object.
  for(let i=1;i<groups.length;i++){
   let start=angles[i],best=start
   const relevant=edges.filter(([a,b])=>used[a]===i||used[b]===i)
   const check=a=>{
    set(i,a)
    const mat=palette(v)
    if(distance(i,mat,x)<.45)return false
    const cached=[]
    const at=k=>cached[k]??=add(anchor.origin,rotate(anchor.basis,add(skin(mat,k),[s*x,0,depth])))
    return !relevant.some(([a,b])=>anchor.query.cast(at(a),at(b)))
   }
   if(!check(start)){set(i,start);continue}
   for(const step of [.06,.015,.00375,.001]){
    for(let k=0;k<4&&best+step<start+.24;k++){
     if(!check(best+step))break
     best+=step
    }
   }
   angles[i]=best;set(i,best)
  }
  m=palette(v)
 }
 const gaps=groups.map((_,i)=>distance(i,m,x))
 if(gaps.some(d=>!Number.isFinite(d)))return
 const target=add(anchor.origin,rotate(anchor.basis,[s*x,0,depth]))
 return {h,target,anchor,angles,gaps,digits,rotation:v}
}
function swivel(base,wrist,pole,angle){
 if(!angle)return pole
 const a=unit(sub(wrist,base)),u=sub(pole,base),v=mul(a,dot(a,u))
 return add(add(base,v),add(mul(sub(u,v),Math.cos(angle)),mul(cross(a,u),Math.sin(angle))))
}
// A round grip permits rolling the entire hand around its axis. Choose
// one roll for the take, so rotating the wrist cannot introduce jitter
// or change the distance of any fingertip from the handle.
function chooseRoll(fit,frames,rest){
 const {h,target,anchor}=fit
 const limit=anchor.kind==='shaft'?24:0
 const [x,y,z]=anchor.basis
 const p=unrotate(anchor.basis,sub(target,anchor.origin))
 const upper=len(sub(rest[h-2],rest[h-1])),lower=len(sub(rest[h-1],rest[h]))
 let best=Infinity,choice
 for(let k=-6;k<=6;k++)for(let step=-limit;step<=limit;step+=2){
  const elbow=k*Math.PI/36
  const angle=step*Math.PI/72,c=Math.cos(angle),s=Math.sin(angle)
  const basis=[add(mul(x,c),mul(z,-s)),y,add(mul(z,c),mul(x,s))]
  const t=add(anchor.origin,rotate(basis,p))
  let peak=0
  for(const m of frames){
   const wrist=point(m,anchor.g,t)
   const base=point(m,h-2,rest[h-2]),ik=twoBoneIK(base,wrist,swivel(base,wrist,point(m,h-1,rest[h-1]),elbow),upper,lower)
   const bend=Math.acos(clamp(-dot(unit(sub(wrist,ik.joint)),rotate(m[anchor.g],basis[2])),-1,1))
   peak=Math.max(peak,Math.max(0,bend-.78)+len(sub(wrist,ik.end)))
  }
  const score=peak*peak+.1*angle*angle+.1*elbow*elbow
  if(score<best){choice={basis,t,angle,elbow};best=score}
 }
 anchor.basis=choice.basis
 fit.target=choice.t
 fit.roll=choice.angle;fit.elbow=choice.elbow
}
function bake(rig,data,alternatives=[]){
 const {library}=data,mesh=unpack(data.meshes.find(m=>m.part===3))
 const writer=createPoseWriter(rig.parents,rig.bind),M=new Float32Array(rig.bind.length)
 const rest=rig.names.map((_,i)=>[0,1,2].map(k=>-rig.bind[16*i+12+k]*1000))
 const palette=pose=>{
  writer.write(M,0,pose)
  return rig.names.map((_,i)=>[0,1,2,3].map(j=>{
   const u=16*i+4*j,s=j===3?1000:1
   return [M[u]*s,M[u+1]*s,M[u+2]*s]
  }))
 }
 const hands=['l','r'].map(s=>rig.index['hand_'+s])
 const solve=new Map(hands.map(h=>[h,createLimbIK(rig.parents,h)]))
 const raw=read(library.data,Float32Array),stride=rig.rest.length
 const result={},ctx={rig,rest,mesh,palette}
 let offset=0
 for(const clip of library.manifest.clips){
  const poses=Array.from({length:clip.frames},(_,i)=>raw.slice(offset+i*stride,offset+(i+1)*stride))
  offset+=clip.frames*stride
  const refs=data.props.filter(p=>p.labels.includes(clip.name))
  if(!refs.length)continue
  const frames=poses.map(palette)
  const options=[]
  for(const obj of refs){
   const model=unpack(obj)
   const pair=sides(frames,hands,rest,model)
   const rods=cylinders(model.verts,model.idx)
   const anchors=pair||hands.map(h=>shaft(frames,h,rest[h],rods))
   for(const [i,anchor] of anchors.entries())if(anchor){
    const h=hands[i]
    // A single authored contact pose must be present for the full clip.
    const js=rig.names.flatMap((n,j)=>/^(thumb|index|middle|ring|pinky)_/.test(n)&&n.slice(-1)===rig.names[h].slice(-1)?[j]:[])
    if(poses.some(p=>js.some(j=>[3,4,5,6].some(k=>Math.abs(p[j*7+k]-poses[0][j*7+k])>.001))))continue
   let fit=fitHand(ctx,anchor,h,poses[0])
   for(const profile of alternatives){
    if(fit&&fit.gaps.every(d=>d>=0&&d<=10))break
    fit=fitHand(ctx,anchor,h,poses[0],profile)
   }
    if(fit){
     chooseRoll(fit,frames,rest)
     options.push({...fit,obj,model})
    }
   }
  }
  if(!options.length||new Set(options.map(o=>o.h)).size!==options.length)continue
  if(options.some(o=>o.anchor.kind==='support')&&options.filter(o=>o.anchor.kind==='support').length!==2)continue
  const joints=options.flatMap(({h,digits})=>[h-2,h-1,h,...digits])
  const values=[]
  let reach=0,maxBend=0,maxMove=0
  for(const [i,m] of frames.entries()){
   const pose=poses[i]
   for(const {h,target,anchor,digits,rotation,elbow:twist} of options){
    const wrist=point(m,anchor.g,target),old=point(m,h,rest[h])
    const orientation=quat(anchor.basis.map(v=>rotate(m[anchor.g],v)))
    const pole=swivel(point(m,h-2,rest[h-2]),wrist,point(m,h-1,rest[h-1]),twist)
    solve.get(h)(pose,mul(wrist,.001),mul(pole,.001),{orientation})
    for(const j of digits)pose.set(rotation.subarray(j*7+3,j*7+7),7*j+3)
    const next=palette(pose)
    const end=point(next,h,rest[h]),elbow=point(next,h-1,rest[h-1])
    reach=Math.max(reach,len(sub(wrist,end)))
    maxMove=Math.max(maxMove,len(sub(wrist,old)))
    maxBend=Math.max(maxBend,Math.acos(clamp(dot(unit(sub(end,elbow)),mul(next[h][2],-1)),-1,1))*180/Math.PI)
   }
   for(const j of joints)values.push(...pose.subarray(j*7+3,j*7+7))
  }
  const info=options.map(o=>({kind:o.anchor.kind,hand:rig.names[o.h],item:o.obj.id,gaps:o.gaps,angles:o.angles,roll:o.roll,swivel:o.elbow}))
  console.log('Contact candidate',clip.name,'peak bend',maxBend.toFixed(1),'reach error (mm)',reach.toFixed(3))
  // Never trade a grip for an unreachable target or severe wrist bend.
  if(reach>.1||maxBend>65||options.some(o=>o.gaps.some(d=>d<0||d>10)))continue
  // Inverse rebind any prop parented to a solved hand. Its world path
  // remains the recorded one even when the wrist target has moved.
  for(const {h,obj,model} of options){
   if(!model.verts.some(v=>v.joint===h))continue
   assert.equal(obj.labels.length,1)
   const orig=frames[0],next=palette(poses[0])
   for(const [i,v] of model.verts.entries())if(v.joint===h){
    assert.equal(v.skin.length,1)
    const q=local(next,h,point(orig,h,v.p))
    const n=unrotate(next[h],rotate(orig[h],model.v.subarray(i*12+3,i*12+6)))
    model.v.set(mul(q,.001),12*i);model.v.set(n,12*i+3)
   }
   obj.v=gzipSync(model.v).toString('base64')
  }
  result[clip.hash]={joints,values,info,reach,maxMove,maxBend}
 }
 assert.equal(offset,raw.length)
 return result
}
module.exports={bake,cylinders,shaft,sides}
