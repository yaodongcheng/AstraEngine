import test from 'node:test'
import assert from 'node:assert/strict'
import {shijoRoster,shijoWear,shijoWorn} from '../tools/kyoto-actor/shijo-roster.js'

const pool={
 base:Array.from({length:6},(_,i)=>'original'+i),
 faces:Array.from({length:48},(_,i)=>({code:'extra'+i,model:i+6,group:i%12===0?'C':i%3===0?'F':'M'})),
 pieces:['M','F','C'].flatMap(group=>[0,1,2,3].flatMap(slot=>[0,1,2].map(n=>({group,slot,code:group+n}))))
}
test('each street reserves the dialogue subjects and issues a different face to every other person',()=>{
 for(const count of [18,36,54]){
  const issue=shijoRoster(pool,count),ids=new Set()
  for(let id=1;id<=count;id++){
   const actor={id,motion:'行走'}
   const p=issue(actor,id%6)
   assert.equal(p,issue(actor,0))
   ids.add(p.identity)
   const k=id-count*2/3-1
   if(k>=0&&k<6)assert.equal(p.faceId,k)
   assert.equal(p.gear.length,4)
  }
  assert.equal(ids.size,count)
 }
})
test('wearing a piece ignores the donor body id and preserves the face and other slots',()=>{
 const a=shijoRoster(pool,18)({id:13,motion:'交谈'},0)
 assert.ok(shijoWorn({model:0,part:1},a))
 assert.ok(!shijoWorn({model:6,part:1},a))
 for(let i=0;i<4;i++){
  const before=a.gear.slice()
  shijoWear(a,i,'M1')
  assert.ok(shijoWorn({model:3,wear:[i,'M1']},a))
  assert.ok(!shijoWorn({model:0,wear:[i,before[i]]},a))
  before[i]='M1'
  assert.deepEqual(a.gear,before)
  assert.equal(a.faceId,0)
 }
 assert.throws(()=>shijoWear(a,0,'F1'),RangeError)
 assert.throws(()=>shijoWear(a,4,'M1'),RangeError)
})
