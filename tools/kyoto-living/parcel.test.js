import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {playerParcel,duringTrade}=Function(fs.readFileSync(new URL('counter.js',import.meta.url),'utf8')+';return {playerParcel,duringTrade}')()
const a={uid:'K22',height:1,x:1,y:1,z:.44,angle:0,exchange:null}
const eye=[2.4,1,2],ward={exchange:()=>({base:.151,prop:'sack'})}
for(const kind of ['buy','take','deliver'])test('single load follows trade in both directions · '+kind,()=>{
 const sim={talk:a,basket:{pending:{uid:a.uid,start:1.2,seconds:1.18,item:'白米',kind}}}
 let last,changes=0
 for(let i=0;i<=118;i++){
  sim.clock=1.2+i/100
  const q=playerParcel(sim,eye,ward)
  assert.equal(q.hands,q.e.giver===(q.e.holder==='give'))
  if(last&&last.hands!==q.hands){
   const [x,y,z]=q.e.anchor
   assert(Math.hypot(x-q.x,y-q.y,z-q.z)<.004)
   changes++
  }
  assert.equal(duringTrade(a,q.e,()=>a.exchange),q.e)
  assert.equal(a.exchange,null)
  last=q
 }
 assert.equal(changes,1)
 assert.equal(last.hands,kind==='deliver')
 assert.throws(()=>duringTrade(a,last.e,()=>{throw Error('interrupt')}))
 assert.equal(a.exchange,null)
 sim.talk=null;assert.equal(playerParcel(sim,eye,ward),null)
 sim.talk=a;sim.basket.pending=null;assert.equal(playerParcel(sim,eye,ward),null)
})
