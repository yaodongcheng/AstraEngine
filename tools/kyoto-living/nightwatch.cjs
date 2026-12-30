const assert=require('node:assert/strict')
module.exports=async({p,shot,log})=>{
 const id=new URLSearchParams(log.query).get('follow')||'R10048'
 log.watch=[]
 const check=async(name,delay)=>{
  await shot(name,delay)
  log.watch.push(await p.evaluate(id=>{
   const a=life.byId.get(id),b=life.byId.get(a.watchMate)
   function one(a){
    if(!a)return
    return {uid:a.uid,name:a.name,state:a.state,pos:[a.x,a.y,a.z],post:a.postName,role:a.role,step:a.postStep,seq:a.postSeq,action:a.activity,light:a.lantern,
     prop:a.suit?.prop,center:a.palette&&life.ward.lanternLight(a,a.palette)}
   }
   return {time:life.clock,h:life.hourNow,id,lights:[...life.walkLight],front:one(a),other:one(b),all:life.info.lanterns,on:templeStats.people.handLights}
  },id))
 }
 await check('start',550)
 for(let i=0;i<18;i++){
  if(i===8)await p.evaluate(id=>life.watch(life.byId.get(id),1),id)
  if(i===10)await p.evaluate(id=>life.watch(life.byId.get(id),-1),id)
  if(i>=11)await p.evaluate(id=>life.watch(life.byId.get(id),1),id)
  await check('watch'+i,i===8?120:i===9?750:2940)
 }
 const lit=log.watch.filter(x=>x.front.light&&x.front.center)
 assert(lit.length>=2)
 const match=lit.filter(({front,lights})=>lights.some((v,j)=>j%4===3&&v>0&&Math.hypot(...front.center.map((n,i)=>n-lights[j-3+i]))<.002))
 assert(match.length>=2)
 console.log('lantern checks',lit.length,match.length)
}
