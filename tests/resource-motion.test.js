import test from 'node:test'
import assert from 'node:assert/strict'
import {samplePose} from '@astra/engine/animation'
import {sha256} from '../tools/resource-kit/index.js'
import {skeleton,motionIndex,splitTracks,previewFrame,retargetLocal} from '../tools/resource-kit/motion.js'

const identity=new Float32Array(16)
for(let j=0;j<16;j+=5)identity[j]=1
const rig=skeleton({parents:[-1],bind:identity,up:'Y',unit:1})
const pair={id:'tool',bones:1,hash:rig.hash}
const joint=(x,y=0,z=0)=>[x,y,z,0,0,0,1]
const bytes=new Uint8Array(new Float32Array([...joint(1),...joint(3,1,4),...joint(5),...joint(9)]).buffer)
const clip={pack:7,id:8,segment:'a',frames:2,fps:60,loop:true,label:'walk',events:[0,2],
  weapon:{id:8,frames:2,fps:60,bones:1,pack:'tool'}}
const group={source:'original',version:'1.0.0',resource:'animation/unit',sha256:sha256(bytes),skeleton:rig,pair,clips:[clip]}
test('paired preview, seam, planar travel and source identities',()=>{
  const index=motionIndex([{...group,clips:[clip,{...clip,pack:9,segment:'b'}]}])
  assert.equal(index.search('walk').length,2)
  const a=index.find('original/7/8')
  assert.deepEqual(a.outside,[2])
  const tracks=splitTracks(a,bytes,rig,[0,2])
  assert.deepEqual([...tracks.root],[0,0,2,4])
  assert.equal(tracks.pose[0],0)
  assert.equal(new Float32Array(bytes.buffer)[0],1)
  for(const f of [.5,1.5]){
    const result=previewFrame(samplePose,a,tracks,f)
    assert.equal(result.pose[1],.5)
    assert.equal(result.weapon[0],7)
  }
  const lock={resources:[{id:group.resource,sha256:group.sha256,version:group.version}]}
  assert.deepEqual(index.select(lock,[a.key]).lock.resources[0].select,['a'])
  lock.resources[0].select=['b']
  assert.throws(()=>index.select(lock,[a.key]),/Unpinned/)
  assert.throws(()=>splitTracks(a,bytes.slice(0,-1),rig,[0,2]),/Incomplete/)
  assert.throws(()=>splitTracks(a,bytes,{...rig,hash:'different'},[0,2]),/Incompatible/)
  assert.throws(()=>motionIndex([group,group]),/Duplicate/)
  for(const patch of [{id:7},{frames:1},{bones:2},{fps:24}]){
    assert.throws(()=>motionIndex([{...group,clips:[{...clip,weapon:{...clip.weapon,...patch}}]}]),/paired/)
  }
  assert.throws(()=>motionIndex([{...group,clips:[{...clip,weapon:null}]}]),/paired/)
})
test('axis-compatible retarget uses rest deltas, not source length or absolute rotation',()=>{
  const target=skeleton({parents:[-1,0],bind:new Float32Array([...identity,...identity]),up:'Y',unit:1})
  const config={source:rig,target,sourceRest:new Float32Array([0,0,0,0,1,0,0]),targetRest:new Float32Array([...joint(0),...joint(2)]),map:[-1,0]}
  const out=retargetLocal(config,new Float32Array([...config.sourceRest,...joint(3)]))
  assert.deepEqual([...out.slice(0,14)].map(x=>x||0),[...config.targetRest])
  assert.equal(out[21],2)
  assert.equal(out[25],-1)
  assert.throws(()=>retargetLocal({...config,map:[0,1]},out),/map/)
  assert.throws(()=>skeleton({parents:[0],bind:identity,up:'Y',unit:1}),/Parents/)
})
