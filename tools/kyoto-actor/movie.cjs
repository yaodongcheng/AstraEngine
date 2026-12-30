// Capture live WebGL output with the same keyboard controls used by the player.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const [pw,dir,label='motion']=process.argv.slice(2)
const file=path.join(dir,label+'.webm')
async function main(){
 const b=await require(pw).chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
  p.on('pageerror',e=>console.error(e.message.slice(0,220)))
  await p.goto(pathToFileURL(path.join(dir,'四条町人.html')).href+'?light=0',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>=50,null,{timeout:90000})
  const wait=ms=>p.waitForTimeout(ms),press=key=>p.keyboard.press(key)
  await p.evaluate(()=>{
   const chunks=[],stream=document.querySelector('#view').captureStream(30)
   const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:8800000})
   rec.ondataavailable=e=>chunks.push(e.data)
   window.endFilm=()=>new Promise(resolve=>{
    rec.onstop=()=>{
     const r=new FileReader()
     r.onload=()=>resolve(r.result.split(',')[1])
     r.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
    }
    rec.stop()
   })
   rec.start()
  })
  await wait(1200)
  await press('p')
  await wait(2250)
  await press('b');await wait(1780)
  for(let i=0;i<5;i++){await press('n');await wait(1370)}
  await p.evaluate(async()=>{
   const at=performance.now()
   await new Promise(done=>requestAnimationFrame(function move(t){
    const u=Math.min(1,(t-at)/3900)
    life.focus(1.08,Math.sin(u*Math.PI*2)*.36,38)
    if(u===1)done()
    else requestAnimationFrame(move)
   }))
  })
  await press('j');await wait(380);await press('x');await wait(2520)
  await press('c');await wait(1700);await press('z');await wait(1500)
  await press('j');await wait(650)
  await p.waitForFunction(()=>!life.path.length,null,{timeout:12000}).catch(()=>{})
  await press('j');await wait(1400)
  await press('p');await wait(1800)
  const raw=Buffer.from(await p.evaluate(()=>endFilm()),'base64')
  fs.writeFileSync(file,raw,{flag:'wx'})
  console.log(raw.length,await p.evaluate(()=>life.info))
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(async()=>{const v=document.querySelector('video');v.muted=true;await v.play()})
  await p.waitForFunction(()=>document.querySelector('video').currentTime>2.6)
  await p.screenshot({path:path.join(dir,label+'-playback.jpg'),quality:96})
  console.log(await p.evaluate(()=>{const v=document.querySelector('video');return [v.videoWidth,v.videoHeight,v.currentTime]}))
 }finally{await b.close()}
}
main()
