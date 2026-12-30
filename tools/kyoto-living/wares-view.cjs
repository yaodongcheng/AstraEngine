// Existing workshop, ordinary attachment selector, direct link back to town.
const assert=require('node:assert/strict')
module.exports=async({p,key,log,shot})=>{
 const tools=['fanTray','scentTray','shoeTray']
 const select=(id,v)=>p.locator('#fit-'+id).selectOption(String(v),{force:true,timeout:5000})
 await shot('workshop',350)
 assert.equal(await p.locator('#fit-tool').inputValue(),tools[0])
 await key('h')
 log.samples=[]
 for(const tool of tools){
  await select('tool',tool)
  for(let k=0;k<6;k++){
   const lod=[0,0,0,1,2,3][k]
   await select('level',lod)
   await p.evaluate(k=>{
    const f=life.fitting
    Object.assign(f.state,{paused:true,age:1.17+k*.21})
    if(k===5)f.frame(3.16,.98,.25)
    else f.frame(.70,1.062,[.48,-.98,.03,.48,.48][k],k===2?.93:.54,.37)
   },k)
   await shot(tool+k,224)
   const sample=await p.evaluate(()=>{
    const {actor:a}=life.fitting
    return {items:a.suit.items,tool:a.suit.tool,lod:a.lod,action:a.motion,has:a.palette.every(Number.isFinite)}
   })
   log.samples.push(sample)
   assert(sample.has&&sample.items.includes(tool)&&sample.tool==='crate'&&sample.lod===lod)
  }
 }
 await key('h')
 const a=p.locator('#fitting a')
 log.url=await a.getAttribute('href')
 for(const k of ['quarter','bundle','wares','errands'])assert(new URLSearchParams(log.url).has(k))
 await a.click()
 await p.waitForFunction(()=>window.templeStats?.frames>92&&window.life?.trail?.suit?.items?.includes('shoeTray'),null,{timeout:42000})
 await shot('return',560)
 log.city=await p.evaluate(()=>({who:life.trail.uid,items:life.trail.suit.items,count:life.actors.length,plans:life.commissions.list()}))
 assert.equal(log.city.count,1705)
 assert.equal(log.city.who,'R10000')
 assert.equal(log.city.plans.length,2)
 assert(!log.errors.length)
}
