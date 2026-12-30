// Lossless component planes for the interleaved vertex stream and delta-coded indices.
export function columns(input,stride,reverse=false){
 const src=new Uint8Array(input.buffer,input.byteOffset,input.byteLength)
 const n=src.length/(stride*4)
 if(!Number.isInteger(n))throw Error('Invalid mesh length')
 const dst=new Uint8Array(src.length)
 const input32=new Uint32Array(src.buffer,src.byteOffset,n*stride)
 const output32=new Uint32Array(dst.buffer)
 let ptr=0
 for(let j=0;j<stride;j++){
  let prev=0
  for(let i=j;i<n*stride;i+=stride){
   if(reverse){
    const v=src[ptr]|(src[ptr+n]<<8)|(src[ptr+2*n]<<16)|(src[ptr+3*n]<<24)
    output32[i]=stride===1?(prev+v):v
    prev=output32[i]
   }else{
    const v=stride===1?input32[i]-prev:input32[i]
    prev=input32[i]
    dst[ptr]=v;dst[ptr+n]=v>>>8;dst[ptr+2*n]=v>>>16;dst[ptr+3*n]=v>>>24
   }
   ptr++
  }
  ptr+=3*n
 }
 return dst
}
