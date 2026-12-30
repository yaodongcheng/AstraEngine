const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const [pw,dir,label='album']=process.argv.slice(2),dst=path.join(dir,label)
fs.mkdirSync(dst)
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1420,height:880}})
  const errors=[],sequences=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,300)))
  await p.goto(pathToFileURL(path.join(dir,'实景对照.html')).href)
  const shot=label=>p.screenshot({path:path.join(dst,label+'.jpg'),quality:95})
  for(let i=0;i<5;i++){
   await p.selectOption('#series',{index:i})
   const results=await p.evaluate(async()=>{
    const rows=[]
    for(const btn of document.querySelectorAll('#frames button')){
     btn.click()
     const imgs=Array.from(document.images)
     await Promise.all(imgs.map(image=>image.decode()))
     rows.push({title:btn.textContent,images:imgs.map(r=>[r.getAttribute('src'),r.naturalWidth,r.naturalHeight])})
    }
    document.querySelector('#frames button').click()
    await Promise.all(Array.from(document.images,r=>r.decode()))
    return rows
   })
   for(const row of results){
    const [a,b]=row.images
    assert(a[1]>0);assert.equal(a[1],b[1]);assert.equal(a[2],b[2])
   }
   sequences.push(results)
   console.log(i,results.length)
   if(!i)await shot('pair')
  }
  await p.click('#wipe')
  const {x,y,width}=await p.locator('#stage').boundingBox()
  await p.mouse.move(x+width*.5,y+90);await p.mouse.down();await p.mouse.move(x+width*.34,y+80);await p.mouse.up()
  assert(Math.abs(await p.evaluate(()=>parseFloat(document.getElementById('stage').style.getPropertyValue('--cut')))-34)<1)
  await shot('wipe')
  await p.keyboard.press('ArrowRight')
  await p.waitForFunction(()=>document.querySelector('#title').textContent.includes('原图'))
  await p.click('#wipe')
  await p.setViewportSize({width:390,height:860})
  await p.selectOption('#series',{index:1})
  await p.getByRole('button',{name:'应答',exact:true}).click()
  await p.evaluate(()=>Promise.all(Array.from(document.images,r=>r.decode())))
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await shot('narrow')
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(dst,'checks.json'),JSON.stringify({errors,sequences},null,2))
 }finally{await b.close()}
}
main()
