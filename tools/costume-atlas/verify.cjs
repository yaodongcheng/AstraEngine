const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [pw,folder,file='衣装图鉴.html',run='review']=process.argv.slice(2)
const out=path.join(folder,run)
fs.mkdirSync(out)
async function verify(){
 const browser=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  await p.goto(pathToFileURL(path.join(folder,file)).href)
  p.setDefaultTimeout(6000)
  const ready=()=>p.waitForSelector('#plate[data-ready=yes]')
  const shot=async name=>{await p.waitForTimeout(150);await p.screenshot({path:path.join(out,name+'.jpg'),quality:94})}
  await ready()
  await shot('town')
  assert.equal(await p.locator('.part').count(),5)
  const box=await p.locator('#plate').boundingBox()
  await p.mouse.click(box.x+box.width/2,box.y+box.height*.38)
  assert.equal(await p.locator('.part.on').count(),1)
  await p.click('#back')
  await ready()
  await shot('back')
  await p.click('#reset')
  await p.click('#angle')
  await ready()
  await shot('angle')
  const buttons=p.locator('nav button')
  for(const [i,n] of [14,50,11,2,14,13,1,26,652].entries()){
   await buttons.nth(i).click()
   await ready()
   assert.equal(await p.locator('#list button').count(),n)
   if(i===4||i===5||i===6)await shot('kit'+i)
  }
  await p.selectOption('#module','Taikou')
  await p.fill('#q','mail_mitten_b')
  await ready()
  assert.match(await p.innerText('#readout'),/未解析/)
  await p.fill('#q','no_such_id_123')
  assert(await p.locator('figure').isHidden())
  await p.fill('#q','')
  await p.selectOption('#module','Shokuho')
  await p.selectOption('#slot','HeadArmor')
  assert.equal(await p.locator('#list button').count(),142)
  await p.click('#styles summary')
  await p.click('#refs')
  await shot('refs')
  assert.equal(await p.locator('#library>table tr').count(),86)
  await p.click('#show')
  await buttons.first().click()
  await p.setViewportSize({width:1280,height:720})
  await shot('small')
  const audit=await p.evaluate(async()=>{
   const issues=[]
   let total=0
   const unique=new Map([...rows,...single].filter(e=>e.items[0].parts.length).map(e=>[e.image,e]))
   for(const [image,e] of unique){
    const count=e.items.reduce((n,r)=>n+r.parts.length,0)
    for(const side of [0,1,2]){
     const a=await unpack(image,side)
     let max=0
     let clipped=false
     for(let k=0;k<a.length;k+=2)if(a[k]){
      max=Math.max(max,a[k])
      if(k<960||k>=a.length-960||k%960===0||k%960===958)clipped=true
     }
     if(!max||max>count||clipped)issues.push({image,side,max,count,clipped})
     total++
    }
   }
   return {total,issues}
  })
  const report={browser:browser.version(),errors,...audit}
  console.log(JSON.stringify(report).slice(0,1800))
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2))
  assert.deepEqual(errors,[])
  assert.deepEqual(audit.issues,[])
 }finally{await browser.close()}
}
verify()
