import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'

const src=readFileSync(new URL('../tools/kyoto-soil/ahead.js',import.meta.url),'utf8')
function simulation(){
 const active=new Set()
 const gpu={shadowMap(){
  const seen=[]
  const map={size:4096,seen,draw(submit,append){
   assert(active.has(map))
   if(!append)seen.length=0
   current=seen;submit()
  },dispose(){assert(active.delete(map))}}
  active.add(map);return map
 }}
 let current
 const draw=rows=>rows.forEach(([obj])=>current.push(obj.name))
 // Stable casters are precomputed. Boundary objects are selected at arrival.
 const items=[['house',46],['inside',59.9],['outside',60.3],['far',76]].map(([name,x])=>
  ({name,center:[x,0],radius:0,parts:[{q:{ranges:[[0,36000]]}}]}))
 const run=Function('gpu','draw','items',`
 const {min,max,hypot}=Math,stats={frames:0},sun=[1,0,1],precincts=[],roadOn=1,handheld=false,air=false
 const base={},gl={enable(){},depthMask(){},depthFunc(){}},maps={use(){}},cast={},select=()=>{},clusters=[{items}]
 const visible=()=>true,planes=m=>m,sunShadowMatrix=(s,d)=>d.slice(),pickRange=p=>p.q.ranges[0],inReach=(o,d)=>d<10
 let overhead=gpu.shadowMap(),farMap=gpu.shadowMap(),eye,overheadReady=true,shadowKey,localKey,lastBlock='0,0,6',roof,lightMatrix
 ${src}
 return (x,y=0,change=false)=>{
   eye=[x,y,0];stats.frames++
   if(change)sun[0]++
   advance([100*Math.round(x/100),100*Math.round(y/100),6])
   return {work:{...work},top:overhead.seen,far:farMap.seen}
 }
 `)(gpu,draw,items)
 return {run,active}
}
test('adjacent shadows re-evaluate the caster fringe and retire old targets',()=>{
 const {run,active}=simulation()
 for(let i=0;i<100;i++)run(42+.08*i)
 const {top,far,work}=run(50.01)
 assert.equal(work.swaps,1)
 assert.deepEqual(top,['house','inside'])
 assert.deepEqual(far,top)
 assert.equal(active.size,2)
 assert.equal(work.bytes,0)
})
test('turns, changed sunlight, idling and teleportation discard speculative work',()=>{
 for(const kind of ['turn','sun','stop','jump']){
  const {run,active}=simulation()
  run(43);run(43.08)
  assert.equal(active.size,3)
  let result
  if(kind==='stop')for(let i=0;i<15;i++)result=run(43.08)
  else result=run(kind==='jump'?154:kind==='turn'?43:43.08,0,kind==='sun')
  assert.equal(result.work.swaps,0)
  assert.equal(result.work.cancel,1)
  assert.equal(active.size,2)
 }
})
test('two close boundaries consume maps in order and free all staging buffers',()=>{
 const {run,active}=simulation()
 for(let i=0;i<91;i++)run(43+.08*i,42+.08*i)
 const {work}=run(51.1,50.1)
 assert.equal(work.swaps,2)
 assert.equal(work.bytes,0)
 assert.equal(active.size,2)
})
const built=new URL('../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r19e/\u4eac\u4e4b\u753a\u9ad8\u6e05.html',import.meta.url)
test('cached reach tests in the assembled page retain the exact distance boundaries',{skip:!existsSync(built)},()=>{
 const page=readFileSync(built,'utf8'),i=page.indexOf('function inReach(o,d){')
 const reach=Function(page.slice(i,page.indexOf('\n}',i)+2)+';return inReach')()
 for(const [radius,k,d] of [[1,'c',56],[1.9,'m',110],[5,'sho_tree',365],[7,'joWall',197],[8,'m',635],[6,'kyTemple',940],[7,'other',589]]){
  const obj={radius,k}
  assert.equal(reach(obj,d-.001),true)
  assert.equal(reach(obj,d),false)
  assert.equal(reach(obj,d+1),false)
 }
})
