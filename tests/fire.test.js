import test from 'node:test'
import assert from 'node:assert/strict'
import {createFireWorld,createFireResponse,fireAppearance} from '@astra/engine/fire'
import {createSurface,createReactions} from '@astra/engine/elements'
import {createSpatialGrid} from '@astra/engine/navigation'
const api={createSurface,createReactions,createSpatialGrid}
const materials={wood:{duration:40},stone:{duration:0},tile:{duration:0},cloth:{duration:4,threshold:.25}}
const site=(x,material='wood')=>({x,y:0,width:4,depth:2,material})
const make=(sites,opts={})=>createFireWorld({sites,materials,range:5,...opts},api)
function run(w,n,r){
  for(let i=0;i<n;i++){w.step();r?.step()}
}
test('spread uses gap between footprints, wind, inert surfaces and live barriers',()=>{
  for(const sign of [1,-1]){
    const w=make([site(0),site(6),site(-6),site(1,'tile'),site(2,'stone'),site(20),site(0,'cloth')],
      {wind:[sign,0],transmit:(i,j)=>i===6||j===6?0:1})
    w.ignite(0,'test');run(w,65)
    assert.deepEqual([...w.burning],[0,sign>0?1:2])
    assert.equal(w.states[sign>0?1:2].from,0)
    assert.equal(w.field.sources.get(0),'test')
    w.setWind(-sign,0);run(w,65)
    assert.equal(w.burning.size,3)
    assert.equal(w.dropped,0)
  }
})
test('priority, cooling, steam, drying, remaining fuel and exhaustion',()=>{
  const w=make([site(0,'cloth')],{drying:2})
  w.ignite(0);w.water(0);w.step()
  const s=w.states[0]
  assert.equal(s.steam,0);assert.equal(w.field.kind[0],3)
  run(w,21);w.ignite(0);run(w,20)
  const f=fireAppearance(s,{surface:'roof'})
  assert.ok(f.intensity>0);assert.equal(f.profile,'updraft')
  assert.equal(fireAppearance(s,{flammable:false}).intensity,0)
  w.water(0,.2);w.step()
  assert.ok(s.power>0&&s.power<f.intensity)
  w.water(0);w.step()
  assert.ok(s.steam>0&&s.damage>0&&!s.power)
  w.ignite(0);w.step();assert.equal(s.stage,'quenched')
  run(w,40);w.ignite(0);run(w,150);w.ignite(0);w.step()
  assert.equal(s.stage,'spent');assert.equal(w.field.kind[0],2)
  assert.equal(w.active.size,0)
})
test('one well serves two fires, skips unreachable source and delivers through reactions',()=>{
  const w=make([site(-6),site(6)])
  const r=createFireResponse(w,{people:[{x:0,y:2},{x:0,y:3}],wells:[{x:0,y:1},{x:0,y:5}],
    route:(a,p)=>p.y===1?null:[p],bucket:1})
  w.ignite(0);w.ignite(1)
  for(let i=0;i<220;i++){
    run(w,1,r)
    assert.ok(r.agents.filter(a=>a.well).length<=1)
    assert.ok(r.agents.every(a=>a.well?.y!==1))
  }
  assert.deepEqual(w.states.map(s=>s.hits),[1,1])
  assert.equal(w.burning.size,0)
  assert.throws(()=>r.step())
})
test('responders cancel obsolete delivery, respect sight and escape without a route to water',()=>{
  const w=make([site(0)])
  const r=createFireResponse(w,{people:[site(1),site(2),site(70)],wells:[site(3)],
    route:(a,p)=>[p],canHelp:a=>!a.id,escape:a=>a.x<7?[site(7)]:null})
  w.ignite(0);run(w,1,r)
  assert.deepEqual(r.agents.map(a=>a.mode),['fetch','escape','idle'])
  run(w,41,r);w.water(0);run(w,70,r)
  assert.equal(w.states[0].hits,1)
  assert.equal(r.agents[0].target,null)
  assert.equal(r.agents[1].x,7)
})
test('invalid geometry, materials and events fail before mutation',()=>{
  for(const p of [site(NaN),site(0,'missing'),{...site(0),width:-1}])assert.throws(()=>make([p]))
  const w=make([site(0)])
  assert.throws(()=>w.ignite(3));assert.throws(()=>w.water(0,-1))
  assert.throws(()=>w.setWind(Infinity,0))
  assert.equal(w.burning.size,0)
})
