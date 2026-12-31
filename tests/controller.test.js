import test from 'node:test'
import assert from 'node:assert/strict'
import {compileAnimationController,compilePoseTransitions,createPoseSampler,compilePoseLayers,createPosePipeline} from '@astra/engine/animation'
import {compileTrack,createTrackCursor} from '@astra/engine/timeline'
const rig=[-1,0,1,2,0]
const pose=(leg=0,arm=0)=>new Float32Array([
  0,0,0,0,0,0,1, 0,arm,0,0,0,0,1, 1,0,0,0,0,0,1,
  1,0,0,0,0,0,1, leg,0,0,0,0,0,1])
const factory=compileAnimationController({
  base:{initial:'rest',states:[{name:'run',rate:2,fade:.2,clip:0,when:x=>x.run,
    events:[{at:.2,id:'foot'}]},{name:'rest',when:()=>true}]},
  arms:{initial:'empty',states:[{name:'hurt',when:x=>x.hurt,priority:10,interrupt:true},
    {name:'wave',duration:.25,loop:false,priority:3,events:[{at:.2,id:'voice'}]},
    {name:'tap',duration:.1,loop:false},{name:'empty',when:()=>true}]}
})
test('independent actors, concurrent layers, rate-independent fade and observational inspection',()=>{
  const events=[],a=factory((event,state,cycle,layer)=>events.push([layer,event.id])),b=factory()
  a.step(.1,{run:true})
  assert.equal(a.layers.base.weight,.5)
  assert.equal(a.layers.base.time,.2)
  assert.equal(b.layers.base.state,'rest')
  const info=a.inspect()
  info.base.previous.state='fake'
  assert.equal(a.inspect().base.previous.state,'rest')
  assert.deepEqual(events,[['base','foot']])
  assert.equal(factory.layers.arms[0].name,'hurt')
  assert.throws(()=>a.step(-1,{}))
  assert.throws(()=>compileAnimationController({a:{initial:'a',states:[{name:'a'},{name:'a'}]}}))
})
test('one-shot priority, restart, interrupt, stop and natural return',()=>{
  const events=[],p=factory(e=>events.push(e.id))
  p.play('arms','wave');p.step(.12,{})
  assert.equal(p.play('arms','tap'),false)
  p.play('arms','wave');p.step(.12,{})
  assert.equal(p.layers.arms.time,.12)
  p.step(.1,{hurt:true})
  assert.equal(p.layers.arms.state,'hurt')
  p.step(.1,{})
  assert.equal(p.layers.arms.state,'empty')
  assert.deepEqual(events,[])
  p.play('arms','wave');p.step(.3,{})
  assert.equal(p.inspect().arms.ended,true)
  p.step(.01,{})
  assert.equal(p.layers.arms.state,'empty')
  assert.deepEqual(events,['voice'])
  p.play('arms','wave');p.stop('arms');p.step(.3,{})
  assert.deepEqual(events,['voice'])
  assert.throws(()=>p.play('arms','empty'))
})
test('cached transition sources are independent and rebase on the actual blended pose',()=>{
  const make=compilePoseTransitions(rig,{leg:{bones:[4]},arm:{branches:[1]}})
  const a=make()
  const step=(p,l,w,u,v)=>a.step(p,{leg:{state:l,weight:w},arm:{state:u,weight:v}})
  step(pose(),'idle',1,'free',1)
  const x=step(pose(10,8),'run',.5,'wave',.25)
  assert.deepEqual([x[28],x[8]],[5,2])
  x[8]=500
  const y=step(pose(10,6),'run',.75,'hold',.5)
  assert.deepEqual([y[28],y[8]],[7.5,4])
  a.reset()
  assert.equal(step(pose(4,0),'run',0,'free',0)[28],4)
})
test('bound clip, bilinear sampling, layered adjustment and last-pass IK',()=>{
  const clips=[0,2,4,6].map(v=>({n:2,data:new Float32Array([...pose(v),...pose(v+1)])}))
  const sampler=createPoseSampler(clips,5),dst=pose()
  const control=factory()
  control.step(.1,{run:true})
  control.sample('base',sampler,dst,{fps:2})
  assert.ok(Math.abs(dst[28]-.4)<1e-6)
  sampler.cell(dst,[0,1,2,3],.5,.5,{frame:0})
  assert.equal(dst[28],3)
  const layers=compilePoseLayers(rig,{arm:{branches:[1]}})
  const pipeline=createPosePipeline(rig,{layers,contacts:{hand:{tip:3,fadeIn:0}}})
  const hit=pipeline.step(dst,.1,{inputs:{arm:{pose:pose(5,1)}},adjust:p=>{
    assert.equal(p[8],1);p[8]=0
  },targets:{hand:{point:[1,1,0],pole:[1,0,0]}}})
  assert.ok(hit.hits.hand.error<1e-5)
  assert.equal(dst[28],3)
  pipeline.reset()
  assert.equal(pipeline.step(pose(),.1).hits.hand,null)
})
test('notify cursors handle loops, repeated frames, interruption and discontinuity independently',()=>{
  const track=compileTrack({duration:10,markers:[{id:'a',at:0},{id:'b',at:4}]})
  const c=createTrackCursor(),events=[]
  const step=(t,opts={loop:true,absolute:true})=>c.step(track,t,{duration:10,...opts},e=>events.push(e))
  step(0);step(4);step(4);step(14)
  assert.deepEqual(events,['a','b','a','b'])
  assert.equal(step(80),false)
  assert.equal(step(70),false)
  step(4,{serial:2});step(4,{serial:2})
  c.reset();step(4,{start:3})
  assert.deepEqual(events,['a','b','a','b','a','b','b'])
})

import {samplePoseRows,createLimbIK,samplePose} from '@astra/engine/animation'
test('single channel command, repeat policy and actor isolation',()=>{
  const states=[{name:'idle'},{name:'strike',duration:.25,loop:false,fade:.1,events:[{at:.125,id:'hit'}]}]
  for(const restart of ['never','ended','always']){
    const factory=compileAnimationController({body:{initial:'idle',states,select:c=>c?.key,restart}})
    let hits=0
    const a=factory.single(()=>hits++),b=factory.single(null,'strike')
    const strike={key:'strike'}
    assert.equal(a.step(.125,strike),a)
    assert.equal(a.instance,2)
    assert.equal(hits,1)
    a.step(.125,strike)
    assert.equal(a.ended,restart!=='always')
    a.step(.125,strike)
    assert.equal(hits,restart==='never'?1:restart==='always'?3:2)
    assert.equal(a.inspect().body.time,a.time)
    assert.equal(b.time,0)
    assert.throws(()=>a.step(0,{key:'missing'}))
  }
})
test('whole transitions capture visual corrections and preserve interrupted pose',()=>{
  const make=compilePoseTransitions(rig,{body:{whole:true}})
  const a=make(),b=make()
  function advance(t,k,w,capture){
    const dst=pose(8)
    t.step(dst,{body:{state:k,weight:w,capture}})
    return dst[28]
  }
  assert.equal(advance(a,0,1),8)
  assert.equal(advance(a,1,.25,p=>p[28]=0),2)
  assert.equal(advance(a,2,.5),5)
  assert.equal(advance(b,2,.5),8)
  a.reset()
  assert.equal(advance(a,2,0),8)
})
test('stateless local constraints match direct solves and exact clip samples normalize on request',()=>{
  const p=pose(),q=p.slice(),point=[1,1,0],pole=[0,1,0]
  createLimbIK(rig,3)(q,point,pole)
  const pipe=createPosePipeline(rig,{limbs:{grip:3}})
  pipe.step(p,0,{targets:{grip:{point,pole}}})
  assert.deepEqual(p,q)
  const fresh=pose()
  pipe.step(fresh,0)
  assert.deepEqual(fresh,pose())
  fresh[6]=2
  assert.equal(samplePose(q,fresh,1,0)[6],2)
  assert.equal(samplePose(q,fresh,1,0,true,true)[6],1)
})
test('baked palette clamps, wraps, blends across rows and decimates only display',()=>{
  const clip={first:80,n:6},out={}
  assert.deepEqual(samplePoseRows(out,clip,5.25,{loop:true}),{row:85,next:80,weight:.25})
  assert.deepEqual(samplePoseRows(out,clip,9),{row:85,next:85,weight:0})
  assert.deepEqual(samplePoseRows(out,clip,5.5,{stride:4,interpolate:false}),{row:84,next:85,weight:0})
  assert.deepEqual(samplePoseRows(out,clip,2.5,{previous:0,weight:.75}),{row:82,next:0,weight:.25})
  assert.throws(()=>samplePoseRows(out,clip,0,{stride:0}))
})
