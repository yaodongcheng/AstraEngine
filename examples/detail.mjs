import {clusterInstances,reduceProfile,detailLevel} from '@astra/engine/detail'
const ring=[[0,0],[.02,.03],[.03,.05],[.08,.06],[.1,.05]]
const levels=[.04,.01,0].map(e=>reduceProfile(ring,e))
const items=Array.from({length:32},(_,i)=>({id:String(i),center:[i*.4,0,0],radius:.12}))
for(const c of clusterInstances(items,8)){
  const depth=c.center[0]+1-c.radius
  console.log(c.items.map(i=>i.id),levels[detailLevel(levels.map(l=>l.error),depth,600,1.5)])
}
