// Local N-body replay. No GPU, camera or scene writes. Ratios are computed
// from the actual submitted triangles, including the coarser index levels.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const {sqrt,min,max,hypot,abs,round}=Math
const {columns}=require('../kyoto-actor/columns.js')
const {panelLevels}=require('./levels.js')
const {draperyTailor}=require('./drapery.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const locked=process.argv.includes('--r47')
const living=path.join(root,'kyoto-living-r21'),release=require(path.join(living,'r47/sources.json'))
const source=name=>locked?path.join(living,'wardrobe-audit/bundle-r44',name+'.txt'):path.join(__dirname,name)
const sha=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const hashes={}
for(const name of ['motion.js','wardrobe.js','levels.js','drapery.js','drapery-check.cjs']){
 const native=name==='motion.js'||name==='wardrobe.js'
 hashes[name]=sha(native?source(name):path.join(__dirname,name))
 if(locked&&(native||name==='levels.js'))assert.equal(hashes[name],release.modules[name])
}
const clothes=require(source('wardrobe.js'))
const {wardrobeTailor,wardrobeElbows}=clothes
const {livingRig}=require(source('motion.js'))
const n=path.join(root,'kyoto-life-r20/actor-01/n')
const {reports,pieces}=require(path.join(n,'inputs.json'))
const file=path.join(n,reports[0].file)
const html=fs.readFileSync(file,'utf8'),tag='const people=await actorRenderer('
const k=html.indexOf(tag)+tag.length
const [body]=JSON.parse(html.slice(k,html.indexOf(',anim)',k))).meshes
const read=(data,stride)=>columns(gunzipSync(Buffer.from(data,'base64')),stride,true).buffer
const raw=new Float32Array(read(body.v,12)),index=new Uint32Array(read(body.i,1))
const h=require('../kyoto-actor/humanoid.js').humanoid()
const rig=livingRig(require('@astra/engine/animation'),h)
const ward=clothes.wardrobe(h,true,true,true,true,true,true)
rig.bindTools(ward.parts);rig.compactLOD(true)
hashes[path.basename(file)]=sha(file)
if(locked)assert.equal(hashes[path.basename(file)],release.reports[0].actor)
const round3=x=>round(x*1000)/1000
function profile(){
 const before=wardrobeTailor(raw.slice(),pieces,2),after=before.slice()
 const start=performance.now()
 draperyTailor(after,pieces)
 const prepareMs=round3(performance.now()-start)
 const levels=panelLevels(before,index,12,pieces)
 assert.deepEqual(levels,panelLevels(after,index,12,pieces))
 const edits={}
 for(const p of pieces)for(let i=0;i<p.count;i++){
  const k=(p.base+i)*12
  let changed=false
  for(let j=0;j<12;j++)if(before[k+j]!==after[k+j]){
   assert(['Kosode','Sleeve'].includes(p.name))
   assert(Number.isFinite(after[k+j])&&j>=3&&j<=7)
   if(j>=6){
    if(p.name==='Kosode')assert(j===6&&(i%57<15||i%57>41))
    if(p.name==='Sleeve')assert(i<20*33)
   }
   changed=true
  }
  if(changed){
   assert(abs(hypot(after[k+3],after[k+4],after[k+5])-1)<1e-5)
   edits[p.name]=(edits[p.name]||0)+1
  }
 }
 wardrobeElbows(before,pieces,h);wardrobeElbows(after,pieces,h)
 return {before,after,edits,prepareMs,levels}
}
function surface(v,m){
 const p=new Float64Array(v.length/4)
 for(let k=0,j=0;k<v.length;k+=12,j+=3){
  const a=v[k+9]*16,b=v[k+10]*16,t=v[k+11],x=v[k],y=v[k+1],z=v[k+2]
  const f=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
  for(let q=0;q<3;q++)p[j+q]=1000*((1-t)*f(a+q)+t*f(b+q))
 }
 return p
}
// The singular values of d(uv in texels)/d(pos in mm) isolate distortion
// along any direction, rather than just the two original triangle edges.
function metric(p,a,b,c,v){
 const i=a*3,j=b*3,k=c*3
 const x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2]
 const X=p[k]-p[i],Y=p[k+1]-p[i+1],Z=p[k+2]-p[i+2]
 const E=x*x+y*y+z*z,G=X*X+Y*Y+Z*Z,F=x*X+y*Y+z*Z,area2=E*G-F*F
 const u=1536*(v[b*12+6]-v[a*12+6]),w=1024*(v[b*12+7]-v[a*12+7])
 const U=1536*(v[c*12+6]-v[a*12+6]),W=1024*(v[c*12+7]-v[a*12+7])
 const det=u*W-w*U,T=(G*(u*u+w*w)+E*(U*U+W*W)-2*F*(u*U+w*W))/area2
 const high=sqrt(.5*(T+sqrt(max(0,T*T-4*det*det/area2)))),area=sqrt(area2)
 const low=abs(det)/(area*high)
 assert(Number.isFinite(low)&&Number.isFinite(high)&&area>0)
 return {ratio:high/max(low,1e-8),area,low,det}
}
function stats(data){
 const ordered=data.slice().sort((a,b)=>a.ratio-b.ratio),n=ordered.length
 const area=ordered.reduce((s,q)=>s+q.area,0)
 return {n,p50:round3(ordered[n>>1].ratio),p95:round3(ordered[Math.floor(n*.95)].ratio),
  p99:round3(ordered[Math.floor(n*.99)].ratio),worst:round3(ordered.at(-1).ratio),
  areaOver8:round3(ordered.reduce((s,q)=>s+(q.ratio>8?q.area:0),0)/area),
  under10:ordered.filter(q=>q.low<.10).length,area:round3(area/2)}
}
function compare({before,after,levels},motion,time,lod){
 const actor={id:31,sex:'女',width:.92,height:.945,outfit:'asagi',motion,lod}
 actor.suit=ward.dress(actor);actor.handTool=actor.suit.tool
 const m=rig.sample(actor,time),p=surface(before,m)
 const i=levels[lod],regions={shoulder:[[],[]],side:[[],[]],sleeve:[[],[]],elbow:[[],[]]}
 for(const {base,count,name} of pieces){
  if(name!=='Kosode'&&name!=='Sleeve')continue
  const w=name==='Kosode'?57:33
  for(let j=0;j<i.length;j+=3){
   const a=i[j],b=i[j+1],c=i[j+2]
   if(a<base||a>=base+count)continue
   const x=((a-base)%w+(b-base)%w+(c-base)%w)/3
   const y=(Math.floor((a-base)/w)+Math.floor((b-base)/w)+Math.floor((c-base)/w))/3
   const section=w===57?(x<15||x>41)?y<=12?'shoulder':'side':null:y<=12?'sleeve':y<25?'elbow':null
   if(!section)continue
   const u=metric(p,a,b,c,before),v=metric(p,a,b,c,after)
   assert(u.det*v.det>=0,'New UV inversion in '+section+' at '+[a,b,c])
   regions[section][0].push(u);regions[section][1].push(v)
  }
 }
 return {motion,time,lod,tool:actor.handTool,regions:Object.fromEntries(Object.entries(regions).map(([k,[u,v]])=>[k,{before:stats(u),after:stats(v)}]))}
}
function coverage(){
 const file=path.join(living,'r47/京之町.html')
 assert.equal(sha(file),release.reports[0].sha)
 const world=require('./district-map.cjs')(file,true,{craftRows:true,sliding:true,rites:true,yoke:true,parasols:true,shift:true,bundle:true})
 const actors=world.create().actors
 assert.equal(actors[0].id,31)
 const bySkirt={},byOutfit={}
 for(const actor of actors){
  const {items,selected,preset}=ward.dress(actor)
  if(items.includes('apron')){
   const skirt=selected.skirt||'none'
   bySkirt[skirt]=(bySkirt[skirt]||0)+1
   byOutfit[preset]=(byOutfit[preset]||0)+1
  }
 }
 return {actors:actors.length,fitActorId:actors[0].id,bySkirt,byOutfit,source:world.info}
}
function audit(){
 const model=profile(),rows=[]
 const poses=[['静立',.4],['行走',.41],['招呼',1.35],['扫地',1.1],['正坐',4],['盘坐',4],['记账',2.85]]
 for(const [motion,t] of poses)for(const lod of [0,1,2,3])rows.push(compare(model,motion,t,lod))
 const data={hashes,prepareMs:model.prepareMs,edits:model.edits,coverage:locked?coverage():undefined,rows}
 if(locked){
  assert.deepEqual(data.coverage.bySkirt,{none:165,suso:26,hakama:115})
  for(const r of rows)for(const name of ['side','shoulder']){
   const {before,after}=r.regions[name]
   assert(after.p95<before.p95)
   if(!r.lod)assert(after.p95<before.p95*.35)
  }
 }
 return data
}
if(require.main===module){
 const result=audit()
 if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
 else{
  console.log(result.edits,'first CPU ms',result.prepareMs,result.coverage?.bySkirt||'')
  for(const r of result.rows)console.log(r.motion,r.lod,...Object.values(r.regions).map(({before:a,after:b})=>a.p95+'>'+b.p95))
 }
}
module.exports={profile,compare,audit,hashes,h,rig,root,pieces,sha,clothes,ward}
