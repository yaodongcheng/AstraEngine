import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inspectStudies} from '../tools/studies.js'
import atlas from '../tools/costume-atlas/index.cjs'

test('wardrobe audit preserves duplicate declarations and distinguishes roster namespaces',()=>{
 const item={mod:'a',id:'coat',mesh:'jacket',parts:[{faces:2}],lod:[2]}
 const other={...item,mod:'b',mesh:'armour'}
 const prior=[item,item,other],items=prior.map(r=>({...r,levels:[0]}))
 const kit={key:'guard',mod:'a',items:['coat']}
 const sets=[{...kit,civil:'true',image:'a/jacket'},{...kit,mod:'b'}]
 atlas.join({items,sets},prior,[kit])
 assert.throws(()=>atlas.join({items,sets:sets.slice(1)},prior,[kit]))
 assert.throws(()=>atlas.join({items,sets:[...sets,{...kit,mod:'c'}]},prior,[kit]))
 assert.throws(()=>atlas.join({items:items.slice(1),sets},prior,[kit]))
 const changed={...item,mesh:'unexpected'}
 assert.throws(()=>atlas.join({items:[...items,{...changed,levels:[0]}],sets},[...prior,changed],[kit]))
})
test('glTF and binary metadata use primitive counts, external dependencies, and actual skin palettes',()=>{
 const work=mkdtempSync(join(tmpdir(),'astra-wardrobe-'))
 try{
  const model={asset:{version:'2.0'},images:[{uri:'fabric.png'},{uri:'data:image/png;base64,'}],
   accessors:[{count:9},{count:6}],meshes:[{primitives:[{indices:0,attributes:{JOINTS_0:1,WEIGHTS_0:1}},{attributes:{POSITION:1}}]}],
   skins:[{joints:[2,3,4]}],animations:[{}]}
  const json=Buffer.from(JSON.stringify(model)+'   ')
  const body=json.subarray(0,json.length-json.length%4)
  const h=Buffer.alloc(20)
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+body.length,8)
  h.writeUInt32LE(body.length,12);h.write('JSON',16)
  const glb=join(work,'input.glb'),gltf=join(work,'input.gltf')
  writeFileSync(glb,Buffer.concat([h,body]))
  writeFileSync(gltf,json)
  assert.deepEqual(atlas.inspect(glb),{triangles:5,parts:2,weighted:1,skins:[3],animationCount:1,external:['fabric.png']})
  assert.deepEqual(atlas.inspect(glb),atlas.inspect(gltf))
  writeFileSync(glb,h)
  assert.throws(()=>atlas.inspect(glb))
 }finally{rmSync(work,{recursive:true})}
})
test('wardrobe studies identify missing local plates on a clean checkout',()=>{
 const [topic]=inspectStudies('missing-local-study',['衣装图鉴'])
 assert.equal(topic.id,'costume-atlas')
 assert.equal(topic.candidatePresent,false)
 assert.ok(topic.missing.some(p=>p.endsWith('衣装图鉴-plates/687.js')))
})
