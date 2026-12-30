const assert=require('node:assert/strict')
module.exports=async args=>require('./motion-walk.cjs')({...args,sequence:()=>sequence(args)})
async function sequence({p,shot,log,wait}){
 const uid=new URLSearchParams(log.query).get('follow')||'R10020'
 await p.evaluate(uid=>{
  const a=life.byId.get(uid)
  if(!a.yoke||a!==life.trail)throw Error('No carrier '+uid)
  const rows=window.rackRows=[]
  const sample=()=>{
   const {phase,elapsed,loaded,x,y,z,goal,item}=a.yoke
   const t=life.clock,b=a.destination,e=a.exchange,m=templeStats.people
   rows.push({t,phase,elapsed,loaded,x,y,z,goal,item,ax:a.x,ay:a.y,az:a.z,yaw:a.angle,
    eye:templeStats.eye.slice(),status:a.activity,inside:a.inside?.id,carry:a.carry,cargo:a.cargo,
    parts:a.suit?.items,tool:a.suit?.tool,desk:b?.id,stock:b?.stock,transfer:e?.id,committed:e?.committed,
    drops:life.info.yokeDrops,lifts:life.info.yokeLifts,racks:m.racks,drawn:m.racksSeen})
  }
  sample()
  window.rackTimer=setInterval(sample,60)
 },uid)
 let last='',seq=0,next=0
 try{
  for(;;){
   const q=await p.evaluate(()=>rackRows.at(-1))
   const key=[q.phase,q.status,q.carry,q.committed].join('/')
   const sill=q.phase==='parked'&&Math.abs(q.ay+206.96)<1.42
   const dense=q.phase==='lower'||q.phase==='raise'||q.transfer||sill
   if(last!==key||q.t>=next){
    next=q.t+(dense?.21:q.goal?1.6:q.phase==='parked'?3.2:12)
    await shot('rack'+seq++,1);last=key
   }
   if(q.t>121||seq>=118||await p.evaluate(()=>rackRows.some(r=>r.phase==='raise')&&rackRows.at(-1).t>rackRows.findLast(r=>r.phase==='raise').t+4))break
   await wait(68)
  }
 }finally{
  log.pass=await p.evaluate(()=>{clearInterval(rackTimer);return rackRows})
 }
 const rows=log.pass
 const keys=rows.filter((r,i)=>!i||rows[i-1].phase!==r.phase).map(r=>[r.phase,r.t])
 console.log(uid,keys)
 assert.deepEqual(keys.map(k=>k[0]),['carry','lower','parked','raise','carry'])
 assert(rows.some(r=>r.phase==='parked'&&r.drawn&&r.carry))
 assert(rows.some(r=>r.phase==='parked'&&r.committed&&!r.carry))
 assert(rows.some(r=>r.phase==='lower'&&r.parts.includes('poleRack')&&r.parts.includes('bolt')))
 assert(rows.some(r=>r.phase==='raise'&&r.parts.includes('poleRack')&&!r.parts.includes('bolt')))
 assert(!rows.some(r=>r.phase==='parked'&&r.parts.includes('poleRack')))
 assert(rows.every(r=>r.eye.every(Number.isFinite)))
}
