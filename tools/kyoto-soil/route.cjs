// Actual-time short route. Turn around at a fixed distance from the start,
// independent of display rate. Test each build separately, reversing order
// on the second pass. One sample per distinct rendered frame.
const {resolve,join}=require('node:path')
const fs=require('node:fs'),assert=require('node:assert/strict')
const [pw,root]=process.argv.slice(2)
const {chromium}=require(resolve(pw))
const uncapped=process.argv[5]==='uncapped'
const long=process.argv[5]==='repeat'
const runs=[],target=join(root,long?'repeat-'+process.argv[4]+'.json':uncapped?'uncapped.json':'route.json')
assert(!fs.existsSync(target))
async function trial(id,pass) {
 const input=JSON.parse(fs.readFileSync(join(root,id+'-zip-all','log.json')))
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(input.file)).digest('hex')
 assert.equal(sha,input.sha)
 const b=await chromium.launch({channel:'chrome',args:uncapped?['--disable-frame-rate-limit','--disable-gpu-vsync']:[]})
 try{
  const page=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(require('node:url').pathToFileURL(input.file).href+'?clean&light=0')
  await page.waitForFunction(()=>window.review?.ready()&&templeStats.frames>=28,null,{timeout:90000})
  assert.equal(b.version(),input.browser)
  const dev=await page.evaluate(()=>templeStats.device)
  assert.equal(dev,input.info.device)
  for(let cycle=0;cycle<(long?6:1);cycle++){
  if(long)pass=cycle+1
  if(!cycle)await page.evaluate(()=>review.go(0))
  await page.waitForTimeout(1200)
  const init=await page.evaluate(()=>[...templeStats.eye])
  assert(Math.hypot(init[0]+19,init[1]+198)<(cycle?3:.01))
  await page.keyboard.down('Shift')
  const rows=[]
  const startClock=await page.evaluate(()=>performance.now())
  for(const key of ['w','s']){
   await page.keyboard.down(key)
   const samples=await page.evaluate(({key,init})=>new Promise((done,reject)=>{
     const log=[]
     let prev=templeStats.frames
     const start=performance.now()
     function step(){
       const s=templeStats,t=s.performance
       if(performance.now()-start>25000)return reject(Error('Route did not reach marker'))
       if(s.frames!==prev){
         const [x,y]=s.eye
         prev=s.frames
         log.push([s.frames,templeFrames.at(-1)[0],x,y,t.cpuMs,t.gpuMs,s.missing,s.soilTiles.bytes,s.reflectionTriangles,s.tri,s.groundDrawn,s.soilTiles.triangles,s.performance.calls,s.resident,s.groundBuffers,s.blocks,s.meshPeak])
         if(key==='w'?Math.hypot(x-init[0],y-init[1])>=28:x<=init[0]+.05)return done(log)
       }
       requestAnimationFrame(step)
     }
     step()
   }),{key,init})
   await page.keyboard.up(key);rows.push(samples)
  }
  const seconds=(await page.evaluate(()=>performance.now())-startClock)/1000
  await page.keyboard.up('Shift')
  assert.deepEqual(errors,[])
  const all=rows.flat(),ms=all.reduce((a,r)=>a+r[1],0)
  const sorted=i=>all.map(r=>r[i]).filter(Number.isFinite).sort((a,b)=>a-b)
  const p95=i=>{const a=sorted(i);return a[Math.ceil(.95*a.length)-1]}
  const [x,y]=rows[0].at(-1).slice(2),[u,v]=rows[1].at(-1).slice(2)
  const report={id,pass,sha,dev,init,uncapped,seconds,wallFPS:all.length/seconds,distance:Math.hypot(x-init[0],y-init[1])+Math.hypot(x-u,y-v),
    reflected:sorted(8)[all.length>>1],city:sorted(9)[all.length>>1],ground:sorted(10)[all.length>>1],relief:sorted(11)[all.length>>1],calls:sorted(12)[all.length>>1],
    frames:all.length,over17:all.filter(r=>r[1]>17).length,over33:all.filter(r=>r[1]>=33).length,interval99:sorted(1)[Math.ceil(.99*all.length)-1],peak:sorted(1).at(-1),
    fps:1000*all.length/ms,interval95:p95(1),gpu95:p95(5),cpu95:p95(4),missing:sorted(6).at(-1)}
  console.log(JSON.stringify(report))
  runs.push({...report,rows})
  fs.writeFileSync(join(root,(long?'repeat-':uncapped?'uncapped-':'route-')+pass+'-'+id+'.json'),JSON.stringify(runs.at(-1)),{flag:'wx'})
  }
 }finally{await b.close()}
}
async function main(){
 const pair=process.argv[4]==='r19e'?['r18f','r19e']:process.argv[4]==='r18f'?['r17d','r18f']:process.argv[4]==='r17d'?['r16a','r17d']:process.argv[4]==='r16a'?['r15c','r16a']:process.argv[4]==='r15c'?['r14d','r15c']:['d','r14d']
 if(long)await trial(process.argv[4],1)
 else{
  for(const id of pair)await trial(id,1)
  if(!uncapped)for(const id of [...pair].reverse())await trial(id,2)
 }
 fs.writeFileSync(target,JSON.stringify(runs),{flag:'wx'})
}
main().catch(e=>{console.error(e);process.exitCode=1})
