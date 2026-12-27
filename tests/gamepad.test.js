import test from 'node:test'
import assert from 'node:assert/strict'
import {createGamepadReader} from '@astra/engine/input'

const pad=index=>({index,id:'test'+index,connected:true,mapping:'standard',
  axes:[0,0,0,0],buttons:Array.from({length:16},()=>({value:0,pressed:false}))})
test('active controller, simultaneous activity, device removal and replacement',()=>{
  const a=pad(0),b=pad(1),read=createGamepadReader()
  const poll=(...p)=>read({getGamepads:()=>p})
  assert.equal(poll(null,a,b).device,a)
  b.axes[0]=.2
  assert.equal(poll(a,b).device,a)
  b.buttons[7].value=.4
  assert.equal(poll(a,b).device,b)
  a.buttons[0].pressed=true
  assert.equal(poll(a,b).device,b)
  b.buttons[7].value=0
  assert.equal(poll(a,b).device,a)
  a.connected=false
  const next=poll(a,b)
  assert.ok(next.disconnected&&next.changed&&next.device===b)
  b.id='replacement'
  assert.ok(poll(b).disconnected)
  assert.ok(poll().disconnected)
  assert.equal(poll().disconnected,false)
})
test('permission failure, nonstandard pads, independent readers and invalid thresholds',()=>{
  const read=createGamepadReader(),a=pad(0)
  const source={getGamepads:()=>[a]}
  a.mapping=''
  assert.ok(read(source).unsupported)
  assert.equal(createGamepadReader({standard:false})(source).device,a)
  a.mapping='standard'
  assert.equal(read(source).device,a)
  const r=read({getGamepads(){throw Error('disabled')}})
  assert.ok(r.unavailable&&r.disconnected&&!r.device)
  assert.throws(()=>createGamepadReader({axis:NaN}),RangeError)
})
