import test from 'node:test'
import assert from 'node:assert/strict'
import {createMediaPair} from '@astra/engine/audio'

class Player extends EventTarget {
  paused=true
  readyState=3
  async play(){
    if(this.fail)throw this.fail
    this.paused=false
    this.dispatchEvent(new Event('playing'))
  }
  pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
  removeAttribute(){this.src=''}
  load(){}
}

test('blocked music retries on gesture, narration ducks without unmuting',async()=>{
  const m=new Player(),v=new Player()
  const pair=createMediaPair(m,v,{level:.7,duck:.1})
  m.fail={name:'NotAllowedError'}
  assert.equal(await pair.score('title'),'blocked')
  m.fail=null
  assert.equal(await pair.score(),'playing')
  assert.equal(m.src,'title')
  m.muted=true
  assert.equal(await pair.score('loop'),'muted')
  assert.equal(await pair.speak('one'),'playing')
  assert.equal(m.volume,.1)
  assert.equal(m.muted,true)
  v.ended=true
  v.dispatchEvent(new Event('ended'))
  assert.equal(m.volume,.7)
  pair.dispose()
  assert.ok(m.paused&&v.paused)
  await assert.rejects(pair.speak('two'))
})

test('skips invalidate pending play, active errors propagate, late pauses are ignored',async()=>{
  const m=new Player(),v=new Player(),pair=createMediaPair(m,v)
  const a=pair.speak('one')
  const b=pair.speak('two')
  assert.deepEqual(await Promise.all([a,b]),['superseded','playing'])
  v.dispatchEvent(new Event('pause'))
  assert.equal(m.volume,.4)
  pair.stopSpeech()
  assert.equal(m.volume,1)
  m.fail=new Error('decode')
  const stale=pair.score('old')
  m.fail=null
  await pair.score('new')
  assert.equal(await stale,'superseded')
  m.pause()
  m.fail=new Error('decode')
  await assert.rejects(pair.score(),/decode/)
  pair.dispose()
  assert.throws(()=>createMediaPair(m,m))
  assert.throws(()=>createMediaPair(m,v,{level:.2,duck:.8}))
})
