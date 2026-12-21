import test from 'node:test'
import assert from 'node:assert/strict'
import {animationGraph,animationLOD,deformationThresholds,mixPose,blendCell,twoBoneIK} from '@astra/engine/animation'

test('projected pose error controls mesh selection',()=>{
  const levels=deformationThresholds([.01,.025,.1],2)
  assert.deepEqual(levels,[200,80,20])
  assert.equal(animationLOD(65,levels),2)
  assert.throws(()=>deformationThresholds([.03,.01],2))
})
test('60 Hz and 30 Hz hit the same frame markers at the seam',()=>{
  for (const fps of [30,60]) {
    const hits=[]
    const p=animationGraph({initial:'a',states:{a:{duration:1,loop:true,events:[{at:1}]}}})(e=>hits.push(e.at))
    for(let i=0;i<fps;i++)p.step(1/fps)
    assert.deepEqual(hits,[1])
    assert.equal(p.cycle,1)
  }
})

test('parent edges, priority, interruption, independent players and fades',()=>{
  const create=animationGraph({initial:'a/run',states:{
    'a/run':{duration:1,events:[{at:.8}]},'a/stop':{duration:1},b:{duration:1}},
    edges:[{from:'a',to:'a/stop',when:()=>true,exit:.5},
      {from:'*',to:'b',priority:1,when:x=>x,fade:.5}]})
  const a=create(()=>assert.fail()), b=create()
  a.step(.5).step(.25,true)
  assert.equal(a.state,'b')
  assert.deepEqual(a.previous,{state:'a/run',time:.5})
  assert.equal(a.weight,.5)
  assert.equal(a.step(.25).previous,null)
  assert.equal(b.time,0)
  assert.equal(b.step(.5).step(.1).state,'a/stop')
  assert.throws(()=>b.step(-1))
  assert.throws(()=>animationGraph({initial:'a',states:{a:{duration:0}}}))
})
test('seams, skipped frames and terminal events',()=>{
  for (const loop of [true,false]) {
    const log=[]
    const player=animationGraph({initial:'a',states:{a:{loop,duration:1,
      events:[{at:1},{at:0},{at:.5}]}}})((e,n,c)=>log.push([e.at,c]))
    player.step(0).step(2).step(.25)
    const first=[[0,0],[.5,0],[1,0]]
    assert.deepEqual(log,loop?[...first,[0,1],[.5,1],[1,1],[0,2]]:first)
    assert.equal(player.ended,!loop)
  }
})
test('masked and additive packed poses, quaternion sign and bilinear weights',()=>{
  const a=[1,0,0,0,0,0,1], b=[4,0,0,0,0,0,-1]
  assert.deepEqual(mixPose([],[],[],1),[])
  assert.deepEqual(mixPose([...a],a,b,1,[0]),a)
  assert.equal(mixPose([...a],a,b,.5,null,true)[0],3)
  assert.equal(blendCell([...a],[...a],[a,b,b,b],.5,.5)[0],3.25)
  assert.throws(()=>mixPose([],a,b,0))
})
test('limb reach, collinear pole and LOD hysteresis',()=>{
  const p=twoBoneIK([0,0,0],[1,0,0],[0,1,0],1,1)
  assert.ok(Math.abs(p.joint[1]-Math.sqrt(.75))<1e-6)
  assert.deepEqual(twoBoneIK([0,0,0],[4,0,0],[2,0,0],1,1).end,[2,0,0])
  assert.equal(animationLOD(98,[100,50],0),0)
  assert.equal(animationLOD(102,[100,50],1),1)
  assert.equal(animationLOD(40,[100,50],1),2)
})
