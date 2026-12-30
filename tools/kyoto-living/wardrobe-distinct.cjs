// Geometry-only diagnostic on the R21 skinned attachments.
// Both directions, one finite segment per indexed edge. These counts
// measure shell crossings, not cloth-body gaps or shaded pixel coverage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const w=require('./wardrobe.js').wardrobe(h,true)
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
rig.bindTools(w.parts);rig.compactLOD()
const {createMeshQuery}=require('@astra/engine/mesh-query')
function mesh(id,level,m){
 const {v,i}=w.parts.find(p=>p.id===id).lods[level],p=[]
 for(let j=0;j<v.length;j+=18){
  const x=v[j],y=v[j+1],z=v[j+2],a=16*v[j+9],b=16*v[j+10],t=v[j+11]
  const at=k=>x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12]
  for(let l=0;l<3;l++)p.push(at(a+l)*(1-t)+at(b+l)*t)
 }
 return {v,i,p,query:createMeshQuery(p,i)}
}
function edge(a,b){
 const counts={hit:0,load:0,strap:0}
 const seen=new Set()
 for(let k=0;k<a.i.length;k+=3)for(let j=0;j<3;j++){
  const x=a.i[k+j],y=a.i[k+(j+1)%3],key=Math.min(x,y)*65536+Math.max(x,y)
  if(seen.has(key))continue
  seen.add(key)
  const p=a.p.slice(x*3,x*3+3),q=a.p.slice(y*3,y*3+3)
  if(b.query.cast(p,q)){counts.hit++;counts[a.v[x*18+1]<-.165?'load':'strap']++}
 }
 return counts
}

const cases=[]
const pairs=['kago:mae','kago:eri','pack:mae','pack:eri','pouch:eri','mae:eri','pack:hakama','kago:hakama','pouch:mae','pouch:hakama']
const add=(id,level,m,label,prop)=>{
 const cache={},get=id=>cache[id]??=mesh(id,level,m)
 const counts={}
 for(const spec of [...pairs,...(prop?['eri:'+prop,'mae:'+prop,'kyahan:'+prop]:[])]){
  const [a,b]=spec.split(':'),A=get(a),B=get(b)
  counts[spec]=edge(A,B).hit+edge(B,A).hit
 }
 cases.push({id,level,label,prop,counts})
}
for(const level of [0,1,2]){
 const bind=Array.from({length:h.n*16},(_,k)=>+(k%16%5===0))
 add('bind',level,bind,'bind','')
 for(const [motion,t] of [['行走',.15],['行走',.59],['搬箱',.25],['搬箱',.49],['搬箱',.71],['搬箱',.92],['搬运米袋',1.03],['行礼',1.11],['挑担',1.25],['提桶',1.34]]){
  const a={id:10070,motion,lod:level,poseLOD:level}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  add(a.id,level,rig.sample(a,t),motion+' '+t,a.suit.prop)
 }
 for(let j=0;j<40;j++){
  const a={id:10070,motion:'搬箱',lod:level,poseLOD:level}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  const m=rig.sample(a,j*.04)
  const A=mesh('mae',level,m),B=mesh('crate',level,m)
  cases.push({id:a.id,level,label:'搬箱 '+j*.04,prop:a.suit.prop,counts:{'mae:crate':edge(A,B).hit+edge(B,A).hit}})
 }
 for(const item of ['白米','素绢','竹笼','青菜'])for(const [phase,giver,committed] of [['give',true,false],['counter',true,false],['receive',false,true]]){
  const a={id:10070,x:0,y:0,z:0,angle:0,rank:2,role:'脚夫',sex:'男',lod:level,poseLOD:level,activity:'交接',
   exchange:{id:'test',peer:'R10130',kind:'送货',item,elapsed:phase==='give'?.55:phase==='counter'?.93:1.25,
    committed,giver,holder:phase,anchor:[0,.52,.796]}}
  a.suit=w.dress(a);a.handTool=a.suit.tool
  const m=rig.sample(a,a.exchange.elapsed)
  assert(m.every(Number.isFinite))
  add(a.id,level,m,phase,a.suit.prop)
 }
}
const totals={}
for(const row of cases)for(const [spec,n] of Object.entries(row.counts))totals[spec]=(totals[spec]||0)+n
const files=Object.fromEntries([__filename,'wardrobe.js','motion.js'].map(file=>[path.basename(file),require('node:crypto').createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,file))).digest('hex')]))
console.log(JSON.stringify({totals,files,...(process.argv.includes('--json')?{cases}:{})},null,2))
