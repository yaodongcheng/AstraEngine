// CPU replay on a trusted local page. Distances are in world metres.
// No graphics, rendering or NPC pose claims. No output files by default.
const path=require('node:path'),assert=require('node:assert/strict')
const {streetEncounter}=require('./passers.js')
const load=require('./district-map.cjs')
const args=process.argv.slice(2)
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const file=args.find(s=>!s.startsWith('--'))||path.join(root,'r12/京之町.html')
const day=args.includes('--day'),repeat=args.includes('--repeat')
const W=load(file,args.includes('--embedded'))
const l=W.create(),eye=[23,-195,1.5],fps=day||repeat?12:20,dt=1/fps
const fixed=10.9
const a=id=>l.byId.get('R'+id)
const trace=[],prior=new Map(),checkpoints=new Map(),last=new Map()
const round=n=>+n.toFixed(3)
const report={...W.info,day,repeat,fps,eye,people:l.actors.length,trace}
const people=l.actors.filter(a=>l.social(a))
assert.equal(people.length,24)
let minGap=Infinity,maxGap=0,maxStep=0,peak=0
const P=streetEncounter(l,()=>true)
l.observer=true
for(let i=0;i<fps*(day?158:repeat?355:86);i++){
 const h=day?8.5+i*dt/15:fixed
 l.tick(dt,eye,h,false)
 let active=0
 for(const actor of people){
  const c=actor.bond,other=c.members[1]
  const prev=last.get(actor.uid)
  if(c.phase){
   active++
   assert(W.free(actor.x,actor.y))
   assert(!actor.inside&&!actor.arriveShop&&!actor.transaction&&!actor.carry&&!actor.exchange&&!actor.destination)
   if(prev){
    const d=Math.hypot(actor.x-prev[0],actor.y-prev[1])
    maxStep=Math.max(maxStep,d)
    assert(d<.735,'jump at '+actor.uid+' '+l.clock+' '+d)
    for(let s=.1;s<1;s+=.1)assert(W.free(actor.x*s+prev[0]*(1-s),actor.y*s+prev[1]*(1-s)))
   }
  }
  last.set(actor.uid,[actor.x,actor.y])
  if(actor===other)continue
  const d=Math.hypot(actor.x-other.x,actor.y-other.y)
  if(c.phase==='同行'&&actor.action==='结伴'&&other.action==='结伴'){
   minGap=Math.min(minGap,d);maxGap=Math.max(maxGap,d)
  }
  if(c.phase==='交谈'||c.phase==='告别'){
   assert(d>.75&&d<1.86)
   for(const m of c.members){
    assert.equal(m.path.length,0)
    assert.equal(m.partner,l.social(m).peer.uid)
    assert(m.chatUntil>l.clock)
   }
   assert(l.social(actor).dialogue.includes(P.overhear(actor)?.text))
  }
  if((prior.get(actor.uid)||'')!==c.phase){
   prior.set(actor.uid,c.phase)
   trace.push([actor.id,other.id,round(l.clock),round(h),c.phase||'散去',c.count,...c.members.flatMap(m=>[round(m.x),round(m.y)])])
   if(!day&&!repeat&&actor.id===10017&&c.phase&&!checkpoints.has(c.phase))checkpoints.set(c.phase,JSON.stringify(l.snapshot()))
  }
 }
 peak=Math.max(peak,active)
}
Object.assign(report,{peak,minGap:round(minGap),maxGap:round(maxGap),maxStep:round(maxStep)})
report.failures=l.failures.slice()
for(const k of ['invitations','homeVisits','strolls','missedCalls','reunions','noRoute','blocked'])report[k]=l.info[k]
if(repeat){
 report.returns=people.filter(m=>m.bond.members[0]===m&&l.social(m).count>1).map(m=>[m.uid,l.social(m).count])
 assert(report.returns.length>0)
}
if(!day&&!repeat){
 const cp=label=>JSON.parse(checkpoints.get(label))
 for(const phase of ['赴约','交谈','同行','告别']){
  const saved=cp(phase),record=saved.calls.find(c=>c.ids[0]==='R10017')
  assert.equal(record.phase,phase)
  l.restore(saved)
  const m=a(10017),other=a(10065),s=l.social(m)
  assert.equal(s.peer,other)
  assert.equal(s.count,record.count)
  assert.equal(s.last,record.last)
  assert.equal(s.phase,phase)
  for(let k=0;k<fps;k++)l.tick(dt,eye,fixed,false)
  assert.equal(l.social(m).count,record.count)
  assert.equal(m.partner,other.uid)
  for(const cause of ['rain','fire','night']){
   l.restore(saved)
   if(cause==='fire')l.fire=[23,-192]
   l.tick(dt,eye,cause==='night'?22:fixed,cause==='rain')
   for(const who of [a(10017),a(10065)]){
    assert.equal(l.social(who).phase,'')
    assert(!who.partner&&!(who.chatUntil>l.clock))
   }
  }
 }
 const invalid=cp('交谈')
 invalid.actors.find(m=>m.uid==='R10065').partner='R10001'
 const original=a(10017)
 assert.throws(()=>l.restore(invalid),/往来/)
 assert.equal(a(10017),original)
 l.restore(cp('同行'))
 const m=a(10017),other=a(10065)
 assert(l.contacts(m).some(x=>x.uid===other.uid&&x.kind==='家人'))
 l.observer=false
 const camera=[m.x-1.34,m.y,1.5]
 l.tick(dt,camera,fixed,false)
 assert(P.begin(m,camera,0))
 P.ask('friend')
 assert.equal(l.chat.friend,other)
 report.question=l.chat.text
 assert(report.question.includes(other.name)&&report.question.includes('家人'))
 P.end()
 const legacy=load(path.join(root,'r12/京之町.html'),true).create()
 legacy.tick(.05,eye,fixed,false)
 const old=JSON.parse(JSON.stringify(legacy.snapshot()))
 assert(!old.calls)
 l.restore(old)
 assert.equal(l.actors.length,1705)
 assert.equal(l.social(a(10017)).count,0)
 for(const n of [0,8,20,50,200]){
  l.reset(n)
  assert.equal(l.actors.length,n)
  assert(l.actors.every(a=>!l.social(a)))
 }
 report.restore='meeting phases, rain, fire, night, malformed record, actual R12 save, pressure modes'
}
console.log(JSON.stringify({...report,trace:report.trace.filter(e=>e[0]===10017||e[0]===10003)}))
assert(!report.failures.some(f=>['迎客','探望','结伴'].includes(f.action)))
assert(report.homeVisits>0)
