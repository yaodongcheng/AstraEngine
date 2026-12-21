import test from 'node:test'
import assert from 'node:assert/strict'
import {createAudioMixer, spatialMix} from '@astra/engine/audio'

function context(){
  const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(x){this.value=x}})
  const node=()=>({gain:param(),frequency:param(),pan:param(),playbackRate:param(),
    connect(n){return n},disconnect(){},start(){},stop(){this.stopped=true}})
  return {state:'running',sampleRate:48000,currentTime:1,sources:[],
    resume(){this.state='running'},suspend(){this.state='suspended'},
    createBiquadFilter:node,createStereoPanner:node,createGain:node,
    createBufferSource(){const n=node();this.sources.push(n);return n},
    createDynamicsCompressor:node,createConvolver:node}
}
test('listener basis, distance, cover and cutoff',()=>{
  const mix=(z,o)=>spatialMix([1,0,z],[1,0,0],[0,0,1],10,o)
  assert.equal(mix(-2).pan,-1)
  assert.equal(mix(0).gain,1)
  assert.equal(mix(10).gain,0)
  assert.ok(mix(1,1).cutoff<mix(1).cutoff && mix(5).gain<mix(1).gain)
  assert.throws(()=>spatialMix([],[],[],0))
})
test('voice limits, group caps, stale callbacks, variation and teardown',()=>{
  const c=context(),m=createAudioMixer(c,{capacity:2,random:()=>0,impulse:{}})
  m.register('a',[1,2])
  const play=priority=>m.play('a',{group:'near',priority,limit:1})
  assert.ok(play(4))
  const end=c.sources[0].onended
  assert.ok(!play(2))
  assert.ok(play(5))
  end()
  assert.deepEqual(c.sources.map(s=>s.buffer),[1,2])
  assert.ok(c.sources[0].stopped)
  assert.ok(m.play('a',{priority:3}))
  assert.ok(!m.play('a',{priority:1}))
  assert.ok(m.play('a',{priority:6}))
  m.listen([1,2,3],[1,0,0])
  assert.deepEqual(m.stats,{played:4,dropped:2,active:2,allocated:2})
  c.sources.at(-1).onended()
  assert.equal(m.stats.active,1)
  m.pause()
  assert.ok(!play(7))
  m.unlock()
  m.clear()
  assert.equal(m.stats.active,0)
  m.dispose()
  m.dispose()
  assert.ok(!play(8))
})
