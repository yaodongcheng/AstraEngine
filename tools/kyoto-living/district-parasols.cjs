// Local CPU trace. Exercise the real district and original map, with no
// modified positions or assigned paths. Alarm mode injects only sim.fire.
const path=require('node:path'),assert=require('node:assert/strict')
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const arg=(k,d)=>args.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d
const file=args.find(x=>!x.startsWith('--'))||path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r35/京之町.html')
const throttle=has('gentle')&&new Int32Array(new SharedArrayBuffer(4))
if(throttle){
 const os=require('node:os')
 os.setPriority(0,os.constants.priority.PRIORITY_LOW)
}
const world={bedDepth:true,yoke:true,craftRows:true,sliding:true,rites:true,showers:true,parasols:!has('baseline'),shift:has('shift'),bundle:has('bundle')}
const W=require('./district-map.cjs')(file,has('embedded'),world),L=W.create()
const uid=arg('uid','R60300'),fps=+arg('hz',12),start=+arg('start',6),end=+arg('end',24)
const seconds=+arg('seconds',30),fire=+arg('fire',-1),turn=+arg('reload',-1)
const day=has('day'),pulse=has('pulse')
const round=x=>Math.round(x*1000)/1000,trace=[],issues=[],stages=new Map(),visited=new Set()
const aFor=()=>L.byId.get(uid),pilot=()=>L.actors.filter(a=>a.parasol)
let who=pilot(),f=L.trail=aFor(),elapsed=0,met=null,closest=null,foldedAtDoor=0,bridgeOpen=0,walked=0,reloaded=false,rejected=false
const check=(ok,...details)=>{if(!ok&&issues.length<12)issues.push([round(elapsed),...details])}
check(who.length===(world.parasols?7:0),'unexpected pilot count',who.length)
const pilotIds=who.map(a=>a.uid)
const total=()=>L.shops.reduce((s,b)=>s+b.stock+b.reserve+b.sales,0)+L.actors.filter(a=>a.carry).length
const stock=total()
const receipts=[],aborted=[]
let doorway=null,congested=0
let exit=null,stored=null,atRest=null,withSilk=0
let fireAt=null,alertMoved=0,alertStart=null,alertDelay=null,maxDecisions=0
const flare=arg('flare','')
const packEvents=[],resumes=[],dusk=+arg('dusk',Infinity)
const suit=has('silk')&&require('./wardrobe.js').wardrobe(require('../kyoto-actor/humanoid.js').humanoid(),true,true,true,true,true,world.bundle)
let twinRolls=0,emptyFarewell=0,firstOverlap,lateRolls=0,lateSeparation=null
for(let i=0;i<seconds*fps;i++){
 if(throttle&&i%6===5)Atomics.wait(throttle,0,0,35)
 elapsed=i/fps
 if(flare&&fireAt===null&&f.pack?.phase===flare&&f.pack.elapsed>=.4){
  fireAt=round(elapsed);alertStart=[f.x,f.y]
  L.fire=[f.x+2,f.y]
 }
 if(fireAt!==null&&elapsed>=fireAt+4)L.fire=null
 if(fire>=0&&i===Math.round(fire*fps))L.fire=[f.x+2,f.y]
 if(fire>=0&&i===Math.round((fire+4)*fps))L.fire=null
 const x=f.x,y=f.y,rain=elapsed>=start&&elapsed<end
 const b=f.biz,prior=f.exchange,prevCount=f.exchanges||0,prevSales=b.sales,prevStock=b.stock+b.reserve,inside=f.inside
 L.tick(1/fps,[x,y,1.56],elapsed>=dusk?16.5:day?(10.9+elapsed/15)%24:10.9,rain)
 maxDecisions=Math.max(maxDecisions,L.info.decisions)
 if(alertStart&&L.fire){
  alertMoved=Math.max(alertMoved,Math.hypot(f.x-alertStart[0],f.y-alertStart[1]))
  if(alertDelay===null&&f.action==='避火')alertDelay=round(elapsed-fireAt)
 }
 const q=f.parasol,open=q?.open
 if(prior&&!prior.committed&&!f.exchange&&!f.purchaseItem)aborted.push([round(elapsed),prior.item])
 if((f.exchanges||0)>prevCount){
  const item=f.purchaseItem
  receipts.push({t:round(elapsed),item,shop:f.inside?.id,stock:[prevStock,b.stock+b.reserve],sales:[prevSales,b.sales],rain})
  check(f.inside===b&&f.exchange?.committed&&item&&item===prior?.item&&item===f.lastItem&&
    b.sales===prevSales+1&&prevStock===b.stock+b.reserve+1&&f.exchanges===prevCount+1,'unconfirmed sale',item)
 }
 if(inside===b&&!f.inside&&receipts.length&&!exit)exit={t:round(elapsed),item:f.purchaseItem||null}
 if((f.arriveShop===b||f.inside===b)&&Math.hypot(f.x-b.door[0],f.y-b.door[1])<2.1){
  if(f.activity==='让路')congested++
  for(const m of L.near)if(m!==f){
   const d=Math.hypot(m.x-f.x,m.y-f.y)
   if(!doorway||d<doorway.d)doorway={t:round(elapsed),d:round(d),other:m.uid,action:m.action}
  }
 }
 if(open===1)walked+=Math.hypot(x-f.x,y-f.y)
 const bridge=W.deck(f.x,f.y)>0
 if(open===1&&bridge)bridgeOpen++
 if(f.inside&&q?.phase==='folded')foldedAtDoor++
 for(const a of who){
  const p=a.parasol,prev=stages.get(a.uid)
  check(p&&p.open>=0&&p.open<=1,a.uid,'lost umbrella or invalid aperture')
  check(p.back>=0&&p.back<=1&&p.stowed===(p.back===1),a.uid,'strap ownership')
  if(a.transaction||a.rite||a.restPhase||a.exchange||a.inside||a.purchaseItem)check(p.stowed,a.uid,'hands busy without strap',a.activity)
  if(p.phase==='open')check(p.open===1,a.uid,'open phase')
  if(p.phase==='folded')check(p.open===0,a.uid,'folded phase')
  if(p.phase!=='folded'){
   check(!a.carry&&!a.transaction&&!a.inside&&!a.arriveShop&&!a.exchange&&!a.rite&&!a.restPhase&&!p.stowed,a.uid,'task conflict',a.activity)
   check(W.free(a.x,a.y),a.uid,'ground')
  }
  if(prev){
   check(Math.abs(p.back-prev.back)<=1/(1.2*fps)+.00001,a.uid,'strap jump')
   check(Math.abs(prev.open-p.open)<=3/(.55*fps)+.00001,a.uid,'aperture jump',prev.open,p.open)
   if(prev.phase===p.phase&&p.duration)check(Math.hypot(a.x-prev.x,a.y-prev.y)<.02,a.uid,'moving while opening or closing')
  }
  const label=[p.phase,p.stowed,a.activity,a.inside?.id,a===f&&bridge].join('/')
  if((a===f||has('all'))&&prev?.label!==label)trace.push([round(elapsed),a.uid,p.phase,p.stowed?'stowed':'held',a.activity,round(a.x),round(a.y),a.inside?.id||null,a===f&&bridge])
  stages.set(a.uid,{phase:p.phase,open:p.open,back:p.back,x:a.x,y:a.y,label})
 }
 if(open>0){
  for(const b of L.actors){
   if(b===f)continue
   const d=Math.hypot(b.x-f.x,b.y-f.y)
   if(!closest||d<closest.d)closest={t:round(elapsed),d:round(d),other:b.uid}
   if(b.parasol?.open>0&&d<5){
    if(!met||d<met.d)met={t:round(elapsed),d:round(d),other:b.uid,pos:[round(f.x),round(f.y)]}
    check(d>.555*(f.width+b.width),'body centers under two canopies',b.uid,d)
   }
  }
 }
 if(suit&&receipts.length&&f.inside===b&&f.purchaseItem==='细绢'){
  const host=suit.dress(b.owner).items.includes('bolt')
  const customer=suit.dress(f).items.includes('bolt')
  if(host&&customer){
   if(!exit){twinRolls++;firstOverlap??=round(elapsed)}
   else{
    lateRolls++
    const d=round(Math.hypot(f.x-b.owner.x,f.y-b.owner.y))
    if(lateSeparation===null||d<lateSeparation)lateSeparation=d
   }
  }
  if(!host&&customer&&b.owner.activity==='送客')emptyFarewell++
 }
 const p=f.pack,u=f.putAway
 const phase=p?.phase
 if(world.bundle&&f.bundleSale){
  const dropped=phase==='store'&&p.elapsed>=.96
  const last=packEvents.at(-1),key=phase?dropped?'down':phase:'hand'
  if(last?.key!==key)packEvents.push({key,t:round(elapsed),action:f.activity,xy:[round(f.x),round(f.y)],q:q?.phase})
  check(L.bundleOwners?.[0]===f,'missing owner')
  check(f.bundleSale===f.exchanges&&f.lastItem==='细绢'&&!f.carry,'sale ownership')
  check(phase==='worn'||dropped?!f.purchaseItem:f.purchaseItem==='细绢','hand ownership')
  if(p&&phase!=='worn'){
   check(!q||q.stowed,'active packing and umbrella')
   check(!f.speed&&!f.exchange&&!f.transaction&&Math.hypot(x-f.x,y-f.y)<.001,'moved during packing')
  }
  if(phase==='worn'&&open===1)withSilk+=Math.hypot(x-f.x,y-f.y)
  if(phase==='store'||phase==='unfasten'){
   check(f.inside===b&&W.free(...p.anchor)&&p.anchor[2]===b.floorZ,'site')
   check(Math.hypot(f.x+.51*Math.cos(f.angle)-p.anchor[0],f.y+.51*Math.sin(f.angle)-p.anchor[1])<.02,'drop point')
  }
 }
 if(u){
  if(!stored){
   const gap=Math.min(...L.actors.filter(m=>m.biz===b).map(m=>Math.hypot(m.home[0]-u.anchor[0],m.home[1]-u.anchor[1])))
   stored={...u,t:round(elapsed),gap:round(gap)}
   check(gap>.72&&u.item==='细绢'&&u.shop===b.id&&u.sale===f.exchanges,'invalid deposit')
  }
  check(f.inside!==b||!p||p.phase==='store','duplicate parcel')
  check(u.count===stored.count&&u.at===stored.at,'duplicate deposit')
  if(!atRest&&f.restPhase===1&&f.inside===b)atRest=round(elapsed)
 }
 const moment=u?(p?'deposited':atRest&&'resting'):phase||f.purchaseItem&&'hand'
 if(has('reload-bundle')&&moment&&!resumes.includes(moment)&&(!p||p.elapsed>=.3)){
  const s=JSON.parse(JSON.stringify(L.snapshot())),r=s.actors.find(a=>a.uid===uid)
  if(r.putAway){
   const prev=r.putAway.anchor[0];r.putAway.anchor[0]=0
   assert.throws(()=>L.restore(s),/存绢/);r.putAway.anchor[0]=prev
  }else if(r.pack){
   const prev=r.pack.elapsed;r.pack.elapsed=4
   assert.throws(()=>L.restore(s),/存绢/);r.pack.elapsed=prev
  }else if(r.bundleSale){
   r.bundleSale+=1;assert.throws(()=>L.restore(s),/存绢/);r.bundleSale-=1
  }
  L.restore(s)
  who=pilot();f=L.trail=aFor()
  assert.deepEqual(p,f.pack);assert.deepEqual(u,f.putAway)
  assert.equal(f,L.bundleOwners[0])
  resumes.push(moment)
 }
 visited.add(f.activity)
 if(turn>=0&&i===Math.round(turn*fps)){
  const save=JSON.parse(JSON.stringify(L.snapshot())),row=save.actors.find(a=>a.uid===uid)
  if(q){
   const t=row.parasol.open
   row.parasol.open=1.2
   assert.throws(()=>L.restore(save),/携伞/);rejected=true
   row.parasol.open=t
  }
  L.restore(save)
  who=pilot();f=L.trail=aFor()
  assert.deepEqual(q,f.parasol)
  assert.deepEqual(who.map(a=>a.uid),pilotIds)
  reloaded=true
 }
}
check(stock===total(),'inventory',stock,total())
if(flare)check(fireAt!==null&&alertDelay!==null&&alertMoved>.35,'missing escape',flare,alertDelay,alertMoved)
check(maxDecisions<=6,'exceeded decision budget',maxDecisions)
if(has('reload-bundle')&&has('store'))check(resumes.length===7,'missed a stage',resumes)
if(pulse)check(visited.has('开伞')&&visited.has('收伞')&&walked===0,'did not reverse a partial opening')
else if(!has('baseline')&&seconds>start+4)check(walked>1||fire>=0,'no sustained walk')
if(seconds>end+2&&f.parasol)check(f.parasol.phase==='folded','still open in sunshine')
if(has('door'))check(foldedAtDoor>0,'never entered shop with folded umbrella')
if(has('purchase'))check(receipts.length===1&&receipts[0].rain,'expected a completed indoor purchase during rain')
if(has('through-door'))check(exit?.item&&exit.item===receipts[0]?.item,'purchase vanished before exit')
if(suit)check(!twinRolls&&emptyFarewell>fps,'textile ownership',twinRolls,emptyFarewell)
if(has('sash'))check(packEvents.some(e=>e.key==='fasten')&&withSilk>1,'no walk with new silk and canopy')
if(has('store'))check(atRest&&stored?.count===1,'missing deposit and return home')
if(has('bridge'))check(bridgeOpen>fps,'no open bridge crossing')
if(has('passing'))check(met&&met.d<2.5,'did not pass another umbrella')
if(turn>=0)check(reloaded,'missed restore')
const report={...W.info,uid,name:f.name,site:f.journey.site,pilotIds,fps,start,end,seconds,fire,flare,fireAt,alertMoved:round(alertMoved),alertDelay,maxDecisions,turn,day,pulse,reloaded,rejected,stock,
 twinRolls,emptyFarewell,firstOverlap,lateRolls,lateSeparation,packEvents,resumes,stored,atRest,withSilk:round(withSilk),opens:L.info.parasolOpens,closes:L.info.parasolCloses,bridgeOpen,foldedAtDoor,openMetres:round(walked),closest,met,doorway,congested,receipts,aborted,exit,
 noRoute:L.info.noRoute,blocked:L.info.blocked,observed:[...visited],trace,issues}
console.log(JSON.stringify(report))
if(issues.length)process.exitCode=1
