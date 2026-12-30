// Read-only analysis of inspect.cjs ... motion-walk reports. The original
// phase metric stays intact. Sampling cadence is only a proxy on old pages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const mm=x=>Math.round(x*1000)/1000
const offset=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*1000
function stats(vals){
 const v=vals.sort((a,b)=>a-b)
 if(!v.length)return {n:0}
 return {n:v.length,p50:mm(v[Math.floor(v.length*.5)]),p95:mm(v[Math.ceil(v.length*.95)-1]),max:mm(v.at(-1))}
}
function audit(walk){
 const {frames,segments,digest}=walk
 const hasFlags=frames.every(f=>typeof f.contacted==='boolean'&&typeof f.visible==='boolean'&&Number.isInteger(f.poseLOD))
 const exact=f=>f.contacted&&f.visible&&f.poseLOD===0
 const byId=new Map()
 for(const f of frames){
  if(!byId.has(f.uid))byId.set(f.uid,[])
  byId.get(f.uid).push(f)
 }
 // Relative height above the sampled local foot plane at the ball marker.
 // R4 lacked ankle probes, so use root height and retain a sensitivity sweep.
 function offFloor(f,k){
  const floor=f.contacted&&f.floor?f.height*(f.floor[k]+.105*Math.tan(f.slope[k]||0)):0
  return 1000*(f.feet[k][2]-f.z-floor)
 }
 function runs(rows,k,cut){
  let run=null
  const all=[]
  for(const f of rows){
   if(offFloor(f,k)>cut){run=null;continue}
   if(!run){
    run={from:f.frame,to:f.frame,n:0,start:f.feet[k],maxMm:0}
    all.push(run)
   }
   run.to=f.frame;run.n++
   run.maxMm=mm(Math.max(run.maxMm,offset(run.start,f.feet[k])))
  }
  return all.map(({start,...rest})=>rest)
 }
 const full=segments.filter(s=>s.q0<=.08&&s.q>=.42&&s.n>=5)
 const observations=full.map(s=>{
  const rows=byId.get(s.uid).filter(f=>f.t>=s.t0&&f.t<=s.t)
  assert.equal(rows.length,s.n)
  const k=1-s.pass%2
  assert(Math.abs(Math.max(...rows.map(f=>offset(f.feet[k],s.start)))-s.maxMm)<.001)
  const first=rows[0].frame,last=rows.at(-1).frame
  const allTicks=last-first+1===rows.length
  const third=rows.every((f,j)=>f.frame===first+3*j&&(f.frame+Number(s.uid.slice(1)))%3===0)
  const source=hasFlags?(rows.every(exact)?'visible':rows.some(exact)?'mixed':'secondary'):'unknown'
  const clearance=rows.map(f=>offFloor(f,k))
  const ground=runs(rows,k,8)
  return {uid:s.uid,pass:s.pass,first,last,n:s.n,source,cadence:allTicks?'every':third?'third':'irregular',
   rate:s.rate,lowestSpeed:s.lowestSpeed,maxMm:mm(s.maxMm),low:mm(Math.min(...clearance)),high:mm(Math.max(...clearance)),
   groundMm:Math.max(0,...ground.map(r=>r.maxMm)),ground,
   sensitivity:[4,8,15].map(cut=>Math.max(0,...runs(rows,k,cut).map(r=>r.maxMm)))}
 })
 function summarize(rows){
  const turns=rows.filter(s=>s.rate>1.4)
  return {allMm:stats(rows.map(s=>s.maxMm)),turnMm:stats(turns.map(s=>s.maxMm)),
   turnContinuousNearFloorMm:stats(turns.filter(s=>s.ground.some(r=>r.n>1)).map(s=>s.groundMm)),
   sustainedTurnsMm:stats(turns.filter(s=>s.lowestSpeed>.22).map(s=>s.maxMm)),
   turnsLeavingFloor:turns.filter(s=>s.high>8).length,
   sensitivity:[4,8,15].map((cut,i)=>({cut,turnMm:stats(turns.map(s=>s.sensitivity[i]))}))}
 }
 const all=summarize(observations)
 assert.equal(all.allMm.n,digest.stanceMm.n)
 assert.equal(all.turnMm.n,digest.turningMm.n)
 if(all.turnMm.n){
  assert.equal(all.turnMm.max,mm(digest.turningMm.max))
  assert.equal(all.turnMm.p95,mm(digest.turningMm.p95))
 }
 return {source:hasFlags?'Recorded visible, poseLOD and actual contact query':'No pass flags. Every/third are frame cadence only. Root height approximates floor.',
  definition:'All original intervals preserved. Within a phase, split at marker height over 8 mm. Report the largest XY displacement from first point of each contiguous near-floor interval. Unobserved frames remain unknown. Contact alone does not establish weight bearing.',
  nominal:digest,all,
  byCadence:Object.fromEntries(['every','third','irregular'].map(c=>[c,summarize(observations.filter(o=>o.cadence===c))])),
  bySource:hasFlags?Object.fromEntries(['visible','secondary','mixed'].map(c=>[c,summarize(observations.filter(o=>o.source===c))])):null,
  maxSegments:observations.sort((a,b)=>b.maxMm-a.maxMm).slice(0,12),
  visibleMax:hasFlags?observations.filter(s=>s.source==='visible').slice(0,6):null}
}
if(require.main===module){
 const file=process.argv[2]||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r4/gait/report.json')
 console.log(JSON.stringify(audit(JSON.parse(fs.readFileSync(file,'utf8')).walk),null,2))
}
module.exports=audit
