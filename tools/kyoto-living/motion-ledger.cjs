// Original N stream, real wardrobe coordinates and the actual animated nib.
// The page envelope is a conservative pair of rotating rectangular blocks.
const assert=require('node:assert/strict'),path=require('node:path')
const {rig,h,w,groups}=require('./motion-bed.cjs')
const {sin,cos,hypot,abs,min,max,PI}=Math
const mm=v=>Math.round(v*1e6)/1e3
const left=h.index.ik_hand_l*16,right=h.index.ik_hand_r*16
const hands=groups.filter(p=>p.group==='handL'||p.group==='handR')
function world(m,k,x,y,z){
 return [0,1,2].map(j=>m[k+j]*x+m[k+4+j]*y+m[k+8+j]*z+m[k+12+j])
}
function local(m,k,p){
 const x=p[0]-m[k+12],y=p[1]-m[k+13],z=p[2]-m[k+14]
 return [0,4,8].map(i=>x*m[k+i]+y*m[k+i+1]+z*m[k+i+2])
}
const tip=m=>world(m,right,.264,.015,.666)
function wrist(m,side){
 const joint=name=>{
  const i=h.index[name+'_'+side]*16
  return world(m,i,-h.bind[i+12],-h.bind[i+13],-h.bind[i+14])
 }
 const A=joint('lowerarm'),B=joint('hand'),C=joint('middle_01')
 const a=B.map((v,i)=>v-A[i]),b=C.map((v,i)=>v-B[i])
 const c=a.reduce((n,x,i)=>n+x*b[i],0)/(hypot(...a)*hypot(...b))
 return Math.acos(max(-1,min(1,c)))*180/PI
}
function quantized(levels){
 const all=[],touch=[]
 for(let i=0;i<=240;i++){
  const p=w.ledger.trace(i/60),q=w.ledger.trace(4*Math.round(i*levels/240)/levels)
  const delta=mm(hypot(p.x-q.x,p.z-q.z))
  all.push(delta)
  if(!p.lift)touch.push(delta)
 }
 function report(values){
  values.sort((a,b)=>a-b)
  return {count:values.length,p95:values[Math.ceil(.95*values.length)-1],max:values.at(-1)}
 }
 return {levels,allMm:report(all),touchMm:report(touch)}
}
function gap(m,progress){
 const [x,y,z]=local(m,left,tip(m)),p=w.ledger.trace(4*progress)
 return hypot(x-p.x,y-p.y-p.lift,z-p.z)
}
function audit(lod=0){
 const a={id:41,motion:'记账',handTool:'ledger',lod}
 const range={},extremes={},flex={l:0,r:0}
 let last,step=0,ink=0,writing=0,peak=0
 function measure(name,v,t){
  const r=range[name]??=[Infinity,-Infinity]
  if(v<r[0]){r[0]=v;extremes[name]=t}
  if(v>r[1])r[1]=v
 }
 rig.compactLOD(true)
 for(let i=0;i<=420;i++){
  const t=i/60,m=rig.sample(a,t)
  for(const side of ['l','r'])flex[side]=max(flex[side],+wrist(m,side).toFixed(2))
  const nib=tip(m)
  if(last)step=max(step,hypot(...last.map((x,j)=>x-nib[j])))
  last=nib
  if(i>=87&&i<=327){
   writing++
   ink+=+(w.ledger.trace((i-87)/60).lift===0)
   assert(abs((i-87)/240-a.ledgerProgress)<1e-6)
   peak=max(peak,gap(m,a.ledgerProgress))
  }
  if(i%2||lod)continue
  const angle=PI*(1-Math.round(a.ledgerOpen*63)/63),c=cos(angle),s=sin(angle)
  const [tx,ty,tz]=local(m,left,nib)
  // Inverse rotation of the right leaf about its hinge.
  function page(x,y,z){
   const X=x+.165,Y=y-.079
   const open=max(abs(X*c+Y*s-.062)-.062,abs(Y*c-X*s+.0155)-.0145)
   const fixed=max(abs(X+.062)-.062,abs(Y+.0155)-.0145)
   return max(abs(z-.728)-.080,min(open,fixed))
  }
  measure('tipEnvelope',page(tx,ty,tz),t)
  for(const {group,v,start,end,stride} of hands){
   const side=group==='handL'?'L':'R',bone=h.names[v[start+10]]
   const frames=side==='L'?[left]:[left,right]
   let closest=Infinity,grip=Infinity
   for(let k=start;k<end;k+=stride){
    const p=16*v[k+9],q=16*v[k+10],b=v[k+11],d=1-b
    const x=v[k],y=v[k+1],z=v[k+2]
    const X=d*(m[p]*x+m[p+4]*y+m[p+8]*z+m[p+12])+b*(m[q]*x+m[q+4]*y+m[q+8]*z+m[q+12])
    const Y=d*(m[p+1]*x+m[p+5]*y+m[p+9]*z+m[p+13])+b*(m[q+1]*x+m[q+5]*y+m[q+9]*z+m[q+13])
    const Z=d*(m[p+2]*x+m[p+6]*y+m[p+10]*z+m[p+14])+b*(m[q+2]*x+m[q+6]*y+m[q+10]*z+m[q+14])
    for(const j of frames){
     const u=X-m[j+12],v=Y-m[j+13],w=Z-m[j+14]
     const A=m[j]*u+m[j+1]*v+m[j+2]*w
     const B=m[j+4]*u+m[j+5]*v+m[j+6]*w
     const C=m[j+8]*u+m[j+9]*v+m[j+10]*w
     if(j===left)closest=min(closest,page(A,B,C))
     else{
      const f=min(1,max(0,((B-.027)*.176+(C-.681)*.259)/(.176**2+.259**2)))
      grip=min(grip,hypot(A-.264,B-.027-.176*f,C-.681-.259*f)-(.0065-.0006*f))
     }
    }
   }
   measure('paper_'+bone,closest,t)
   if(side==='R')measure('brush_'+bone,grip,t)
  }
 }
 for(const [key,r] of Object.entries(range)){
  range[key]=r.map(mm)
  extremes[key]=+extremes[key].toFixed(3)
 }
 return {lod,writing,ink,tipPeakMm:mm(peak),maxNibStepMm:mm(step),flex,range,extremes}
}
function streets(dir='r21',seconds=31){
 const filename=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21',dir,'京之町.html')
 const W=require('./district-map.cjs')(filename),L=W.create()
 const shops=L.shops.filter(b=>b.worksite),eye=[...L.eight[0].at(-1.96,4.05),1.95]
 L.observer=true
 const prev=new Map(),jobs=[],active=new Map()
 for(let i=0;i<seconds*30;i++){
  L.tick(1/30,eye,10.9,false)
  for(const b of shops){
   const a=b.owner,t=L.clock
   a.lod=0;a.suit=w.dress(a)
   const shown=rig.closeLedger(a,t,a.suit)
   a.handTool=shown.tool
   const m=rig.sample(a,t)
   const wrists=[...world(m,16*h.index.hand_l,-.275,.055,.808),...world(m,16*h.index.hand_r,.275,.055,.808)]
   let job=active.get(a)
   if(shown.tool==='ledger'){
    if(!job){
     job={shop:b.type,id:a.uid,begin:+t.toFixed(2),task:a.activity,duration:a.assignment?.duration,frames:0,writing:0,
      tipPeakMm:0,stepMm:0,writeMm:0,hold:0,progress:0,wristPeak:0}
     active.set(a,job);jobs.push(job)
    }
    if(a.suit.tool!=='ledger')job.hold++
    job.frames++
    if(a.ledgerProgress>0&&a.ledgerProgress<1&&!job.hold){
     job.writing++
     job.wristPeak=max(job.wristPeak,+wrist(m,'r').toFixed(2))
     job.tipPeakMm=max(job.tipPeakMm,mm(gap(m,a.ledgerProgress)))
    }
    job.progress=+a.ledgerProgress.toFixed(3)
    job.open=+a.ledgerOpen.toFixed(3)
   }else if(job){
    job.end=+t.toFixed(2);active.delete(a)
    assert.equal(a.ledgerOpen,0);assert.equal(a.ledgerProgress,0)
   }
   if(job&&prev.has(a))for(const start of [0,3]){
    const move=mm(hypot(...wrists.slice(start,start+3).map((v,k)=>v-prev.get(a)[k+start])))
    if(move>job.stepMm){job.stepMm=move;job.worst=+t.toFixed(2)}
    if(!job.hold&&a.ledgerProgress>0&&a.ledgerProgress<1)job.writeMm=max(job.writeMm,move)
   }
   prev.set(a,wrists)
  }
 }
 return jobs
}
function verify(rows){
 for(const row of rows){
  assert(row.writing===241&&row.ink>0&&row.ink<row.writing)
  assert(row.tipPeakMm<.01&&row.maxNibStepMm<16)
  assert(row.flex.l<45&&row.flex.r<65)
 }
 const r=rows[0].range
 for(const k of ['paper_hand_l','paper_index_01_l','paper_thumb_01_l','paper_ring_01_l',
  'paper_middle_01_l','paper_pinky_01_l','brush_index_01_r','brush_thumb_01_r','brush_middle_01_r']){
  assert(r[k][0]>=-.5&&r[k][1]<=.7,k)
 }
 for(const [k,v] of Object.entries(r))if(k.startsWith('paper_')&&k.endsWith('_r'))assert(v[0]>=1,k)
 assert(r.tipEnvelope[0]>=-.01&&r.brush_hand_r[0]<15)
}
if(require.main===module){
 if(process.argv.includes('--city'))console.log(JSON.stringify(streets(process.argv[3],+(process.argv[4]||31)),null,2))
 else{
  const rows=[0,1,2,3].map(audit)
  console.log(JSON.stringify({rows,quantized:[127,511].map(quantized)},null,2))
  verify(rows)
 }
}
module.exports={audit,streets,quantized,verify,wrist}
