// Join by exact stream identity, never by display name, sex or costume.
const {root}=require('./inputs.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const [source,version]=process.argv.slice(2)
for(const v of [source,version])assert.match(v,/^r\d+[a-z]?$/)
const dir=path.join(root,version)
const library=path.resolve(__dirname,'../../ResourceLibrary/characters/jp-sengoku/packages/general-1.1.0')
const relative=path.relative(dir,library).replaceAll('\\','/')
const read=file=>JSON.parse(fs.readFileSync(file))
const bench=read(path.join(dir,'bench.json'))
const records=read(path.join(library,'Metadata/角色表.json')).characters
const checked=read(path.join(root,source,'verified.json'))
const inputs=read(path.join(root,source,'sources.json'))
const captures=read(path.join(dir,'views/captures.json'))
assert.deepEqual(captures.errors,[])
const frames=new Map(captures.frames.map(f=>[f.name,f]))
const visited=new Set(),seen=new Map(),groups=new Map()
const problems=new Map([
 ['J1-a10_0826','兜帽造型，未定位到成对眼球'],
 ['J2-a01_2067','角盔造型，未识别可用眼球与脸皮组合'],
 ['J2-a01_2075','面具造型，未定位到成对眼球'],
 ['npc200_00','存在皮肤材质，未找到独立眼球']
])
const comments=require('./catalog-eyes.json')
const sight=read(path.join(root,source,'sight.json'))
const prior=read(path.join(root,'r142','review.json')).rows
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
const reference=new Map(prior.map(r=>[r.id+'/'+r.slot,r]))
assert.equal(reference.size,bench.length)
for(const id of Object.keys(comments))assert(records.some(r=>r.id===id),id)
const rows=bench.map((r,i)=>{
 const look=records.find(x=>x.id===r.id),s=look.models.find(m=>m.slot===r.slot)
 const {id,name,group,num,slot,estimate,key,variant,metrics}=r
 assert.equal(i,num)
 assert.equal(inputs[i].id,id)
 assert.equal(inputs[i].slot,slot)
 assert.equal(inputs[i].variant,variant)
 assert(fs.existsSync(path.join(library,look.preview)))
 const flags=[]
 const old=reference.get(id+'/'+slot)
 assert.equal(old.group,group)
 assert.equal(!!metrics,!!old.metrics)
 const before={}
 const photos={}
 if(variant){
  if(!seen.has(variant))seen.set(variant,num)
  if(!groups.has(key))groups.set(key,new Set())
  groups.get(key).add(id)
  for(const angle of group==='历史人物'?['正面','斜侧','左侧','右侧','耳后']:['正面','斜侧']){
   if(metrics){
    before[angle]='../r142/'+old.photos[angle][1]
    assert(fs.existsSync(path.join(dir,before[angle])))
   }
   photos[angle]=(metrics?['src','fit']:['src']).map(mode=>{
    const file=seen.get(variant)+'-'+angle+'-'+mode+'.jpg'
    const f=frames.get(file)
    assert(f&&f.variant===variant&&f.mode===mode&&f.angle===angle,file)
    if(mode==='fit')assert.equal(f.count[0],10498)
    assert(fs.statSync(path.join(dir,'views',file)).size>6000)
    visited.add(file)
    return 'views/'+file
   })
  }
 }
 const risk=metrics?Math.max(metrics.toFit[2],metrics.toTarget[2]):null
 const contacts=metrics?checked[key].contacts:null
 const eyes=metrics?sight[variant]:null
 let front,oblique
 if(metrics){
  front=eyes[0].map(mean)
  oblique=[0,1].map(i=>mean([...eyes[-30][i],...eyes[30][i]]))
  assert([...front,...oblique].every(x=>x>=0&&x<=1))
  if(r.embedded)flags.push('恢复原眼图')
  if(Math.min(...eyes[0][1])<.8)flags.push('眼缘待查')
  if(oblique[1]<oblique[0])flags.push('斜侧下降')
 }
 if(!metrics)flags.push('未拟合')
 if(estimate)flags.push('眼裂估算')
 if(contacts)flags.push('面相交')
 if(risk>=10)flags.push('偏差较大')
 if(metrics&&risk>old.risk)flags.push('P95 上升')
 if(metrics&&old.contacts&&!contacts)flags.push('相交消除')
 if(r.secondEye)flags.push('双眼分图')
 if(look.identityConfidence==='待核')flags.push('身份待核')
 if(comments[id])flags.push('目检记录')
 const skin=inputs[i].skin||[]
 const mesh=skin.map(t=>path.basename(t.entry)+' · '+t.key.join('/')).join(' + ')
 return {num,id,slot,name,group,flags,photos,contacts,risk,metrics,mesh,before,front,oblique,eyes,
  oldRisk:old.risk,oldContacts:old.contacts,oldNote:old.note,
  file:relative+'/'+s.root+'/',preview:relative+'/'+look.preview,history:look.person,
  tags:[look.displayName,...look.aliases,look.appearance].join(' '),
  confidence:look.identityConfidence,desc:look.appearance,source:seen.get(variant),
  reason:problems.get(id)||(r.reason?'鼻尖定位异常，疑似蒙面部件':''),note:comments[id]||(!metrics?old.note:'')}
})
assert.equal(visited.size,captures.frames.length)
const history=new Map(records.filter(x=>x.identityGroup==='历史人物').map(r=>[r.id,r.person||r.displayName]))
for(const r of rows){
 r.shared=[...(groups.get(bench[r.num].key)||[])].filter(x=>x!==r.id)
 if(r.group==='历史人物')continue
 const names=[...new Set(r.shared.map(id=>history.get(id)).filter(Boolean))]
 if(names.length){
  r.flags.push('与历史组共用脸皮')
  r.tags+=' '+names.join(' ')
  r.note+=' 与历史组「'+names.join('、')+'」的归一化脸皮输入一致，身份未确认。'
 }
}
const main=rows.filter(r=>r.slot===1)
assert.equal(main.length,records.length)
assert.equal(rows.length,records.reduce((a,r)=>a+r.models.length,0))
const summary={}
for(const label of ['全库',...new Set(main.map(r=>r.group))]){
 const select=rows.filter(r=>label==='全库'||label===r.group)
 const subset=select.filter(r=>r.slot===1)
 const fitted=subset.filter(r=>r.metrics)
 const p95=fitted.map(r=>r.risk).sort((a,b)=>a-b)
 summary[label]={looks:subset.length,slots:select.length,solvedSlots:select.filter(r=>r.metrics).length,
  appearances:new Set(subset.filter(r=>r.photos.正面).map(r=>r.source)).size,
  fitted:fitted.length,geometry:new Set(fitted.map(r=>bench[r.num].key)).size,
  estimated:fitted.filter(r=>r.flags.includes('眼裂估算')).length,
  restored:fitted.filter(r=>r.flags.includes('恢复原眼图')).length,
  front:[0,1].map(i=>mean(fitted.map(r=>r.front[i]))),
  oblique:[0,1].map(i=>mean(fitted.map(r=>r.oblique[i]))),
  obliqueWorse:fitted.filter(r=>r.flags.includes('斜侧下降')).length,
  contact:fitted.filter(r=>r.contacts).length,over10:p95.filter(x=>x>=10).length,
  worse:fitted.filter(r=>r.risk>r.oldRisk).length,better:fitted.filter(r=>r.risk<r.oldRisk).length,
  avg:fitted.reduce((s,r)=>s+r.risk,0)/fitted.length,oldAvg:fitted.reduce((s,r)=>s+r.oldRisk,0)/fitted.length,
  worst:p95.at(-1)}
}
console.log(visited.size,summary)
const data={rows,summary,frames:visited.size,gpu:captures.gpu}
const html=fs.readFileSync(path.join(__dirname,'catalog.html'),'utf8')
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
fs.writeFileSync(path.join(dir,'全库核查.html'),html,{flag:'wx'})
fs.writeFileSync(path.join(dir,'review.json'),JSON.stringify(data,null,2),{flag:'wx'})
