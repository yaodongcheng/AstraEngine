// Offline fitting yields a closed face. Replace only the triangles spanning each
// eye with a convex patch clipped by the two moving rims. Keep the head palette.
export function fitEyes(stream,triangles,start){
 const rims=[
  [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
  [[263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362]]
 ]
 const mask=new Uint8Array(468)
 for(const [side,rim] of rims.entries())for(const row of rim)for(const i of row)mask[i]=side+1
 const vertices=[],extra=[]
 const base=stream.length/18
 const mix=(x,y,t)=>x+(y-x)*t
 const V=i=>stream.subarray((start+i)*18,(start+i+1)*18)
 for(const [side,[upper,lower]] of rims.entries()){
  const sign=side===0?1:-1
  const first=base+vertices.length/18
  // Seven horizontal contours. The original boundary controls stay on their
  // exact vertices. The additional depth vanishes at the seam and on closure.
  for(let j=0;j<=6;j++)for(let i=0;i<9;i++){
   const a=upper[i],b=lower[i],u=V(a),l=V(b),t=j/6
   if(u[8]!==16||l[8]!==16||u[11]!==1||l[11]!==1)throw Error('Eye bind')
   const row=Array.from(u,(v,k)=>mix(v,l[k],t))
   const x=-1000*row[0]+(side? -32.6:33.0),z=1000*(row[2]-1.5805)
   const depth=.00112*4*t*(1-t)*Math.sin(Math.PI*i/8)
   row[1]+=depth;row[16]-=depth
   row[3]=sign*.18-x/18;row[4]=1;row[5]=z/16
   row[6]=a;row[7]=b;row[8]=17
   row[12]=t;row[13]=x;row[14]=z
   vertices.push(...row)
   const n=first+j*9+i
   if(i&&j){
    if(i>1)extra.push(n-10,n-1,n-9)
    if(i<8)extra.push(n-1,n,n-9)
   }
  }
  // Sparse, tapered upper eyelashes anchored between adjacent lid vertices.
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){
   const a=upper[i],b=upper[i+1],u=V(a),v=V(b)
   const t=(j+.55)/5,k=i*5+j
   const len=(.0019+.0013*Math.sin((i+t)*.45))*(.92+.14*Math.cos(k*11))
   const n=base+vertices.length/18
   for(let h=0;h<3;h++){
    const row=Array.from(u,(x,m)=>mix(x,v[m],t))
    row[6]=a;row[7]=b;row[8]=18;row[12]=t
    row[0]+=h===2?sign*len*(.59-.045*i):(h-.5)*.00019
    row[1]+=h===2?len:.00012
    row[2]+=h===2?len*(.13+.17*Math.cos(k*7)):.00008
    if(h===2){row[17]-=len*.83;row[16]-=len*.42}
    vertices.push(...row)
   }
   extra.push(n,n+1,n+2)
  }
 }
 const data=new Float32Array(stream.length+vertices.length)
 data.set(stream);data.set(vertices,stream.length)
 const idx=new Uint32Array(triangles.length+extra.length)
 let w=0,cut=0
 for(let j=0;j<triangles.length;j+=3){
  const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
  const m=mask[a-start]
  if(m&&mask[b-start]===m&&mask[c-start]===m){cut++;continue}
  idx[w++]=a;idx[w++]=b;idx[w++]=c
 }
 if(cut!==28)throw Error('Eye topology')
 idx.set(extra,w)
 return {vertices:data,indices:idx.slice(0,w+extra.length),cut,added:extra.length/3}
}
