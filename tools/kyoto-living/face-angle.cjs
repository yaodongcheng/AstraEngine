const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log})=>{
 const fit=(k,v)=>p.locator('#fit-'+k).selectOption(''+v,{force:true,timeout:3500})
 await key('h')
 await fit('motion','静立');await fit('expression','1')
 const view=async(name,angle)=>{
  await p.evaluate(angle=>life.fitting.frame(.875,1.546,angle),angle)
  await shot(name,295)
 }
 log.roles=[]
 for(let j=0;j<8;j++){
  await fit('suit',[2,4,5,6].includes(j)?(['ume','asagi','wisteria'][j%3]):j===7?'smith':'rice')
  await fit('portrait',j)
  await view('p'+j,.02);await view('q'+j,.95);await view('r'+j,-1.32)
  const who=await p.evaluate(()=>{const a=life.fitting.actor;return {face:a.portrait,items:a.suit.items}})
  assert.equal(who.face,j)
  log.roles.push(who)
 }
 for(const id of ['hige','grey']){
  await fit('portrait',id==='grey'?3:0)
  await fit('beard',id)
  await view(id,0);await view(id+'-side',.92)
  assert(await p.evaluate(id=>life.fitting.actor.suit.items.includes(id),id))
 }
}
