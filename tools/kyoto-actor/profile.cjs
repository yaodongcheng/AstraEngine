const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [pw,dir,width,run='cost',profile='']=process.argv.slice(2),w=Number(width)
const file=path.join(dir,'四条町人.html')
const result={sha:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),runs:[],errors:[]}
function summary(rows){
 const mean=v=>v.reduce((s,x)=>s+x,0)/v.length
 const table={}
 for(const k of Object.keys(rows[0])){
  const v=rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
  if(v.length)table[k]={mean:mean(v),p95:v[Math.ceil(.95*v.length)-1],p99:v[Math.ceil(.99*v.length)-1],max:v.at(-1)}
 }
 const dt=rows.map(r=>r.dt).sort((a,b)=>b-a)
 return {frames:dt.length,fps:1000/mean(dt),low:1000/mean(dt.slice(0,Math.ceil(dt.length/100))),over:dt.filter(t=>t>1000/60).length,over17:dt.filter(t=>t>17).length,table}
}
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 try{
  const p=await b.newPage({viewport:{width:w,height:w*9/16},offline:true})
  p.on('pageerror',e=>result.errors.push(e.message.slice(0,300)))
  result.browser=b.version()
  const start=Date.now()
  await p.goto(pathToFileURL(file).href+'?clean&light=0'+(profile?'&split':''),{timeout:90000})
  await p.waitForFunction(()=>templeStats.frames>=50,null,{timeout:90000})
  result.warmMs=Date.now()-start
  result.meta=await p.evaluate(()=>{const {width,height,device,msaa,people}=templeStats;return {width,height,device,msaa,people}})
  assert.equal(result.meta.msaa,4);assert.equal(result.meta.width,w);assert.equal(result.meta.height,w*9/16)
  for(const mode of profile?['off','on']:['off','on','on','off','far','motion']){
   const raw=await p.evaluate(async mode=>{
    life.expressive=mode!=='off'
    life.expression=0
    life.focus(mode==='far'?5:mode==='motion'?3:.96,0,mode==='far'||mode==='motion'?27:38)
    await new Promise(r=>setTimeout(r,600))
    if(templeStats.split)templeStats.split.length=0
    const frames=[],start=performance.now()
    let prev=templeStats.frames,requested=false
    await new Promise(resolve=>{
     const step=t=>{
      const s=templeStats,m=s.performance,a=s.people
      if(s.frames!==prev){
       prev=s.frames
       const ms=performance.now()-start
       if(mode==='motion'&&!requested&&ms>340){life.travel();life.running=true;requested=true}
       frames.push({ms,dt:templeFrames.at(-1)[0],cpu:m.cpuMs,gpu:m.gpuMs,ai:life.info.aiMs,poseIncludingFace:a.animationMs,face:a.faceMs,
        active:+a.faceActive,visible:a.visible,draws:a.draws,triangles:a.triangles,calls:m.calls,worldTriangles:m.triangles,heap:performance.memory.usedJSHeapSize,ground:s.groundBuffers})
       if(ms>=4200)return resolve()
      }
      requestAnimationFrame(step)
     }
     step()
    })
    return {frames,split:templeStats.split,eye:templeStats.eye}
   },mode)
   const stats=summary(raw.frames)
   result.runs.push({mode,stats,raw})
   console.log(w,mode,stats.frames,stats.fps.toFixed(2),stats.low.toFixed(2),stats.table.active.mean,stats.table.gpu?.mean,raw.split?.length)
  }
  assert.deepEqual(result.errors,[])
 }finally{
  fs.writeFileSync(path.join(dir,run+'-'+w+'.json'),JSON.stringify(result),{flag:'wx'})
  await b.close()
 }
}
module.exports={summary}
if(require.main===module)main()
