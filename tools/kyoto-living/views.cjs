// Same whole city, ordinary street cameras in their authored order. No image synthesis.
// Stationary-pose mode isolates resource quality. Moving trials are reported separately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const [pw,root,name='views',sides='r19e,native,standard',width='1280',options='']=process.argv.slice(2)
const dir=path.resolve(root),out=path.join(dir,name)
fs.mkdirSync(out)
const sources=JSON.parse(fs.readFileSync(path.join(dir,'sources.json'),'utf8')).reports
const hash=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const trials=[]
const w=+width,h=w*9/16,query='?light=0&clean&mode=still&hour=10.9'+(options?'&'+options:'')
async function trial(side){
 assert(['standard','r19e','native','affine'].includes(side))
 const ref=sources[+(side==='native')],base=side==='r19e'
 const actual=side==='affine'?query+'&affine':query
 const input=base?path.resolve(dir,'../../kyoto-soil-r19e/京之町高清.html'):path.join(dir,ref.name)
 const sha=hash(input)
 assert.equal(sha,base?ref.base:ref.sha)
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 const r={side,sha,input,query:actual,browser:b.version(),errors:[],rows:[]}
 trials.push(r)
 const dest=path.join(out,side)
 fs.mkdirSync(dest)
 try{
  const p=await b.newPage({offline:true,viewport:{width:w,height:h}})
  p.on('pageerror',e=>r.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))r.errors.push(m.text())})
  await p.goto(pathToFileURL(input).href+actual,{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>65,null,{timeout:90000})
  const meta=r.meta=await p.evaluate(()=>{const {device,width,height,msaa,light,climate}=templeStats;return {device,width,height,msaa,light,climate,views:review.views}})
  assert.equal(meta.msaa,4);assert.equal(meta.width,w);assert.equal(meta.height,h);assert.match(meta.device,/4060 Ti/)
  assert.deepEqual(meta.views,trials[0].meta.views)
  for(let i=0;i<meta.views.length;i++){
   const result=await p.evaluate(async i=>{
    review.go(i)
    const s=templeStats,n=s.frames,began=performance.now()
    let clear=0
    await new Promise(resolve=>{
     function next(){
      if(s.frames>n+21&&!s.missing&&!s.fetching)clear++
      else clear=0
      if(clear>=8||performance.now()-began>11000)resolve()
      else requestAnimationFrame(next)
     }
     requestAnimationFrame(next)
    })
    const pop=window.life?.actors
    return {i,label:review.views[i][0],eye:review.coords(),world:pop?.length,who:pop?.map(a=>[a.uid,a.x,a.y,a.angle]),ready:clear>=8,
     waitMs:performance.now()-began,frames:s.frames-n,fetching:s.fetching,missing:s.missing,nearFallback:s.nearFallback,perf:s.performance,
     tri:s.tri,people:s.people,failures:s.failures,light:s.light,climate:s.climate}
   },i)
   if(result.who){
    result.identities=require('node:crypto').createHash('sha256').update(JSON.stringify(result.who)).digest('hex')
    delete result.who
   }
   const img=path.join(dest,i+'.png')
   await p.screenshot({path:img,type:'png',timeout:18000})
   result.image=hash(img)
   r.rows.push(result)
   if(!result.ready||i%10===0)console.log(side,i,result.label,result.ready,result.missing,result.people?.visible)
  }
 }finally{
  fs.writeFileSync(path.join(dest,'log.json'),JSON.stringify(r,null,2),{flag:'wx'})
  await b.close()
 }
}
;(async()=>{
 for(const side of sides.split(','))await trial(side)
 const findings=[]
 for(const t of trials){
  assert.equal(t.rows.length,t.meta.views.length)
  for(const r of t.rows){
   const ref=trials[0].rows[r.i],actor=trials.find(x=>x.rows[r.i].identities)?.rows[r.i]
   if(!r.ready||r.failures?.length||r.missing||r.eye.some((x,i)=>Math.abs(x-ref.eye[i])>.0001)||r.identities&&actor.identities!==r.identities)
    findings.push({side:t.side,i:r.i,eye:r.eye,ready:r.ready,identities:r.identities,missing:r.missing,failures:r.failures})
  }
  if(t.errors.length)findings.push({side:t.side,errors:t.errors})
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify({order:sides,w,h,findings,count:trials[0].rows.length},null,2),{flag:'wx'})
 console.log('Review mismatches',findings.length)
})()
