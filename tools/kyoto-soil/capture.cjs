// Chrome only; the fixed clock is never used for the live timing run.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [pw,file,out,mode='all']=process.argv.slice(2)
const {chromium}=require(path.resolve(pw)),fixed=!mode.endsWith('live'),quick=mode==='pilot'
const stats={sha:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),file,mode,frames:{},errors:[]}
fs.mkdirSync(out)
const save=()=>fs.writeFileSync(path.join(out,'log.json'),JSON.stringify(stats))
async function main(){
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--enable-precise-memory-info']})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  stats.browser=browser.version()
  p.on('pageerror',e=>stats.errors.push(e.message.slice(0,500)))
  p.on('request',r=>{if(!/^(blob|data|file):/.test(r.url()))stats.errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'){stats.errors.push(m.text().slice(0,750));save();console.log(stats.errors.at(-1))}})
  if(fixed)await p.addInitScript(require('../../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/fixed-clock.cjs'))
  await p.goto(require('node:url').pathToFileURL(path.resolve(file)).href+'?clean&light=0')
  const tick=n=>fixed?p.evaluate(n=>nextFrames(n),n):p.evaluate(n=>new Promise(done=>{
    const start=templeStats.frames
    function check(){if(templeStats.frames-start>=n)done();else requestAnimationFrame(check)}
    check()
  }),n)
  await p.waitForFunction(fixed?()=>window.waitingFrame?.()&&window.review:()=>window.review?.ready(),null,{polling:80,timeout:75000})
  await tick(20)
  stats.info=await p.evaluate(()=>{const {device,msaa,terrainBytes,terrainTriangles,baseBytes,width,height,placements,triangles}=templeStats;return {device,msaa,terrainBytes,terrainTriangles,baseBytes,width,height,placements,triangles,views:review.views}})
  console.log(stats.info.device,stats.info.views.length)
  const snapshot=()=>p.evaluate(()=>{const {eye,yaw,pitch,sun,frames,climate,missing,fetching,tri,nearFallback,full,resident,soilTiles,wake,strataBytes,groundBuffers,meshPeak,blocks}=templeStats;return {eye,yaw,pitch,sun,frames,climate,missing,fetching,tri,nearFallback,full,resident,soilTiles,wake,strataBytes,groundBuffers,meshPeak,blocks}})
  const go=async i=>{await p.evaluate(i=>review.go(i),i);await tick(16)}
  const snap=async k=>{stats.frames[k]=await snapshot();if(fixed)await p.screenshot({path:path.join(out,k+'.png')});save()}
  if(mode==='seam'){
   await go(29)
   assert(!await p.evaluate(()=>review.walking()))
   for(const key of ['w','s']){
    await p.keyboard.down(key)
    let last=0
    for(const frame of (key==='w'?[182,194,198,201,204,208,225,240]:[32,36,40,44,48,54,112,240])){
     await tick(frame-last);last=frame
     const name=key+frame
     await snap(name)
     stats.frames[name].work=await p.evaluate(()=>templeStats.shadowWork)
    }
    await p.keyboard.up(key)
   }
   await tick(40);await snap('landed')
   stats.final=await snapshot();assert.deepEqual(stats.errors,[]);return
  }
  if(mode==='axles'){
   await go(0)
   await p.keyboard.press('f')
   assert(!await p.evaluate(()=>review.walking()))
   const travel=async(key,n)=>{await p.keyboard.down(key);await tick(n);await p.keyboard.up(key)}
   await travel('e',8)
   await p.mouse.move(640,140);await p.mouse.down();await p.mouse.move(640,429);await p.mouse.up()
   for(let i=0;i<7;i++){
     if(i)await travel('w',11)
     await tick(15);await snap('pass'+i)
   }
   await go(1)
   if(await p.evaluate(()=>review.walking()))await p.keyboard.press('f')
   await travel('e',7)
   await p.mouse.move(600,100);await p.mouse.down();await p.mouse.move(600,551);await p.mouse.up()
   await tick(17);await snap('gate')
   stats.final=await snapshot();assert.deepEqual(stats.errors,[]);return
  }
  if(mode==='street'){
   await go(0);await p.keyboard.down('Shift');await p.keyboard.down('w')
   await tick(140);await p.keyboard.up('w');await p.keyboard.up('Shift');await tick(12)
   await snap('approach')
   await p.mouse.move(630,200);await p.mouse.down();await p.mouse.move(630,459);await p.mouse.up()
   await tick(16);await snap('clay')
   await p.keyboard.down('d')
   for(let j=1;j<=5;j++){await tick(20);await snap('cross'+j)}
   await p.keyboard.up('d')
   await p.keyboard.down('a')
   for(let j=1;j<=5;j++){await tick(20);await snap('back'+j)}
   await p.keyboard.up('a')
   stats.final=await snapshot();assert.deepEqual(stats.errors,[]);return
  }
  if(mode==='bank-walk'){
   await go(10)
   if(!await p.evaluate(()=>review.walking()))await p.keyboard.press('f')
   await tick(20)
   assert(await p.evaluate(()=>review.walking()),'not on foot')
   await p.mouse.move(620,260);await p.mouse.down();await p.mouse.move(620,422);await p.mouse.up()
   await tick(15)
   await snap('start')
   for(const key of ['w','d','a','s']){
    await p.keyboard.down(key)
    for(let i=0;i<3;i++){await tick(20);await snap(key+i)}
    await p.keyboard.up(key)
   }
   stats.final=await snapshot()
   assert.deepEqual(stats.errors,[])
   return
  }
  if(mode==='all'){
   assert.equal(stats.info.views.length,78)
   for(let i=0;i<78;i++){await go(i);await snap('v'+(i+1))}
  }
  if(fixed)for(let i of (quick?[0,1,10,16]:[0,1,10,25,7,16,20,46])){
    await go(i);await p.mouse.move(620,260);await p.mouse.down();await p.mouse.move(620,469);await p.mouse.up();await tick(14);await snap('low'+(i+1))
  }
  if(mode==='bank-live'){
   await go(10)
   await p.mouse.move(620,260);await p.mouse.down();await p.mouse.move(620,469);await p.mouse.up()
   await tick(24)
  }else await go(0)
  await snap('begin')
  if(mode!=='pilot'){
   if(!fixed)await p.evaluate(()=>{window.measured=[];function record(){const s=templeStats;measured.push([s.frames,templeFrames.at(-1)[0],s.performance?.cpuMs,s.performance?.gpuMs,s.eye,s.missing,s.soilTiles?.bytes,s.soilTiles?.made,s.soilTiles?.deleted,performance.memory.usedJSHeapSize]);if(measured.length<1500)requestAnimationFrame(record)}record()})
   await p.keyboard.down('Shift')
   for(const key of ['w','s']){
     const direction=mode==='bank-live'?(key==='w'?'d':'a'):key
     await p.keyboard.down(direction)
     for(let i=0;i<10;i++){await tick(35);await snap(key+i)}
     await p.keyboard.up(direction)
   }
   await p.keyboard.up('Shift');await tick(25);await snap('returned')
   if(!fixed)stats.live=await p.evaluate(()=>measured)
  }
  stats.final=await snapshot()
  assert.deepEqual(stats.errors,[])
 }finally{save();console.log(out,Object.keys(stats.frames).length,stats.errors);await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
