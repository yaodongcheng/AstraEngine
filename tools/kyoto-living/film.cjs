const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
module.exports=async({p,out,log,wait,key})=>{
 const file=path.join(out,'京之町.webm')
 await p.waitForFunction(()=>templeStats.frames>=85)
 const pilgrimage=log.query.includes('route=pilgrimage')
 const night=log.query.includes('route=night')
 if(night){
  await p.waitForFunction(()=>life.clock>=49,null,{timeout:106000})
  await p.evaluate(()=>life.incident.watch())
 }
 const brigade=log.query.includes('route=brigade')
 if(brigade){
  log.guide=await p.evaluate(()=>{
   const a=life.actors.filter(a=>a.rescue).sort((a,b)=>a.well-b.well)[0]
   if(!a||!life.followResident(a.uid))throw Error('No rescuer')
   return [a.uid,a.well,a.name,a.throwAt]
  })
 }
 if(pilgrimage){
  log.walk=[]
  await p.evaluate(()=>review.run(4))
  for(let step=0;step<55;step++){
   const info=await p.evaluate(()=>({pos:review.coords(),route:review.report(),visible:templeStats.people.visible,local:life.info.local,miss:templeStats.missing}))
   log.walk.push(info)
   if(info.pos[0]>582)break
   if(!info.route.tour)throw Error('Stopped before pilgrimage road')
   await wait(3950)
  }
 }
 await p.evaluate(()=>{
  const stream=document.querySelector('#view').captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:10600000}),chunks=[]
  rec.ondataavailable=e=>chunks.push(e.data)
  window.endFilm=()=>new Promise(resolve=>{
   rec.onstop=()=>{
    const r=new FileReader()
    r.onload=()=>resolve(r.result.split(',')[1])
    r.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
    stream.getTracks().forEach(t=>t.stop())
   }
   rec.stop()
  })
  window.filmStart=performance.now()
  rec.start()
 })
 log.scenes=[]
 const stage=async(label,duration)=>{
  const entry=await p.evaluate(label=>{
   const a=life.trail||life.talk||life.observer
   return {time:(performance.now()-filmStart)/1000,label,eye:templeStats.eye,missing:templeStats.missing,frame:templeStats.frames,
    timeInTown:life.clock,parasol:a?.parasol?.phase,strap:a?.parasol?.back,yoke:a?.yoke?.phase,lot:a?.cargo,entered:a?.inside?.id,
    shift:a?.shift?.phase||a?.biz?.relief?.phase,relay:life.byId.get(templeStats.shiftLens?.uid)?.shift?.phase,
    visible:templeStats.people.visible,who:a?.uid,action:a?.activity,exchanges:a?.exchanges,stock:life.eight[0].stock,
    filled:a?.bucket,drops:life.info.drops,power:life.info.firePower,attempts:life.info.rescues}
  },label)
  console.log(label,entry.time,entry.who,entry.action,entry.exchanges)
  log.scenes.push(entry)
  await wait(duration)
 }
 if(night){
  await stage('灯下',2200)
  await p.waitForFunction(()=>life.clock>=52)
  await key('i')
  for(let i=0;i<39;i++){
   await stage('夜警'+i,1330)
   if(await p.evaluate(()=>life.incident.pours.length&&!life.fire))break
  }
  await stage('余烟',3200)
  log.night=await p.evaluate(()=>({pours:life.incident.pours,events:life.incident.events,manual:life.incident.manual,fire:!!life.fire}))
 }else if(pilgrimage){
  for(let i=0;i<39;i++){
   await stage('参道'+i,3000)
   if(!await p.evaluate(()=>review.report().tour))break
  }
  log.arrival=await p.evaluate(()=>review.report())
  await stage('祇园社前',2900)
 }else if(brigade){
  for(let i=0;i<39;i++){
   await stage('取水与回援'+i,1360)
   if(await p.evaluate(()=>life.incident.pours.length&&!life.fire))break
  }
  await stage('火场余烟',3200)
  log.pours=await p.evaluate(()=>life.incident.pours)
 }else if(log.query.includes('route=relay')){
  for(let i=0;i<51;i++){
   await stage('换班'+i,1830)
   if(log.scenes.at(-1).relay==='交还'){await stage('重回柜前',4460);break}
  }
 }else if(log.query.includes('route=rain')) {
  for(let i=0;i<27;i++)await stage('雨中过桥'+i,2500)
 }else if(log.query.includes('route=fabric')){
  for(let i=0;i<32;i++)await stage('交布与取担'+i,1800)
 }else if(log.query.includes('route=notice')){
  for(let i=0;i<9;i++)await stage('传话与道别'+i,2500)
 }else if(log.query.includes('route=ledger')){
  for(let i=0;i<9;i++)await stage('大商家核账'+i,1510)
 }else if(log.query.includes('route=closing')){
  for(let i=0;i<10;i++)await stage('收铺'+i,1900)
 }else if(log.query.includes('route=friend')){
  for(let i=0;i<23;i++)await stage('会面与告别'+i,3100)
 }else if(log.query.includes('route=porter')){
  for(let i=0;i<13;i++)await stage('米铺交货'+i,2500)
 }else if(log.query.includes('route=alarm')){
  for(let i=0;i<14;i++)await stage('米铺救火'+i,3000)
 }else{
  await stage('四条市',1700)
  await p.keyboard.down('w');await stage('向东步行',2850);await p.keyboard.up('w')
  await key('v');await stage('跟随送货人',5200)
  await key('j');await stage('米铺门前',1360)
  await p.keyboard.down('w');await stage('进门',1590);await p.keyboard.up('w')
  await wait(380);await key('x');await stage('问候宗兵卫',2780)
  await key('x');await p.keyboard.down('s');await stage('退出',1820);await p.keyboard.up('s')
  await key('r');await stage('重返街上',3600)
 }
 const data=Buffer.from(await p.evaluate(()=>endFilm()),'base64')
 fs.writeFileSync(file,data,{flag:'wx'})
 log.bytes=data.length;log.info=await p.evaluate(()=>life.info)
 await p.goto(pathToFileURL(file).href)
 await p.evaluate(async()=>{const v=document.querySelector('video');v.muted=true;v.controls=false;v.playbackRate=2;await v.play()})
 log.play=[]
 for(const {label,time} of log.scenes){
  await p.waitForFunction(t=>document.querySelector('video').currentTime>t,time+.83,{timeout:12500})
  const f=await p.evaluate(()=>{const v=document.querySelector('video');return {t:v.currentTime,w:v.videoWidth,h:v.videoHeight,frames:v.getVideoPlaybackQuality().totalVideoFrames}})
  log.play.push({label,...f})
  await p.screenshot({path:path.join(out,'check'+log.play.length+'.jpg'),quality:94})
 }
 await p.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:11000})
 log.duration=await p.evaluate(()=>document.querySelector('video').duration)
 if(log.query.includes('route=rain')){
  if(!log.scenes.some(r=>r.parasol==='open'&&r.timeInTown>36)||log.scenes.at(-1).parasol!=='folded')throw Error('Incomplete umbrella cycle')
 }
 if(log.query.includes('route=relay')&&
    !['替班','交还'].every(p=>log.scenes.some(r=>r.relay===p)))throw Error('Incomplete shift')
 if(log.query.includes('route=fabric')&&!log.scenes.some(r=>r.exchanges>0))throw Error('Delivery not recorded')
 if(night&&(log.night.manual||log.night.fire||!log.night.pours.some(x=>x.impact)))throw Error('Incomplete night response')
 if(pilgrimage&&log.arrival.tour)throw Error('Camera did not reach Gion')
 if(brigade&&!log.pours.some(q=>q.uid===log.guide[0]&&q.impact))throw Error('Rescuer did not reach fire')
}
