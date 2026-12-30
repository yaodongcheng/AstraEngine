const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const [pw,dir,name='walk',query='light=0',script='walk',filename='京之町.html']=process.argv.slice(2)
const out=path.join(dir,name)
fs.mkdirSync(out)
const log={errors:[],frames:[],query,filename}
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 try{
  log.browser=b.version()
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  const error=m=>{m=m.slice(0,1200);log.errors.push(m);console.log(m)}
  p.on('pageerror',e=>{error(e.stack||e.message);p.evaluate(()=>window.failedReview=true).catch(()=>{})})
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))error(m.text())})
  await p.goto(pathToFileURL(path.join(dir,filename)).href+'?'+query,{timeout:90000})
  await p.waitForFunction(()=>window.failedReview||window.templeStats?.frames>30||window.templeStats?.failures?.length,null,{timeout:65000}).catch(()=>{})
  const ready=await p.evaluate(()=>({frame:window.templeStats?.frames,failures:window.templeStats?.failures,body:document.body.innerText.slice(-350)}))
  console.log(ready);log.ready=ready
  const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
  const shot=async(id,t=330)=>{
   await wait(t)
   const data=await p.evaluate(()=>{
    const {device,msaa,width,height,frames,eye,yaw,pitch,light,people,performance:perf,missing,failures}=templeStats
    const who=a=>a&&[a.uid,a.name,a.role,a.activity,a.x,a.y,a.z,a.angle,a.suit?.preset,a.suit?.items,a.greet,a.speech,a.visits]
    return {device,msaa,width,height,frames,eye,yaw,pitch,light,people,perf,missing,failures,info:life.info,routes:life.failures,closest:who(life.closest),talk:who(life.talk),trail:who(life.trail),carrier:who(life.byId.get('R10000')),near:life.near.filter(a=>Math.hypot(a.x-eye[0],a.y-eye[1])<4).map(who)}
   })
   console.log(id,data.frames,data.people.visible,data.perf.fps,data.closest?.slice(1,4),data.trail?.slice(1,4),data.failures)
   log.frames.push({id,...data})
   await p.screenshot({path:path.join(out,id+'.jpg'),quality:95})
  }
  if(!ready.frame){await p.screenshot({path:path.join(out,'failure.jpg')});throw Error('no frames')}
  log.cityBuffers=await p.evaluate(()=>templeStats.cityBuffers)
  log.shops=await p.evaluate(()=>life.eight.map(b=>[b.type,b.x,b.y,b.id,b.set,b.s,b.owner?.name]))
  if(script==='walk'){
   await shot('open')
   await key('h');await shot('street')
   await p.keyboard.down('w');await shot('walk',860);await p.keyboard.up('w')
   await key('v');await shot('trail',1350);await shot('trail2',1680)
   await key('h');await key('j');await shot('store',1060)
   await p.keyboard.down('w');await wait(1510);await p.keyboard.up('w');await key('x');await shot('hello',750)
   await key('x');await key('h');await p.evaluate(()=>life.focus(0,1.15,38));await shot('face',1420)
   await p.evaluate(()=>life.focus(3,1.2,34));await shot('silk',1240)
  }else await require('./'+script+'.cjs')({p,key,wait,shot,log,out})
 }catch(e){
  log.checkFailure=String(e?.stack||e)
  throw e
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(log,null,2),{flag:'wx'});await b.close()}
}
main()
