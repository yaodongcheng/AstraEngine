// The 36-byte R19 vertex layout contains all attributes read by both passes.
// Merge only bit-identical records. Preserve triangle order, provoking vertices,
// materials, UV seams, hard edges, signed zero and every bit of each float.
export function weldExact(v,e){
 if(!(v instanceof Uint32Array)||v.length%9)throw Error('Unknown city vertex layout')
 const n=v.length/9
 if(n<6)return {v,e}
 let slots=16
 while(slots<n*1.6)slots*=2
 const mask=slots-1,hashes=new Uint32Array(slots),ids=new Uint32Array(n)
 let used=0
 for(let i=0;i<n;i++){
  const k=i*9
  let h=0x153aa3a5
  for(let j=k;j<k+9;j++)h=Math.imul(h^v[j],16777619)
  h=(h^(h>>>16))&mask
  for(;;){
   const head=hashes[h]
   if(!head){hashes[h]=i+1;ids[i]=used++;break}
   let j=0
   const old=(head-1)*9
   while(j<9&&v[old+j]===v[k+j])j++
   if(j===9){ids[i]=ids[head-1];break}
   h=(h+1)&mask
  }
 }
 if(used===n)return {v,e}
 const copy=new Uint32Array(used*9),index=used<=65535?new Uint16Array(e.length):new Uint32Array(e.length)
 for(let i=0,j=0;i<n;i++)if(ids[i]===j){
  for(let a=0;a<9;a++)copy[j*9+a]=v[i*9+a]
  j++
 }
 for(let i=0;i<e.length;i++){
  if(e[i]>=n)throw Error('City index out of bounds')
  index[i]=ids[e[i]]
 }
 return {v:copy,e:index}
}
export function auditTriangles(v,e,packed){
 if(e.length!==packed.e.length)throw Error('City element count changed')
 for(let i=0;i<e.length;i++){
  const a=e[i]*9,b=packed.e[i]*9
  for(let j=0;j<9;j++)if(v[a+j]!==packed.v[b+j])throw Error('Vertex mismatch '+i+' attribute '+j)
 }
 return e.length/3
}
