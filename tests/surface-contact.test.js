import test from 'node:test'
import assert from 'node:assert/strict'
import { animationGraph } from '@astra/engine/animation'
import { createFX } from '@astra/engine/fx'
import { contactField, footContact } from '../examples/surface-contact.js'

const create=()=>contactField({width:9,height:7,cell:.125,compression:.75})
const point={x:.5625,y:.4375,ground:2,snow:.5,water:0}
const sole={angle:0,along:.24,across:.09,strength:.6}
const bursts={snow:{burst:4,life:1},water:{burst:2,life:1}}

test('cover raises the visible surface only, repeated pressure compacts and clearing resets it',()=>{
  const field=create()
  for(const snow of [0,.3,.6,0])
    assert.deepEqual(field.sample({...point,snow}),{ground:2,loose:snow,surface:2+snow})
  field.press(point,sole)
  const first=field.sample(point)
  assert.ok(first.loose>0 && first.loose<point.snow)
  assert.ok(field.sample({...point,x:point.x+.125}).loose<point.snow)
  assert.equal(field.sample({...point,y:point.y+.125}).loose,point.snow)
  for(let i=0;i<20;i++)field.press(point,sole)
  assert.deepEqual(field.sample(point),{ground:2,loose:.125,surface:2.125})
  field.clear()
  assert.equal(field.sample(point).loose,point.snow)
  assert.equal(field.bytes.some(Boolean),false)
})

test('the footprint rotates and clips at edges without wrapping into the next row',()=>{
  const field=create()
  field.press({...point,x:.0625},{...sole,angle:Math.PI/2})
  assert.ok(field.bytes[2*9]>0 && field.bytes[4*9]>0)
  assert.equal(field.bytes[3*9+1],0)
  field.press({...point,x:.0625},sole)
  assert.equal(field.bytes[2*9+8],0)
  assert.equal(field.sample({...point,x:-.01}).loose,point.snow)
  assert.throws(()=>field.press(point,{...sole,strength:2}))
  assert.throws(()=>field.sample({...point,snow:-1}))
})

test('a burst starts at the pre-contact upper layer and dry contacts emit nothing',()=>{
  const field=create(), fx=createFX()
  assert.equal(footContact(field,point,sole,fx,bursts),'snow')
  assert.equal(fx.instances()[2],2.5)
  assert.equal(footContact(field,{...point,water:.375},sole,fx,bursts),'water')
  assert.equal(fx.instances()[4*8+2],2.375)
  assert.equal(footContact(field,{...point,snow:0},sole,fx,bursts),'dry')
  assert.equal(fx.count,6)
  fx.dispose()
})

test('looped contact markers leave identical trails with effects off, full or starved',()=>{
  const createPlayer=animationGraph({initial:'stride',states:{
    stride:{duration:1,loop:true,events:[{at:.25,side:-1},{at:.75,side:1}]}
  }})
  function run(hz,capacity){
    const field=create(), fx=capacity ? createFX({capacity}) : null
    const events=[]
    const player=createPlayer((e,state,cycle)=>events.push({...e,cycle}))
    for(let i=0;i<2*hz;i++){
      player.step(1/hz)
      fx?.update(1/hz)
      for(const {side,cycle} of events.splice(0))
        footContact(field,{...point,x:.3125+.375*cycle,y:point.y+side*.125},sole,fx,bursts)
    }
    if(capacity===1)assert.ok(fx.dropped>0)
    assert.equal(field.bytes.filter(v=>v===153).length,4)
    fx?.dispose()
    return field.bytes
  }
  const off=run(30,0)
  assert.deepEqual(run(60,64),off)
  assert.deepEqual(run(120,1),off)
})
