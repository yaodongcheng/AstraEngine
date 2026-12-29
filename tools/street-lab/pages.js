// Static indexed meshes with interleaved attributes. Rebase each range without
// touching the source, winding, vertex order, or any attribute bits.
export function indexedSpans(data, groups) {
  const [nv,ni]=new Uint32Array(data,0,2)
  if(data.byteLength!==8+36*nv+ni*4)throw RangeError('mesh length')
  const indices=new Uint32Array(data,8+36*nv,ni), pages=new Map()
  for(const [key,[first,count]] of Object.entries(groups)){
    if(!Number.isSafeInteger(first)||first<0||!Number.isSafeInteger(count)||
       count<=0||count%3||first+count>ni)throw RangeError('span')
    const src=indices.subarray(first,first+count)
    let min=nv,max=-1
    for(const i of src){if(i<min)min=i;if(i>max)max=i}
    if(max>=nv)throw RangeError('vertex')
    const vertices=new Float32Array(data,8+36*min,(max-min+1)*9)
    const Type=max-min<65536?Uint16Array:Uint32Array
    pages.set(key, {vertices, min, first, count, indices(){
      const dest=new Type(count)
      for(let i=0;i<count;i++)dest[i]=src[i]-min
      return dest
    }})
  }
  return pages
}

// One reference per prototype in the visible and prefetch sets combined.
// A temporary pass (e.g. a shadow atlas) never invalidates that working set.
export function createPassPages(pool) {
  let live=new Map()
  async function pin(keys,prior) {
    const next=new Map(), fresh=[]
    try{
      for(const key of new Set(keys)){
        const old=prior.get(key)
        if(old){next.set(key,old);continue}
        const lease=pool.acquire(key)
        const entry={lease}
        next.set(key,entry)
        fresh.push(lease.promise.then(value=>{entry.value=value}))
      }
      if(fresh.length)await Promise.all(fresh)
      return next
    }catch(e){
      for(const [key,p] of next)if(!prior.has(key))p.lease.release()
      throw e
    }
  }
  return {
    async update(keys) {
      const next=await pin(keys,live)
      for(const [key,p] of live)if(!next.has(key))p.lease.release()
      live=next
    },
    get(key){return live.get(key)?.value},
    async temporary(keys,draw){
      const temp=await pin(keys,live)
      try{return draw(k=>temp.get(k).value)}
      finally{for(const [k,p] of temp)if(!live.has(k))p.lease.release()}
    },
    close(){for(const p of live.values())p.lease.release();live.clear();pool.close()}
  }
}
