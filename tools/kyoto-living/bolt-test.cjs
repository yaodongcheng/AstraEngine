// CPU replay of the R12 silk station on the same shelf and first assignment.
// Exercise the generated draw lists and actual N finger and wrist vertices.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {min,max,abs,sin,cos,hypot}=Math
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const city=path.join(root,'kyoto-living-r21'),scene=path.join(city,'r15/京之町.html')
const version=process.argv.find(a=>a.startsWith('--shots='))?.slice(8)??'r12'
assert(/^r[0-9a-z]+$/.test(version))
const report=path.join(city,version,'silk/report.json')
const h=require('../kyoto-actor/humanoid.js').humanoid(),rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
const wardrobe=require('./wardrobe.js').wardrobe(h)
rig.bindTools(wardrobe.parts)
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {silkRoll}=require('./bolt.js'),cloth=silkRoll()
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r','')
const file=k=>path.resolve(__dirname,k)
const source=k=>read(file(k)).replaceAll('export function','function')
const n=path.join(root,'kyoto-life-r20/actor-01/n'),page=path.join(n,'四条町人.html'),inputs=path.join(n,'inputs.json')
const files=[...['bolt.cjs','bolt.js','bolt-test.cjs','district-map.cjs','district.js','shops.js','motion.js','render.js','wardrobe.js','../kyoto-actor/columns.js','../kyoto-actor/humanoid.js','../../src/animation.js','../../src/mesh-query.js'].map(file),scene,report,page,inputs]
const hashes=()=>Object.fromEntries(files.map(p=>[path.relative(__dirname,p),crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]))
const start=hashes()
const old=read(page),needle='const people=await actorRenderer(',k=old.indexOf(needle)+needle.length
const {meshes}=JSON.parse(old.slice(k,old.indexOf(',anim)',k)))
const body=new Float32Array(columns(require('node:zlib').gunzipSync(Buffer.from(meshes[0].v,'base64')),12,true).buffer)
const hands=JSON.parse(read(inputs)).pieces.filter(p=>['Thumb','Wrist','Finger'].includes(p.name))
const capture=JSON.parse(read(report))
const shots=capture.items.filter(p=>p.station?.kind==='silk')
const shop=require('./district-map.cjs')(scene).create().shops.find(b=>b.owner?.uid===shots[0].uid)
assert(shop&&shop.set===28&&shop.worksite.kind==='silk')
const scale=shop.s,owner=shop.owner
const summary={version,scale,uid:owner.uid,poses:0,fingerChecks:0,presses:0,deep:0,lowest:1,lowestTable:1,loose:0,peak:0}
function inject(){
 let html=read(scene),count=0,submission
 function change(a,b){
  count++
  assert.equal(html.split(a).length,2,'ambiguous or missing '+a)
  html=html.replace(a,()=>b)
 }
 function before(a,b){
  if(a.includes('sim.vehicles'))submission=b
  change(a,b+'\n'+a)
 }
 require('./bolt.cjs').inject(change,before,source)
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
 assert.equal(count,4)
 const root=read(file('render.js'))
 for(const line of ['async function livingRenderer(input,anim){'," const goods=['cart','stock'].map(kind=>{",'  if(!stat.submitted&&!stat.panels)return','  for(const person of sim.vehicles){'])assert.equal(root.split(line).length,2)
 // Evaluate only our own injected scheduling fragment with instrumented
 // lists, not the archived page or any actual GPU code.
 const submit=new Function('silkRoll','shop',`
 const {sin,cos,hypot}=Math
 const sim={shops:[shop]},paramsK=new Set(),input={},fr={},stat={},unroll=silkRoll(),single=false
 const visible=()=>true,mirrorTest=()=>true,take=()=>0,at=()=>0,data=new Float32Array(28+68*16)
 let silkSites,lists
 const silkPanel=()=>lists
 return (t,station,d)=>{
  const eye=shop.worksite.top.slice();eye[0]+=d
  sim.clock=t;shop.owner.station=station
  lists={main:[],casters:[],water:[]}
  ${submission}
  return [stat.silkPanels,lists.main.length,lists.casters.length,lists.water.length,stat.silkDesk?.lod,stat.silkDesk?.length]
 }`)(silkRoll,{...shop,owner:{}})
 const q={kind:'silk',elapsed:1.34,duration:7.7}
 assert.deepEqual(submit(0,null,1).slice(0,5),[0,0,0,0,undefined])
 assert.deepEqual(submit(1,q,1).slice(0,5),[1,1,1,1,0])
 assert.deepEqual(submit(1.01,q,8).slice(0,5),[1,1,1,1,1])
 assert.deepEqual(submit(1.02,q,31).slice(0,5),[1,1,0,1,2])
 assert.deepEqual(submit(1.1,null,1).slice(0,5),[1,1,1,1,0])
 const interruption=Array.from({length:18},(_,i)=>submit(1.1+i/30,null,1)[5]??-.108)
 for(let i=1;i<interruption.length;i++)assert(interruption[i]<=interruption[i-1])
 summary.rewind=interruption
 assert.deepEqual(submit(1.7,null,1).slice(0,5),[0,0,0,0,undefined])
 summary.inject=count
}
inject()
function coord(v,i,m,o,j){
 const a=o+16*v[i+9]+j,b=o+16*v[i+10]+j,w=v[i+11]
 const x=v[i],y=v[i+1],z=v[i+2]
 return (1-w)*(m[a]*x+m[a+4]*y+m[a+8]*z+m[a+12])+w*(m[b]*x+m[b+4]*y+m[b+8]*z+m[b+12])
}
const parts=[0,1,2].map(i=>cloth.mesh(i)),palette=new Float32Array(28+68*16)
summary.parts=parts.map(({v,i})=>{
 assert(v.every(Number.isFinite)&&i.every(n=>n*18<v.length))
 for(let k=0;k<v.length;k+=18){
  assert(v[k+8]===30&&v[k+9]>=0&&v[k+10]<68&&v[k+11]>=0&&v[k+11]<=1)
  assert(abs(hypot(v[k+3],v[k+4],v[k+5])-1)<1e-6)
 }
 return {vertices:v.length/18,triangles:i.length/3,bytes:v.byteLength+i.byteLength}
})
const mm=x=>Math.round(1e6*x)/1e3
function test(row,t,lod,mode){
 const q={...row.station,elapsed:t},[x0,y0,z0]=q.top,m=cloth.sample(t,q.duration)
 const rec={mode,t,lod,length:mm(m.length),press:m.press}
 if(m.length<=-.089)return rec
 cloth.write(palette,0,q.top,q.yaw,scale,m)
 const {v,i}=parts[lod],xyz=new Float32Array(v.length/6)
 let floor=1,lower=1,front=-1,raw=1
 for(let j=0,a=0;j<v.length;j+=18,a+=3){
  const x=xyz[a]=coord(v,j,palette,28,0)
  const y=xyz[a+1]=coord(v,j,palette,28,1)
  const z=xyz[a+2]=coord(v,j,palette,28,2)-.6
  const radius=y>=-.004&&y<=.023?.106:.104
  floor=min(floor,z+.394)
  lower=min(lower,hypot(x-.105,z+.287)-radius)
  if(x>0)raw=min(raw,hypot(x,z+.104)-radius)
  front=max(front,x)
 }
 summary.lowestTable=min(summary.lowestTable,floor)
 rec.tip=[mm(xyz[0]),mm(xyz[1]),mm(xyz[2])]
 rec.aboveDesk=mm(floor);rec.rolls=[mm(lower),mm(raw)];rec.front=mm(front)
 summary.peak=max(summary.peak,front)
 if(min(lower,raw)<0)summary.loose++
 const panel=createMeshQuery(xyz,i,{include:k=>xyz[3*i[k]+2]>-.091})
 const actor={...owner,x:row.x,y:row.y,z:row.z,angle:row.angle,station:q,
  work:row.work,activity:row.task,turnRate:0,speed:0,strength:0,lod:0}
 actor.suit=wardrobe.dress(actor);actor.handTool=actor.suit.tool
 assert(!actor.handTool)
 const matrix=rig.sample(actor,row.t+t-row.station.elapsed),c=cos(row.angle-q.yaw),s=sin(row.angle-q.yaw)
 const dx=actor.x-x0,dy=actor.y-y0
 const X=dx*sin(q.yaw)-dy*cos(q.yaw),Y=dx*cos(q.yaw)+dy*sin(q.yaw)
 let gap=1,nearest
 for(const p of hands)for(let k=p.base*12;k<(p.base+p.count)*12;k+=12){
  const u=coord(body,k,matrix,0,0)*actor.width,v=coord(body,k,matrix,0,1)*actor.width
  const x=(X+c*u-s*v)/scale,y=(Y+s*u+c*v)/scale
  if(x<-.097||x>.113||y<-.156||y>.186)continue
  const z=(coord(body,k,matrix,0,2)*actor.height+row.z-z0)/scale
  const r=panel.cast([x,y,.36],[x,y,-.13])
  if(!r)continue
  summary.fingerChecks++
  const d=(z-.36+.49*r.t)*scale
  if(d<gap){gap=d;nearest=[p.name,mm(x),mm(y),mm(z)]}
 }
 rec.gap=gap===1?null:mm(gap);rec.nearest=nearest
 summary.lowest=min(summary.lowest,gap)
 if(gap<-.004)summary.deep++
 if(abs(gap)<=.01)summary.presses++
 summary.poses++
 return rec
}
const frames=shots.map(p=>test(p,p.station.elapsed,0,'recorded-station'))
const draws=[]
for(const [i,f] of capture.frames.entries()){
 const desk=f.people?.silkDesk
 if(!desk)continue
 const p=capture.items[i]
 const item=test(p,desk.elapsed,desk.lod,'render-stat')
 item.frame=f.id
 item.advance=p.station.elapsed-desk.elapsed
 frames.push(item)
 draws.push({frame:f.id,time:desk.elapsed,mm:mm(desk.length),advance:mm(item.advance),seen:desk.seen,cast:desk.casts,wet:desk.wet})
 assert.equal(item.length,mm(desk.length))
 assert.equal(f.people.silkPanels,1)
}
summary.draws=draws
for(let i=0;i<=231;i++)frames.push(test(shots[4],i/30,0,'30hz'))
for(const lod of [1,2])for(let i=0;i<=231;i+=6)frames.push(test(shots[4],i/30,lod,'coarse'))
assert.deepEqual(start,hashes(),'concurrent source edit')
const running=frames.filter(p=>p.mode==='30hz'&&p.tip)
summary.maxStepMM=max(...running.slice(1).map((p,j)=>hypot(...p.tip.map((v,i)=>v-running[j].tip[i]))))
summary.contactFrames=running.filter(p=>p.gap!=null&&abs(p.gap)<10).length
summary.uncoiled=running.length
const result={scope:'Recorded silk station xyz, angle and elapsed on the current motion rig. Dense replay holds the contact spot fixed. R15 candidate hooks exercised in memory. Top-side hand gaps in world mm. Roll and desk gaps at panel vertices in local mm, excluding cloth fed within the donor. No room, visibility, complete triangle intersection or GPU claims.',hashes:start,summary,frames}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{console.log(summary);console.table(frames.filter(p=>p.mode==='recorded-station'))}
assert(summary.poses>240&&summary.fingerChecks>100000)
assert(summary.lowest>-.004&&summary.lowestTable>.05&&summary.loose===0)
assert(summary.maxStepMM<40&&summary.contactFrames>100)
