// Fresh, offline Chrome for each resolution. Capture at rAF cadence, without screenshots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const [pw,dir,run='pilot',widths='1280,1920',levels='0,78,all',modes='life',seconds='6',options='']=process.argv.slice(2)
const out=path.join(dir,run)
fs.mkdirSync(out)
function metrics(rows){
 const v=rows.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length
 if(!n)return null
 const sum=v.reduce((a,b)=>a+b,0)
 return {n,mean:sum/n,p95:v[Math.ceil(.95*n)-1],p99:v[Math.ceil(.99*n)-1],max:v[n-1],over:v.filter(x=>x>1000/60).length,over17:v.filter(x=>x>17).length}
}
function summary(data){
 const {frames,gpu}=data,m={}
 for(const key of Object.keys(frames[0]))m[key]=metrics(frames.map(x=>x[key]))
 const high=frames.map(f=>f.dt).sort((a,b)=>b-a).slice(0,Math.ceil(frames.length/100))
 return {fps:1000/m.dt.mean,low:1000/metrics(high).mean,ms:m,gpu:metrics(gpu),split:data.split&&Object.fromEntries(Object.keys(data.split[0]||{}).map(k=>[k,metrics(data.split.map(x=>x[k]))]))}
}
async function test(w){
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 const file=path.join(dir,'京之町.html')
 const errors=[],query='?clean&light=0&hour=10.9'+(options?'&'+options:'')
 const write=(key,data)=>fs.writeFileSync(path.join(out,w+'-'+key+'.json'),JSON.stringify(data),{flag:'wx'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:w,height:w*9/16}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text())})
  const began=Date.now()
  await p.goto(pathToFileURL(file).href+query,{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>55,null,{timeout:90000})
  const meta=await p.evaluate(()=>{const {device,msaa,width,height,people,performance,cityBuffers}=templeStats;return {device,msaa,width,height,people,performance,cityBuffers}})
  write('meta',{...meta,browser:b.version(),startupMs:Date.now()-began,query,sha:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')})
  assert.equal(meta.msaa,4);assert.equal(meta.width,w);assert.equal(meta.height,w*9/16);assert.match(meta.device,/4060 Ti/)
  for(const n of levels.split(','))for(const mode of modes.split(',')){
   const spin=mode==='spin',run=mode==='run'
   if(spin){await p.mouse.move(.14*w,w*.27);await p.mouse.down()}
   if(run){await p.keyboard.down('Shift');await p.keyboard.down('w')}
   let active=true
   // Generate real pointer motion. Event dispatch and delivery are part of this stress test.
   const rotate=spin?(async()=>{
    await p.waitForTimeout(2400)
    const t=Date.now()
    while(active){
     const dt=(Date.now()-t)*.001
     await p.mouse.move(w*(.5-.36*Math.cos(dt*5.5)),w*(.27+.058*Math.sin(3*dt)))
     await p.waitForTimeout(14)
    }
   })():null
   const data=await p.evaluate(async({n,mode,duration})=>{
    const s=templeStats
    life.trail=null
    life.reset(n==='all'?null:+n,['pose','still','walk'].includes(mode)?mode:'life')
    review.go(0)
    if(mode==='alarm'){life.incident.start();life.incident.watch()}
    if(mode==='cross')review.run(4)
    if(mode==='port')window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV'}))
    const delay=t=>new Promise(r=>setTimeout(r,t))
    await delay(2700)
    const frames=[],gpu=[],start=performance.now(),eye=s.eye.slice()
    let prev=s.frames,stamp=s.gpuSerial||0,last
    const wake0=structuredClone(s.wake),info0=structuredClone(life.info)
    const queued0=s.queueProbe&&structuredClone(s.queueProbe)
    let dist=0,turn=0,stoppedAt=null,xyz=review.coords()
    const measures=[],segments=s.split?[]:null
    if(s.split)s.split.length=0
    await new Promise(resolve=>{
     const sample=t=>{
      if(s.frames!==prev){
       const a=s.people,k=s.performance,i=life.info
       if(last!=null){
        const dt=t-last
        const water=s.wake?.crowd
        frames.push({dt,cpu:k.cpuMs,ai:i.aiMs,route:i.routeMs,avoid:i.avoidMs,pose:a.animationMs,face:a.faceMs,updated:a.updated,expressions:a.faceActive,visible:a.visible,submitted:a.submitted,logic:i.logic,local:i.local,draws:k.calls,tri:k.triangles,peopleCalls:a.draws,peopleTri:a.triangles,upload:a.uploadBytes,bones:a.bones,missing:s.missing,heap:performance.memory?.usedJSHeapSize,resident:s.resident,blocked:i.blocked,waiting:i.waiting,cache:i.cache,frame:s.frames})
        Object.assign(frames.at(-1),{contact:i.contactMs,ground:i.groundMs,contacts:i.contacts,floors:i.floors,impacts:i.impacts,offTicks:i.offTicks,waves:water?.active,splash:water?.drops,waveCPU:water?.cpuMs})
        Object.assign(frames.at(-1),{viewTri:a.viewTri,shadowTri:a.shadowTri,mirrorTri:a.mirrorTri,mirrored:a.reflected,casters:a.casting,bufferFloor:k.bufferFloor,localOpen:i.open,wet:i.wet,deliveries:i.deliveries,walking:life.near.reduce((n,a)=>n+(a.speed>.08),0)})
        const q=review.coords(),angle=q[3]-xyz[3]
        if(s.trace)for(const [key,value] of Object.entries(s.trace))frames.at(-1)['trace_'+key]=value
        dist+=Math.hypot(q[0]-xyz[0],q[1]-xyz[1])
        turn+=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))
        xyz=q
        const r=review.report()
        if(mode==='cross'&&!r.tour&&stoppedAt===null)stoppedAt=t-start
        Object.assign(frames.at(-1),{x:q[0],y:q[1],z:q[2],yaw:q[3],dist,turn,seg:r.seg,fire:i.firePower,fleeing:i.fleeing,smoke:i.sprites,footprints:i.steps,cacheRows:s.soilTiles?.bytes,ruts:life.wheels.tiles.size})
        if(!measures.length||t-start>measures.at(-1).t+2500)measures.push({t:t-start,coord:q,dist,turn,route:r,info:{...i},p:{...a},heap:performance.memory?.usedJSHeapSize,resident:s.resident,floor:k.bufferFloor,tiles:{...s.soilTiles},ground:s.groundBuffers,missing:s.missing})
       }
       prev=s.frames;last=t
       for(let j=(s.gpuResults?.length||0)-1;j>=0&&s.gpuResults[j][0]>stamp;j--){if(j===0||s.gpuResults[j-1][0]<=stamp){for(let k=j;k<s.gpuResults.length;k++)gpu.push(s.gpuResults[k][1]);break}}
       stamp=s.gpuSerial||0
       if(segments&&s.split.length){
        segments.push(...s.split)
        s.split.length=0
       }
      }
      if(t-start>=duration*1000||stoppedAt!==null&&t-start-stoppedAt>=3000)resolve()
      else requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
    })
    return {n,mode,duration,eye,eyeEnd:s.eye,climate:s.climate,info0,wake0,info:life.info,wake:s.wake,people:s.people,frames,gpu,queued0,queued:s.queueProbe,split:segments,failures:s.failures,dist,turn,route:review.report(),stoppedAt,measures,failedRoutes:life.failures,events:life.incident.events,traffic:life.traffic?.(),cityBuffers:s.cityBuffers}
   },{n,mode,duration:+seconds})
   active=false
   if(spin){await rotate;await p.mouse.up()}
   if(run){await p.keyboard.up('w');await p.keyboard.up('Shift')}
   const key=n+'-'+mode,res=summary(data)
   write(key,{...data,summary:res})
   console.log(w,key,res.fps.toFixed(2),res.low.toFixed(2),'P95 dt/cpu/gpu/ai/anim',...[res.ms.dt,res.ms.cpu,res.gpu,res.ms.ai,res.ms.pose].map(x=>x?.p95.toFixed(2)),'peak',res.ms.dt.max,'seen',res.ms.visible.max,'logic',res.ms.logic.max)
   assert(data.frames.length>10);assert(!data.failures.length);assert(!errors.length)
   if(n!=='all')assert.equal(res.ms.logic.max,+n)
  }
 }finally{write('errors',errors);await b.close()}
}
;(async()=>{for(const w of widths.split(','))await test(+w)})()
