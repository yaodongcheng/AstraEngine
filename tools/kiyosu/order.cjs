// The recipe stores 3 planar zigzag-varint index deltas per triangle.
// Encode a per-corner reuse distance, using zero for the next new vertex.
// Restore exact planar order before the original renderer sees the bytes.
function order(data,meta,reverse,cut=8){
 let at=0,out=[]
 function get(){
  let n=0,r=0,t
  do{t=data[at++];r|=(t&127)<<n;n+=7}while(t>=128)
  return r
 }
 function put(n){while(n>127){out.push(n&127|128);n>>>=7}out.push(n)}
 for(let key of meta.keys){
  let [v,f]=meta.items[key],t=new Int32Array(f*3),seen=new Int32Array(v),n=0
  if(!reverse)for(let j=0;j<3;j++)for(let i=j;i<t.length;i+=3)t[i]=get()>>1
  for(let i=0;i<t.length;i++){
   let a
   if(reverse){
    let z=get()
    a=z?z<cut?t[i-z]:n+cut-z:n
   }else{
    a=n-t[i]
    let r=i-seen[a]
    put(a===n?0:r<cut?r:cut+n-a)
   }
   seen[a]=i;t[i]=a
   if(a===n)n++
  }
  if(reverse)for(let j=0;j<3;j++){
   n=0
   for(let i=0;i<t.length;i++){
    if(i%3===j)put((n-t[i])*2)
    if(t[i]===n)n++
   }
  }
 }
 if(at!==data.length)throw Error('Index stream size')
 return Uint8Array.from(out)
}
module.exports=order
