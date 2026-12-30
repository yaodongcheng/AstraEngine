const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const [pw,dir,tag,reports]=process.argv.slice(2)
const out=path.join(dir,tag)
fs.mkdirSync(out)
;(async()=>{
 const b=await require(pw).chromium.launch({channel:'chrome'}),log={errors:[],screens:[]}
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:930}})
  p.on('pageerror',e=>log.errors.push(e.message))
  p.on('requestfailed',r=>log.errors.push([r.url(),r.failure()?.errorText]))
  const snap=async id=>{
   const info=await p.evaluate(async()=>{
    const images=[...document.images].filter(i=>i.loading!=='lazy')
    await Promise.all(images.map(i=>i.decode()))
    return {title:document.title,width:innerWidth,extent:document.documentElement.scrollWidth,
     images:images.length,links:[...document.links].map(a=>a.href),body:document.body.innerText.slice(0,520)}
   })
   log.screens.push({id,...info})
   console.log(info.title,id,info.width,info.extent)
   await p.screenshot({path:path.join(out,id+'.jpg'),quality:95})
   assert(info.width+1>=info.extent)
   for(const link of info.links)if(link.startsWith('file:'))assert(fs.existsSync(require('node:url').fileURLToPath(link)),link)
  }
  for(const [i,file] of reports.split(',').entries()){
   await p.setViewportSize({width:1440,height:930})
   await p.goto(pathToFileURL(path.join(dir,file)).href)
   await snap(i+'-head')
   if(await p.locator('#seam').count()){
    const bounds=await p.locator('#pane').boundingBox()
    await p.mouse.move(bounds.x+bounds.width*.48,bounds.y+bounds.height*.4)
    await p.mouse.down()
    await p.mouse.move(bounds.x+bounds.width*.71,bounds.y+bounds.height*.4,{steps:5})
    await p.mouse.up()
    assert(Math.abs(71-Number(await p.locator('#seam').inputValue()))<2)
    await snap(i+'-drag')
    await p.locator('#swap').click()
    const knees=await p.locator('#angle option').count()===48
    assert.equal(await p.locator('#a').inputValue(),knees?'1':'4')
    await p.locator('#angle').selectOption('0')
    await p.locator('#prev').click()
    assert.equal(await p.locator('#angle').inputValue(),knees?'47':'27')
    await p.locator('#next').click()
    assert.equal(await p.locator('#angle').inputValue(),'0')
    const checked=await p.evaluate(async()=>{
     let n=0
     for(const input of a.options){
      a.value=input.value
      for(const opt of angle.options){
       angle.value=opt.value
       angle.dispatchEvent(new Event('change'))
       const img=document.getElementById('front')
       await img.decode()
       if(img.naturalWidth!==1280||img.src!==document.getElementById('left').href)throw Error(opt.text)
       n++
      }
     }
     return n
    })
    const runs=await p.locator('#a option').count()
    assert(knees?[2,3].includes(runs):runs===5)
    assert.equal(checked,knees?48*runs:140)
    await p.locator('#angle').selectOption('13')
    await p.locator('#b').selectOption('0')
    await snap(i+'-temple')
   }
   if(await p.locator('#reel').count()){
    const count=await p.locator('#tabs button').count()
    for(let j=0;j<count;j++){
     await p.locator('#tabs button').nth(j).click()
     await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
     const reel=await p.locator('#reel button').count()
     assert(reel>0)
     assert.equal(await p.locator('#seek').getAttribute('max'),String(reel-1))
     assert.equal(await p.locator('#seek').inputValue(),'0')
     await p.locator('#forward').click()
     await p.evaluate(()=>document.querySelector('#scene').decode())
     assert.equal(await p.locator('#seek').inputValue(),String(1%reel))
     await p.locator('#seek').focus();await p.keyboard.press('End')
     await p.evaluate(()=>document.querySelector('#scene').decode())
     assert(await p.evaluate(()=>document.querySelector('#scene').src===document.querySelector('#reel button:last-child img').src))
     await snap(i+'-scene'+j)
    }
   }
   if(await p.locator('#scrub').count()){
    await p.locator('#small').click()
    await p.locator('#scrub').focus();await p.keyboard.press('End')
    await snap(i+'-last')
    assert(/^980/.test(await p.locator('#readout').innerText()))
    await p.locator('summary').first().click()
    await p.locator('summary').first().scrollIntoViewIfNeeded()
    await snap(i+'-rows')
   }
   if(await p.locator('#chart .bars').count()){
    for(const size of ['1280','1920'])for(const mode of ['still','pose','walk','life']){
     await p.locator('#size').selectOption(size)
     await p.locator('#mode').selectOption(mode)
     assert.equal(await p.locator('#num tr').count(),18)
     for(const value of ['gpu','cpu','gpuMean','low','fps','p95','p99','worst','visible','tri']){
      await p.locator('#value').selectOption(value)
      const points=await p.locator('.bar strong').allTextContents()
      assert(points.length===18&&points.every(v=>Number.isFinite(+v)))
     }
     if(size==='1280'&&mode==='walk')await snap(i+'-tri')
    }
    await p.locator('#value').selectOption('low')
    await p.locator('#num').scrollIntoViewIfNeeded()
    await snap(i+'-rows')
   }
   if(await p.locator('#pairChoice').count()){
    await p.locator('#pairChoice').selectOption('15')
    await snap(i+'-native')
    await p.locator('#leftChoice').selectOption('r19e')
    await p.locator('#wipe').focus();await p.keyboard.press('End')
    await snap(i+'-third')
    await p.locator('#prevView').click()
    await snap(i+'-previous')
   }
   await p.evaluate(()=>scrollTo(0,0))
   await p.setViewportSize({width:390,height:844})
   await snap(i+'-phone')
  }
  assert.deepEqual(log.errors,[])
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(log,null,2));await b.close()}
})()
