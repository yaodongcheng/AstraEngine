const [pw,dir,version='compare']=process.argv.slice(2)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const city=path.resolve(dir,'../../..'),out=path.join(dir,version)
fs.mkdirSync(out)
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 const rows=[],errors=[]
 try{
  for(const [name,file] of [['base',path.join(city,'kyoto-soil-r19e/京之町高清.html')],
   ['baseNative',path.join(city,'kyoto-soil-r19e-native/京之町高清.html')],
   ['town',path.join(dir,'四条町人.html')],['townNative',path.join(dir,'町人原图.html')]]){
   const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
   p.on('pageerror',e=>errors.push(e.message.slice(0,300)))
   await p.goto(pathToFileURL(file).href+'?view=0&clean&light=0',{timeout:90000})
   await p.waitForFunction(()=>window.templeStats?.frames>56,null,{timeout:60000})
   async function snap(label){
    const r=await p.evaluate(()=>({view:review.coords(),actor:window.life?.actor,frame:templeStats.frames,face:templeStats.people?.faceActive}))
    console.log(label,r.view,r.face)
    rows.push({label,...r})
    await p.screenshot({path:path.join(out,label+'.jpg'),quality:96})
   }
   await snap(name)
   assert.deepEqual(rows.at(-1).view,rows[0].view)
   if(name==='town'){
    await p.keyboard.press('p')
    await p.waitForTimeout(970)
    await snap('rest')
    for(const [label,angle] of [['lead',.34],['left',-.35],['turn',1.03],['far',0]]){
     await p.evaluate(([d,r])=>life.focus(d,r,38),[label==='far'?4:1.08,angle])
     await p.waitForTimeout(550)
     await snap(label)
    }
    assert.equal(rows.at(-1).face,false)
    await p.keyboard.press('p')
    await p.waitForFunction(()=>templeStats.people.blink>.56)
    await snap('blink')
   }
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{
  fs.writeFileSync(path.join(out,'view.json'),JSON.stringify({rows,errors},null,2))
  await b.close()
 }
}
main()
