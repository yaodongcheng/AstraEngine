// Geometry-only LOD. Coordinates are in the caller's world frame.
const triple=p=>p?.length===3&&p.every(Number.isFinite)
const valid=n=>Number.isFinite(n)&&n>=0
function requireValue(ok,msg){if(!ok)throw new RangeError(msg)}

// Preserve both ends of a section. Bound the deviation of each discarded
// chord by measuring all source vertices against its replacement segment.
export function reduceProfile(profile,tolerance){
  requireValue(Array.isArray(profile)&&profile.length>=2&&profile.every(p=>
    p?.length===2&&p.every(Number.isFinite))&&valid(tolerance),'Profile')
  if(!tolerance)return {indices:profile.map((_,i)=>i),error:0}
  const end=profile.length-1,stack=[[0,end]],indices=[0]
  let error=0
  while(stack.length){
    const [i,j]=stack.pop(),[x,y]=profile[i]
    const dx=profile[j][0]-x,dy=profile[j][1]-y,den=dx*dx+dy*dy
    let far=i,max=0
    for(let k=i+1;k<j;k++){
      const a=profile[k][0]-x,b=profile[k][1]-y
      const t=den?Math.max(0,Math.min(1,(a*dx+b*dy)/den)):0
      const d=Math.hypot(a-dx*t,b-dy*t)
      if(d>max){max=d;far=k}
    }
    if(max>tolerance)stack.push([far,j],[i,far])
    else {indices.push(j);error=Math.max(error,max)}
  }
  return {indices,error}
}

// Deterministic spatial subdivision, independent of instance input order.
export function clusterInstances(items,limit){
  requireValue(Number.isSafeInteger(limit)&&limit>=1,'Cluster capacity')
  const ids=new Set(),out=[]
  for(const item of items){
    requireValue(typeof item.id==='string'&&item.id&&!ids.has(item.id)&&triple(item.center)&&valid(item.radius),'Invalid instance')
    ids.add(item.id)
  }
  function divide(group){
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n)
    for(const p of group)for(let i=0;i<3;i++){
      lo[i]=Math.min(lo[i],p.center[i]-p.radius)
      hi[i]=Math.max(hi[i],p.center[i]+p.radius)
    }
    if(group.length>limit){
      const span=hi.map((n,i)=>n-lo[i]),axis=span.indexOf(Math.max(...span))
      group.sort((a,b)=>a.center[axis]-b.center[axis]||(a.id<b.id?-1:1))
      const mid=group.length>>1
      divide(group.slice(0,mid));divide(group.slice(mid))
    }else{
      group.sort((a,b)=>a.id<b.id?-1:1)
      const center=lo.map((v,i)=>(v+hi[i])/2)
      const radius=group.reduce((r,p)=>Math.max(r,p.radius+Math.hypot(...p.center.map((v,i)=>v-center[i]))),0)
      out.push({center,radius,items:group})
    }
  }
  if(items.length)divide(items.slice())
  return out
}

// Errors are measured in metres from coarsest to finest. Select by the
// closest possible view depth. Downgrade only after crossing a hysteresis band.
export function detailLevel(errors,depth,scale,pixels,previous=0,slack=.18){
  requireValue(errors?.length&&errors.at(-1)===0&&errors.every((d,i)=>valid(d)&&(!i||d<=errors[i-1])),'Level errors')
  requireValue(Number.isFinite(depth)&&valid(scale)&&scale>0&&valid(pixels)&&pixels>0&&
    valid(slack)&&slack<1&&Number.isInteger(previous)&&previous>=0&&previous<errors.length,'Projection')
  if(depth<=0)return errors.length-1
  for(let i=0;i<errors.length;i++){
    if(errors[i]*scale<=pixels*depth*(i<previous?1-slack:1))return i
  }
  return errors.length-1
}

// One lease per unique detail page, shared by every interested cluster.
// Level zero lives outside this working set and is never absent.
export function createDetailPages({acquire,onError}){
  requireValue(typeof acquire==='function'&&typeof onError==='function','Page callbacks')
  const active=new Map()
  let closed=false
  function update(keys){
    if(closed)throw Error('Page set closed')
    const wanted=new Set(keys)
    for(const key of wanted)if(!active.has(key)){
      const lease=acquire(key)
      const entry={lease}
      active.set(key,entry)
      lease.promise.then(value=>{
        if(active.get(key)===entry)entry.value=value
      },error=>{
        if(active.get(key)!==entry)return
        active.delete(key)
        lease.release()
        onError(error,key)
      })
    }
    for(const [key,entry] of active)if(!wanted.has(key)){
      active.delete(key)
      entry.lease.release()
    }
  }
  return {update,get:key=>active.get(key)?.value,close(){
    if(!closed){update([]);closed=true}
  }}
}
