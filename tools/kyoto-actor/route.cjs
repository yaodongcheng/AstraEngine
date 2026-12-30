// Reuse the R19e route.cjs distance markers, walking inputs and rest interval.
// The single resident is controlled via the ordinary run and follow keys.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{summary}=require('./profile.cjs')
const [pw,dir,width,label='follow']=process.argv.slice(2)
const w=Number(width),dst=path.join(dir,label+'-'+w+'.json')
const file=path.join(dir,'四条町人.html'),sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
assert(!fs.existsSync(dst))
const log={sha,errors:[],trips:[]}
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 try{
  const p=await b.newPage({offline:true,viewport:{width:w,height:w*9/16}})
  p.on('pageerror',e=>log.errors.push(e.message.slice(0,310)))
  await p.goto(pathToFileURL(file).href+'?clean&light=0&view=0',{timeout:90000})
  await p.waitForFunction(()=>window.review?.ready()&&templeStats.frames>=28,null,{timeout:90000})
  log.browser=b.version()
  log.info=await p.evaluate(()=>{
   review.go(0)
   const {width,height,device,msaa,people}=templeStats
   return {width,height,device,msaa,people}
  })
  assert.equal(log.info.msaa,4);assert.equal(log.info.width,w);assert.equal(log.info.height,w*9/16)
  await p.keyboard.press('z');await p.keyboard.press('v')
  assert(await p.evaluate(()=>life.running&&life.following))
  for(let i=0;i<6;i++){
   await p.waitForTimeout(1200)
   const init=await p.evaluate(()=>[...templeStats.eye])
   assert(Math.hypot(init[0]+19,init[1]+198)<(i?3:.01))
   const rows=[]
   await p.keyboard.down('Shift')
   for(const key of ['w','s']){
    await p.keyboard.down(key)
    const samples=await p.evaluate(({key,init})=>new Promise((done,reject)=>{
     const start=performance.now(),data=[]
     let prev=templeStats.frames
     function step(){
      const s=templeStats,m=s.performance,a=s.people,h=life.actor
      if(performance.now()-start>25000)return reject(Error('Route did not reach marker'))
      if(s.frames!==prev){
       const [x,y]=s.eye
       prev=s.frames
       data.push({frame:prev,x,y,npcX:h.x,npcY:h.y,speed:h.speed,dt:templeFrames.at(-1)[0],cpu:m.cpuMs,gpu:m.gpuMs,ai:life.info.aiMs,
        poseIncludingFace:a.animationMs,face:a.faceMs,active:+a.faceActive,visible:a.visible,submitted:a.submitted,draws:a.draws,triangles:a.triangles,
        calls:m.calls,worldTriangles:m.triangles,heap:performance.memory.usedJSHeapSize,ground:s.groundBuffers,missing:s.missing,
        tiles:s.soilTiles.bytes,resident:s.resident,stepCount:life.info.steps})
       if(key==='w'?Math.hypot(x-init[0],y-init[1])>=28:x<=init[0]+.05)return done(data)
      }
      requestAnimationFrame(step)
     }
     step()
    }),{key,init})
    await p.keyboard.up(key)
    rows.push(samples)
   }
   await p.keyboard.up('Shift')
   const {x,y}=rows[0].at(-1),end=rows[1].at(-1)
   const distance=Math.hypot(x-init[0],y-init[1])+Math.hypot(end.x-x,end.y-y)
   const all=rows.flat(),stats=summary(all)
   const info=await p.evaluate(()=>life.info)
   log.trips.push({init,distance,stats,info,rows})
   console.log(w,i+1,distance.toFixed(2),stats.fps.toFixed(2),stats.low.toFixed(2),info.steps,info.blocked)
  }
  log.total=summary(log.trips.flatMap(t=>t.rows.flat()))
  log.distance=log.trips.reduce((s,t)=>s+t.distance,0)
  assert.equal(log.trips.length,6);assert(log.distance>=335)
  assert(log.trips.at(-1).info.steps>0)
  assert.deepEqual(log.errors,[])
 }finally{
  fs.writeFileSync(dst,JSON.stringify(log),{flag:'wx'})
  await b.close()
 }
}
main()
