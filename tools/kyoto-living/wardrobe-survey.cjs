// Read-only R27 census. Furniture, covers and bodies outside the frustum
// are not removed from the simulation. The view samples are approximations.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const city=path.join(root,'r27/京之町.html'),control=path.join(root,'r24/peak/1280-200-life.json')
const expected=JSON.parse(fs.readFileSync(path.join(root,'r27/sources.json'),'utf8')).modules
const baseline=JSON.parse(fs.readFileSync(control,'utf8')),sha=s=>crypto.createHash('sha256').update(s).digest('hex')
const page=fs.readFileSync(city,'utf8').replaceAll('\r','')
assert.equal(sha(page),'e70e1e5b03391aa06c4f5fbcb85069d087921dfd33e8de34af9213993d0243b1')
assert.equal(expected['wardrobe.js'],'7ae0007e17d78e54551d6e8bf71094d1fbd279004b1f3a08e4cc9dbb00f3fbef')
const scripts={}
function fromCity(name){
 const start=page.indexOf('function '+name+'('),end=page.indexOf('\n}',start)
 assert(start>0&&end>start)
 const text=page.slice(start,end+2)
 scripts[name]=sha(text)
 return new Function('return '+text)()
}
const human=fromCity('humanoid')(),original=fromCity('wardrobe')(human)
const compare=process.argv.includes('--distinct'),variant=compare&&require('./wardrobe.js').wardrobe(human,true)
let w=original
const map=require('./district-map.cjs')(city,true),sim=map.create()
const expr=page.match(/const h=a\.height,w=a\.width,face=(.+)\n +a\.portrait=face/)[1]
const portrait=new Function('a','return '+expr)
const angle=Math.atan2(1,23),c=Math.cos(angle),s=Math.sin(angle)
const {eye,climate,duration}=baseline
assert.deepEqual(eye.slice(0,2),[-19,-198])
assert(page.includes("['四条 · 京米舖',192,458,215,457,.37]")&&page.includes('focal=i===10?34:21'))
const report={scope:'R27 embedded wardrobe, humanoid, portrait expression and marketLife with district-map static layout. R24 peak camera origin, weather and duration. Front is a horizontal cone of actor centres, no height, clipping, occlusion, LOD or GPU visibility claim. Players see different sampling times.',
 files:{page:sha(page),camera:sha(fs.readFileSync(control)),probe:sha(fs.readFileSync(__filename)),layout:sha(fs.readFileSync(path.join(__dirname,'district-map.cjs'))),scripts,simulation:map.info.simulation,expected},
 query:'?people=200&light=0',eye,climate,duration,yaw:angle,focal:21,referenceR24:{visible:baseline.people.visible,submitted:baseline.people.submitted},
 definitions:{kit:'Sorted slots without hand tool/fixture. No body, expression or dye.',shape:'Large headwear, coat, skirt, weapon, back and shoulders; hair, beard, small waist items, shoes and tools excluded.',
 similar:'Same shape and nominal base dye CIE76 distance <= 10. Fabric, light and garment coverage change the perceived colour.',
 adjacent:'Both actors are within the camera cone, <=20m from the eye and <=4m apart in XY.'},named:Object.fromEntries(w.parts.map(p=>[p.id,p.name]))}
const slotNames=['head','torso','skirt','neck','sleeves','shoulder','back','weapon']
// Same large-part signature as survey-a. Also report a conservative
// silhouette (discount the narrow lapel), and a separate leg-inclusive kit.
const tris=new Map((variant||original).parts.map(p=>[p.id,p.lods.map(m=>m.i.length/3)]))
function lab(rgb){
 const [r,g,b]=rgb.map(c=>c>.04045?((c+.055)/1.055)**2.4:c/12.92)
 const f=x=>x>.008856?Math.cbrt(x):7.787*x+16/116
 const x=f((r*.4124564+g*.3575761+b*.1804375)/.95047),y=f(r*.2126729+g*.7151522+b*.072175)
 const z=f((r*.0193339+g*.119192+b*.9503041)/1.08883)
 return [116*y-16,500*(x-y),200*(y-z)]
}
function appearance(a){
 const suit=w.dress(a,a.overrides||{}),sel=suit.selected
 const hat=sel.head&&!['short','queue','kushi','yui','maru'].includes(sel.head)?sel.head:'no-hat'
 const kit=Object.keys(sel).filter(k=>k!=='fixture'&&k!=='tool').sort().map(k=>sel[k]).join('/')||'base'
 const shape=slotNames.map(k=>k==='head'?hat:sel[k]).filter(Boolean).join('/')
 const hue=suit.color.map(x=>Math.round(255*x).toString(16).padStart(2,'0')).join('')
 const x=a.x-eye[0],y=a.y-eye[1],depth=x*c+y*s
 const distance=Math.hypot(x,y),front=depth>0&&Math.abs(y*c-x*s)<=depth*18/21
 return {uid:a.uid,rank:a.rank,role:a.role,age:a.age,name:a.name,sex:a.sex,face:portrait(a),preset:suit.preset,
  silhouette:shape.replace('/eri',''),legShape:shape+'/'+(sel.legs||'none'),
  triangles:[0,1,2].map(l=>suit.items.reduce((sum,id)=>sum+tris.get(id)[l],0)),
  kit,shape,hat,head:sel.head||'base',back:sel.back||'none',torso:sel.torso||'base',skirt:sel.skirt||'base',
  sleeves:sel.sleeves||'base',weapon:sel.weapon||'none',neck:sel.neck||'none',prop:suit.prop||'none',
  width:a.width,height:a.height,hue,lab:lab(suit.color),x:a.x,y:a.y,distance,front}
}
function bins(list,key){
 const count={}
 for(const a of list){
  const k=typeof key==='string'?a[key]:key(a)
  count[k]=(count[k]||0)+1
 }
 return Object.fromEntries(Object.entries(count).sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'en')))
}
function summary(list){
 const groups={}
 for(const k of ['role','sex','face','preset','head','hat','back','skirt','torso','sleeves','weapon','neck','shape','kit','silhouette','legShape'])groups[k]=bins(list,k)
 const unique={}
 for(const [k,b] of Object.entries(groups))unique[k]=Object.keys(b).length
 for(const [k,f] of Object.entries({portraitKit:a=>a.kit+':'+a.face,dye:a=>a.hue,kitDye:a=>a.kit+':'+a.hue}))unique[k]=Object.keys(bins(list,f)).length
 const collision={}
 for(const k of ['preset','kit','shape','head','face','silhouette','legShape']){
  const pairs=Object.values(groups[k]).reduce((s,n)=>s+n*(n-1)/2,0)
  collision[k]={pairs,share:list.length>1?pairs*2/(list.length*(list.length-1)):0}
 }
 return {count:list.length,unique,collision,groups,plain:list.filter(a=>a.torso==='base'&&a.skirt==='base').length,
  triangles:[0,1,2].map(l=>list.reduce((s,a)=>s+a.triangles[l],0))}
}
function near(list){
 const pairs=[]
 for(let i=0;i<list.length;i++)for(const b of list.slice(i+1)){
  const a=list[i],gap=Math.hypot(a.x-b.x,a.y-b.y)
  if(gap>4)continue
  const diff=Math.hypot(...a.lab.map((x,k)=>x-b.lab[k]))
  const shape=a.shape===b.shape
  pairs.push({ids:[a.uid,b.uid].sort(),gap,de:diff,shape,similar:shape&&diff<=10,kit:a.kit===b.kit,preset:a.preset===b.preset,
   silhouette:a.silhouette===b.silhouette,legShape:a.legShape===b.legShape,
   head:a.head===b.head,back:a.back!=='none'&&a.back===b.back,face:a.face===b.face,role:a.role===b.role,signature:shape?a.shape:''})
 }
 const counts={pairs:pairs.length}
 for(const k of ['head','back','kit','shape','similar','preset','face','role','silhouette','legShape'])counts[k]=pairs.filter(a=>a[k]).length
 return {counts,pairs}
}
const stream=new Map()
function survey(count){
 // Capture both outfits on the very same frame. A second simulation
 // reset is not a rewind of every district queue or path budget.
 const replay=w!==original,frames=stream.get(count)||[]
 const dual=list=>{
  const base=list.map(appearance)
  if(compare){
   w=variant
   frames.push(list.map(appearance))
   w=original
  }
  return base
 }
 if(!replay)sim.reset(count,'life')
 const r=replay?frames[0]:dual(sim.actors)
 assert.equal(r.length,count??1705)
 const groups={all:summary(r),owner:summary(r.filter(a=>a.rank===0)),resident:summary(r.filter(a=>a.rank===1)),
  traveler:summary(r.filter(a=>a.rank>1)),mobile:summary(r.filter(a=>a.rank)),women:summary(r.filter(a=>a.sex==='女')),
  men:summary(r.filter(a=>a.sex==='男')),front:summary(r.filter(a=>a.front)),close:summary(r.filter(a=>a.front&&a.distance<=20))}
 const roles=Object.fromEntries(Object.keys(groups.all.groups.role).map(k=>[k,summary(r.filter(a=>a.role===k))]))
 const series=[],pairs=new Map()
 for(let t=0;t<=duration;t++){
  if(!replay&&t)for(let j=0;j<30;j++)sim.tick(1/30,eye,climate.minutes/60,climate.rain>.15)
  const list=(replay?frames[1+t]:dual(sim.actors.filter(a=>Math.hypot(a.x-eye[0],a.y-eye[1])<=20))).filter(a=>a.front)
  const close=near(list)
  series.push({t,n:list.length,...close.counts,kits:bins(list,'kit'),shapes:bins(list,'shape'),members:list.map(a=>a.uid)})
  for(const pair of close.pairs){
   const id=pair.ids.join('|'),row=pairs.get(id)||{...pair,first:t,samples:0}
   row.last=t;row.samples++;row.gap=Math.min(pair.gap,row.gap)
   pairs.set(id,row)
  }
 }
 const adjacent=[...pairs.values()].sort((a,b)=>b.samples-a.samples||a.gap-b.gap)
 const repeats=bins(adjacent.filter(p=>p.shape),'signature')
 const cumulative=Object.fromEntries(['n','pairs','kit','shape','similar','preset','head','face','back','role','silhouette','legShape'].map(k=>[k,series.reduce((s,t)=>s+t[k],0)]))
 stream.set(count,frames)
 return {groups,roles,series,cumulative,repeats,adjacent,actors:r}
}
// routeMs has a real budget. Record the observed clock for deterministic
// reproduction, without lifting the embedded simulation's time budget.
const clockFile=process.argv.find(x=>x.startsWith('--timing='))?.slice(9)
const recorded=clockFile&&JSON.parse(fs.readFileSync(clockFile,'utf8')).clock
const clock=[],timer=globalThis.performance.now.bind(globalThis.performance)
if(compare)Object.defineProperty(globalThis.performance,'now',{configurable:true,value(){
 const t=recorded?recorded[clock.length]:timer()
 assert(Number.isFinite(t));clock.push(t);return t
}})
report.peak=survey(200)
report.full=survey(null)
if(compare){
 delete globalThis.performance.now
 if(recorded)assert.equal(recorded.length,clock.length)
 report.clock=clock
 report.files.candidate=sha(fs.readFileSync(path.join(__dirname,'wardrobe.js')))
 report.definitions.silhouette='Same as shape excluding narrow eri. Ignore leggings.'
 report.definitions.legShape='Same as shape with extra leg slot.'
 report.definitions.triangles='Total clothing including tools before frustum, pass and LOD selection, at hypothetical uniform LOD 0,1,2. Not GPU times.'
 const controlWard=require('./wardrobe.js').wardrobe(human,false)
 for(const [k,id] of original.parts.entries()){
  const p=controlWard.parts[k],q=variant.parts.find(p=>p.id===id.id)
  assert.equal(p.id,id.id)
  for(let l=0;l<3;l++)for(const key of ['v','i']){
   const base=id.lods[l][key],current=p.lods[l][key]
   if(key==='v'&&p.slot==='head'&&l===0){
    assert.equal(current.length,base.length)
    for(let j=0;j<current.length;j++)if(!Object.is(current[j],base[j])){
     assert(j%18===17&&current[j-9]===36&&base[j]===0&&current[j]<=0&&current[j]>=-1)
    }
   }else assert.deepEqual(current,base)
   assert.deepEqual(q.lods[l][key],current)
  }
 }
 report.named=Object.fromEntries(variant.parts.map(p=>[p.id,p.name]))
 w=variant
 report.distinct={peak:survey(200),full:survey(null)}
 for(const label of ['peak','full']){
  const before=report[label],after=report.distinct[label]
  const modified=[]
  for(const [i,a] of before.actors.entries()){
   const b=after.actors[i]
   for(const k of ['uid','role','age','height','width','face','sex','rank','preset','head','back','weapon','prop','hue','x','y'])assert.equal(b[k],a[k],a.uid+' '+k)
   if(a.kit!==b.kit)modified.push({uid:a.uid,before:a.kit,after:b.kit})
  }
  for(const [i,frame] of before.series.entries()){
   assert.deepEqual(frame.members,after.series[i].members)
   assert.equal(frame.pairs,after.series[i].pairs)
  }
  after.modified=modified
  after.rules=checks(label==='peak'?200:null)
 }
 function checks(count){
  sim.reset(count,'life')
  let untouched=0,additions=0,poses=0
  for(const a of sim.actors){
   const old=original.dress(a),kit=variant.dress(a)
   assert.deepEqual(old,controlWard.dress(a))
   assert.deepEqual(kit,variant.dress({...a}))
   for(const extra of [{outfit:old.preset},{motion:'观察'},{motion:'侧卧'}])assert.deepEqual(original.dress({...a,...extra}),variant.dress({...a,...extra}))
   for(const options of [{head:'suge'},{waist:null},{back:'kago',legs:'sune'}])assert.deepEqual(original.dress(a,options),variant.dress(a,options))
   if(a.rank===0||a.sex==='女'||old.items.length===kit.items.length){
    assert.deepEqual(old,kit);untouched++;continue
   }
   additions++
   for(const slot of Object.keys(old.selected))assert.equal(old.selected[slot],kit.selected[slot])
   const clothes=s=>Object.fromEntries(Object.entries(s.selected).filter(([k])=>k!=='tool'&&k!=='fixture'))
   const states=[{rain:true},{carry:true,cargo:'竹笼'},{carry:true,cargo:'白米'},{lantern:true},{purchaseItem:'素绢'},{rescue:true,activity:'取水'},
    ...['give','counter','receive'].map(holder=>({exchange:{item:'青物',holder,committed:holder==='receive',giver:true}}))]
   for(const extra of states){
    const x={...a,...extra},base=original.dress(x),next=variant.dress(x)
    assert.deepEqual(clothes(kit),clothes(next))
    for(const k of ['tool','prop','hideHair','hideBeard','color','exchangeProp'])assert.deepEqual(base[k],next[k])
    poses++
   }
   const bed=variant.dress({...a,bedding:true}).selected
   for(const k of ['neck','torso','legs','tool','back'])assert(!bed[k],JSON.stringify([a.uid,k,bed,!!a.station,!!a.exchange,!!a.inspection]))
  }
  return {untouched,additions,poses}
 }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else for(const [label,run] of [['peak',report.peak],['full',report.full],...(compare?[['peak+distinct',report.distinct.peak],['full+distinct',report.distinct.full]]:[])]){
 console.log(label,run.groups.all.unique,run.cumulative,run.repeats)
 if(run.rules)console.log('coverage',run.rules)
 console.log('adjacent',run.adjacent.filter(a=>a.kit).map(a=>[a.ids,a.samples,a.signature,a.de.toFixed(1)]).slice(0,8))
}
