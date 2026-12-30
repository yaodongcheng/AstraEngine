// CPU regression for the near-foot contact pass. No GPU or actor edits.
// node tools/kyoto-living/plant-verify.cjs [--cost] [rig=rXX] [clip=rXX/companions2]
const os=require('node:os'),assert=require('node:assert/strict')
os.setPriority(0,19)
const {source,run,factory,audit,shoes}=require('./plant-audit.cjs')
const {livingRig}=require('./motion.js')
const {project,archived,stats}=require('./motion-stride.cjs')
const {measure}=require('./motion-doorstep.cjs')
const paths=process.argv.slice(2)
const clip=paths.find(o=>o.startsWith('clip='))?.slice(5)||'r49/companions2'
const version=paths.find(o=>o.startsWith('rig='))?.slice(4)||'tree'
const cartLab=paths.includes('--cart-lab')
function pairedSources(tag){
 assert(tag!=='tree','select archived HTML pages for this check')
 const fs=require('node:fs'),path=require('node:path')
 const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21',tag)
 const digest=src=>require('node:crypto').createHash('sha256').update(src).digest('hex')
 const fingerprint=page=>{
  const src=fs.readFileSync(path.join(root,page),'utf8').replaceAll('\r','')
  const table={}
  for(const name of ['marketLife','livingRig','plantStep','plantCart','wardrobe']){
   const i=src.indexOf('function '+name+'('),j=src.indexOf('\n}',i)
   assert(i>0&&j>i)
   table[name]=digest(src.slice(i,j+2))
  }
  const low=shoes(tag,page)
  table.soles=low.map(g=>digest(g.v.subarray(g.start,g.end)))
  return table
 }
 const standard=fingerprint('京之町.html'),full=fingerprint('原图全模.html')
 assert.deepEqual(standard,full,'paired source or sole geometry mismatch')
 console.log('identical source functions and both sole streams',tag,standard)
}
function direct(enable,stride=true,base=livingRig){
 return (anim,h)=>{
  const rig=base(anim,h)
  rig.enableStride(stride,enable)
  rig.enableFocus(true)
  return rig
 }
}
function verifyCost(rows){
 // Alternating AB, BA. Exclude loading, copying actor input and probes.
 // Measure wall and process CPU time. No browser or frame-rate inference.
 const samples=[[],[]],cpu=[[],[]]
 for(let round=0;round<8;round++){
  for(const mode of round%2?[0,1]:[1,0]){
   let wall=0,calls=0
   const before=process.cpuUsage()
   project(rows,(...args)=>{
    const rig=direct(!!mode)(...args)
    const pose=rig.sample,floor=rig.contacts
    rig.contacts=(a,g)=>{const t=performance.now();floor(a,g);wall+=performance.now()-t}
    rig.sample=(a,t)=>{const start=performance.now(),skin=pose(a,t);wall+=performance.now()-start;calls++;return skin}
    return rig
   })
   const elapsed=process.cpuUsage(before)
   if(round>=2){
    samples[mode].push(Math.round(1e6*wall/calls)/1000)
    cpu[mode].push(Math.round(1e3*(elapsed.system+elapsed.user)/calls)/1000)
   }
  }
 }
 console.log({clip,rows:rows.length,microsecondsPerSample:samples,wall:samples.map(stats),wholeProjectCPU:cpu.map(stats)})
}
function verifyToggle(rows,A,B){
 // The browser inlines plantStep. The normal Node module imports it.
 // Both must emit the same matrices, and the switch defaults to off.
 for(const [label,make,ref] of [
  ['archive baseline',direct(undefined,true,archived('r49')),A],
  ['default tree',direct(undefined),A],
  ['enabled tree',direct(true),B]
 ]){
  let count=0,worst=0
  const eye=project(rows,make,(f,a,m)=>{
   const sample=ref[count++]
   if(sample)for(let i=0;i<m.length;i++)worst=Math.max(worst,Math.abs(m[i]-sample.m[i]))
  })
  assert.equal(eye.length,rows.length)
  assert.equal(worst,0,label)
 }
 const seeds=rows.filter(o=>o.focus).slice(0,260)
 const mode=flag=>project(seeds,direct(flag,false))
 assert.deepEqual(mode(false),mode(true),'no transfer when stride is disabled')
 console.log('disabled and enabled matrix checks',rows.length,'direct samples; stride disabled',seeds.length)
}
function verifyDoor(){
 const lane=require('./motion-weight.cjs').source('r36/rack').filter(f=>f.focus)
 // Nearest recorded terrain points, as in motion-doorstep. This only
 // checks the original in/out lane and does not model other thresholds.
 for(const [lo,hi] of [[1660,1818],[2190,2368]]){
  const part=lane.filter(f=>f.frame>=lo&&f.frame<=hi)
  assert(part.length&&part.some(p=>p.terrain?.length))
  const A=measure(part,factory(false,version)),B=measure(part,factory(true,version))
  const pairs={}
  for(const key of ['penetration','gap','hip','foot']){
   pairs[key]=[A[key].max,B[key].max]
   assert(B[key].max<=A[key].max+.5,'new terrain excursion '+key)
  }
  console.log('R36 observed probe lane',lo,hi,pairs)
 }
}
const {rows,errors,query,observedPlant}=source(clip)
assert(!errors?.length)
assert(new URLSearchParams(query).has('stride'))
if(paths.includes('--cost'))verifyCost(rows)
else{
 if(paths.includes('--pair'))pairedSources(version)
 const shoeData=tag=>shoes(tag).map(({v,start,end})=>v.subarray(start,end))
 if(version!=='tree')assert.deepEqual(shoeData('r49'),shoeData(version),'sole geometry or weights changed')
 const A=run(rows,factory(false,version)),B=run(rows,factory(true,version,cartLab))
 const out=audit(rows,A,B)
 console.log(clip,version,{observedPlant,cartLab,markers:out.residual,raw:out.report.all,loaded:out.report.loaded,
  palm:out.palmShiftMm,relativeGrip:out.gripChangeMm,handles:out.cartHandleMm,airborne:out.airborne,missing:out.missing})
 if(version==='tree'&&!cartLab)verifyToggle(rows,A,B)
 assert(out.residual.max<=.1,'replay differs from recorded actor XY')
 assert(out.airborne[1]<=out.airborne[0])
 assert(out.missing[1]<=out.missing[0])
 assert(out.deepest[1]>=out.deepest[0]-.05)
 assert(out.gripChangeMm.max<=.1)
 for(const key of ['all','walk','stop','corner','runSum']){
  const [a,b]=out.report[key]
  assert(a.n===b.n&&b.p95<a.p95&&b.sum<a.sum,'horizontal slip did not improve for '+key)
 }
 const cartEnabled=cartLab||(version==='tree'?livingRig:archived(version)).toString().includes('plantCart(')
 const [ca,cb]=out.report.cart
 if(cartEnabled){
  assert(ca.n===cb.n&&cb.p95<ca.p95&&cb.sum<ca.sum,'cart regression')
  assert(out.cartHandleMm[1].max<=out.cartHandleMm[0].max+.001,'cart handle drift')
 }else assert.deepEqual(ca,cb,'cart motion changed while disabled')
 verifyDoor()
 console.log('PASS')
}
