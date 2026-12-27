// Vertex-only repack for independent static indexed primitives. Never weld across seams.
export function compactIndexedTriangles(indices,attributes){
 if(!(indices instanceof Uint32Array||indices instanceof Uint16Array||indices instanceof Uint8Array)||indices.length%3)throw RangeError('triangle indices')
 const list=Object.entries(attributes)
 if(!list.length)throw RangeError('no attributes')
 const size=list[0][1]?.array?.length/list[0][1]?.itemSize
 if(!Number.isSafeInteger(size))throw RangeError('vertex count')
 for(const [,a] of list){
  if(!Number.isSafeInteger(a?.itemSize)||a.itemSize<1||a.isInterleavedBufferAttribute||!ArrayBuffer.isView(a.array)||!a.array.BYTES_PER_ELEMENT||a.array.length!==a.itemSize*size)throw RangeError('attribute layout')
 }
 for(const i of indices)if(i>=size)throw RangeError('invalid index')
 const ids=new Uint32Array(size)
 for(const i of indices)ids[i]=1
 let count=0
 for(let i=0;i<size;i++)if(ids[i])ids[i]=++count
 if(count===size)return {indices,attributes,count,changed:false}
 const result=Object.create(null)
 for(const [key,a] of list){
   const dst=a.array instanceof Uint8Array?new Uint8Array(count*a.itemSize):new a.array.constructor(count*a.itemSize)
   const stride=a.array.BYTES_PER_ELEMENT*a.itemSize
   const bytes=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),out=new Uint8Array(dst.buffer)
   for(let i=0;i<size;i++)if(ids[i])out.set(bytes.subarray(i*stride,(i+1)*stride),(ids[i]-1)*stride)
   result[key]={array:dst,itemSize:a.itemSize}
 }
 const output=indices instanceof Uint8Array?new Uint8Array(indices.length):new indices.constructor(indices.length)
 for(let i=0;i<indices.length;i++)output[i]=ids[indices[i]]-1
 return {indices:output,attributes:result,count,changed:true}
}
