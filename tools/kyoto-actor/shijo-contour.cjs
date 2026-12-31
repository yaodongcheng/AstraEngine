// One adaptive edge split on the fitted portrait. Keep authored vertices
// and protected lip and lid regions. Coincident UV seams share curvature.
module.exports=function contour({verts,indices,joints,weights,fields,fit,cavity,count}){
 const p=new Float32Array(verts),ids=new Uint16Array(indices)
 const bone=new Uint8Array(joints),mass=new Float32Array(weights)
 if(p.length!==12*count||mass.length!==4*count||bone.length!==mass.length)throw Error('Portrait layout')
 const add=(n,a)=>{const r=new a.constructor(n);r.set(a);return r}
 const cap=Math.min(65535,count+ids.length)
 const v=add(cap*12,p),j=add(cap*4,bone),w=add(cap*4,mass)
 const channels=[[fields,8,Uint8Array],[fit,4,Int8Array],[cavity,1,Uint8Array]]
   .map(([buffer,width,Type])=>{
    if(!buffer)return null
    if(buffer.byteLength!==count*width)throw Error('Portrait channel')
    return [add(cap*width,new Type(buffer)),width]
   })
 const shared=new Map(),normals=[]
 for(let i=0;i<count;i++){
  const o=12*i,key=p[o]+','+p[o+1]+','+p[o+2]
  if(!shared.has(key))shared.set(key,[0,0,0])
  const n=shared.get(key)
  normals.push(n)
  for(let k=0;k<3;k++)n[k]+=p[o+3+k]
 }
 for(const n of shared.values()){
  const length=Math.hypot(...n)||1
  for(let k=0;k<3;k++)n[k]/=length
 }
 const edge=new Map(),out=[]
 let size=count
 function midpoint(a,b){
  const key=Math.min(a,b)*65536+Math.max(a,b)
  if(edge.has(key))return edge.get(key)
  const A=12*a,B=12*b
  const x=Math.abs(p[A]+p[B])*.5,y=(p[A+1]+p[B+1])*.5,z=(p[A+2]+p[B+2])*.5
  const nose=x<.019&&y>.104&&z>1.496&&z<1.558
  const cheek=x>.026&&z<1.526&&z>1.424&&y>.024
  const chin=z<1.458&&z>1.423&&y>.048
  if(!(nose||cheek||chin))return -1
  const d=[p[B]-p[A],p[B+1]-p[A+1],p[B+2]-p[A+2]]
  const len=Math.hypot(...d)
  if(len<.002||len>.027)return -1
  const N=normals[a],M=normals[b]
  const dot=(l,r)=>l[0]*r[0]+l[1]*r[1]+l[2]*r[2]
  if(dot(N,M)<.68)return -1
  const u=dot(d,N),t=dot(d,M)
  const index=size++
  if(index>=cap)throw Error('Portrait vertex limit')
  edge.set(key,index)
  const base=index*12
  for(let k=0;k<12;k++)v[base+k]=(p[A+k]+p[B+k])*.5
  const normalSize=Math.hypot(v[base+3],v[base+4],v[base+5])||1
  for(let k=0;k<3;k++){
   v[base+k]+=Math.max(-.00043,Math.min(.00043,(M[k]*t-N[k]*u)*.116))
   v[base+3+k]/=normalSize
  }
  const palette=new Map()
  for(const i of [a,b])for(let k=i*4;k<i*4+4;k++)if(mass[k]>0)
   palette.set(bone[k],(palette.get(bone[k])||0)+mass[k])
  const sorted=[...palette].sort((x,y)=>y[1]-x[1]||x[0]-y[0]).slice(0,4)
  const sum=sorted.reduce((s,x)=>s+x[1],0)
  for(let k=0;k<sorted.length;k++){
   j[index*4+k]=sorted[k][0];w[index*4+k]=sorted[k][1]/sum
  }
  for(const channel of channels)if(channel){
   const [arr,width]=channel
   for(let k=0;k<width;k++)arr[index*width+k]=Math.round(.5*(arr[a*width+k]+arr[b*width+k]))
  }
  return index
 }
 for(let i=0;i<ids.length;i+=3){
  const a=ids[i],b=ids[i+1],c=ids[i+2]
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
  if(ab>=0&&bc>=0&&ca>=0)out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)
  else if(ab<0&&bc<0&&ca<0)out.push(a,b,c)
  else{
   const corners=[a,b,c],cuts=[ab,bc,ca]
   const k=cuts.findIndex((id,i)=>id>=0&&cuts[(i+2)%3]<0)
   const A=corners[k],B=corners[(k+1)%3],C=corners[(k+2)%3],m=cuts[k],n=cuts[(k+1)%3]
   out.push(A,m,C)
   if(n<0)out.push(m,B,C)
   else out.push(m,B,n,m,n,C)
  }
 }
 const result=channels.map(c=>c&&c[0].slice(0,c[1]*size).buffer)
 return {verts:v.slice(0,12*size).buffer,indices:Uint16Array.from(out).buffer,joints:j.slice(0,4*size).buffer,
  weights:w.slice(0,4*size).buffer,fields:result[0],fit:result[1],cavity:result[2],count:size}
}
