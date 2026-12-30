const fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const [pw,folder,run='review',file='四条町人.html']=process.argv.slice(2),out=path.join(folder,run)
fs.mkdirSync(out)
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 const log={browser:b.version(),file,errors:[],frames:[]}
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  p.on('pageerror',e=>{console.log(e.message.slice(0,400));log.errors.push(e.message.slice(0,400))})
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))console.log(m.text().slice(0,250))})
  await p.goto(pathToFileURL(path.join(folder,file)).href+'?light=0',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>25||window.templeStats?.failures?.length,null,{timeout:65000}).catch(()=>{})
  console.log(await p.evaluate(()=>[document.body.innerText.slice(-220),window.templeStats?.failures?.join('').slice(0,450),window.templeStats?.frames,window.templeStats?.device,window.templeStats?.msaa]))
  async function snap(id,wait=220){
   await p.waitForTimeout(wait)
   const frame=await p.evaluate(id=>{
    const {eye,people,performance:perf,frames,device,width,height,msaa}=templeStats
    const {x,y,z,angle,speed}=life.actor
    return {id,eye,people,frames,device,width,height,msaa,actor:[x,y,z,angle,speed],info:life.info,state:life.mode,path:life.path,fps:perf.fps}
   },id)
   log.frames.push(frame)
   console.log(id,frame.actor.map(n=>n.toFixed(2)).join('/'),frame.state,frame.path.length,frame.info.blocked)
   await p.screenshot({path:path.join(out,id+'.jpg'),quality:96})
  }
  await snap('open')
  await p.keyboard.press('h')
  await snap('front')
  await p.keyboard.press('p')
  await snap('face')
  for(const name of ['neutral','smile','brow','focus','auto']){
   await p.keyboard.press('n')
   await snap(name,670)
  }
  await p.keyboard.press('j')
  await p.keyboard.press('x')
  await snap('bow',810)
  await p.waitForTimeout(1950)
  for(const [id,angle] of [['side',1.6],['back',3.14],['angle',.56]]){
   await p.evaluate(x=>life.focus(2.82,x),angle)
   await snap(id,65)
  }
  await p.keyboard.press('c')
  await snap('step',420)
  await p.keyboard.press('z')
  await snap('run',490)
  await p.keyboard.press('j')
  await snap('run2',300)
  await p.waitForFunction(()=>!life.path.length,null,{timeout:11000}).catch(()=>{})
  await p.keyboard.press('j')
  await snap('shop',1300)
  await p.keyboard.press('t')
  await snap('evening',345)
  await p.keyboard.press('t')
  await snap('night',370)
  await p.evaluate(()=>life.hour(11))
  await p.keyboard.down('d');await p.waitForTimeout(540);await p.keyboard.up('d')
  await p.keyboard.press('c')
  await p.waitForFunction(()=>!life.path.length,null,{timeout:11000}).catch(()=>{})
  await p.keyboard.press('j')
  await snap('return',580)
  await p.keyboard.down('w');await snap('walk',400);await p.keyboard.up('w')
  assert.deepEqual(log.errors,[])
  assert(log.frames.at(-1).info.arrivals>=2)
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(log,null,2));await b.close()}
}
main()
