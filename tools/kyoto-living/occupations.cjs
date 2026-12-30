module.exports=async({p,shot,log,key,wait})=>{
 log.jobs=[]
 await key('h')
 for(let i=0;i<10;i++){
  const who=await p.evaluate(i=>{
   const b=i===8?life.horse:i===9?life.shops.find(x=>x.n==='铁匠铺'):life.eight[i]
   life.visit(b,6.18)
   life.observer=b.owner
   return b.owner.uid
  },i)
  const current=()=>p.evaluate(uid=>{
   const a=life.byId.get(uid)
   return {uid,name:a.name,role:a.role,id:a.biz.set,action:a.action,motion:a.activity,goal:a.target,suit:a.suit?.items,tool:a.handTool,transfer:a.transferType,work:a.work,greet:a.greet,hand:a.handoff,range:Math.hypot(a.x-templeStats.eye[0],a.y-templeStats.eye[1]),lamp:[...life.lamp]}
  },who)
  const stage=async(label,t)=>{await shot(label+i,t);log.jobs.push({label,...await current()})}
  await stage('front',780)
  await p.keyboard.down('w');await wait(1110);await p.keyboard.up('w')
  await p.evaluate(uid=>life.watch(life.byId.get(uid)),who)
  await p.waitForFunction(uid=>life.byId.get(uid).work>.97,who,{timeout:5200}).catch(()=>{})
  await p.evaluate(uid=>life.watch(life.byId.get(uid)),who)
  await stage('task',640)
  await p.evaluate(uid=>life.watch(life.byId.get(uid)),who)
  await p.mouse.wheel(0,-435)
  await stage('hands',410)
  await p.evaluate(uid=>life.watch(life.byId.get(uid),.83),who)
  await stage('right',370)
  await p.evaluate(uid=>life.watch(life.byId.get(uid),-.83),who)
  await stage('left',320)
  await p.evaluate(()=>{life.observer=false})
 }
}
