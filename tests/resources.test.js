import test from 'node:test'
import assert from 'node:assert/strict'
import {createResourcePool} from '@astra/engine/resources'

test('concurrent requests share a load, last release cancels without poisoning retry',async()=>{
  const jobs=[],freed=[]
  const pool=createResourcePool({load:(key,signal)=>new Promise(resolve=>jobs.push({resolve,signal})),
    dispose:v=>freed.push(v[0])})
  const a=pool.acquire('p'),b=pool.acquire('p')
  assert.equal(a.promise,b.promise)
  await Promise.resolve()
  assert.equal(jobs.length,1)
  a.release();a.release()
  assert.equal(jobs[0].signal.aborted,false)
  b.release()
  assert.equal(jobs[0].signal.aborted,true)
  const c=pool.acquire('p')
  jobs[0].resolve(Uint8Array.of(1))
  await assert.rejects(a.promise,{name:'AbortError'})
  jobs[1].resolve(Uint8Array.of(2))
  assert.equal((await c.promise)[0],2)
  c.release()
  assert.deepEqual(freed,[1,2])
  assert.equal(pool.stats().bytes,0)
})
test('failure retries, pinned resources can exceed the soft budget, idle evict in release order',async()=>{
  let calls=0
  const dropped=[]
  const pool=createResourcePool({budget:4,load:key=>{
    if(++calls===1)throw Error('offline')
    return new Uint8Array(2)
  },dispose:(_,k)=>dropped.push(k)})
  const bad=pool.acquire('a')
  await assert.rejects(bad.promise,/offline/)
  const a=pool.acquire('a'),b=pool.acquire('b')
  bad.release()
  await Promise.all([a.promise,b.promise])
  a.release();b.release()
  const reused=pool.acquire('a')
  assert.equal(a.promise,reused.promise)
  const c=pool.acquire('c'),d=pool.acquire('d')
  await Promise.all([c.promise,d.promise])
  assert.deepEqual(dropped,['b'])
  assert.equal(pool.stats().bytes,6)
  reused.release();c.release();pool.close()
  assert.deepEqual(dropped,['b','a','c'])
  assert.throws(()=>pool.acquire('x'),/closed/)
  d.release();pool.close()
  assert.deepEqual(pool.stats(),{entries:0,idle:0,bytes:0})
  assert.deepEqual(dropped,['b','a','c','d'])
})
test('20 alternating active sets release all data, invalid sizes never enter accounting',async()=>{
  const pool=createResourcePool({load:key=>key?new Uint8Array(8):{},budget:16})
  await assert.rejects(pool.acquire(0).promise,RangeError)
  for(let i=0;i<20;i++){
    const group=[pool.acquire('common'),pool.acquire(i%2?'near':'far')]
    await Promise.all(group.map(h=>h.promise))
    group.forEach(h=>h.release())
    assert.deepEqual(pool.stats(),{entries:2,idle:2,bytes:16})
  }
  pool.close()
  assert.equal(pool.stats().bytes,0)
})
