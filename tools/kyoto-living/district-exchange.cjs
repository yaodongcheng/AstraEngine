// Local collision-only acceptance. Uses the candidate's actual placement,
// lamps, counter scale and shop floor. No renderer, hands or mesh vertices.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const args=process.argv.slice(2)
const world=require('./district-map.cjs')(args.find(v=>!v.startsWith('--'))||path.join(root,'r8deskb/京之町.html'),args.includes('--embedded'))
const L=world.create()
const total=()=>L.shops.reduce((n,s)=>n+s.stock+s.reserve+s.sales,0)+L.actors.filter(a=>a.carry).length
const origin=total(),pairs=new Map(),events=[],active=[],invalid=[],rooms=[],states=[]
const eye=[...L.eight[0].at(-1.96,4.05),1.95]
L.observer=true
const round=x=>Math.round(x*10000)/10000
const distance=(a,b)=>Math.hypot(a.x-b[0],a.y-b[1])
const heading=(a,p)=>{const diff=Math.atan2(p[1]-a.y,p[0]-a.x)-a.angle;return Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))}
const save=()=>JSON.parse(JSON.stringify(L.snapshot()))
const check=(v,...what)=>{if(!v)invalid.push(what)}
const shops=[...L.eight,L.horse,L.shops.find(b=>b.n==='铁匠铺')]
for(const s of shops){
 const k=s.exchangeDesk
 const from=k?.host||s.desk,to=k?.guest||s.counter
 const valid=(p,q,via=[])=>L.route({x:p[0],y:p[1]},q,false,via).length>0
 const approach=k?.via||[]
 rooms.push({id:s.id,name:s.type,from,to,via:approach,anchor:k?.anchor||null,scale:s.s,floor:s.floorZ,
  oldSeparation:round(distance(s.owner,s.counter)),newSeparation:round(Math.hypot(from[0]-to[0],from[1]-to[1])),
  free:world.free(...from)&&world.free(...to),entry:valid(s.turnIn,to,approach),exit:valid(to,s.turnIn,approach.slice().reverse())})
}
let completed=0,short=0,cancelled=0,peak=0,focus=L.byId.get('R10000')
const seconds=+(args.find(a=>a.startsWith('--seconds='))?.slice(10)||180)
for(let k=0;k<30*seconds;k++){
 L.tick(1/30,eye,10.9,false)
 if(!(k%30)){
  check(total()===origin,'inventory',k,total())
  for(const b of L.shops)if(b.showItem){
   check(b.stock===b.receipts.length,'receipts',b.id,k)
   check(b.showItem()===(b.exchangeDesk&&b.stock?b.receipts.at(-1):null),'stock display',b.id,k)
   for(const [item,n] of Object.entries(b.lots))check(n===b.receipts.filter(s=>s===item).length,'item balance',b.id,k)
  }
 }
 peak=Math.max(peak,L.exchanges.size)
 for(const [hostID,guest] of L.exchanges){
  const o=L.byId.get(hostID),e=guest.exchange,p=o.exchange,site=o.biz
  const first=!pairs.has(e.id)
  if(first){
   const deal={time:round(L.clock),id:e.id,room:site.type,site:site.id,visitor:guest.uid,kind:e.kind,item:e.item,direct:e.direct,anchor:e.anchor,
    left:[o.x,o.y],right:[guest.x,guest.y],distances:[round(distance(o,e.anchor)),round(distance(guest,e.anchor))],rotations:[heading(o,e.anchor),heading(guest,e.anchor)].map(round),
    order:[],commits:0,display:e.display,yaw:e.yaw,stock:site.reserve+site.stock,ledger:guest.exchanges||0,active:true}
   if(site.showItem)check(e.display===(e.kind!=='送货'&&e.item===site.showItem()),'wrong pickup',e.id)
   pairs.set(e.id,deal);active.push(deal)
   if(site.exchangeDesk||site.special>=0)events.push(deal)
  }
  const j=pairs.get(e.id)
  check(e.display===j.display&&p.display===e.display&&e.yaw===p.yaw,'display change',e.id)
  if(!e.direct&&site.showItem)check(e.yaw===site.exchangeDesk.yaw&&Number.isFinite(p.yaw),'orientation',e.id)
  if(e.holder!==j.order.at(-1))j.order.push(e.holder)
  if(e.committed&&!j.commit){
   j.commit=round(e.elapsed);j.commits++
   check(guest.exchanges===j.ledger+1&&site.stock+site.reserve===j.stock+(e.kind==='送货'?1:-1),'commit',e.id)
  }
  if(guest===focus&&!states.some(s=>s.holder===e.holder))states.push({holder:e.holder,save:save()})
  check(e.id===p.id&&e.peer===o.uid&&p.peer===guest.uid&&e.holder===p.holder&&e.elapsed===p.elapsed&&p.giver!==e.giver&&p.item===e.item,'sync',e.id)
  check(distance(o,j.left)<1e-6&&distance(guest,j.right)<1e-6,'moved',e.id)
  check(p.committed===e.committed&&e.committed===(e.elapsed>=1.12)&&e.item,'timing',e.id)
  check(Math.max(heading(o,e.anchor),heading(guest,e.anchor))<.051,'facing',e.id)
  if(!e.direct)check(Math.abs(e.anchor[2]-site.floorZ-.799*site.s)<1e-5,'table',e.id)
 }
 for(let i=active.length-1;i>=0;i--){
  const j=active[i],a=L.byId.get(j.visitor)
  if(a.exchange)continue
  j.active=false;j.end=round(L.clock)
  if(!j.commit)cancelled++
  else{
   completed++
   if(j.order.join(',')!==(j.direct?'give,receive':'give,counter,receive'))short++
  }
  active.splice(i,1)
 }
}
const result={...world.info,scope:'Node 30Hz fixed 10:54 dry observer. 2D placement and schedule, authored top surface, no rendered or hand measurement.',seconds,eye,rooms,
 origin,total:total(),completed,short,cancelled,peak,starts:pairs.size,active:active.length,desk:L.info.deskDeals,direct:L.info.directDeals,noRoute:L.info.noRoute,blocked:L.info.blocked,
 failures:L.failures.slice(),maxAngle:Math.max(...[...pairs.values()].flatMap(t=>t.rotations)),events,interruptions:[]}
for(const {holder,save:state} of states){
 for(const how of ['resume','rain','fire','closed']){
  L.restore(state)
  const a=L.byId.get('R10000'),b=L.eight[0],old=a.exchanges||0,stock=b.reserve+b.stock
  if(how==='fire')L.fire=b.front
  for(let i=0;i<75;i++)L.tick(1/30,eye,how==='closed'?23:10.9,how==='rain')
  const delta=(a.exchanges||0)-old,stockDelta=b.reserve+b.stock-stock
  const expected=how==='resume'&&holder!=='receive'?1:0
  check(delta===expected&&stockDelta===expected&&!a.exchange&&!b.owner.exchange,'interruption',holder,how,delta,stockDelta,expected)
  check(total()===origin,'recovery',holder,how)
  result.interruptions.push({holder,how,delta,stockDelta,carry:a.carry,commits:a.exchanges||0})
 }
}
result.coverage=rooms.map(r=>[r.name,events.filter(e=>e.site===r.id).length])
result.invalid=invalid.slice(0,20);result.issueCount=invalid.length
console.log(JSON.stringify({...result,rooms:undefined,events:undefined,interruptions:undefined,invalid:invalid.slice(0,3)}))
for(const name of ['米铺','青物','绢铺'])console.log(name,events.filter(e=>e.room===name).slice(0,2).map(t=>[t.time,t.kind,t.visitor,t.item,t.distances]))
const key=args.find(v=>v.startsWith('--save='))?.slice(7)
if(key){
 assert.match(key,/^[a-z0-9-]+$/)
 const dir=path.join(root,'district-cpu-v3')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,key+'.json'),JSON.stringify(result,null,2),{flag:'wx'})
}
assert.equal(invalid.length,0)
