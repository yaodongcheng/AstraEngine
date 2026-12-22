import test from 'node:test'
import assert from 'node:assert/strict'
import {createFX,emitterConfig} from '@astra/engine/fx'
import {createEffectPlayer} from '@astra/engine/effects'

function setup(){
  const fx=createFX({capacity:8})
  const adapter=style=>({compile:emitterConfig,spawn:(cfg,p,seed)=>fx.spawn(cfg,p,{seed,style})})
  const player=createEffectPlayer({a:adapter(2),b:adapter(9)},{capacity:2})
  const tick=()=>{fx.update(1/60);player.step(1/60)}
  return {player,fx,tick}
}
const track={name:'flash',phase:'release',renderer:'a',settings:{burst:1,life:.05}}
test('phase dispatch, delayed sockets and render styles survive compaction',()=>{
  const {player,fx,tick}=setup(),styles=new Uint8Array(8)
  const asset={version:1,tracks:[track,{...track,renderer:'b',name:'trail',at:2/60,offset:[1,0,0]}]}
  const effect=player.compile(asset)
  asset.tracks[1].offset[0]=500
  assert.equal(player.play(effect,'other',[0,0,0]).alive,false)
  const handle=player.play(effect,'release',[2,0,0])
  handle.move([5,0,0]);tick();tick()
  assert.equal(fx.instances(styles).length,16)
  assert.deepEqual([fx.instances()[0],fx.instances()[8],styles[0],styles[1]],[2,6,2,9])
  tick()
  assert.equal(fx.instances(styles).length,8)
  assert.equal(styles[0],9)
  tick();tick()
  assert.equal(player.size,0)
  assert.equal(handle.alive,false)
})
test('duration stops emission, cancellation skips delayed tracks and clear removes tails',()=>{
  const {player,fx,tick}=setup()
  const effect=player.compile({version:1,tracks:[
    {...track,settings:{rate:60},duration:1/60},{...track,name:'late',at:.1}]})
  const a=player.play(effect,'release',[0,0,0]);tick()
  assert.equal(fx.emitters,0)
  a.stop();a.stop()
  for(let i=0;i<9;i++)tick()
  assert.equal(fx.count,1)
  player.play(effect,'release',[0,0,0])
  assert.equal(player.play(effect,'release',[0,0,0]).alive,false)
  assert.equal(player.dropped,1)
  player.clear();tick()
  assert.equal(fx.count+player.size+fx.emitters,0)
})
test('reject invalid assets before spawning and preserve eight-float legacy layout',()=>{
  const {fx,player}=setup()
  for(const patch of [{at:-1},{offset:[0]},{renderer:'toString'},{settings:{typo:1}},{duration:0},{typo:true}]){
    assert.throws(()=>player.compile({version:1,tracks:[{...track,...patch}]}))
  }
  assert.throws(()=>player.compile({version:1,tracks:[track,track]}))
  assert.throws(()=>player.compile({version:2,tracks:[track]}))
  assert.throws(()=>fx.play([{emitter:{burst:1}},{style:256,emitter:{burst:1}}]))
  assert.equal(fx.count,0)
  fx.play([{emitter:{burst:1}},{style:5,emitter:{burst:1}}])
  assert.throws(()=>fx.instances(new Uint8Array(1)))
  const styles=new Uint8Array(2)
  assert.deepEqual(fx.instances(styles),fx.instances())
  assert.deepEqual([...styles],[0,5])
})
test('failed renderer rolls back already started tracks',()=>{
  const fx=createFX()
  const player=createEffectPlayer({a:{compile:x=>x,spawn:cfg=>fx.spawn(cfg)},b:{
    compile:x=>x,spawn(){throw Error('unavailable')}}})
  const effect=player.compile({version:1,tracks:[track,{...track,renderer:'b',name:'later'}]})
  assert.throws(()=>player.play(effect,'release',[0,0,0]),/unavailable/)
  assert.equal(fx.count+player.size,0)
})
