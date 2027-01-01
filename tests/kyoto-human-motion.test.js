import {test} from 'node:test'
import assert from 'node:assert/strict'
import {townPlayer,townPivot} from '../tools/kyoto-actor/town-player.js'
import * as anim from '../src/animation.js'
import {gzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'

test('A rotated pivot is restored after blending, including a half turn',()=>{
 const keys=Float32Array.of(1,0,0,0,0,0,1,-1,0,0,0,0,1,0)
 for(let i=0;i<14;i+=7){
  const p=keys.subarray(i,i+7)
  townPivot(p,p,[1,0,0],-1)
 }
 const sample=new Float32Array(7)
 anim.samplePose(sample,keys,2,.5)
 const solved=townPivot(new Float32Array(7),sample,[1,0,0])
 assert(Math.abs(solved[0])<1e-6&&Math.abs(solved[1]-1)<1e-6)
 assert.equal(sample[1],0)
})
test('A cached actor cannot move another actor, a close view or the animation clock',async()=>{
 const human={n:1,names:['root'],parents:[-1],index:{root:0},hash:'test',
  bind:Float32Array.of(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),rest:Float32Array.of(0,0,0,0,0,0,1)}
 const clips=Array.from({length:49},(_,i)=>({name:'m'+i,aliases:i<3?['a'+i]:[],frames:3,duration:1/30}))
 const data=new Float32Array(clips.flatMap(()=>[0,0,0,0,0,0,1,1,0,0,0,0,0,1,2,0,0,0,0,0,1]))
 const bank={manifest:{clips,human:'test'},data:gzipSync(Buffer.from(data.buffer)).toString('base64'),pivots:[0,0,0]}
 await assert.rejects(townPlayer(anim,{...human,hash:'other'},bank),/Different human/)
 const p=await townPlayer(anim,human,bank),actor={motion:'m0',motionTime:1/40}
 assert.equal(p.level(actor,24,false),0)
 assert.equal(p.level(actor,7,true),0)
 assert.equal(p.level(actor,7,false),2)
 const shared=p.sample(actor,0,false,2)
 shared[12]=99
 assert.equal(p.sample({...actor},0,false,2)[12],0)
 assert.equal(p.poseStats.hits,1)
 assert.equal(p.sample(actor,.01)[12],1.5)
 assert.equal(actor.motionTime,1/40)
})
test('The retired reverse JP56 conversion stops before asset loading',()=>{
 const r=spawnSync(process.execPath,['tools/face-fit/street-lod.cjs','r158x','jp56'],{
  encoding:'utf8',env:{...process.env,MESHOPT_SIMPLIFIER:'missing-for-negative-test'}})
 assert.notEqual(r.status,0)
 assert.match(r.stderr,/r158 withdrawn/)
})
