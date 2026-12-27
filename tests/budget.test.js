import test from 'node:test'
import assert from 'node:assert/strict'
import {transferBudget,textureBytes} from '@astra/engine/budget'

test('incremental downloads share keys, multiply instance records and detect conflicts',()=>{
  const shared={key:'shared',bytes:1000}
  assert.deepEqual(transferBudget([[shared,shared],[shared,{key:'layout',bytes:12,count:25}],[]]),
    {total:1300,increments:[1000,300,0]})
  for(const other of [{bytes:999},{count:2},{bytes:-1},{count:.1},{count:Number.MAX_SAFE_INTEGER}])
    assert.throws(()=>transferBudget([[shared],[{...shared,...other}]]))
  assert.throws(()=>transferBudget([[{key:'',bytes:1}]]))
})
test('non-square mips and block-compressed tails',()=>{
  assert.equal(textureBytes(7,3,4),100)
  assert.equal(textureBytes(7,3,4,{mipmaps:false}),84)
  assert.equal(textureBytes(7,3,16,{blockWidth:4,blockHeight:4}),64)
  assert.equal(textureBytes(1,4,1),7)
  assert.throws(()=>textureBytes(0,2,1))
  assert.throws(()=>textureBytes(2,2,1,{blockWidth:0}))
})
