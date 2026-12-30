const assert=require('node:assert/strict')
module.exports=async({p,shot,log,wait})=>{
 const ids=['K226769-318305','K394682-278908','K402678-281493','K386943-284138','K392144-283964']
 log.shops=[]
 log.totals=await p.evaluate(()=>[life.shops.filter(b=>b.production).length,life.shops.filter(b=>b.worksite).length])
 assert.deepEqual(log.totals,[208,218])
 for(const [i,id] of ids.entries()){
  await p.evaluate(id=>life.stationView(id),id)
  const checks=[]
  for(let j=0;j<10;j++){
   await wait(j===0?810:940)
   const q=await p.evaluate(id=>{
    const a=life.byId.get(id),b=a.biz,k=b.worksite
    return {uid:a.uid,name:a.name,trade:b.type,kind:k.kind,prop:a.suit?.prop,activity:a.activity,
     assignment:a.assignment?.task,t:life.clock,at:Math.hypot(a.x-k.spot[0],a.y-k.spot[1]),observer:life.observer?.uid,
     distance:Math.hypot(templeStats.eye[0]-k.spot[0],templeStats.eye[1]-k.spot[1]),room:b.set}
   },id)
   checks.push(q)
   await shot('shop'+i+'-'+j,0)
  }
  log.shops.push(checks)
  console.log(id,checks.map(q=>[q.activity,q.assignment,q.prop,q.at.toFixed(2)]))
 }
 assert(log.shops.every(c=>c.some(q=>q.uid===q.observer&&q.distance<3&&q.assignment&&q.at<.18)))
}
