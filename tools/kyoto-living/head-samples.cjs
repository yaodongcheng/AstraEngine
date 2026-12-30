// Diagnostic only. Replay the omitted triangles with the actual shader, palette,
// poses, raster state and instance IDs. Count passing samples without writing to
// the framebuffer. Never time this workload as a baseline.
const assert=require('node:assert/strict')
module.exports=async({p,key,shot,wait,log})=>{
 await p.evaluate(()=>{
  const proto=document.querySelector('#view').getContext('webgl2'),raw=proto.drawElementsInstanced
  const replay=WebGL2RenderingContext.prototype.drawElementsInstanced
  const body=new URLSearchParams(location.search).has('panelAudit')
  const starts=new Map(body?templeStats.people.layerLists.flatMap(q=>q.ranges.filter(r=>r.hidden).map(r=>[r.start+':'+r.count,r])):
   templeStats.people.headRanges.flat().filter(Boolean).map(n=>[n*4,{probe:0,hidden:n}]))
  if(body){
   const check=new Map()
   for(const q of templeStats.people.layerLists)for(const r of q.ranges)if(r.hidden){
    if(check.has(r.start+':'+r.count))throw Error('Ambiguous audit range')
    check.set(r.start+':'+r.count,r)
    if(!Number.isFinite(r.probe))throw Error('Missing discarded range')
   }
  }
  if(!starts.size)throw Error('Missing head offsets')
  const state=window.headSamples={rows:[],pending:[],left:0,mark:'',stop:null}
  function collect(){
   state.pending=state.pending.filter(({gl,q,r})=>{
    if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return true
    r.passed=gl.getQueryParameter(q,gl.QUERY_RESULT)
    gl.deleteQuery(q)
    return false
   })
  }
  proto.drawElementsInstanced=function(mode,count,type,start,amount){
   const gl=this
   const removed=starts.get(body?start+':'+count:start)
   if(state.left>0&&removed&&type===(body?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT)){
    const program=gl.getParameter(gl.CURRENT_PROGRAM)
    if(gl.getUniformLocation(program,'poseMap')!==null&&gl.getUniformLocation(program,'profiles')!==null){
     if(gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))throw Error('Already testing coverage')
     const color=gl.getParameter(gl.COLOR_WRITEMASK),depth=gl.getParameter(gl.DEPTH_WRITEMASK)
     const r={mark:state.mark,frame:templeStats.frames,amount,triangles:removed.hidden/3*amount,mask:removed.mask,
      pass:gl.getUniformLocation(program,'walkLight')!==null?(gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE)?'main':'reflection'):'shadow',start}
     const q=gl.createQuery()
     gl.colorMask(false,false,false,false);gl.depthMask(false)
     gl.beginQuery(gl.ANY_SAMPLES_PASSED,q)
     replay.call(gl,mode,removed.hidden,type,removed.probe,amount)
     gl.endQuery(gl.ANY_SAMPLES_PASSED)
     gl.colorMask(...color);gl.depthMask(depth)
     state.rows.push(r);state.pending.push({gl,q,r})
     state.left--
    }
   }
   return raw.call(this,mode,count,type,start,amount)
  }
  state.collect=collect
  state.stop=()=>{proto.drawElementsInstanced=raw;state.left=0}
 })
 await key('h')
 for(const id of ['still','walking','reverse']){
  if(id==='walking'){
   await p.evaluate(()=>{life.reset(200,'life');review.go(0)})
   await p.keyboard.down('w');await wait(2190);await p.keyboard.up('w')
  }else if(id==='reverse'){
   await p.mouse.move(392,355);await p.mouse.down()
   await p.mouse.move(1180,356,{steps:27});await p.mouse.up()
  }
  await p.evaluate(mark=>Object.assign(window.headSamples,{left:114,mark})&&null,id)
  await p.waitForFunction(()=>headSamples.left===0,null,{timeout:6500}).catch(async e=>{
   log.aborted=await p.evaluate(()=>({rows:headSamples.rows,left:headSamples.left}))
   throw e
  })
  await shot(id,145)
 }
 await p.evaluate(()=>headSamples.stop())
 await p.waitForFunction(()=>{headSamples.collect();return headSamples.pending.length===0})
 log.samples=await p.evaluate(()=>headSamples.rows)
 const q=log.samples
 for(const pass of ['main','shadow','reflection'])console.log(pass,q.filter(r=>r.pass===pass).length)
 console.log(q.length,q.reduce((s,r)=>s+r.triangles,0),q.filter(r=>r.passed).length)
 assert(q.length===342&&q.every(r=>r.passed===false||r.passed===0))
 assert.equal(new Set(q.map(r=>r.pass)).size,3)
}
