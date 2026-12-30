const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=process.argv[2]
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f+'.json')))
const sha=read('inputs').reports[0].hash
const mean=v=>v.reduce((s,x)=>s+x,0)/v.length
function describe(rows){
 const table={}
 for(const k of Object.keys(rows[0])){
  const v=rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
  if(v.length)table[k]={mean:mean(v),p95:v[Math.ceil(.95*v.length)-1],p99:v[Math.ceil(.99*v.length)-1],max:v.at(-1),min:v[0]}
 }
 return table
}
const report=[]
for(const w of [1280,1920]){
 const runs=read('cost-'+w),split=read('split-'+w)
 for(const s of [runs,split]){
  assert.equal(s.sha,sha);assert.equal(s.meta.msaa,4);assert.equal(s.meta.width,w)
  assert.deepEqual(s.errors,[])
 }
 assert.deepEqual(runs.runs.map(r=>r.mode),['off','on','on','off','far','motion'])
 for(const mode of ['off','on','far','motion']){
  const samples=runs.runs.filter(r=>r.mode===mode)
  const frames=samples.flatMap(r=>r.raw.frames)
  const dt=frames.map(r=>r.dt).sort((a,b)=>b-a)
  const table=describe(frames)
  const stages=split.runs.filter(r=>r.mode===mode).flatMap(r=>r.raw.split)
  if(mode!=='motion')assert.equal(table.active.mean,+(mode==='on'))
  if(mode==='on'||mode==='off'){
   assert(stages.length>0)
   for(const r of samples)assert.deepEqual(r.raw.eye,runs.runs[0].raw.eye)
  }
  const data={w,mode,browser:runs.browser,warmMs:runs.warmMs,samples:dt.length,fps:1000/mean(dt),
   low:1000/mean(dt.slice(0,Math.ceil(dt.length/100))),over:dt.filter(d=>d>1000/60).length,over17:dt.filter(d=>d>17).length,
   table,timers:stages.length?describe(stages):null}
  const avg=k=>table[k].mean
  console.log([w,mode,dt.length,data.fps,data.low,table.dt.p95,table.dt.p99,dt[0],data.over,data.over17,
    ...['cpu','gpu','ai','poseIncludingFace','face','calls','worldTriangles','visible','active'].map(avg),table.heap.max/1048576].map(v=>typeof v==='number'?+v.toFixed(4):v).join(' '))
  if(data.timers)console.log('  '+Object.entries(data.timers).map(([k,v])=>k+'='+v.mean.toFixed(4)).join(' '))
  report.push(data)
 }
 console.log('warm',runs.warmMs,runs.browser)
}
fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({sha,report},null,2),{flag:'wx'})
