// Generate compact element lists after finger and arm LOD edits. A garment
// can remove a triangle only if the shader already rejects all its corners.
// The original shader remains the authority for every mask not in the cache.
export function panelBit(r){
 return r>=8&&r<=11?1:r>=12&&r<=14?2:
  r===3||r===4?4:r===15||r===17||r===29||r===31?8:
  r===21||r===22||r===35||r===36?16:
  r===19||r===20||r===33||r===34?32:
  r===1||r===2?64:r===16||r===18||r===30||r===32?128:r===5||r===6?256:0
}
export function garmentLists(indices,regions,audit=false){
 if(!(indices instanceof Uint32Array)||indices.length%3||!(regions instanceof Uint8Array))throw Error('Cloth index layout')
 if(regions.length>=65535)return null
 const flags=Uint16Array.from(regions,panelBit)
 for(const id of indices)if(id>=flags.length)throw Error('Cloth vertex beyond body')
 const ranges=[],arrays=[]
 let total=0
 // Shared subsets only. Preserve the unmapped sleeve, glove and collar.
 for(const mask of [0,1,51,264,267,319,447]){
  const part=new Uint16Array(indices.length)
  let left=0
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   if((mask&flags[a])&&(mask&flags[b])&&(mask&flags[c]))continue
   part[left++]=a;part[left++]=b;part[left++]=c
  }
  if(mask&&ranges.some(r=>(mask&r.mask)===r.mask&&r.count===left))continue
  const range={mask,start:total*2,count:left,hidden:indices.length-left}
  ranges.push(range);arrays.push(part.subarray(0,left));total+=left
  if(audit&&range.hidden){
   const omitted=new Uint16Array(range.hidden)
   let j=0
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(!(mask&flags[a])||!(mask&flags[b])||!(mask&flags[c]))continue
    omitted[j++]=a;omitted[j++]=b;omitted[j++]=c
   }
   range.probe=total*2
   arrays.push(omitted);total+=omitted.length
  }
 }
 const elements=new Uint16Array(total)
 let offset=0
 for(const a of arrays){elements.set(a,offset);offset+=a.length}
 const lookup=new Uint8Array(512)
 for(let m=0;m<512;m++){
  let best=0
  for(let j=1;j<ranges.length;j++){
   const r=ranges[j]
   if((m&r.mask)===r.mask&&r.count<ranges[best].count)best=j
  }
  lookup[m]=best
 }
 return {elements,ranges,lookup}
}

// Store a single copy of the triangles. Common wardrobe masks remove a
// prefix, a suffix or both. Keep mixed-bit triangles in the always-drawn
// centre and let the original vertex shader decide each corner as before.
export function garmentSpans(indices,regions,audit=false){
 if(!(indices instanceof Uint32Array)||indices.length%3||!(regions instanceof Uint8Array))throw Error('Cloth index layout')
 if(regions.length>=65535)return null
 const flags=Uint16Array.from(regions,panelBit)
 const slots=new Uint8Array(257)
 slots.fill(4)
 slots[1]=0;slots[2]=1;slots[16]=slots[32]=2;slots[128]=3
 slots[8]=slots[256]=5
 const bins=new Uint8Array(indices.length/3),width=new Uint32Array(6)
 for(let i=0;i<indices.length;i+=3){
  const a=flags[indices[i]],b=flags[indices[i+1]],c=flags[indices[i+2]]
  if(a===undefined||b===undefined||c===undefined)throw Error('Cloth vertex beyond body')
  const s=slots[a]
  const bin=slots[b]===s&&slots[c]===s?s:4
  bins[i/3]=bin;width[bin]+=3
 }
 const boundary=[0]
 for(const n of width)boundary.push(boundary.at(-1)+n)
 const ranges=[],lookup=new Uint8Array(512)
 let total=indices.length
 for(const [mask,l,r] of [[0,0,6],[1,1,6],[51,3,6],[264,0,5],[267,2,5],[319,3,5],[447,4,5]]){
  const start=boundary[l]*2,count=boundary[r]-boundary[l],hidden=indices.length-count
  if(mask&&!hidden)continue
  const range={mask,start,count,hidden}
  if(audit&&hidden){range.probe=total*2;total+=hidden}
  ranges.push(range)
 }
 const elements=new Uint16Array(total),at=boundary.slice()
 for(let i=0;i<indices.length;i+=3){
  const b=bins[i/3],j=at[b]
  elements[j]=indices[i];elements[j+1]=indices[i+1];elements[j+2]=indices[i+2];at[b]+=3
 }
 if(audit)for(const r of ranges)if(r.hidden){
  const j=r.start/2,p=r.probe/2
  elements.set(elements.subarray(0,j),p)
  elements.set(elements.subarray(j+r.count,indices.length),p+j)
 }
 for(let mask=0;mask<512;mask++){
  let best=0
  for(let j=1;j<ranges.length;j++){
   const r=ranges[j]
   if((mask&r.mask)===r.mask&&r.count<ranges[best].count)best=j
  }
  lookup[mask]=best
 }
 return {elements,ranges,lookup}
}
