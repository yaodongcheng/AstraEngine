const assert=require('node:assert/strict')
module.exports=async({p,key,shot,log})=>{
 const rider='R10020',vendor='K400639-278918'
 const card=()=>p.evaluate(()=>{
  const a=life.trail
  return {t:life.clock,uid:document.getElementById('resident').value,following:a?.uid,links:[...document.querySelectorAll('#connections button')].map(b=>[b.dataset.uid,b.textContent]),count:a?.exchanges,contacts:a&&life.contacts(a)}
 })
 const visit=id=>p.locator('#connections button[data-uid="'+id+'"]').click({timeout:4000})
 log.cards=[]
 async function save(name,uid,following){
  await shot(name,410)
  const r=await card()
  log.cards.push(r)
  assert.equal(r.uid,uid)
  assert.equal(r.following,following)
  return r
 }
 await key('l')
 const before=await save('outbound',rider,rider)
 assert(!before.links.some(a=>a[0]===vendor&&a[1].includes('靛布')))
 await p.waitForFunction(uid=>life.trail.exchanges>0&&life.contacts(life.trail).some(a=>a.uid===uid&&a.item==='靛布'),vendor,{timeout:72000})
 await p.locator('#connectionsBox summary').click({timeout:4000})
 const receipt=await save('handoff',rider,rider)
 assert(receipt.links.some(a=>a[0]===vendor&&a[1].includes('靛布')))
 await visit(vendor)
 const other=await save('merchant',vendor,rider)
 assert(other.links.some(a=>a[0]===rider&&a[1].includes('靛布')))
 await p.click('#backPerson')
 await save('previous',rider,rider)
 await visit(vendor)
 await p.click('#trail')
 await save('counter',vendor,vendor)
 await visit(rider)
 await p.click('#trail')
 await save('return',rider,rider)
 await key('l')
 await shot('resume',1150)
 assert(await p.isHidden('#residents'))
}
