const code=require('./codec.cjs'),order=require('./order.cjs')
// Exact inverse, shared by the offline worker and the build-time verifier.
function restore(raw,options,map){
 let [h,l,d,f,j,r,m,k,leaf]=options
 if(map)return code(raw,l)
 let b=code(raw.subarray(0,j),h+d+f+r+m+k+20),o=h+20+d
 let source=b.subarray(0,h),t=new TextDecoder(),meta=JSON.parse(t.decode(b.subarray(b.length-k)))
 let original=order(b.subarray(o,o+f),meta,true)
 let three=[b.subarray(h,o),original,b.subarray(o+f)]
 let a=new Uint8Array(three.reduce((n,v)=>n+v.length,0)),i=0
 for(let x of three){a.set(x,i);i+=x.length}
 let text=t.decode(source),assets=[a,raw.subarray(j,j+leaf),raw.subarray(j+leaf)]
 for(let g=0;g<3;g++){
  let s='',v=assets[g]
  for(let n=0;n<v.length;n+=8192)s+=String.fromCharCode(...v.subarray(n,n+8192))
  text=text.replace('@@K'+(g+1)+'@@',btoa(s))
 }
 return new TextEncoder().encode(text)
}
function check(bytes){
 let h=1
 for(const b of bytes)h=Math.imul(16777619,h^b)
 return h
}
module.exports={restore,check}
