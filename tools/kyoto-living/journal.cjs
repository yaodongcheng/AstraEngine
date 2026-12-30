module.exports=async({p,key,shot,wait,log})=>{
 p.setDefaultTimeout(4000)
 const click=id=>p.locator('#'+id).click(),pick=(id,v)=>p.locator('#'+id).selectOption(String(v))
 const read=()=>p.evaluate(()=>{
  const a=life.byId.get(document.querySelector('#resident').value)
  return {uid:a?.uid,state:a?.state,activity:a?.activity,visits:a?.visits,path:a?.path.length,weather:templeStats.climate,txt:document.querySelector('#residents').innerText,actors:life.actors.length,counts:life.info}
 })
 log.journal=[]
 const test=async(id,t)=>{await shot(id,t);log.journal.push({id,...await read()})}
 await shot('arrival')
 await key('l');await test('book',400)
 await click('locate');await test('shop',820)
 await click('saveLife');await wait(180)
 for(const i of [2,3,0,1]){
  await p.locator('#hours button').nth(i).click()
  await test('hour'+i,i===3?6200:3300)
 }
 await click('sky');await test('rain',3200)
 await click('loadLife');await test('restore',910)
 await pick('group',1);await pick('resident','R10000')
 await click('trail');await test('porter',1500)
 for(let i=0;i<6;i++)await test('delivery'+i,3100)
 await pick('resident','R10002');await click('trail');await test('cart',2100)
 await pick('group',3);await pick('resident','R22000');await click('trail');await test('bridge',2350)
 await click('sky');await test('shelter',4400)
 await click('roam');await test('roam',540)
 await key('h');await shot('clean')
 await key('h');await key('r');await shot('return',900)
}
