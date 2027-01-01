// Compare the same r120 cameras, simulation steps and complete draw lists.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const [revision,trial,numbers='18,36,54']=process.argv.slice(2)
assert.match(revision,/^r\d+[a-z]?$/)
assert.match(trial,/^[a-z0-9-]+$/)
const dir=path.join(root,revision),out=path.join(dir,trial)
const lod=fs.existsSync(path.join(dir,'lod.json'))
const {body,compact,resident,perView,jp56,rigHash}=lod?JSON.parse(fs.readFileSync(path.join(dir,'lod.json'))):{}
const baseline=jp56||rigHash?'r157':perView?'r155':resident?'r154':compact?'r152':body?'r149':'r120'
const data=JSON.parse(fs.readFileSync(path.join(lod?path.join(root,'r146'):dir,'sizes.json')))
fs.mkdirSync(out)
async function probe(browser,n,mode){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.addInitScript(lock=>{
  const raf=window.requestAnimationFrame.bind(window)
  // Keep the scene clock independent of startup delays. Timing uses real RAF intervals.
  let last=-1,step=0
  const shots={},samples=[],trace=[],detail=[],outfit=[],views=[],motion=[],poses=[]
  const angles=['street','shop','high','follow','market','portrait','wardrobe','pair']
  window.requestAnimationFrame=fn=>raf(t=>{
   if(last!==t){last=t;step++}
   const frame=window.templeStats?.frames||0
   fn(1000+(lock&&window.life?frame:step)*1000/60)
   const stats=window.templeStats
   if(!window.life||!stats?.people||frame===stats.frames||window.result)return
   const s=stats.people,i=stats.frames
   if(!window.readyTime)window.readyTime=performance.now()
   if(i>60&&i<=181){
    samples.push([t,s.animationMs])
    poses.push([s.livePoses??s.submitted,s.sharedPoses??0,s.poseHits??0,s.slowPoses??0,
     s.poseUploadBytes??s.submitted*(10+3*s.bones)*16])
    views.push([s.sceneTriangles-(s.mirrorTriangles??s.sceneTriangles/2),s.mirrorTriangles??s.sceneTriangles/2,
     s.triangles-s.sceneTriangles,s.reflected??s.visible,s.casters,life.info.aiMs])
    motion.push(life.actors.map(a=>[a.x,a.y,a.angle,a.motion,a.motionTime]))
    trace.push([s.visible,s.submitted,s.draws,s.triangles,s.sceneTriangles,s.instances])
    if(s.tiers)detail.push([s.faceFull,s.faceDrawn,s.faceSkipped,...s.tiers])
    if(s.savedByGroup)outfit.push([s.bodyFull,s.bodyDrawn,s.bodyExtra,...s.savedByGroup])
   }
   if(i>=182&&(i-182)%32===0){
    const index=(i-182)/32,angle=angles[index]
    const canvas=document.getElementById('view'),gl=canvas.getContext('webgl2')
    shots[angle]={image:canvas.toDataURL('image/png').split(',')[1],clock:life.clock,
     tiers:s.tiers,faceFull:s.faceFull,faceDrawn:s.faceDrawn,
     bodyFull:s.bodyFull,bodyDrawn:s.bodyDrawn,bodyExtra:s.bodyExtra,
     counts:[s.visible,s.submitted,s.draws,s.triangles,s.sceneTriangles,s.instances],error:gl.getError()}
    if(index+1<angles.length)life.view(angles[index+1])
    else window.result={shots,trace,detail,outfit,samples,views,motion,poses,poseStats:s.poseStats,rig:s.rig,bones:s.bones,palette:s.paletteBytes,
     ready:readyTime,geometry:s.geometryBytes,textures:s.textureBytes,
     maps:s.mapCount,loads:s.mapLoads,peak:s.mapPeak,
     roster:life.actors.map(a=>[a.identity,a.gear]),gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
   }
  })
 },trial.startsWith('lock'))
 const url=pathToFileURL(path.join(lod?(mode==='full'?path.join(root,baseline):dir):path.join(dir,mode),'京之町.html'))
 url.searchParams.set('people',n)
 url.searchParams.set('clean','1')
 await p.goto(url.href,{timeout:420000})
 await p.waitForFunction(()=>window.result||document.body.innerText.includes('无法显示场景'),null,{timeout:420000})
 if(!await p.evaluate(()=>!!window.result))throw Error(await p.evaluate(()=>document.body.innerText.slice(-800)))
 const result=await p.evaluate(()=>window.result)
 if(lod)result.revision=mode==='full'?baseline:revision
 await p.close()
 assert.deepEqual(errors,[])
 const file=n+'-'+mode
 for(const [angle,shot] of Object.entries(result.shots)){
  fs.writeFileSync(path.join(out,file+'-'+angle+'.png'),Buffer.from(shot.image,'base64'),{flag:'wx'})
  delete shot.image
  assert.equal(shot.error,0)
 }
 const pct=(a,p)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]
 const dt=result.samples.slice(1).map(([t],i)=>t-result.samples[i][0])
 result.timing={median:pct(dt,.5),p95:pct(dt,.95),prepareMedian:pct(result.samples.map(x=>x[1]),.5),
  prepareMean:result.samples.reduce((s,x)=>s+x[1],0)/result.samples.length}
 fs.writeFileSync(path.join(out,file+'.json'),JSON.stringify(result),{flag:'wx'})
 console.log(file,result.gpu,result.ready,result.geometry,result.textures,result.timing)
 assert.deepEqual(result.roster,data.modes[n].roster)
 return result
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const n of numbers.split(',')){
   assert(['18','36','54'].includes(n))
   const runs=[]
   for(const mode of (trial.endsWith('b')?[n,'full']:['full',n]))runs.push(await probe(browser,n,mode))
   if(lod){
    const [a,b]=trial.endsWith('b')?runs.reverse():runs
    if(perView){
     assert.deepEqual(a.motion,b.motion)
     for(const key of ['geometry','textures','maps','roster','gpu'])assert.deepEqual(a[key],b[key])
     if(rigHash){
      assert.equal(b.rig,rigHash)
      assert.equal(b.bones,68)
      for(const key of ['trace','outfit','detail','shots'])assert.deepEqual(a[key],b[key])
     }
     if(jp56){
      assert.equal(b.rig,'JP56')
      assert.equal(b.bones,56)
      for(const key of ['trace','outfit','detail','shots'])assert.deepEqual(a[key],b[key])
      assert.equal(b.poses.length,121)
      assert(b.poses.some(p=>p[2]>0))
      for(const [i,[live,shared,hits,slow,bytes]] of b.poses.entries()){
       assert.equal(live+shared,b.trace[i][1])
       assert(slow<=shared&&hits<=shared)
       assert.equal(bytes,16*((live+shared)*10+(live+shared-hits)*189))
      }
     }
    }else if(resident){
     assert.equal(a.geometry,b.geometry)
     assert(b.maps>0&&b.maps===b.loads&&b.textures<a.textures)
     assert.equal(b.peak,b.textures)
    }
    assert.equal(b.detail.length,121)
    assert.equal(a.trace.length,b.trace.length)
    for(const [i,t] of a.trace.entries()){
     const u=b.trace[i],d=b.detail[i]
     if(perView){
      assert.equal(t[0],u[0])
      assert.equal(a.views[i][0],b.views[i][0])
      for(const k of [1,2,3,4,5])assert(u[k]<=t[k])
      for(const k of [1,2,3])assert(b.views[i][k]<=a.views[i][k])
     }else assert.deepEqual(t.slice(0,2),u.slice(0,2))
     if(perView)assert.equal(u[3],b.views[i][0]+b.views[i][1]+b.views[i][2])
     else if(compact){
      assert.deepEqual(t,u)
      assert.deepEqual(a.detail[i],d)
      assert.deepEqual(a.outfit[i],b.outfit[i])
     }else if(body){
      const [full,drawn,extra,...groups]=b.outfit[i]
      assert.deepEqual(a.detail[i],d)
      assert.equal(t[5],u[5])
      assert.equal(t[3]-u[3],full-drawn)
      assert.equal(full-drawn,groups.reduce((s,x)=>s+x,0))
      assert.equal(u[2]-t[2],extra)
     }else{
      assert.equal(t[3]-u[3],d[0]-d[1])
      assert.equal(t[2]-u[2],d[2])
     }
     assert.equal(d[3]+d[4]+d[5],u[1])
    }
    for(const [name,shot] of Object.entries(a.shots)){
     const next=b.shots[name]
     assert.equal(shot.clock,next.clock)
     if(perView){
      assert.equal(shot.counts[0],next.counts[0])
      for(const k of [1,2,3,4,5])assert(next.counts[k]<=shot.counts[k])
      if(['portrait','wardrobe','pair'].includes(name))assert.deepEqual(shot,next)
      continue
     }
     assert.deepEqual(shot.counts.slice(0,2),next.counts.slice(0,2))
     if(compact)assert.deepEqual(shot,next)
     else if(body){
      assert.deepEqual(shot.tiers,next.tiers)
      assert.equal(shot.faceDrawn,next.faceDrawn)
      assert.equal(shot.counts[5],next.counts[5])
      assert.equal(next.counts[2]-shot.counts[2],next.bodyExtra)
      assert.equal(shot.counts[3]-next.counts[3],next.bodyFull-next.bodyDrawn)
     }else assert.equal(shot.counts[3]-next.counts[3],next.faceFull-next.faceDrawn)
    }
    console.log(n,'LOD verified',b.shots.street)
   }else{
    console.log(n,'frame mismatches',runs[0].trace.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(runs[1].trace[i])).length)
    assert.deepEqual(runs[0].shots,runs[1].shots)
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
