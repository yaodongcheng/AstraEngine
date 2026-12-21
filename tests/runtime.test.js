import test from 'node:test'
import assert from 'node:assert/strict'
import { frameLoop, orbitCamera, sunDirection } from '@astra/engine/core'
import { createFX, emitterConfig } from '@astra/engine/fx'

test('Z-up camera, projection and horizontal sun reversal', () => {
  const c = orbitCamera({center:[0,40,5], radius:40, yaw:-Math.PI/2, pitch:0, focal:27, aspect:16/9})
  assert.ok(Math.hypot(c.position[0],c.position[1],c.position[2]-5)<1e-10)
  assert.ok(Math.abs(c.matrix[5]*40+c.matrix[9]*5+c.matrix[13]) < 1e-10)
  assert.throws(() => orbitCamera({center:[0,0,0]}))
  const a = sunDirection(-51,38), b = sunDirection(129,38)
  assert.ok(Math.hypot(a[0]+b[0],a[1]+b[1],a[2]-b[2])<1e-10)
})
test('frame requests coalesce and disposal even cancels ID zero', () => {
  const queue = new Map()
  const loop = frameLoop(() => assert.fail(), {
    requestAnimationFrame(f){ queue.set(0,f); return 0 },
    cancelAnimationFrame(i){ queue.delete(i) }
  })
  loop.request(); loop.request()
  assert.equal(queue.size,1)
  const stale = queue.get(0)
  loop.dispose(); stale(); loop.request()
  assert.equal(queue.size,0)
})
test('same seed and elapsed time produce identical particle streams', () => {
  function run(fps,seed) {
    const fx = createFX({seed})
    fx.spawn({spread:1,rate:19,life:2},[0,1,2])
    for(let i=0;i<fps;i++) fx.update(1/fps,[1,0,0])
    assert.equal(fx.count,19)
    return fx.instances()
  }
  assert.deepEqual(run(30,8),run(144,8))
  assert.notDeepEqual(run(60,7),run(60,8))
})
test('capacity, stop, natural expiry and restart', () => {
  const fx = createFX({capacity:12})
  const h = fx.spawn({burst:20,rate:10,life:.5})
  assert.equal(fx.count,12)
  assert.equal(fx.dropped,8)
  h.stop(); fx.update(.25)
  assert.ok(h.alive)
  fx.update(.25)
  assert.ok(!h.alive)
  for(let i=0;i<100;i++) fx.spawn({burst:4,rate:10}).destroy()
  assert.equal(fx.count+fx.emitters,0)
  fx.dispose(); fx.dispose()
  assert.throws(() => fx.update(0), /disposed/)
})
test('reject typos, malformed inputs and accidental shared state', () => {
  assert.throws(() => emitterConfig({sprad:3}),/sprad/)
  assert.throws(() => emitterConfig({life:-1}))
  assert.throws(() => emitterConfig({end:[0,1,NaN,0]}))
  const fx = createFX()
  const opt = {burst:1,speed:[0,0,1]}
  fx.spawn(opt)
  opt.speed[2] = 200
  fx.update(.1)
  assert.ok(Math.abs(fx.instances()[2]-.1)<1e-6)
  assert.throws(() => fx.update(-1))
})
