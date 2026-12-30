// Grab the actual rendered browser frame at an eyelid phase before compositing.
const [pw,dir,label='eyes',file='四条町人.html']=process.argv.slice(2)
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const dst=path.join(dir,label),errors=[],rows=[]
fs.mkdirSync(dst)
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1600,height:900}})
  p.on('pageerror',e=>{errors.push(e.message.slice(0,300));console.log(errors.at(-1))})
  await p.goto(pathToFileURL(path.join(dir,file)).href+'?light=0&clean',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>36,null,{timeout:60000})
  async function snap(name,low=0,high=.025,angle=null){
   const data=await p.evaluate(({low,high,angle})=>new Promise((resolve,reject)=>{
    const start=performance.now()
    if(angle!==null&&!life.focus(.96,angle,49))return reject(Error('focus'))
    const view=document.getElementById('view')
    function sample(){
     const x=templeStats.people
     if(performance.now()-start>16000)return reject(Error('blink phase'))
     if(x.blink<low||x.blink>high)return requestAnimationFrame(sample)
     resolve({pic:view.toDataURL('image/jpeg',.985).split(',')[1],actor:life.actor,frame:templeStats.frames,people:x,eye:review.coords()})
    }
    requestAnimationFrame(sample)
   }),{low,high,angle})
   fs.writeFileSync(path.join(dst,name+'.jpg'),Buffer.from(data.pic,'base64'))
   delete data.pic
   rows.push({name,...data})
   console.log(name,data.people.blink,data.actor.look,data.people.faceActive)
  }
  await p.keyboard.press('p');await p.keyboard.press('n')
  await p.evaluate(()=>life.focus(.96,0,49))
  await p.waitForTimeout(900)
  await snap('open')
  await snap('partial',.32,.7)
  await snap('shut',.90,1)
  await snap('recover')
  for(const key of ['smile','lift','knit','return']){
   await p.keyboard.press('n');await p.waitForTimeout(680);await snap(key)
  }
  if(await p.evaluate(()=>!!life.reply)){
   await p.keyboard.press('b')
   await p.waitForFunction(()=>templeStats.people.jaw>.53)
   await snap('answer',0,1)
   assert(rows.at(-1).people.jaw>.25)
   await p.waitForTimeout(1360)
   await snap('restored')
   assert.equal(rows.at(-1).people.jaw,0)
  }
  for(const [name,angle] of [['right',.34],['left',-.34],['threequarter',.83],['profile',1.55]]){
   await snap(name,0,1,angle)
   await p.waitForTimeout(440);await snap(name+'Look')
  }
  await p.evaluate(()=>life.focus(4,0,34))
  await p.waitForTimeout(350);await snap('distance')
  assert.equal(rows.at(-1).people.faceActive,false)
  assert.deepEqual(errors,[])
 }finally{
  fs.writeFileSync(path.join(dst,'frames.json'),JSON.stringify({file,errors,rows},null,2))
  await b.close()
 }
}
main()
