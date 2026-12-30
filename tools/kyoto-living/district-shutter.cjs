// CPU replay of a trusted scene. Door geometry / hand motion / camera
// occlusion are reviewed separately in the actual rendered page.
const path=require('node:path'),assert=require('node:assert/strict')
const args=process.argv.slice(2),file=args.find(a=>!a.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r27/京之町.html')
const W=require('./district-map.cjs')(file,args.includes('--embedded'),{sliding:true,craftRows:args.includes('--craftRows')})
const L=W.create(),shops=L.shutters,eye=[195,-192,1.61],dt=1/12
assert.equal(shops.length,3)
const report={...W.info,ids:shops.map(b=>b.id),events:[],issues:[]}
const check=(ok,...msg)=>{if(!ok&&report.issues.length<20)report.issues.push(msg)}
const round=n=>Math.round(n*1000)/1000
const snapshot=()=>JSON.parse(JSON.stringify(L.snapshot()))
const tick=(n,h,p=eye)=>{for(let i=0;i<n;i++)L.tick(dt,p,h,false)}
const prev=new Map(),states=new Map()
const score=()=>L.shops.reduce((n,b)=>n+b.reserve+b.stock+b.sales,0)+L.actors.filter(a=>a.carry).length
const before=score()
let maxDecisions=0
L.observer=true
for(let i=0;i<12*36;i++){
 const h=i<24?5.9:i<264?8.1:19.1
 tick(1,h)
 maxDecisions=Math.max(maxDecisions,L.info.decisions)
 for(const b of shops){
  const a=b.owner,s=b.shutter,k=a.shutter
  if(prev.get(b.id)!==s.phase){
   report.events.push([round(L.clock),b.id,s.phase,s.opening,s.closing,s.safety])
   prev.set(b.id,s.phase)
  }
  check(!a.open||s.open===1&&h>=b.open&&h<b.close,'open',b.id,h,a.open,s.open)
  if(!k)continue
  const p=b.at(-1.765+1.42*k.progress,3.825),grip=b.at(-2.005+1.42*k.progress,4.285)
  check(W.free(...p)&&Math.hypot(p[0]-a.x,p[1]-a.y)<.001,'track',a.uid)
  check(Math.hypot(grip[0]-k.handle[0],grip[1]-k.handle[1],k.handle[2]-b.floorZ-1.16*b.s)<.001,'grip',a.uid)
  check(k.progress===s.open&&!a.station&&!a.assignment&&!a.exchange&&!a.work&&!a.speed&&!a.strength,'overlap',a.uid)
  if(b===shops[1]&&k.progress>.25&&k.progress<.72&&!states.has(k.opening))states.set(k.opening,snapshot())
 }
}
report.safety=shops.map(b=>b.shutter.safety)
for(const b of shops)check(b.shutter.opening>0&&b.shutter.closing>0&&b.shutter.open===0,'cycle',b.id,b.shutter)
assert.equal(score(),before)
const b=shops[1]
for(const opening of [true,false]){
 const save=states.get(opening)
 assert(save)
 L.restore(save);L.observer=true
 const initial=b.shutter.open
 assert.equal(b.owner.shutter.progress,initial)
 tick(1,opening?8.1:19.1)
 check(opening?b.shutter.open>initial:b.shutter.open<initial,'restore direction')
 tick(38,opening?8.1:19.1)
 check(b.shutter.open===+opening,'restore end')
}
const player=[...b.at(b.entry,2.34),1.54]
L.restore(states.get(false));L.observer=false
tick(1,19.1,player)
check(!b.owner.shutter&&b.shutter.open===1,'escape')
tick(40,19.1,player)
check(b.shutter.open===1,'player in room')
tick(12*10,19.1)
report.left=b.shutter.open
check(b.shutter.closing>0||b.shutter.phase==='留门','player out')
L.restore(states.get(false));L.observer=true
tick(42,19.1,player)
check(!b.owner.shutter&&b.shutter.open===0,'observer blocked')
L.restore(states.get(false));L.observer=true
L.fire=b.front
tick(1,19.1)
check(!b.owner.shutter&&b.shutter.open===1&&b.owner.state==='alarm','fire')
L.restore(states.get(true));L.observer=true
let last=b.shutter.open,peak=0
for(let i=0;i<70;i++){
 tick(1,19.1)
 peak=Math.max(peak,Math.abs(b.shutter.open-last))
 last=b.shutter.open
}
report.peakReverse=round(peak)
check(peak<.15,'clock reversal')
if(args.includes('--rain')){
 // Synthetic queue on the real silk shop's interior and outdoor waiting
 // points, at initial rain when everyone needs to decide at the same time.
 L.reset();L.observer=true
 for(let i=0;i<4;i++)L.tick(dt,eye,16.95,true)
 const [guest,next]=L.actors.filter(q=>q.rank===1&&!q.carry&&!q.cart&&!q.journey&&!q.trip&&!q.shelter&&
  !q.destination&&!q.inside&&!q.bond&&!q.zone&&!q.watchDuty&&q.biz!==b)
 assert(guest&&next)
 const before=[b.stock,b.sales,b.reserve]
 for(const a of [guest,next]){
  const [x,y]=a===guest?b.counter:b.queuePoints[1]
  assert(W.free(x,y))
  Object.assign(a,{x,y,inside:a===guest?b:null,destination:b,transaction:a===guest?'采购':null,path:[],state:'out'})
  b.queue.push(a.uid)
 }
 const rain=report.rain={queue:[guest.uid,next.uid]}
 const start=L.clock
 for(let i=0;i<12*45;i++){
  L.tick(dt,eye,17.1,true)
  maxDecisions=Math.max(maxDecisions,L.info.decisions)
  if(!i)check(!b.queue.length&&!guest.destination&&!next.destination&&b.shutter.open===1,'queue')
  if(guest.action==='出门')rain.depart??=round(L.clock-start)
  const u=((guest.x-b.x)*b.c-(guest.y-b.y)*b.v)/b.s,v=(-(guest.x-b.x)*b.v-(guest.y-b.y)*b.c)/b.s
  if(Math.abs(u)<4.5&&v<5.5)check(b.shutter.open===1,'guest blocked')
  if(v>=5.5)rain.clear??=round(L.clock-start)
  if(!b.shutter.open){rain.closed=round(L.clock-start);break}
 }
 check(rain.depart<=2&&rain.clear<rain.closed,'rain',rain)
 assert.deepEqual([b.stock,b.sales,b.reserve],before)
 report.maxDecisions=maxDecisions
 check(maxDecisions<=6,'budget',maxDecisions)
}
console.log(JSON.stringify(report))
assert.equal(report.issues.length,0)
