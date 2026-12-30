const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log,wait})=>{
 await key('h')
 const read=()=>p.evaluate(()=>{
  const get=a=>({uid:a.uid,coat:a.wetCoat??0,hem:a.wetHem??0,mud:a.mudHem??0,action:a.activity,
   inside:a.inside?.id,under:!!a.underCover,canopy:a.parasol?.open,back:a.parasol?.back})
  const wettest=life.actors.reduce((a,b)=>(b.mudHem||0)>(a.mudHem||0)?b:a)
  const coats=life.actors.map(a=>a.wetCoat||0)
  return {t:life.clock,mode:templeStats.climate.mode,trail:get(life.trail),wettest:get(wettest),steps:life.wetSteps,
   eaves:get(life.byId.get('R10001')),pilgrim:get(life.byId.get('R60300')),bridge:get(life.byId.get('R60800')),
   bare:coats.filter(x=>x>.62).length,total:coats.length,shop:get(life.eight[0].owner),
   marks:life.actors.filter(a=>a.mudHem>.015).length}
 })
 log.weather=[]
 for(const [i,t] of [1.3,3.4,4.9,6.45,7.58,8.3,9.45,11,12.26,13.54,15.5,17.8,21.9,22.9,23.25,24,25.45,27.45,29,32,34,36,39].entries()){
  await p.waitForFunction(t=>life.clock>=t,t,{timeout:7500})
  log.weather.push(await read())
  await shot('walk'+i,0)
 }
 const wet=log.weather[12]
 console.log('before clearing',wet)
 // Use an actual affected actor from this run, with no edited poses or coordinates.
 const actor=log.weather.at(-1).wettest
 await p.evaluate(id=>life.followResident(id),actor.uid)
 for(let i=0;i<5;i++){
  await shot('weathered'+i,780)
  log.weather.push(await read())
 }
 log.restored=await p.evaluate(id=>{
  const snap=life.snapshot()
  const get=()=>{const a=life.byId.get(id);return [a.uid,a.wetCoat,a.wetHem,a.mudHem]}
  const before=get()
  life.restore(JSON.parse(JSON.stringify(snap)))
  return {before,after:get()}
 },actor.uid)
 assert.deepEqual(log.restored.before,log.restored.after)
 assert(log.weather.some(r=>r.eaves.under&&r.eaves.coat>0))
 assert(wet.pilgrim.canopy>.99&&wet.pilgrim.coat<.39)
 assert(wet.shop.coat<.05)
 assert(wet.bare>5&&wet.total===lifeTotal(log))
 assert(wet.marks>0&&wet.steps>0)
 assert(log.weather[22].wettest.mud>0)
 assert(log.weather[22].eaves.coat<wet.eaves.coat)
 function lifeTotal(log){return log.weather[0].total}
}
