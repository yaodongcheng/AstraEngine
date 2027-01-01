// Fixed roster epoch. Stable keys survive reordering across rebuilds, dense
// indices and query views are local to this instance. No rendering dependency.
export function createMassBatch(keys,schema,{chunkSize=64}={}){
  const ids=Array.from(keys),size=ids.length,index=new Map()
  if(!Number.isSafeInteger(chunkSize)||chunkSize<1)throw RangeError('chunkSize')
  for(const [i,id] of ids.entries()){
    if(!(typeof id==='string'&&id.length||Number.isSafeInteger(id))||index.has(id))throw TypeError('entity key')
    index.set(id,i)
  }
  const columns=Object.create(null)
  for(const [field,Type] of Object.entries(schema)){
    if(![Float32Array,Float64Array,Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array].includes(Type))
      throw TypeError('invalid column '+field)
    columns[field]=new Type(size)
  }
  Object.freeze(columns)
  const flags=new Uint32Array(size)
  function query({all=0,none=0}={}){
    for(const mask of [all,none])if(!Number.isSafeInteger(mask)||mask<0||mask>0xffffffff)throw RangeError('mask')
    if(all&none)throw RangeError('overlapping masks')
    const rows=new Uint32Array(size)
    let running=false
    // Membership is frozen before the first chunk. Tag changes only affect
    // subsequent processors, independent of chunk size or visibility.
    return function process(tick,visit,{period=1,phase=0}={}){
      if(running)throw Error('recursive mass query')
      if(!Number.isSafeInteger(tick)||tick<0||!Number.isSafeInteger(period)||period<1||
         !Number.isSafeInteger(phase)||phase<0||phase>=period)throw RangeError('cadence')
      let count=0
      for(let i=0;i<size;i++){
        if(((flags[i]&all)>>>0)!==all||flags[i]&none||i%period!==(tick%period+phase)%period)continue
        rows[count++]=i
      }
      running=true
      try{
        for(let start=0;start<count;start+=chunkSize)
          visit(columns,rows,start,Math.min(count,start+chunkSize))
      }finally{running=false}
      return count
    }
  }
  return Object.freeze({keys:Object.freeze(ids),indexOf:id=>index.get(id)??-1,size,columns,flags,query})
}
