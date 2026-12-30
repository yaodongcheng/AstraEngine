// Optional wall-clock markers. Covers command generation and any driver wait,
// not just JS arithmetic. Keep query times and completion records independent.
module.exports=function trace(change,before){
 // Record completion of work submitted before a fence. A poll on a
 // later animation frame only bounds latency, it cannot time GPU work.
 before(' const p=stats.performance={gpuMs:null',` const observeQueue=paramsK.has('observeQueue')
 const flushGPU=paramsK.has('flushGPU')
 const fences=[]
 if(observeQueue)stats.queueProbe={frame:0,pending:0,peak:0,miss:0,ready:0,depth:[],waitFrames:[],age:[]}
 function pollQueue(){
  const q=stats.queueProbe
  q.frame++
  while(fences.length){
   const head=fences[0]
   if(gl.getSyncParameter(head.sync,gl.SYNC_STATUS)!==gl.SIGNALED)break
   fences.shift();gl.deleteSync(head.sync)
   q.waitFrames.push(q.frame-head.frame)
   q.age.push(performance.now()-head.start)
   q.ready++
   if(q.age.length>1800){q.age.shift();q.waitFrames.shift()}
  }
  q.pending=fences.length
  q.peak=Math.max(q.peak,q.pending)
  q.depth.push(q.pending)
  if(q.depth.length>1800)q.depth.shift()
 }`)
 before('     if(gl.getParameter(ext.GPU_DISJOINT_EXT)){','     if(observeQueue)pollQueue()')
 before('     p.cpuMs=start?performance.now()-start:null',`     if(ext&&observeQueue){
      const q=stats.queueProbe,sync=fences.length<8?gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0):null
      if(sync)fences.push({sync,frame:q.frame,start:performance.now()})
      else q.miss++
     }
     if(flushGPU)gl.flush()`)
 before('   if(overheadReady&&shadowKey&&localKey)counter.begin()',`   const frameTrace=paramsK.has('trace')?{last:performance.now()}:null
   const markCPU=key=>{const t=performance.now();frameTrace[key]=t-frameTrace.last;frameTrace.last=t}`)
 const mark=(anchor,key)=>before(anchor,'   if(frameTrace)markCPU("'+key+'")')
 mark('   move(Math.min(.08,dt*.001))','readback')
 mark('   contact(Math.min(.08,dt*.001))','simulation')
 mark('   keepCover.prepare(eye,viewYaw)','climate')
 mark('   scatterGrass(list,eye,fr,stats)','partSelection')
 mark('   const center=[Math.round(eye[0]/12)','grass')
 mark('   const soilPages=nearSoil.update(eye)','world')
 mark('people.prepare(life,fr,pixels,','soil')
 mark('for(const c of clusters)if(visible(mf,c))for(const obj of c.items){','characterPrep')
 mark('   scene(mirrored,reflectedEye,mirror.fb','mirrorSelect')
 mark('people.show(mirrored,reflectedEye,water)','mirrorSubmit')
 mark('scene(camera.matrix,eye,target.aa?.fb||target.fb,w,h,false)','mirrorActors')
 mark('   u=soilPass.loc;scene(camera.matrix','mainBuildings')
 mark('people.show(camera.matrix,eye,-500)','groundDraw')
 mark('life.incident.draw(camera.matrix,eye,viewYaw,pitch)','mainActors')
 before('   counter.end(dt,list.length)',`   if(frameTrace){
    markCPU("resolve")
    delete frameTrace.last
    stats.trace={...frameTrace,clusters:stats.clusters,candidates:stats.candidates,reflections:silhouettes.length,buildings:list.length,mirrorArea:stats.mirrorArea,mirrorTriangles:stats.reflectionTriangles}
   }`)
}
