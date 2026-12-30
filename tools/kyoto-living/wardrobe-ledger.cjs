// Geometry, trace, packed progress and brush contact checks, without a GPU.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {PI,min,max,hypot,round,abs,sin,cos}=Math
const {wardrobe,wardrobeInkGLSL}=require('./wardrobe.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const h=require('../kyoto-actor/humanoid.js').humanoid(),ward=wardrobe(h),tool=ward.parts.find(p=>p.id==='ledger')
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
rig.bindTools(ward.parts);rig.compactLOD()
const left=h.index.ik_hand_l,right=h.index.ik_hand_r
const tip=[.264,.015,.666],range=a=>[min(...a),max(...a)],dist=(a,b)=>1000*hypot(...a.map((x,j)=>x-b[j]))
const point=(m,key,[x,y,z])=>[0,1,2].map(k=>{const i=key*16+k;return m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]})
const result={scope:'Metres in local binding frame. CPU checks only. Simulates the page hinge and ink on the main mesh. Grip/cuff and table contacts not certified.',
 packing:0,geometry:[],workshop:[],traces:[]}
assert.equal(tool.trace,ward.ledger.trace)
assert.equal(tool.starts.length,13)
for(const [k,t] of tool.starts.entries())assert(t>0&&t<1&&(!k||t>tool.starts[k-1]))
const shader=wardrobeInkGLSL(),render=fs.readFileSync(path.join(__dirname,'render.js'),'utf8')
assert(render.includes('wardrobeInkGLSL()')&&render.includes('a.ledgerOpen,0,1)*63)*512')&&render.includes('a.ledgerProgress,0,1)*511))/32768'))
assert(shader.includes('vec2(-.165,.079)')&&shader.includes('32768.')&&shader.includes('leafBits&511'))
for(let mask=0;mask<512;mask++)for(let open=0;open<64;open++)for(let tick=0;tick<512;tick++){
 const f=Math.fround(mask+(open*512+tick)/32768),bits=round((f-Math.floor(f))*32768)
 assert(Math.floor(f)===mask&&(bits>>9)===open&&(bits&511)===tick)
 result.packing++
}
function leaf([x,y,z],open){
 const a=PI*(1-open/63),c=cos(a),s=sin(a)
 return [-.165+c*(x+.165)-s*(y-.079),.079+s*(x+.165)+c*(y-.079),z]
}
function inkDepth(time,progress){
 const phase=round(progress*511)/511
 return .42*(phase<=0?-1:phase>=1?1:min(1,max(-1,24*(phase-time))))
}
function initialDepth(time,progress){
 const phase=round(progress*127)/127
 const f=min(1,max(0,(phase-time+.006)/.007))
 return .42-1.4*(1-f*f*(3-2*f))
}
function inspectMesh({v,i},level){
 const coords=[],surface=[],nib=[],lines=[],binding=[],flip=[]
 for(let k=0;k<v.length;k+=18){
  const p=Array.from(v.slice(k,k+3)),mat=v[k+8]
  coords.push(...p)
  assert([left,right].includes(v[k+9])&&v[k+11]===0)
  if(v[k+9]===right){
   if(dist(p,tip)<.3)nib.push(p)
   continue
  }
  if(mat===45){
   const t=v[k+6],u=v[k+7]
   assert(t>=0&&t<=1)
   if(v[k+24]!==t)continue
   const q=Array.from(v.slice(k+18,k+21))
   if(u===0)lines.push([])
   lines.at(-1).push({x:(p[0]+q[0])/2,z:(p[2]+q[2])/2,t,width:dist(p,q)})
  }
  if(mat>=45)flip.push(p)
  if(mat===47)binding.push(p)
 }
 for(let k=0;k<i.length;k+=3)if(v[18*i[k]+8]===46)surface.push(i[k],i[k+1],i[k+2])
 const page=createMeshQuery(coords,surface)
 assert.equal(lines.length,13)
 let buried=0,visible=0,checks=0,errors=[],heights=[],widths=[],reveal=[],legacy=[]
 for(const line of lines){
  for(const p of line){
   const target=tool.trace(4*p.t)
   errors.push(dist([p.x,.078,p.z],[target.x,target.y,target.z]))
   widths.push(p.width)
   if(inkDepth(p.t,0)<0)buried++
   if(inkDepth(p.t,1)>0)visible++
   checks++
   const hit=page.cast([p.x,.080,p.z],[p.x,.074,p.z])
   assert(hit)
   heights.push(80-6*hit.t)
  }
  for(let k=1;k<line.length;k++){
   const a=line[k-1],b=line[k]
   for(let j=0;j<20;j++){
    const t=a.t+(b.t-a.t)*j/20,pen=tool.trace(4*t)
    for(const depth of [initialDepth,inkDepth]){
     const lo=depth(a.t,t),hi=depth(b.t,t)
     const f=hi>=0?1:lo<=0?0:lo/(lo-hi)
     const out=depth===inkDepth?reveal:legacy
     out.push(dist([pen.x,pen.z],[a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f]))
    }
   }
  }
 }
 assert(checks===buried&&checks===visible&&max(...errors)<.001&&max(...reveal)<.55)
 assert(heights.every(d=>abs(d-78)<.001))
 assert(nib.length>=6)
 const pivotErrors=[],closed=[],cross=[]
 for(let open=0;open<64;open++){
  for(const p of flip){
   const q=leaf(p,open)
   pivotErrors.push(abs(hypot(q[0]+.165,q[1]-.079)-hypot(p[0]+.165,p[1]-.079)))
   // The inner nine millimetres include the binding and its thread.
   if(q[0]<-.174&&q[1]<.078)cross.push(q)
  }
  if(!open)for(const p of binding)closed.push(leaf(p,open)[0])
 }
 assert(max(...closed)<-.1649&&cross.length===0)
 return {level,bytes:v.byteLength+i.byteLength,vertices:v.length/18,triangles:i.length/3,strokes:lines.length,
  samples:checks,buried,visible,rulingMM:range(heights),strokeWidthMM:range(widths),maxKnotErrorMM:max(...errors),
  sameTextInitialDepthErrorMM:max(...legacy),maxInkFrontErrorMM:max(...reveal),nibSamples:nib.length,nibRadiusMM:range(nib.map(p=>dist(p,tip))),
  maxPivotDriftMM:1000*max(...pivotErrors),leftPageCrossings:cross.length,closedX:range(closed)}
}
function contact(m,a){
 const {x,y,z,lift}=tool.trace(a.ledgerProgress*4)
 const actual=point(m,right,tip),surface=point(m,left,[x,y,z]),expected=point(m,left,[x,y+lift,z])
 return {errorMM:dist(actual,expected),liftMM:dist(actual,surface),writing:lift<1e-6}
}
function workshop(lod){
 const motion='记账',a={id:31,lod,poseLOD:lod,motion,suit:ward.dress({motion}),handTool:'ledger'}
 const samples=[],errors=[],lift=[]
 let active=0,writing=0
 for(let j=0;j<7*60;j++){
  const t=j/60,m=rig.sample(a,t),open=a.ledgerOpen,p=a.ledgerProgress
  assert(m.every(Number.isFinite)&&open>=0&&open<=1&&p>=0&&p<=1)
  const c=contact(m,a)
  if(t>=1.45&&t<=5.45){
   assert(open===1&&abs(4*p-(t-1.45))<1e-5)
   active++
   writing+=+c.writing
   errors.push(c.errorMM);lift.push(c.liftMM)
  }
  if(j%3===0&&lod===0)samples.push({t,open,p,...c})
 }
 assert(active>230&&writing>100)
 assert(max(...errors)<.01&&max(...lift)<10.01)
 if(!lod)result.traces=samples
 a.handTool='';a.motion='静立';a.suit=ward.dress(a)
 rig.sample(a,7.1)
 assert(!a.ledgerOpen&&!a.ledgerProgress)
 return {lod,active,writing,tipErrorMM:range(errors),liftMM:range(lift)}
}
for(const [j,p] of tool.lods.entries()){
 result.geometry.push(inspectMesh(p,j))
 result.workshop.push(workshop(j))
}
function city(){
 const layout='r24/京之町.html',map=require('./district-map.cjs')(path.join(root,layout))
 const sim=map.create(),eye=[...sim.eight[0].at(-1.96,4.05),1.95]
 const sites=sim.shops.filter(b=>b.owner&&b.worksite),active=new Map()
 const logs=[],types={},circulation={},owners=new Set()
 const count={shops:sites.length,active:0,closed:0,writing:0,tipErrorMM:0,interrupted:0,finished:0,observed:0}
 sim.observer=true
 rig.linkActors(sim.byId)
 for(let n=0;n<30*90;n++){
  sim.tick(1/30,eye,10.9,false)
  // Outside the ten close-up benches, count the scheduled poses once
  // per second. Do not run rig or contact checks for those distant actors.
  if(n%30===0)for(const b of sim.shops){
   const a=b.owner
   if(!a||ward.dress(a,a.overrides||{}).prop!=='ledger')continue
   owners.add(a.uid)
   const row=circulation[b.type]??={}
   row[a.activity]=(row[a.activity]||0)+1
  }
  for(const b of sites){
   const a=b.owner
   a.suit=ward.dress(a,a.overrides||{})
   const picked=rig.closeLedger(a,sim.clock,a.suit)
   a.handTool=picked.tool
   a.lod=a.poseLOD=0
   let event=active.get(a.uid)
   if(picked.prop!=='ledger'){
    if(event){
     event.stop=a.activity
     if(event.maxProgress===1)count.finished++
     else count.interrupted++
     active.delete(a.uid)
    }
    continue
   }
   assert(!a.inspection&&!a.station&&!a.exchange&&!a.bedding&&!a.carry)
   const m=rig.sample(a,sim.clock),open=a.ledgerOpen,p=a.ledgerProgress
   assert(m.every(Number.isFinite)&&open>=0&&open<=1&&p>=0&&p<=1)
   if(!event){
    event={shop:b.type,uid:a.uid,task:a.activity,t:sim.clock,duration:a.assignment?.duration,held:0,samples:0,
     writing:0,first:open,maxProgress:0,tipErrorMM:0}
    active.set(a.uid,event);logs.push(event)
   }
   count.active++;event.samples++
   types[b.type]=(types[b.type]||0)+1
   event.end=sim.clock;event.last=open
   event.maxProgress=max(event.maxProgress,p)
   if(a.suit!==picked){event.held++;count.closed++;continue}
   if(open===1&&p>0&&p<1){
    const c=contact(m,a)
    event.tipErrorMM=max(event.tipErrorMM,c.errorMM)
    count.tipErrorMM=max(count.tipErrorMM,c.errorMM)
    if(c.writing){event.writing++;count.writing++}
   }
  }
 }
 count.observed=owners.size
 count.openAtEnd=active.size
 assert(count.shops>0&&count.finished>0&&count.writing>0&&count.tipErrorMM<.01)
 return {scope:'Observer in the rice shop. 90s at 30Hz, clear 10:54. Ten fixed work spots evaluated at full pose LOD, remaining shop owners sampled at 1Hz. No camera or visibility check.',layout,eye,count,types,circulation,logs}
}
if(process.argv.includes('--city')){
 result.city=city()
 if(!process.argv.includes('--json'))console.log(result.city)
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else console.log(result.geometry,result.workshop)
