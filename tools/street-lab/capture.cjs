// Offline Chrome. Step only the visual comparison. Never derive timings from it.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const [pw,file,out,mode='still',shops='4,8,1',flags='']=process.argv.slice(2)
const {chromium}=require(path.resolve(pw))
const pc=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/pc-town')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const controlled=mode!=='perf'&&mode!=='wetWalk',views=mode==='still'
const viewport=views?{width:1920,height:1152}:{width:1280,height:720}
const url=pathToFileURL(path.resolve(file)).href+'?clean&light=0'+flags
fs.mkdirSync(out)
const data={url,viewport,mode,sha:hash(fs.readFileSync(file)),errors:[],shots:{},routes:[]}
const save=()=>fs.writeFileSync(path.join(out,'log.json'),JSON.stringify(data))
async function run(){
 const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--enable-precise-memory-info']})
 try{
 data.browser=b.version()
 const p=await b.newPage({viewport,deviceScaleFactor:1,offline:true})
 p.on('pageerror',e=>data.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(0,450))})
 p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))data.errors.push(r.url())})
 if(controlled)await p.addInitScript(require(path.join(pc,'fixed-clock.cjs')))
 await p.goto(url)
 const wait=async n=>controlled?p.evaluate(n=>nextFrames(n),n):p.waitForFunction(n=>templeStats.frames>=n,n+await p.evaluate(()=>templeStats.frames))
 if(controlled){
   await p.waitForFunction(()=>window.waitingFrame?.()>0,null,{polling:40,timeout:60000})
   await wait(15)
 }else await p.waitForFunction(()=>window.templeStats?.frames>=18,null,{timeout:60000})
 const read=()=>p.evaluate(()=>{
   const {frames,actor,guide,eye,yaw,pitch,camera,light,sun,climate,tri,full,missing,fetching,nearFallback,resident,stream,performance:perf}=templeStats
   return {frames,actor,guide,eye,yaw,pitch,camera,light,sun,climate,tri,full,missing,fetching,nearFallback,resident,stream,perf,heap:performance.memory.usedJSHeapSize,
     roomLight:templeStats.roomLight,adapt:templeStats.adapt}
 })
 const shot=async name=>{
   const a=await read()
   assert.equal(a.tri,a.full);assert.equal(a.missing+a.fetching+a.nearFallback,0)
   if(mode==='wake'||mode==='wetWalk')a.wake=await p.evaluate(()=>templeStats.wake)
   data.shots[name]=a
   if(controlled)await p.screenshot({path:path.join(out,name+'.png')})
   save()
 }
 const {device,msaa,placed,triangles,views:poses,baseBytes,terrainBytes,sampleBytes,collision,trade}=await p.evaluate(()=>templeStats)
 Object.assign(data,{device,msaa,triangles,layout:hash(JSON.stringify(placed)),poses,baseBytes,terrainBytes,sampleBytes,collision})
 data.extra=await p.evaluate(()=>({verge:templeStats.verge,skyDepthBytes:templeStats.skyDepthBytes,surfaceBytes:templeStats.surfaceBytes}))
 data.grove=await p.evaluate(()=>templeStats.grove)
 data.drain=await p.evaluate(()=>templeStats.drain)
 if(trade){
   data.trade=trade
   data.originalLayout=hash(JSON.stringify(placed.slice(0,703)))
   assert.equal(data.originalLayout,'106802de1f342fd5d7e08a15de4cd58003f877808194218cfc3eb13b3040b95b')
   assert.equal(placed.length,703+trade.added.length)
   assert.deepEqual(placed.slice(703),trade.added)
   assert.equal(triangles,3359338+trade.triangles)
 }else{
   assert.equal(placed.length,703);assert.equal(triangles,3359338)
 }
 assert.equal(msaa,4)
 const pose=async(k,l=0)=>{
   await p.evaluate(([k,l])=>{
     location.hash=k
     const slider=document.querySelector('#hour')
     slider.value=[654,720,1050][l];slider.dispatchEvent(new Event('input'))
     window.dispatchEvent(new CustomEvent('solar',{detail:l}))
   },[k,l])
   await p.waitForFunction(k=>templeStats.views[k]&&location.hash==='#'+k,k,{polling:10})
   await wait(28)
   assert.equal((await read()).camera,k)
 }
 if(views){
   assert.equal(Object.keys(poses).length,25)
   for(const k of Object.keys(poses)){await pose(k);await shot(k)}
   for(const l of [1,2]){await pose('bridge',l);await shot(l===1?'day':'dusk')}
 }else if(mode==='soil'){
   const shots={
     rim:[[-.51,-35.25,.42],[-1.59,-33.82,.012]],
     tread:[[.1,-34.97,1.44],[-.74,-34.04,0]],
     water:[[.57,-37.94,.64],[1.48,-35.22,-.05]],
     chips:[[-1.38,-43.85,.51],[-2.99,-42.52,.01]],
     oblique:[[-.64,-47.04,.57],[.9,-44.51,.04]],
     crown:[[-.16,-44.1,1.54],[.14,-41.77,-.15]],
     verge:[[1.38,-39.12,.63],[2.72,-37.7,.04]],
     north:[[.31,-16.62,.55],[-1.97,-12.47,.09]],
     crossing:[[-11.52,-20.77,.81],[-8.81,-21.6,.03]],
     shade:[[-1.45,-6.49,.72],[-2.9,-5.21,.03]]
   }
   await pose('shop')
   for(const [k,pair] of Object.entries(shots)){
     await p.evaluate(([eye,target])=>Object.assign(templeStats.views.shop,{eye,target}),pair)
     await wait(28)
     assert.deepEqual((await read()).eye,pair[0])
     await shot(k)
   }
   for(let i=0;i<12;i++){
     const eye=[.25+i*.014,-35.94+i*.021,.68],target=[-.35+i*.014,-34.4+i*.021,0]
     await p.evaluate(([eye,target])=>Object.assign(templeStats.views.shop,{eye,target}),[eye,target])
     await wait(1)
     assert.deepEqual((await read()).eye,eye)
     await shot('move'+i)
   }
   await p.evaluate(()=>Object.assign(templeStats.views.shop,{eye:[.38,-7.84,1.28],target:[-1.55,-5.9,.04]}))
   await wait(28)
   await shot('shadeWide')
 }else if(mode==='facade'){
   const views={
     clothGate:[[-17,-22,4.8],[-17,-15,4.5]],
     kilnGate:[[-1.7,-44,2.82],[7,-49,3.31]],
     doors:[[-16.67,-11.51,1.82],[-14,-8.45,1.89]],
     streetLine:[[1.87,-43.82,2.26],[-7.8,-27.7,4.5]]
   }
   await pose('shop')
   for(const [k,pair] of Object.entries(views)){
     await p.evaluate(([eye,target])=>Object.assign(templeStats.views.shop,{eye,target}),pair)
     await wait(28)
     assert.deepEqual((await read()).eye,pair[0])
     await shot(k)
   }
 }else if(mode==='loft'){
   const shots={
     front:[[2,-33,3.2],[-11,-32,4.8]],
     endWall:[[-2.7,-21.5,6.5],[-9.7,-31,6.5]],
     elevated:[[0,-33,9],[-10,-31,6.8]],
     sideStreet:[[-2,-19,1.65],[5,-9,3.9]],
     partition:[[-18,-12,1.8],[-13,-10,1.8]],
     drain:[[-1.15,-46.2,.63],[-3.72,-44,.24]],
     tracks:[[.14,-35.4,.74],[-2.19,-31,.15]],
     rear:[[9.47,-48.81,1.96],[13.56,-45.23,1.6]]
   }
   await pose('shop')
   for(const [k,pair] of Object.entries(shots)){
     await p.evaluate(([eye,target])=>Object.assign(templeStats.views.shop,{eye,target}),pair)
     await wait(28)
     assert.deepEqual((await read()).eye,pair[0])
     await shot(k)
   }
   for(const l of [1,2]){await pose('shop',l);await shot(l===1?'rearNoon':'rearDusk')}
 }else if(mode==='survey'){
   // Separate supplementary cameras. The original 25 views are still required.
   const survey={
     ridge:[[.5,-41,10.8],[11,-48.9,6.3]],
     arcade:[[-1.1,-42.6,1.63],[6.8,-49.6,2.6]],
     shopfront:[[.62,-36.35,1.74],[-6.7,-31.66,2.55]],
     court:[[-2.39,-23.9,1.59],[-9.2,-25.12,1.45]],
     corner:[[2.7,-52.7,1.56],[8.92,-56.43,1.45]],
     silk:[[-17.75,-11.8,1.95],[-13.92,-12.19,1.64]],
     clay:[[9.15,-48.23,1.92],[9.85,-45.12,1.53]],
     wheel:[[10.13,-46.94,1.92],[9.28,-45.35,1.41]],
     sedge:[[-1.15,-46.2,.63],[-3.72,-44, .24]],
     pool:[[-.11,-41.5,.58],[1.84,-37.88,.12]],
     hill:[[-.51,-31.32,1.62],[1.9,-5,3.04]]
   }
   await pose('shop')
   for(const [k,pair] of Object.entries(survey)){
     await p.evaluate(([eye,target])=>Object.assign(templeStats.views.shop,{eye,target}),pair)
     await wait(28)
     assert.deepEqual((await read()).eye,pair[0])
     await shot(k)
   }
 }else if(mode==='heel'||mode==='wake'||mode==='wetWalk'){
   await p.selectOption('#point','feet',{force:true})
   await p.mouse.move(465,260);await p.mouse.down()
   await p.mouse.move(257,341);await p.mouse.up()
   await wait(28)
   await shot('before')
   if(mode==='wetWalk')await p.evaluate(()=>{
     window.walkTiming=[]
     function sample(){
       const s=templeStats
       walkTiming.push([s.frames,s.actor.y,templeFrames.at(-1)?.[0],s.performance.cpuMs,s.performance.gpuMs,s.wake?.active,s.imprints?.water,s.missing,s.nearFallback])
       if(walkTiming.length<650)requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
   })
   await p.keyboard.down('w')
   for(let j=1;j<=5;j++){await wait(58);await shot('mud'+j)}
   if(mode==='wake'){
     for(let j=1;j<=84;j++){await wait(1);await shot('phase'+j)}
   }else if(mode==='wetWalk'){
     await wait(186);await shot('through')
   }else for(let j=1;j<=15;j++){await wait(5);await shot('splash'+j)}
   await p.keyboard.up('w')
   await wait(56);await shot('after')
   if(mode==='wetWalk')data.live=await p.evaluate(()=>walkTiming)
   data.contacts=await p.evaluate(()=>templeStats.imprints)
 }else if(mode==='footfall'){
   // Real input and controller. The last two frames use the existing clear
   // button at the same camera. No foot event or pose is injected.
   await p.mouse.move(435,146);await p.mouse.down()
   await p.mouse.move(435,327);await p.mouse.up()
   await wait(15)
   await shot('start')
   await p.keyboard.down('w')
   for(let i=1;i<=16;i++){
     await wait(24)
     await shot('walk'+i)
   }
   await p.keyboard.up('w')
   await wait(25)
   await shot('rest')
   await p.evaluate(()=>document.querySelector('#clear').click())
   await wait(25)
   await shot('cleared')
   data.contacts=await p.evaluate(()=>templeStats.imprints)
 }else if(mode==='cross'){
   const frame=async (key,view,n=26)=>{
     if(view)await p.selectOption('#point',view,{force:true})
     await wait(n);await shot(key)
   }
   await frame('street',null)
   await p.keyboard.down('w')
   for(let i=1;i<=5;i++)await frame('step'+i,null,24)
   await p.keyboard.up('w')
   await frame('back','follow')
   for(const view of ['feet','front','half','head'])await frame(view,view)
   for(const [label,minutes] of [['noon',720],['dusk',1050]]){
     await p.evaluate(([m,l])=>{
       const slider=document.querySelector('#hour')
       slider.value=m;slider.dispatchEvent(new Event('input'))
       window.dispatchEvent(new CustomEvent('solar',{detail:l}))
     },[minutes,label==='noon'?1:2])
     await frame(label+'-front','front')
     await frame(label+'-back','follow')
   }
 }else if(mode==='motion'){
   await pose('barrel')
   for(let i=0;i<40;i++){
     await p.evaluate(i=>{
       const a=templeStats.views.barrel
       a.target[1]=-73.59+Math.min(12,Math.max(0,i-3))*.034
       a.eye[1]=-73.66+Math.min(12,Math.max(0,i-15))*.026
       a.eye[0]=4-Math.max(0,i-27)*.068
     },i)
     await wait(1);await shot('f'+String(i).padStart(2,'0'))
   }
 }else{
   await p.evaluate(controlled=>{
     window.track=[]
     let last=templeStats.frames
     const sample=()=>{
       const {frames:f,actor:a,guide:g,eye,yaw,tri,full,stream,missing,nearFallback,resident,performance:m}=templeStats
       track.push([f,a.x,a.y,a.ground,a.room,eye,yaw,a.visibility,g?.status,tri,full,missing,nearFallback,resident,templeFrames.at(-1)?.[0],m.cpuMs,m.gpuMs,m.calls,performance.memory.usedJSHeapSize,stream?.loads,stream?.evictions,a.gaps])
       if(!controlled)requestAnimationFrame(sample)
     }
     if(controlled){
       // The streamed pass finishes in microtasks, after the scheduled RAF callbacks.
       // Read both variants at frame completion, before the next input or frame.
       window.afterStudyFrame=async()=>{
         for(let i=0;i<128&&templeStats.frames===last;i++)await Promise.resolve()
         if(templeStats.frames!==last+1)throw Error('incomplete render')
         last=templeStats.frames
         sample()
       }
     }else requestAnimationFrame(sample)
   },controlled)
   if(mode==='eye'||mode==='bay'||mode==='trade'){await p.keyboard.press('v');await wait(12)}
   await shot('start')
   for(const k of shops.split(',')){
     const key=k+'-'+data.routes.length
     await p.evaluate(k=>{track=[];document.querySelector('#shop').value=k;document.querySelector('#entry').click()},k)
     await wait(18);await shot(key+'-street')
     if(mode==='run'){
       // Leave the door via the street centre, cross the shadow cells and run back.
       // Movement goes through normal input and collision, never a position write.
       const run=async(k,n,tag)=>{
         await p.keyboard.down('Shift');await p.keyboard.down(k);await wait(n)
         await p.keyboard.up(k);await p.keyboard.up('Shift');await wait(20)
         await shot(tag)
         const a=(await read()).actor
         console.log(tag,a.x,a.y)
       }
       await run('s',50,'centre')
       await run('a',310,'north')
       await run('d',321,'south')
       await run('w',43,'approach')
     }
     for(const leg of ['in','out']){
       await p.keyboard.press('p')
       if(controlled&&k!=='1'){
         await wait(58);await shot(key+'-'+leg+'58')
         await wait(67);await shot(key+'-'+leg+'125')
       }
       for(let j=0;j<70;j++){
         await wait(12)
         if((await read()).guide.status!=='walking')break
       }
       await wait(12)
       await shot(key+'-'+leg)
       const a=await read()
       console.log(key,leg,a.guide.status,a.actor.room,a.frames,a.resident)
       if(a.guide.status!=='arrived')break
       assert.equal(a.actor.room,leg==='in'?+k:0)
       if(leg==='in'){
         if(mode==='trade'){
           for(let j=1;j<=4;j++){
             await p.mouse.move(880,350);await p.mouse.down()
             for(let i=1;i<=12;i++){
               await p.mouse.move(880-100*Math.PI*i/12,350+(j===1?32:j===4?-32:0)*i/12)
               await wait(2)
             }
             await p.mouse.up();await wait(10);await shot(key+'-wall'+j)
           }
         }
         const delta=mode==='bay'?Math.atan2(data.shots[key+'-street'].actor.y-a.actor.y,data.shots[key+'-street'].actor.x-a.actor.x)-a.yaw:3.12
         const start=delta<0?300:965
         await p.mouse.move(start,363);await p.mouse.down()
         for(let i=1;i<=24;i++){await p.mouse.move(start-200*delta*i/24,363);if(controlled)await wait(2)}
         await p.mouse.up();await wait(18);await shot(key+'-look')
       }
     }
     data.routes.push({key,track:await p.evaluate(()=>track)})
     save()
   }
   await wait(45);await shot('end')
 }
 data.final=await read()
 assert.deepEqual(data.errors,[])
 }finally{save();console.log(out,Object.keys(data.shots).length,data.errors);await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
