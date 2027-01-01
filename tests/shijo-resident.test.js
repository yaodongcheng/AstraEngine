import {test} from 'node:test'
import assert from 'node:assert/strict'
import {streetMapStore,streetMapSlots} from '../tools/kyoto-actor/shijo-resident.js'
import {shijoWorn} from '../tools/kyoto-actor/shijo-roster.js'

test('Roster includes shared body and gear, face substitutions, cloth and normal slots',()=>{
 const meshes=[{part:1,model:6,texId:55,normalSlot:0},{part:1,model:7,texId:45,normalSlot:1},
  {part:13,wear:[0,'hat'],texId:29,normalSlot:4},{part:9,wear:[1,'woven']},
  {part:14,model:1,texId:66},{part:12}]
 const actors=[{faceId:6,kind:1,gear:['hat','woven']}]
 const used=()=>[...streetMapSlots(meshes,actors,100,shijoWorn)]
 assert.deepEqual(used(),[3,55,100,29,104,9,66,12])
 actors[0].gear[0]='new'
 assert.deepEqual(used(),[3,55,100,9,66,12])
})

function setup(load=async id=>({id,bytes:10})){
 const stats={},released=[],history=[]
 let table
 const queue=streetMapStore(id=>id===52?20:id,load,obj=>released.push(obj.id),next=>{table=next},stats)
 const swap=(...slots)=>queue(()=>({slots,commit:()=>history.push([...table.keys()])}))
 return {swap,released,history,stats,get table(){return table}}
}

test('Sharing, eviction and returning to the same wardrobe do not leak textures',async()=>{
 const x=setup()
 await x.swap(20,52,7)
 assert.equal(x.stats.textureBytes,20)
 assert.equal(x.table.get(20),x.table.get(52))
 await x.swap(52,8)
 assert.deepEqual(x.released,[7])
 assert.equal(x.stats.mapPeak,30)
 await x.swap(20,52,7)
 assert.deepEqual(x.released,[7,8])
 assert.equal(x.stats.mapLoads-x.stats.mapFrees,2)
 assert.equal(x.stats.textureBytes,20)
})

test('Pending changes keep old bindings until all maps arrive and commit in order',async()=>{
 let resume
 const gate=new Promise(resolve=>{resume=resolve})
 const x=setup(async id=>{if(id===5)await gate;return {id,bytes:id}})
 await x.swap(1)
 const first=x.swap(3,5),last=x.swap(4)
 await Promise.resolve()
 assert.deepEqual([...x.table.keys()],[1])
 assert.deepEqual(x.released,[])
 resume()
 await Promise.all([first,last])
 assert.deepEqual(x.history,[[1],[3,5],[4]])
 assert.equal(x.stats.textureBytes,4)
})

test('Batch failure frees staged records, keeps the current actor and permits retry',async()=>{
 const x=setup(async id=>{if(id===99)throw Error('Decode');return {id,bytes:id}})
 await x.swap(1)
 await assert.rejects(x.swap(1,2,3,4,5,6,7,8,9,10,99,11),/Decode/)
 assert.deepEqual([...x.table.keys()],[1])
 assert.deepEqual(x.released.sort((a,b)=>a-b),[2,3,4,5,6,7,8,9,10,11])
 assert.equal(x.stats.textureBytes,1)
 await x.swap(1,2)
 assert.equal(x.stats.textureBytes,3)
})
