// Use the original street's seven WebGL timer queries, without instrumenting its draw loop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const version=process.argv[2],tag=process.argv[3]||'gpu'
const uncapped=tag.startsWith('uncapped')
const audit=tag==='calls'
assert.match(version,/^r\d+[a-z]?$/)
assert.match(tag,/^[a-z0-9-]+$/)
const folder=path.join(root,version,tag)
const metadata=JSON.parse(fs.readFileSync(path.join(root,version,'lod.json')))
const baseline=metadata.jp56||metadata.rigHash?'r157':metadata.perView?'r155':metadata.resident?'r154':metadata.compact?'r152':'r149'
fs.mkdirSync(folder)
async function sample(browser,revision){
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(({end,audit})=>{
  const raf=window.requestAnimationFrame.bind(window),trace=[]
  // Run separately from the timed trials. Count the whole renderer to avoid
  // overlooking state changes made outside an individual character pass.
  const calls={}
  if(audit){
   const proto=WebGL2RenderingContext.prototype
   for(const key of ['bindTexture','activeTexture','uniform1i','uniform1f','uniform4fv','drawElementsInstanced']){
    const method=proto[key]
    calls[key]=0
    proto[key]=function(...args){
     const f=window.templeStats?.frames
     if(f>=60&&f<end)calls[key]++
     return method.apply(this,args)
    }
   }
  }
  let last=-1,step=0,ready
  window.requestAnimationFrame=fn=>raf(t=>{
   if(last!==t){last=t;step++}
   const frame=window.templeStats?.frames||0
   fn(1000+(window.life?frame:step)*1000/60)
   const s=window.templeStats
   if(!window.life||!s?.people||s.frames===frame||window.measured)return
   ready??=performance.now()
   if(s.frames>60&&s.frames<=end){
    const a=s.people
    trace.push([a.visible,a.submitted,a.draws,a.triangles,a.instances,s.performance.cpuMs,t])
   }
   if(s.frames===end){
    const gl=document.querySelector('#view').getContext('webgl2')
    window.measured={trace,calls,ready,clock:life.clock,roster:life.actors.map(a=>[a.identity,a.gear]),
     gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
     error:gl.getError(),stages:s.split?.slice(-160)}
   }
  })
 },{end:uncapped?481:241,audit})
 const url=pathToFileURL(path.join(root,revision,'京之町.html'))
 url.search='?people=54&clean=1&split=1'
 await p.goto(url.href,{timeout:420000})
 await p.waitForFunction(()=>window.measured,null,{timeout:420000})
 const r=await p.evaluate(()=>window.measured)
 await p.close()
 assert.deepEqual(errors,[])
 assert.equal(r.error,0)
 assert.equal(r.trace.length,uncapped?421:181)
 if(audit){
  console.log(revision,r.calls)
  return {...r,revision}
 }
 assert.equal(r.stages?.length,160,'Requires EXT_disjoint_timer_query_webgl2')
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
 const metrics={raf:(r.trace.at(-1)[6]-r.trace[0][6])/(r.trace.length-1),cpu:median(r.trace.map(t=>t[5])),
  scene:median(r.stages.map(t=>Object.values(t).reduce((a,b)=>a+b,0))),
  actors:median(r.stages.map(t=>t.skinShadow+t.skinMirror+t.skinMain)),
  ...Object.fromEntries(Object.keys(r.stages[0]).map(k=>[k,median(r.stages.map(t=>t[k]))]))}
 console.log(revision,metrics,r.ready)
 return {...r,metrics,revision,uncapped}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:uncapped?['--disable-frame-rate-limit','--disable-gpu-vsync']:[]})
 try{
  const runs=[]
  for(const revision of audit?[baseline,version]:[baseline,version,version,baseline]){
   const r=await sample(browser,revision)
   fs.writeFileSync(path.join(folder,runs.length+'-'+revision+'.json'),JSON.stringify(r),{flag:'wx'})
   if(runs.length){
    const ref=runs[0]
    assert.equal(ref.gpu,r.gpu)
    assert.equal(ref.clock,r.clock)
    assert.deepEqual(ref.roster,r.roster)
    for(const [i,t] of r.trace.entries()){
     if(metadata.perView&&!metadata.jp56&&!metadata.rigHash&&revision!==baseline){
      assert.equal(t[0],ref.trace[i][0])
      for(const k of [1,2,3,4])assert(t[k]<=ref.trace[i][k])
      if(runs.at(-1).revision===revision)assert.deepEqual(t.slice(0,5),runs.at(-1).trace[i].slice(0,5))
      continue
     }
     for(const k of metadata.compact?[0,1,2,3,4]:[0,1,4])assert.equal(t[k],ref.trace[i][k])
     if(runs.at(-1).revision===revision)assert.deepEqual(t.slice(0,5),runs.at(-1).trace[i].slice(0,5))
    }
   }
   runs.push(r)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
