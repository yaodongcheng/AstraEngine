import test from 'node:test'
import assert from 'node:assert/strict'
import {createSweep,closestSegments,segmentBox2} from '@astra/engine/geometry'
import {createFixedClock,createRandom,createEventTrace} from '@astra/engine/simulation'
import {compileTrack,overlapsWindow} from '@astra/engine/timeline'
import {createCommandBuffer,radialStick,triggerPressed} from '@astra/engine/input'
import {createGridPlanner,createSpatialGrid} from '@astra/engine/navigation'
import {weightedChoice,turnTowards,followVelocity,rotatePlanar,presentationAlpha,createSlots} from '@astra/engine/motion'
import {createPoseWriter,animationGraph,rootDelta,samplePose} from '@astra/engine/animation'
import {createCoverageField} from '@astra/engine/elements'
import {createAbilities} from '@astra/engine/abilities'
import {createTrail} from '@astra/engine/effects'
import {createViewRig} from '@astra/engine/controls'

const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const edge=(h,x0=-.5,x1=.5)=>({a0:[x0,h,-.4],b0:[x0,h,.4],a1:[x1,h,-.4],b1:[x1,h,.4],radius:.024})
const origin=[0,0,0],sphere={a0:origin,a1:origin,b0:origin,b1:origin,radius:.216}
test('continuous sweep covers analytical crossings and exposes uncertainty',()=>{
  const sweep=createSweep(),out={}
  near(sweep(out,edge(0),sphere).t,.26)
  assert.equal(out.status,'hit')
  near(out.u,.5)
  near(out.nx,-1)
  assert.equal(sweep(out,edge(.2399),sphere).status,'hit')
  near(out.t,.5-Math.sqrt(.24**2-.2399**2),1e-5)
  assert.equal(sweep(out,edge(.2405),sphere).status,'miss')
  assert.equal(sweep(out,edge(.242),sphere).status,'miss')
  assert.equal(sweep(out,edge(.2399),sphere,{iterations:2}).status,'uncertain')
  assert.equal(sweep(out,edge(0),sphere,{maxT:.1}).status,'miss')
  assert.equal(sweep(out,edge(0,0,0),sphere).t,0)
  near(sweep(out,edge(0),{...sphere,a1:[-.5,0,0],b1:[-.5,0,0]}).t,.26/1.5)
  assert.throws(()=>sweep(out,edge(0),{...sphere,radius:-1}))
})
test('closest segments include reversed, parallel and collapsed axes and local slabs',()=>{
  const a=[1,0,0],b=[-1,0,0],out={}
  near(closestSegments(out,a,b,b,a).distanceSq,0)
  near(closestSegments(out,a,a,b,b).distanceSq,4)
  near(closestSegments(out,origin,[0,.000001,0],[0,.0000005,0],[0,.0000005,0]).u,.5)
  assert.equal(segmentBox2(-2,0,2,0,1,1),.25)
  assert.equal(segmentBox2(0,2,0,2,1,1),null)
  assert.equal(segmentBox2(1,1,1,1,1,1),0)
})
test('one second of mixed display rates gives the same fixed simulation',()=>{
  for(const rate of [30,60,90,120,144]){
    const c=createFixedClock({hz:120,epsilon:1e-10})
    let slow=0
    for(let i=0;i<rate;i++)c.advance(1/rate,1,(_,n)=>{if(!(n%4))slow++})
    assert.equal(c.index,120)
    assert.equal(slow,30)
    near(c.alpha,0)
  }
  const c=createFixedClock({hz:10,maxSteps:1})
  near(c.advance(1,1,()=>{}).droppedSeconds,.85)
  near(c.alpha,.5)
  c.stepOnce(()=>{})
  assert.equal(c.index,2)
  c.reset()
  assert.equal(c.index,0)
  assert.throws(()=>c.advance(-1,1,()=>{}))
})
test('trace detaches input and random streams resume independently',()=>{
  const a=createRandom(2),b=createRandom(2),trace=createEventTrace(2),p=[1]
  trace.record(0,'a',p);trace.record(1,'b',p);p[0]=2;trace.record(1,'c',p)
  assert.deepEqual(trace.snapshot().map(e=>[e.seq,e.data[0]]),[[1,1],[2,2]])
  const old=a.state
  b.next();b.next()
  const n=a.next()
  a.reset(old);assert.equal(a.next(),n)
})
test('crossed windows and seam events, graph reentry and independent fade',()=>{
  const t=compileTrack({duration:1,markers:[{id:1,at:1},{id:0,at:0}],windows:[{id:2,on:.1,off:.2}]})
  const ids=[],spans=[]
  t.visit({from:0,to:.3,entering:true,cycles:1},id=>ids.push(id),(...s)=>spans.push(s))
  assert.deepEqual(ids,[0,1,0])
  assert.deepEqual(spans,[[2,.1,.2,false,0],[2,.1,.2,false,1]])
  assert.equal(overlapsWindow(.2,.3,.1,.2),false)
  const g=animationGraph({initial:'a',states:{a:{duration:1}},edges:[{from:'a',to:'a',when:()=>true,fade:1}]})()
  g.step(0,null,.5)
  assert.equal(g.instance,2);assert.equal(g.time,0);assert.equal(g.weight,.5)
  assert.throws(()=>compileTrack({duration:1,windows:[{on:.5,off:.4}]}))
})
test('buffer stable priority, freeze, inclusive expiry, replacement, one consumption',()=>{
  const q=createCommandBuffer({capacity:2,compare:(a,b)=>b-a})
  q.push(2,1);q.push(1,1);q.push(3,1,{inclusive:true})
  q.advance(0);assert.deepEqual(q.values(),[3,2])
  assert.equal(q.consume(v=>v===2),true)
  assert.equal(q.consume(v=>v===2),false)
  q.advance(1);assert.equal(q.first,3)
  q.advance(1);assert.equal(q.length,0)
  q.push(2);q.push(4,1,{replace:true})
  q.advance(1);assert.equal(q.length,0)
  assert.equal(triggerPressed(.3,false),false);assert.equal(triggerPressed(.3,true),true)
  near(Math.hypot(...radialStick(1,1)),1)
})
test('arbitrary rig, relative skin matrices, raw sockets and root cycle travel',()=>{
  const id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],out=new Float32Array(96)
  const pose=new Float32Array([1,0,0,0,0,1,1, 2,0,0,0,0,0,1])
  const writer=createPoseWriter([-1,0],[...id,...id],[1])
  writer.write(out,1,pose)
  near(out[48+32+12],1);near(out[48+32+13],2)
  assert.throws(()=>createPoseWriter([1,0],[...id,...id]))
  const sample=new Float32Array(7)
  near(samplePose(sample,pose,2,1.5,true)[0],1.5)
  near(samplePose(sample,pose,2,1.5)[0],2)
  assert.deepEqual(rootDelta([0,0],[1,2,3,5,5,8],1.5,.5,1),[2,3])
})
test('continuous field uses cell centres, saturates and drains dirty bounds once',()=>{
  const f=createCoverageField({width:4,height:4,origin:[-2,-2]})
  const pen={along:1,across:.5,strength:.5}
  f.stamp(.5,.5,pen);f.stamp(.5,.5,pen)
  assert.equal(f.sample(.5,.5),192/255)
  assert.deepEqual(f.takeDirty(),{left:2,right:2,bottom:2,top:2})
  assert.equal(f.takeDirty(),null);f.clear();assert.equal(f.sample(.5,.5),0)
})
test('borrowed matrix buffers preserve inverse bind transforms and raw sockets',()=>{
  const id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],inverse=id.slice()
  inverse[12]=-2
  const targets=[id.slice(),id.slice()]
  const w=createPoseWriter([-1,0],[...id,...inverse],[1],targets)
  const dst=new Float32Array(w.stride)
  w.write(dst,0,[1,2,3,0,0,0,1,2,0,0,0,0,0,1])
  assert.deepEqual([...dst.slice(28,32)],[1,2,3,1])
  assert.deepEqual([...dst.slice(44,48)],[3,2,3,1])
  assert.deepEqual(targets[1].slice(12),[3,2,3,1])
})
test('ring trail handles out-of-order expiry and overwrites the oldest sample',()=>{
  const t=createTrail(3),p=[1],seen=[]
  t.push(0,p);t.push(1,p,6);p[0]=2;t.push(2,p,1);t.push(3,p,6)
  t.expire(3);t.visit(e=>seen.push(e[0]))
  assert.deepEqual(seen,[1,2]);t.clear();assert.equal(t.size,0)
})
test('read-only shot inspection, selective cancellation and camera reset',()=>{
  const a=createAbilities(),[id]=a.cast(1,{delay:1,payload:{x:2}},[{origin,position:origin}])
  a.inspect(id).payload.x=3
  assert.equal(a.inspect(id).payload.x,2)
  assert.equal(a.cancelWhere(s=>!s.started),1);assert.equal(a.size,0)
  const r=createViewRig({overheadPitch:Math.PI/6,overheadDistance:10})
  r.setMode('overhead');r.step(0,origin);r.reset()
  const v=r.step(0,[9,0,0]);near(v.eye[2]-v.center[2],5);near(v.center[0],9)
})
test('weighted grid routing, corner blocking, budget and edge overrides',()=>{
  const plan=createGridPlanner(3,3,[1,1,1,1,1,1,1,1,1])
  assert.deepEqual(plan(0,8).path,[0,4,8])
  assert.equal(plan(0,8,{budget:1}).status,'budgetExceeded')
  assert.equal(plan(0,8,{extra:(_,k)=>k===4?20:0}).path.includes(4),false)
  assert.equal(createGridPlanner(2,2,[1,0,0,1])(0,3).status,'unreachable')
  assert.equal(createGridPlanner(1,3,[1,0,1])(0,2).status,'unreachable')
  assert.equal(createGridPlanner(3,2,[0,0,1,1,0,0])(2,3).status,'unreachable')
})
test('spatial visit order, movement, weighted selection and slots',()=>{
  const grid=createSpatialGrid(2),found=[]
  grid.add(1,0,1);grid.add(-1,0,2);grid.visit(0,0,2,i=>found.push(i));grid.clear()
  assert.deepEqual(found,[2,1])
  near(turnTowards(Math.PI,-Math.PI+.5,.1),Math.PI+.1)
  near(rotatePlanar([],1,0,Math.PI/2)[1],1)
  assert.deepEqual(followVelocity([],0,0,2,4,.5),[1,2])
  assert.equal(presentationAlpha(.3,1,3,0,1),null)
  assert.equal(weightedChoice([1,4],.5,x=>x),4)
  const s=createSlots(1)
  assert.ok(s.reserve(1));assert.ok(!s.reserve(2));s.release(1);assert.ok(s.available)
})
