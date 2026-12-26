import test from 'node:test'
import assert from 'node:assert/strict'
import {localBox,inside,overlaps,foundation,divideFrontage,partition,validateLots,connectParts,districtSpace} from '@astra/engine/settlement'

const q=Math.SQRT1_2
const site={id:'a',x:2,y:1,c:q,s:q,width:7,depth:3}
const row={id:'r',x:0,y:2,c:1,s:0,length:24,bay:2,depth:4,choices:[2,3],seed:2,alley:1,eave:.2}
test('oblique footprint and local distance do not collapse to the enclosing box',()=>{
  const box=localBox(site,0,0,7,3)
  assert.ok(inside(box,4,3))
  assert.ok(!inside(box,4,-1))
  assert.ok(!overlaps(box,localBox(site,0,3,7,3)))
  assert.ok(overlaps(box,localBox(site,0,2.999,7,3)))
  assert.throws(()=>localBox({...site,c:2},0,0,1,2),/frame/)
  const diagonal=divideFrontage({...row,c:q,s:q})
  validateLots(diagonal.lots)
})
test('same seed replays, different frontages cannot displace reservations or eaves',()=>{
  const reserved=[{id:'pier',x:0,y:4,w:.3,d:1}]
  const before=structuredClone(reserved),plan=divideFrontage({...row,reserved})
  assert.deepEqual(plan,divideFrontage({...row,reserved}))
  assert.equal(plan.conflicts[0].other,'pier')
  assert.notDeepEqual(plan,divideFrontage({...row,reserved,seed:991}))
  assert.deepEqual(reserved,before)
  assert.equal(divideFrontage({...row,length:3}).lots.length,0)
  assert.ok(plan.lots.every(l=>!overlaps(l,reserved[0])))
})
test('foundation samples edges and centre, reports specific sites it cannot fit',()=>{
  const h=foundation({...site,c:1,s:0},x=>x,8)
  assert.deepEqual(h,{level:5.5,min:-1.5,fill:7})
  assert.throws(()=>foundation(site,()=>NaN,1),/elevation a/)
  assert.match(divideFrontage({...row,heightAt:x=>x}).conflicts[0].reason,/Slope r-0/)
})
test('door clearance and courtyard reservations include fixtures',()=>{
  const a={...site,...localBox(site,0,0,7,3),gap:1,offset:0,...partition(site,{gap:1})}
  assert.throws(()=>partition(a,{gap:.7}),/Opening/)
  assert.equal(validateLots([a])[0],a)
  assert.throws(()=>validateLots([a,a]),/Duplicate/)
  assert.throws(()=>validateLots([{...a,fittings:[{foot:localBox(a,0,0,.1,.1)}]}]),/Entrance a/)
  assert.throws(()=>validateLots([{...a,yard:3},{id:'b',...localBox(a,1,-3,1,1)}]),/Court a/)
})
test('variant preserves socket identity and checks fittings, clearance and finishes',()=>{
  const piece={type:'shelf',min:1,max:3,material:'oak',height:.2,depth:.4}
  const kit={pieces:{one:piece,two:{...piece,depth:.5}},materials:{oak:1}}
  const place=(name,opts={})=>connectParts(site,[{id:'east',type:'shelf',u:1,v:0,z:2,clearance:2,span:2,...opts}],{east:name},kit)[0]
  assert.equal(place('one').id,place('two').id)
  assert.notDeepEqual(place('one').foot,place('two').foot)
  assert.throws(()=>place('bad'),/Part a\/east/)
  assert.throws(()=>place('one',{span:5}),/Part/)
  assert.throws(()=>place('one',{z:1.9}),/Clearance/)
  assert.throws(()=>connectParts(site,[],{absent:'one'},kit),/Missing socket/)
  delete kit.materials.oak
  assert.throws(()=>place('one'),/Material/)
})
test('translated rotated gate and low barrier answer both queries',()=>{
  const space=districtSpace([{x:0,y:0,w:1,d:2,low:true}],[{...site,depth:.2,approach:1}])
  const g=space.gates[0]
  assert.ok(space.blocked(2,1,0,{},true))
  assert.ok(space.blocked(2,1,0,Object.create({a:true})))
  assert.ok(!space.blocked(2,1,.4,{a:true}))
  assert.ok(space.blocked(0,0,0,{}))
  assert.ok(!space.blocked(0,0,0,{},true))
  assert.ok(g.beyond(g.inside.x,g.inside.y))
  assert.ok(!g.beyond(g.outside.x,g.outside.y))
})
