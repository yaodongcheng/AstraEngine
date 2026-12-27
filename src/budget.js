function integer(n,min=0) {
  if(!Number.isSafeInteger(n) || n<min) throw RangeError('Invalid byte count or dimension')
  return n
}

// Sum actual mip dimensions, including the last partial block on each axis.
export function textureBytes(width,height,bytesPerBlock,{blockWidth=1,blockHeight=1,mipmaps=true}={}) {
  for(const n of [width,height,bytesPerBlock,blockWidth,blockHeight]) integer(n,1)
  let total=0
  for(;;){
    total=integer(total+Math.ceil(width/blockWidth)*Math.ceil(height/blockHeight)*bytesPerBlock)
    if(!mipmaps || (width===1 && height===1)) return total
    width=Math.max(1,Math.floor(width/2))
    height=Math.max(1,Math.floor(height/2))
  }
}

// Stages are ordered. The first reference pays for a shared blob, not each consumer.
export function transferBudget(stages) {
  const seen=new Map(), increments=[]
  let total=0
  for(const entries of stages){
    let added=0
    for(const {key,bytes,count=1} of entries){
      if(typeof key!=='string'||!key.trim()) throw TypeError('Missing resource key')
      const size=integer(integer(bytes)*integer(count))
      const prior=seen.get(key)
      if(prior){
        if(prior.bytes!==bytes || prior.count!==count) throw RangeError('Conflicting resource sizes')
        continue
      }
      seen.set(key,{bytes,count})
      added=integer(added+size)
    }
    total=integer(total+added)
    increments.push(added)
  }
  return {total,increments}
}
