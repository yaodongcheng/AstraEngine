export function angleDelta(from,to){
  return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}
export function turnTowards(from,to,maxRadians){
  if(!Number.isFinite(maxRadians)||maxRadians<0)throw RangeError('turn')
  return from+Math.max(-maxRadians,Math.min(maxRadians,angleDelta(from,to)))
}
// Translate local right/forward axes into a caller-selected planar basis.
export function rotatePlanar(out,x,y,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  out[0]=x*c-y*s
  out[1]=y*c+x*s
  return out
}
export function followVelocity(out,x,y,targetX,targetY,weight){
  if(!Number.isFinite(weight)||weight<0||weight>1)throw RangeError('weight')
  out[0]=x*(1-weight)+targetX*weight
  out[1]=y*(1-weight)+targetY*weight
  return out
}
// A display sample never blends across a discontinuity.
export function presentationAlpha(alpha,previousVersion,version,travel,limit){
  if(!Number.isFinite(alpha)||!Number.isFinite(travel)||travel<0||!(limit>=0))throw RangeError('presentation')
  return version===previousVersion+1&&travel<=limit?Math.max(0,Math.min(1,alpha)):null
}
// Count existing commitments at the start of a step, then admit in host priority order.
export function createSlots(limit){
  if(!Number.isSafeInteger(limit)||limit<1)throw RangeError('limit')
  const owners=new Set()
  return {
    get used(){return owners.size},
    get available(){return owners.size<limit},
    reserve(id){
      if(owners.has(id))return true
      if(owners.size>=limit)return false
      owners.add(id)
      return true
    },
    release(id){return owners.delete(id)},
    clear(){owners.clear()}
  }
}

// The host supplies the random sample and stable candidate order.
export function weightedChoice(items,sample,weight=item=>item.weight){
  if(!Number.isFinite(sample)||sample<0||sample>=1)throw RangeError('sample')
  let sum=0
  for(const item of items){
    const w=weight(item)
    if(!Number.isFinite(w)||w<0)throw RangeError('weight')
    sum+=w
  }
  if(!sum)return null
  let value=sample*sum,last=null
  for(const item of items){
    const w=weight(item)
    if(w>0)last=item
    if((value-=w)<0)return item
  }
  return last
}
