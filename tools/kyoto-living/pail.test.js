import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bucketLip,createPailFlights} from './pail.js'

test('rim follows the rigid socket and actor scale; logical offscreen throw has an origin',()=>{
 const a={x:3,y:0,z:2,width:1.2,height:.87,angle:Math.PI/2,suit:{prop:'bucket'}}
 assert(bucketLip(a,1).every(Number.isFinite))
 a.palette=new Float32Array(32)
 for(const j of [16,21,26,31])a.palette[j]=1
 a.palette[30]=.5
 const [x,y,z]=bucketLip(a,1)
 assert(Math.abs(x-3-.264*1.2)<1e-6&&Math.abs(y+.086*1.2)<1e-6)
 assert(Math.abs(z-2-.87*(.739-.133+.5))<1e-6)
})
test('four streams bounded by remaining native fire budget, leading drops hit once through a skipped frame',()=>{
 const hits=[],s=createPailFlights(q=>hits.push(q)),from=[0,0,1.1],to=[4,1,.88]
 for(let i=0;i<5;i++)assert.equal(s.release(i,from,to,0),i<4)
 let highest=0
 function emit(x,y,z,w,h,type,power,salt){
  assert([x,y,z,w,h,power,salt].every(Number.isFinite));assert([-2,-3].includes(type))
  if(type===-3)assert(salt>=0&&salt<=12880)
  highest=Math.max(highest,z)
 }
 for(let i=0;i<50;i++)assert(s.tick(i*.01,emit)+3*46<512)
 assert(highest>1.27);assert.equal(hits.length,0)
 s.tick(.593,emit);assert.equal(hits.length,4)
 assert.equal(s.tick(1.42,emit),0);assert.equal(s.size,0)
 for(let i=2;i<39;i++){s.release(i,from,to,i*2);s.tick(i*2+1.9,emit)}
 assert.equal(hits.length,41);assert.equal(s.pours.length,24)
 s.release(124,from,to,200);s.clear()
 assert.equal(s.tick(202,emit),0);assert.equal(s.pours.length,0);assert.equal(hits.length,41)
})
