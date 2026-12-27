import test from 'node:test'
import assert from 'node:assert/strict'
import {clusterInstances,reduceProfile,detailLevel,createDetailPages} from '@astra/engine/detail'
import {createResourcePool} from '@astra/engine/resources'

test('subdivision preserves each instance once with enclosing sphere and stable membership',()=>{
  const items=Array.from({length:43},(_,i)=>({id:'p'+i,center:[i%3,i,0],radius:.25}))
  const a=clusterInstances(items,6)
  assert.deepEqual(a,clusterInstances(items.toReversed(),6))
  assert.deepEqual(a.flatMap(c=>c.items).sort((a,b)=>a.center[1]-b.center[1]),items)
  for(const c of a){
    assert.ok(c.items.length<=6)
    for(const p of c.items)assert.ok(Math.hypot(...p.center.map((v,i)=>v-c.center[i]))+p.radius<=c.radius)
  }
  assert.throws(()=>clusterInstances([items[0],items[0]],2),/instance/)
  assert.throws(()=>clusterInstances([],0),/capacity/)
  assert.deepEqual(clusterInstances([],8),[])
})
test('profiles preserve attachment seams, including at zero length and exact precision',()=>{
  const p=[[0,0],[.3,.01],[1,0],[2,0]]
  assert.deepEqual(reduceProfile(p,0),{indices:[0,1,2,3],error:0})
  assert.deepEqual(reduceProfile(p,.02),{indices:[0,3],error:.01})
  assert.deepEqual(reduceProfile([[0,0],[1,0],[0,0]],.01).indices,[0,1,2])
  assert.throws(()=>reduceProfile([[0,0],[1,NaN]],1))
  assert.throws(()=>reduceProfile(p,-1))
})
test('projected error favours close detail, higher resolution and stable transitions',()=>{
  const e=[.04,.01,0]
  assert.equal(detailLevel(e,0,500,1),2)
  assert.equal(detailLevel(e,10,500,1),1)
  assert.equal(detailLevel(e,10,1100,1),2)
  assert.equal(detailLevel(e,21,500,1,1),1)
  assert.equal(detailLevel(e,26,500,1,1),0)
  for(const bad of [[1,2,0],[1],[-1,0]])assert.throws(()=>detailLevel(bad,2,500,1))
})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
test('visible and prefetched pages share a lease, stale requests cannot replace new geometry',async()=>{
  let id=0
  const freed=[],errors=[],jobs=[]
  const p=createResourcePool({load:()=>new Promise((resolve,reject)=>jobs.push({resolve,reject})),
    dispose:v=>freed.push(v.id),bytes:()=>4})
  const pages=createDetailPages({acquire:p.acquire,onError:(_,k)=>errors.push(k)})
  pages.update(['a','a']);await tick()
  assert.equal(jobs.length,1)
  pages.update([]);pages.update(['a']);await tick()
  jobs[1].resolve({id:++id});jobs[0].resolve({id:++id});await tick()
  assert.equal(pages.get('a').id,1)
  assert.deepEqual(freed,[2])
  pages.update(['b']);await tick()
  assert.deepEqual(freed,[2,1])
  jobs[2].reject(Error('missing'));await tick()
  assert.deepEqual(errors,['b'])
  pages.update(['b']);await tick()
  jobs[3].resolve({id:++id});await tick()
  pages.close();pages.close();p.close()
  assert.deepEqual(freed,[2,1,3])
  assert.equal(p.stats().bytes,0)
  assert.throws(()=>pages.update([]),/closed/)
})
