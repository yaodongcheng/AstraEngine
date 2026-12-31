import test from 'node:test'
import assert from 'node:assert/strict'
import {compileAssembly} from '../src/assembly.js'

const suit={rig:'R',slots:['hat','hair','body','main','tool'],required:['body'],
  sockets:{hand:0,back:'bone'},items:[
    {id:'cap',slot:'hat',parts:[1],hide:['hair'],mask:4},
    {id:'long',slot:'hair',parts:[2]},
    {id:'coat',slot:'body',parts:[3,4],mask:2},
    {id:'staff',slot:'main',parts:[5],uses:['hand']},
    {id:'bag',slot:'tool',parts:[6],uses:['hand']}]}
test('replacement restores covered pieces, same catalogue survives save and handoff',()=>{
  const dress=compileAssembly(suit)
  const a=dress({hair:'long',body:'coat',hat:'cap',main:'staff'})
  assert.deepEqual(a.parts,[1,3,4,5])
  assert.equal(a.mask,6)
  const b=a.change({hat:null,main:null,tool:'bag'})
  assert.deepEqual(b.parts,[2,3,4,6])
  assert.deepEqual(dress(JSON.parse(JSON.stringify(a.worn))).parts,a.parts)
  assert.throws(()=>a.change({tool:'bag'}),/occupied/)
  assert.throws(()=>a.change({body:null}),/missing/)
  assert.throws(()=>a.change({other:'cap'}),/unknown/)
  assert.throws(()=>a.change({hair:'cap'}),/invalid/)
  assert.throws(()=>a.parts.pop())
  assert.equal(a.worn.hair,'long')
})
test('bad sockets, rigs and cyclic covering fail before drawing',()=>{
  for(const extra of [{uses:['lost']},{rig:'other'},{hide:['hat']},{parts:[]},{id:'cap'}])
    assert.throws(()=>compileAssembly({...suit,items:[...suit.items,{id:'bad',slot:'body',parts:[7],...extra}]}),/Assembly/)
})
