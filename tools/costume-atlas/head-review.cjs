const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [pw,dir,version='check']=process.argv.slice(2)
const out=path.join(dir,version)
fs.mkdirSync(out)
async function main(){
 const browser=await require(pw).chromium.launch({channel:'chrome'})
 const report={browser:browser.version(),errors:[],shots:[]}
 try{
  for(const file of ['原图','压缩']){
   const p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
   p.on('pageerror',e=>{console.error(e.message.slice(-300));report.errors.push(e.message.slice(-300))})
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-300))})
   p.setDefaultTimeout(8000)
   await p.goto(pathToFileURL(path.join(dir,file+'.html')).href)
   await p.waitForFunction(()=>window.inspection?.faces)
   const frame=async key=>{
    await p.waitForTimeout(150)
    const val=await p.evaluate(()=>window.inspection)
    report.shots.push({file,key,...val})
    await p.screenshot({path:path.join(out,file+'-'+key+'.jpg'),quality:95})
    return val
   }
   await frame('front')
   for(const k of ['blink','turn','side','rear','light']){
    await p.click('#'+k)
    const v=await frame(k)
    if(k==='blink'){assert.equal(v.blink,1);await p.click('#blink')}
    if(k==='turn')assert.equal(v.blink,0)
   }
   await p.click('#front')
   await p.click('#light')
   await p.mouse.move(580,326)
   await p.mouse.down()
   await p.mouse.move(630,357,{steps:6})
   await p.mouse.up()
   await p.mouse.wheel(0,-220)
   await p.click('#motion')
   await p.waitForFunction(()=>window.inspection.time>.7)
   const v=await frame('move')
   assert(v.yaw>.2&&v.pitch>.1&&v.dist<.84)
   await p.click('#motion')
   await p.close()
  }
  assert.deepEqual(report.errors,[])
  assert.equal(new Set(report.shots.map(s=>s.faces)).size,1)
  console.log(report.shots.length,report.shots[0].faces)
 }finally{
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2))
  await browser.close()
 }
}
main()
