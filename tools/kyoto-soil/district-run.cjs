// Additional real-time traversal. Only use actual, hashed compressed pages.
const {resolve,join}=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const [pw,dir,id='r18f']=process.argv.slice(2)
const root=resolve(dir),d=JSON.parse(fs.readFileSync(join(root,id+'-zip-all/log.json')))
const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(d.file)).digest('hex')
assert.equal(sha,d.sha)
const foot=process.argv[5]==='walk'
const out=join(root,(foot?'foot-':'district-')+id+'.json')
assert(!fs.existsSync(out))
;(async()=>{
 const b=await require(resolve(pw)).chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[],report={id,sha,browser:b.version(),errors,trips:[]}
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(d.file).href+'?clean&light=0')
  await p.waitForFunction(()=>window.review?.ready()&&templeStats.frames>28,null,{timeout:90000})
  assert.equal(b.version(),d.browser)
  for(const point of [2,30,1]){
   await p.evaluate(i=>review.go(i-1),point)
   if(foot&&!await p.evaluate(()=>review.walking()))await p.keyboard.press('f')
   await p.waitForTimeout(1600)
   const props=await p.evaluate(()=>{const {eye,device,msaa,width,height}=templeStats;return {eye,device,msaa,width,height}})
   props.walking=await p.evaluate(()=>review.walking())
   if(foot)assert(props.walking)
   for(const f of ['device','msaa','width','height'])assert.equal(props[f],d.info[f])
   const [x,y]=d.frames['v'+point].eye
   assert(Math.hypot(props.eye[0]-x,props.eye[1]-y)<.03)
   let rows=[]
   for(const key of ['w','s']){
    await p.keyboard.down(key)
    rows.push(...await p.evaluate(()=>new Promise(done=>{
      let prev=templeStats.frames,start=performance.now(),log=[]
      function frame(){
       const s=templeStats
       if(s.frames!==prev){
        prev=s.frames
        log.push([prev,templeFrames.at(-1)[0],...s.eye,s.performance.cpuMs,s.performance.gpuMs,s.missing,s.tri,s.reflectionTriangles,s.blocks,s.resident,s.groundBuffers,s.shadowWork?.starts,s.shadowWork?.swaps,s.shadowWork?.cancel,s.shadowWork?.draws,s.shadowWork?.bytes,performance.now()])
       }
       if(performance.now()-start>=4000)return done(log)
       requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })))
    await p.keyboard.up(key)
   }
   assert.equal(errors.length,0)
   const dt=rows.map(r=>r[1]).sort((a,b)=>a-b)
   const distance=rows.slice(1).reduce((a,r,i)=>a+Math.hypot(r[2]-rows[i][2],r[3]-rows[i][3]),0)
   const stats={point,distance,fps:1000*dt.length/dt.reduce((a,b)=>a+b),frames:dt.length,
    p95:dt[Math.ceil(dt.length*.95)-1],p99:dt[Math.ceil(dt.length*.99)-1],over17:dt.filter(v=>v>17).length,
    max:dt.at(-1),missing:Math.max(...rows.map(r=>r[7]))}
   console.log(stats)
   report.trips.push({...stats,props,rows})
  }
  fs.writeFileSync(out,JSON.stringify(report),{flag:'wx'})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
