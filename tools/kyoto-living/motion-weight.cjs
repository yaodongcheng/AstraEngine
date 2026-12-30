// Matched pairs only. Replay one archived controller stream through the two
// modes. Do not infer a slide by comparing two runs with different clocks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {project,stats,visible,inspect,archived}=require('./motion-stride.cjs')
const {livingRig}=require('./motion.js'),{humanoid}=require('../kyoto-actor/humanoid.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const {hypot,abs,min,max,PI,atan2,cos,sin}=Math
const round=x=>Math.round(x*1000)/1000
const delta=(a,b)=>1000*hypot(a[0]-b[0],a[1]-b[1])
function route(uid='R10020',hz=30,seconds=70,dir='r34'){
 const file=path.join(root,dir,'京之町.html')
 const W=require('./district-map.cjs')(file,true,{yoke:true,craftRows:true,sliding:true,rites:true})
 const L=W.create(),a=L.trail=L.byId.get(uid)
 const page=fs.readFileSync(file,'utf8').replaceAll('\r','')
 const i=page.indexOf('function wardrobe('),j=page.indexOf('\n}',i)
 assert(i>0&&j>i&&a)
 const w=Function('return '+page.slice(i,j+2))()(humanoid(),true,true,true)
 const frames=[]
 for(let frame=0;frame<seconds*hz;frame++){
  L.tick(1/hz,[a.x,a.y,1.56],10.9,false)
  const suit=w.dress(a),{rank,age,sex,carry,cargo,temper,inside}=a
  const inputs={rank,age,sex,carry,cargo,temper,suit,yoke:a.yoke&&{...a.yoke},inside:!!inside}
  frames.push({uid,frame,t:L.clock,x:a.x,y:a.y,z:0,width:a.width,height:a.height,angle:a.angle,
    speed:a.speed,stride:a.stride,rate:a.turnRate,phase:a.phase,lastTick:a.lastTick,m:a.strength,
    role:a.role,activity:a.activity,tool:suit.tool,inputs,contacted:true,visible:true,poseLOD:0,focus:true})
 }
 return frames
}
function source(arg='R10020',hz,seconds,surface=false){
 if(/^R\d+$/.test(arg))return route(arg,hz,seconds)
 const report=JSON.parse(fs.readFileSync(arg.endsWith('.json')?arg:path.join(root,arg,'report.json'),'utf8'))
 const frames=report.walk.frames
 const phases=(Array.isArray(report.pass)?report.pass:[]).filter(o=>o.phase==='lower'||o.phase==='raise')
 const pickup=phases.find(o=>o.phase==='raise')
 for(const f of frames){
  f.replaySurface=surface
  if(f.inputs)continue
  const carry=['crate','bolt','sack'].includes(f.tool)||f.tool==='pole'&&(!pickup||f.t<pickup.t-pickup.elapsed)
  f.inputs={carry}
  // R34 rack logged the shaft state on a separate clock. Only interpolate
  // elapsed time in its actual 3.1 s lowering or lifting segment.
  if(f.tool==='pole'&&f.focus&&phases.length){
   const state=phases.find(o=>f.t>=o.t-o.elapsed-1e-7&&f.t<o.t-o.elapsed+3.1-1e-7)
   f.inputs.yoke=state?{...state,z:surface?state.z-f.z:0,angle:state.yaw,duration:3.1,elapsed:f.t-state.t+state.elapsed}:{phase:'carry',loaded:carry}
   f.inputs.suit=carry?{yokeProp:'bolt',yokeBase:.1}:{}
  }
 }
 return frames
}
const newer=(anim,human)=>{const rig=livingRig(anim,human);rig.enableStride?.(true);return rig}
function burden(rows,factory){
 const h=humanoid(),spans=[],grip=[]
 let prior
 project(rows,factory,(f,a,skin)=>{
  if(!f.focus)return
  if(!visible(f)||!a.carry||!['pole','bolt','crate','sack'].includes(f.tool)||f.speed<.8||
     f.floor?.some(v=>abs(v)>.06)){prior=null;return}
  const at=(key,x,y,z)=>{
   const k=16*h.index[key]
   return [0,1,2].map(i=>skin[k+12+i]+skin[k+i]*x+skin[k+4+i]*y+skin[k+8+i]*z)
  }
  const pole=f.tool==='pole',cargo=at('ik_hand_gun',0,.37,1.02)
  const palm=pole?at('hand_r',.243,.069,.73):at('hand_r',.264,.069,.739)
  const spot=pole?at('ik_hand_root',.193,.411,1.352):at('ik_hand_gun',.236,.37,1.02)
  grip.push(1000*hypot(...palm.map((x,i)=>x-spot[i])))
  const pass=Math.floor(f.phase*2),q=f.phase-.5*pass
  if(!prior||prior.pass!==pass||prior.frame+1!==f.frame||prior.tool!==f.tool){
   prior={pass,q0:q,tool:f.tool,pole,h:[],c:[]}
   spans.push(prior)
  }
  prior.frame=f.frame;prior.q=q
  prior.c.push(1000*cargo[2]);prior.h.push(1000*at('pelvis',0,0,.887)[2])
 })
 const complete=spans.filter(s=>s.q0<=.08&&s.q>=.42&&s.h.length>=5)
 const range=(pole,key)=>stats(complete.filter(s=>s.pole===pole).map(s=>max(...s[key])-min(...s[key])))
 return {gripMm:stats(grip),poleHipMm:range(true,'h'),poleCargoMm:range(true,'c'),boxHipMm:range(false,'h'),boxCargoMm:range(false,'c')}
}
function residual(rows,A){
 const diffs=[]
 for(let i=0;i<rows.length;i++)if(visible(rows[i]))for(const k of [0,1]){
  const f=rows[i]
  diffs.push({uid:f.uid,frame:f.frame,foot:k?'R':'L',mm:delta(f.feet[k],A[i].feet[k])})
 }
 return {frames:stats(diffs.map(r=>r.mm)),over1:diffs.filter(r=>r.mm>1).length,worst:diffs.sort((a,b)=>b.mm-a.mm)[0]}
}
function pairs(A,B,observed){
 const previous=new Map(),groups={},all=[],doors=new Set()
 let active=0,unsupported=0
 for(const f of A)if(f.inputs?.inside!==undefined){
  const p=previous.get(f.uid)
  if(p&&p.inputs.inside!==f.inputs.inside)for(let j=-12;j<=12;j++)doors.add(f.uid+'/'+(f.frame+j))
  previous.set(f.uid,f)
 }
 previous.clear()
 for(let i=0;i<A.length;i++){
  const f=A[i],g=B[i],j=previous.get(f.uid)
  previous.set(f.uid,i)
  if(!visible(f)||j===undefined)continue
  const p=A[j],q=B[j],dt=f.t-p.t
  if(!visible(p)||p.frame+1!==f.frame||dt<=0||dt>.075)continue
  active++
  const rate=abs(f.rate),accel=(f.speed-p.speed)/dt
  const state=rate>1.4?(f.speed<.18?'pivot':'corner'):accel>1.7?'start':accel<-1.7?'stop':f.speed<.08?'still':'walk'
  const low=(r,k)=>(r.feet[k][2]-r.z-r.height*(r.floor[k]+.105*Math.tan(r.slope[k]||0)))*1000
  if(min(low(g,0),low(g,1))>8)unsupported++
  for(let k=0;k<2;k++){
   // Freeze eligibility on the baseline foot. A new pose lifting the foot
   // is still evaluated against its original XY, never omitted.
   if(max(low(f,k),low(p,k))>8)continue
   const u=(f.phase+(k?0:.5))%1
   const phase=u<.08||u>.92?'touch':u<.42?'stance':u<.58?'release':'recovery'
   const x=delta(f.feet[k],p.feet[k]),y=delta(g.feet[k],q.feet[k])
   const entry={uid:f.uid,frame:f.frame,foot:k?'R':'L',state,phase,activity:f.activity,tool:f.tool,dt:round(dt),x:round(x),y:round(y),air:round(low(g,k))}
   all.push(entry)
   const keys=['all',state,phase]
   if(observed?.[i]?.feet&&max(delta(observed[i].feet[k],f.feet[k]),delta(observed[j].feet[k],p.feet[k]))<.1){
    keys.push('reproduced')
    if(f.focus)keys.push('reproducedFocus')
   }
   if(f.inputs.carry)keys.push('loaded')
   if(doors.has(f.uid+'/'+f.frame))keys.push('door')
   if(f.focus)keys.push('focus')
   for(const key of keys)(groups[key]??=[]).push(entry)
  }
 }
 const report={}
 for(const [k,items] of Object.entries(groups)){
  const by=key=>stats(items.map(v=>v[key]))
  report[k]=[by('x'),by('y')]
 }
 return {active,unsupported,report,worst:all.sort((a,b)=>b.x-a.x).slice(0,10),after:all.sort((a,b)=>b.y-a.y).slice(0,10)}
}
module.exports={source,route,pairs,newer,project,burden,residual}
if(require.main===module){
 require('node:os').setPriority(0,19)
 const rows=source(process.argv[2],Number(process.argv[3])||30,Number(process.argv[4])||70,process.argv.includes('--surface'))
 if(process.argv.includes('--sole')){
  assert(!process.argv.includes('--surface'),'Full sole mesh replay requires a flat reference plane')
  const {measure}=require('./motion-sole.cjs')
  console.log(JSON.stringify({r34:measure(rows,archived('r34')),stride:measure(rows,newer)},null,2))
  return
 }
 if(process.argv.includes('--cost')){
  const sample=rows.filter(f=>f.focus&&visible(f)),runs=[[],[]]
  const input=sample.length?sample:rows
  for(let i=0;i<6;i++)for(const k of i%2?[1,0]:[0,1]){
   let duration=0,calls=0
   const factory=(anim,h)=>{
    const rig=livingRig(anim,h)
    rig.enableStride(!!k)
    const contacts=rig.contacts,pose=rig.sample
    rig.contacts=(a,g)=>{const t=performance.now();contacts(a,g);duration+=performance.now()-t}
    rig.sample=(a,time)=>{const t=performance.now(),m=pose(a,time);duration+=performance.now()-t;calls++;return m}
    return rig
   }
   project(input,factory)
   if(i>1)runs[k].push(round(1000*duration/calls))
  }
  console.log({samples:input.length,units:'CPU microseconds per contacts + sample on flat ground',off:runs[0],on:runs[1]})
  return
 }
 const A=project(rows,archived('r34')),B=project(rows,newer)
 const result=pairs(A,B,rows)
 if(process.argv.includes('--load')){
  console.log({r34:burden(rows,archived('r34')),stride:burden(rows,newer)})
  if(rows[0]?.feet)console.log('Baseline residual (XY)',residual(rows,A))
  return
 }
 if(process.argv.includes('--json'))console.log(JSON.stringify({...result,observed:rows[0]?.feet?inspect(rows):null,baseline:inspect(A),revised:inspect(B)},null,2))
 else{
  console.log(rows.length,result.active,result.unsupported)
  for(const [k,[a,b]] of Object.entries(result.report))console.log(k,a.n,a.p95,a.p99,a.max,'=>',b.p95,b.p99,b.max)
  for(const item of result.worst)console.log(Object.values(item).join(' '))
 }
}
