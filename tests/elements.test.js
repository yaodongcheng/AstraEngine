import test from 'node:test'
import assert from 'node:assert/strict'
import {createStatuses,createReactions,createSurface} from '@astra/engine/elements'
import {createAbilities} from '@astra/engine/abilities'
import {createFX} from '@astra/engine/fx'

test('contact refresh preserves tick phase including the final tick, independent of display',()=>{
  for(const hz of [30,60,120]){
    const ticks=[]
    const s=createStatuses({a:{duration:1,period:.25}}, {emit:e=>{if(e.type==='tick') ticks.push(e.next)}})
    for(let i=0;i<2*hz;i++){
      if(i<=hz/2) s.apply('a')
      s.step(1/hz)
      if(i===hz) s.restore(JSON.parse(JSON.stringify(s.save())))
    }
    assert.deepEqual(ticks,[.25,.5,.75,1,1.25,1.5])
    assert.equal(s.size,0)
  }
})
test('stacking, resistance, immunity, exclusions and overlapping permissions',()=>{
  const s=createStatuses({a:{duration:1,blocks:['move'],limit:2,multipliers:{speed:.5}},
    b:{duration:2,blocks:['move','cast'],strongest:true},c:{duration:1,excludes:['b']}},
    {resistance:(_,source)=>source==='shield'?1:.5})
  assert.equal(s.apply('a',{source:'shield'}),false)
  for(let i=0;i<4;i++) s.apply('a')
  assert.equal(s.multiplier('speed'),.25)
  s.apply('b',{intensity:4})
  assert.equal(s.apply('b'),false)
  assert.equal(s.get('b').intensity,2)
  s.remove('a','dispel')
  assert.ok(!s.allows('move'))
  s.apply('c')
  assert.ok(s.allows('cast'))
  s.clear()
  assert.equal(s.size,0)
})
test('independent bridge layer, no row wrapping, dirty and timed cells',()=>{
  const g=createSurface(3,2,2),i=g.index(2,0,1),adj=[]
  g.set(i,2,{duration:.1,source:9})
  g.neighbors(i,j=>adj.push(j))
  assert.deepEqual(adj,[7,11])
  assert.equal(g.kind[g.index(2,0)],0)
  assert.throws(()=>g.set(g.index(-1,0),1))
  g.step(.1,(...args)=>assert.deepEqual(args,[8,2,9]))
  assert.ok(!g.active.size && !g.sources.size && g.dirty.has(i))
})
test('whitelist, stable priority, deduplication, finite feedback and inherited chain',()=>{
  const trace=[]
  const q=createReactions([{type:'bounce',run:()=>assert.fail()},
    {type:'bounce',priority:3,run:(e,push)=>{trace.push([e.source,e.depth,e.chain]);push({type:e.type})}}],
    {budget:2,maxDepth:2})
  q.push({type:'bounce',key:1,source:'A'})
  assert.equal(q.push({type:'bounce',key:1}),false)
  q.push({type:'unknown'})
  assert.equal(q.push({type:'overflow'}),false)
  for(let i=0;i<50;i++) q.step()
  assert.deepEqual(trace,[['A',0,1],['A',1,1],['A',2,1]])
  assert.equal(q.dropped,2)
})
test('pulse count, cancellation, loss, modifiers, swept hit and end once',()=>{
  for(const hz of [30,60,120]){
    const events=[],a=createAbilities({emit:e=>events.push(e),resolve:()=>null,
      sweep:(p,to,s)=>s.speed && to[0]>=1?{position:[1,0,0],target:4}:null})
    const i={origin:[0,0,0],position:[4,0,0]}
    const [first,second]=a.cast(1,{delay:.1,duration:1,period:.1},[i,i])
    a.cancel(first)
    a.cast(1,{},[{...i,target:3}])
    const base={speed:1}
    a.cast(1,base,[i],[d=>({...d,speed:60})])
    for(let n=0;n<hz*2;n++) a.step(1/hz)
    assert.equal(base.speed,1)
    assert.equal(events.filter(e=>e.type==='hit'&&e.id===second).length,10)
    assert.equal(events.filter(e=>e.type==='hit'&&e.target===4).length,1)
    assert.deepEqual(events.filter(e=>e.type==='end').map(e=>e.reason),['cancel','lost','complete','complete'])
    assert.equal(a.size,0)
  }
})
test('pooled timelines follow sockets, preserve detached particles and cancel late tracks',()=>{
  const fx=createFX({capacity:4})
  const h=fx.play([{emitter:{burst:1}},{local:true,emitter:{burst:1}},
    {at:.1,duration:.1,emitter:{rate:10}},{at:.5,emitter:{burst:3}}])
  h.move([2,0,0])
  fx.update(.2)
  assert.deepEqual([0,8,16].map(i=>fx.instances()[i]),[0,2,2])
  assert.equal(fx.emitters,0)
  h.stop()
  for(let i=0;i<5;i++) fx.update(.25)
  assert.ok(!h.alive && !fx.dropped)
  const sample=()=>{
    const x=fx.spawn({burst:1,spread:1},undefined,{seed:13})
    fx.update(.1)
    const v=fx.instances().slice()
    x.destroy()
    return v
  }
  assert.deepEqual(sample(),sample())
  fx.dispose()
})
