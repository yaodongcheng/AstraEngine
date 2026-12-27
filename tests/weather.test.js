import test from 'node:test'
import assert from 'node:assert/strict'
import {createSurfaceCycle,createRainSlopes} from '@astra/engine/weather'

const cycle=createSurfaceCycle({snowRatio:5,snowCap:10,waterCap:3,iceCap:2})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
test('rain on snow, partial freeze, full ice, runoff and thaw conserve equivalent depth',()=>{
  const s={snow:0,water:0,ice:0}
  cycle(s,2,{snowfall:5})
  near(s.snow,10)
  near(cycle(s,1,{snowfall:5}),1)
  cycle(s,1,{rain:1,melt:5})
  near(s.snow,5); near(s.water,2)
  cycle(s,1,{freeze:1})
  near(s.ice,1); near(s.water,1)
  cycle(s,2,{freeze:2,rain:1})
  near(s.ice,2); near(s.water,2)
  near(cycle(s,1,{thaw:2,melt:5}),2)
  near(s.water,3); near(s.snow,0); near(s.ice,0)
  cycle(s,1,{dry:10}); near(s.water,0)
})
test('cycle supports pause, copy and restore, rejects invalid state and time',()=>{
  const s={water:1,snow:2,ice:0}, copy={...s}
  cycle(s,0,{rain:1}); assert.deepEqual(s,copy)
  for(let i=0;i<30;i++) cycle(s,1/30,{melt:.1,freeze:.2})
  cycle(copy,1,{melt:.1,freeze:.2})
  for(const k of Object.keys(s)) near(s[k],copy[k])
  for(const t of [-1,NaN,Infinity,61]) assert.throws(()=>cycle(s,t))
  assert.throws(()=>cycle(s,1,{rain:-1}))
  assert.throws(()=>cycle({...s,ice:4},1))
})
test('seeded wave slopes pause, dissipate to exact neutral and sleep',()=>{
  const a=createRainSlopes({size:32}),b=createRainSlopes({size:32})
  assert.equal(a.step(.01,0),false)
  for(let i=0;i<60;i++) a.step(1/60,1)
  for(let i=0;i<90;i++) b.step(1/90,1)
  assert.ok(a.slopes.some(x=>x!==128))
  assert.equal(a.step(0,1),false)
  assert.deepEqual(a.slopes,b.slopes)
  for(let i=0;i<120;i++) a.step(1/60,0)
  assert.ok(a.slopes.every(x=>x===128))
  assert.equal(a.step(.05,0),false)
  assert.throws(()=>a.step(.01,2))
  assert.throws(()=>createRainSlopes({size:120}))
})
