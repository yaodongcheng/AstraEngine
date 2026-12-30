const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [pw,root,label]=process.argv.slice(2)
const out=path.join(root,label),file=pathToFileURL(path.join(root,'index.html')).href
fs.mkdirSync(out)
;(async()=>{
 const b=await require(pw).chromium.launch({channel:'chrome'}),log={errors:[],visits:[]}
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}})
  p.on('pageerror',e=>log.errors.push(e.message))
  p.on('requestfailed',r=>{if(!r.url().endsWith('.webm'))log.errors.push(r.url())})
  await p.goto(file)
  log.links=await p.evaluate(()=>[...document.links].map(x=>[x.innerText,x.href]))
  for(const [w,h] of [[1440,900],[390,844]]){
   await p.setViewportSize({width:w,height:h})
   assert(await p.evaluate(()=>[...document.images].every(i=>i.naturalWidth>1)&&document.documentElement.scrollWidth<=innerWidth))
   await p.screenshot({path:path.join(out,w+'.jpg'),quality:93,fullPage:true})
  }
  await p.setViewportSize({width:1280,height:720})
  const routes=['form .primary','a[href*="weather=rain"]','a[href*="follow=R30000"]','a[href*="fit&portrait"]','a[href*="原图全模"]']
  const market=log.links.some(([,url])=>url.includes('market&'))
  if(market)routes.push('.hero a.primary','a[href*="longRain"]','a[href*="fit&motion=撑伞"]','a[href*="follow=R10020"]')
  if(log.links.some(([,url])=>url.includes('relay=R')))routes.push('a[href*="relay=R"]')
  if(log.links.some(([,url])=>url.includes('silkTour')))routes.push('a[href*="silkTour"]')
  const walk=log.links.some(([,url])=>url.includes('wander'))
  if(walk)routes.push('.shortcuts a[href*="shop=0"]')
  if(log.links.some(([,url])=>url.includes('letter=greens')))routes.push('a[href*="letter=greens"]','a[href*="letter=fan"]')
  for(const id of routes){
   if(id.startsWith('form'))await p.selectOption('select[name=people]','30')
   await p.locator(id).first().click()
   await p.waitForFunction(()=>window.templeStats?.frames>70,null,{timeout:90000})
   const shot=async()=>{
    const data=await p.evaluate(()=>({query:location.search,walking:document.body.classList.contains('walkKyoto'),people:templeStats.people,logic:life.actors.length,trail:life.trail?.uid,who:life.trail?.name,activity:life.trail?.activity,info:life.info,failures:templeStats.failures,climate:templeStats.climate}))
    log.visits.push(data)
    if(market)assert(data.people.explicitRows===468,id+' missing face rows')
    assert(!data.failures.length)
    if(id.includes('letter=')){
     assert(data.walking)
     assert.equal(await p.evaluate(()=>life.commissions.list().find(j=>j.id===new URLSearchParams(location.search).get('letter')).issuerUid===life.closest?.uid),true)
    }
    if(id.includes('silkTour'))assert.equal(data.trail,'R62208')
    if(walk&&(id.includes('.hero')||id.includes('shortcuts')||id.includes('silkTour')))assert(data.walking)
    if(id.includes('longRain'))assert.equal(data.trail,'R60800')
    if(id.includes('R10020'))assert.equal(data.trail,'R10020')
    console.log(data.query,data.logic,data.trail,data.activity,data.failures)
    await p.screenshot({path:path.join(out,'click'+log.visits.length+'.jpg'),quality:95})
   }
   await shot()
   if(id.includes('longRain')){await p.waitForTimeout(7350);await shot()}
   if(id.includes('rain')){await p.waitForTimeout(9100);await shot()}
   if(id.includes('30000')){await p.waitForTimeout(5100);await shot()}
   await p.goto(file)
  }
  assert.equal(log.visits[0].logic,30)
  assert(!log.errors.length)
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(log,null,2));await b.close()}
})()
