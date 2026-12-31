// Offline, fixed-step review only. Never use this clock for the benchmark.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require(process.env.PW||'playwright')
const [rev]=process.argv.slice(2)
if(!/^r\d+[a-z]?$/.test(rev))throw Error('revision')
const dir=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local',rev)
const sourced=!!JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).sources
const ffmpeg=process.env.FFMPEG||execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
const fps=24
async function main(){
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(pathToFileURL(path.join(dir,'京之町.html')).href+'?clean')
  await p.waitForFunction(()=>window.templeStats?.frames>15)
  await p.evaluate(fps=>{
   const canvas=document.querySelector('#view')
   const tick=life.tick,menu=document.querySelector('#streetDock select')
   const buttons=Array.from(document.querySelectorAll('#shijoTools button'))
   let advance=0
   life.tick=()=>{tick(advance);advance=0}
   const button=s=>buttons.find(x=>x.textContent.startsWith(s)).click()
   const sourced=!!document.querySelector('[aria-label="表情"]')
   const wear=motion=>{
    const s=document.querySelector('[aria-label="试穿动作"]')||document.querySelector('#shijoTools select')
    s.value=motion;s.onchange()
   }
   window.captureStill=(i,kind)=>new Promise(resolve=>{
    if(!i){
     menu.value='36 人';menu.onchange()
     if(kind===1)life.inspect(0,'pair')
     if(kind===2){life.inspect(1,'wardrobe');button('织丰原套');if(sourced)wear('行走')}
    }
    if(kind===0){
     if(i===72)life.view('shop')
     if(i===132)life.view('follow')
     if(i===192)life.view('high')
    }
    if(kind===1){
     const who={39:1,84:0,115:1,147:0,178:2,218:3,261:4,298:5}
     if(i in who)life.inspect(who[i],'portrait')
     if(i===163)life.inspect(2,'pair')
     if(i===240)life.inspect(4,'pair')
    }
    if(kind===2){
     if(i===34)button(sourced?'织丰上装':'花纹')
     if(i===71)button(sourced?'织丰下装':'短袴')
     if(i===106)button(sourced?'织丰腰饰':'腰包')
     if(i===135)button('背面')
     if(i===166){button('正面');button('织丰原套')}
     if(i===195){
      life.inspect(0,'wardrobe')
      wear('搬箱')
     }
     if(i===228)button(sourced?'原下装':'短袴')
    }
    advance=1/fps
    requestAnimationFrame(()=>resolve(canvas.toDataURL('image/jpeg',.93).split(',')[1]))
   })
  },fps)
  for(const [k,name] of ['四条市街景','街头谈笑','分件试穿'].entries()){
   const dst=path.join(dir,name+'.mp4')
   if(fs.existsSync(dst))throw Error('Review already exists '+dst)
   const ff=spawn(ffmpeg,['-v','error','-n','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',dst],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   const done=once(ff,'close')
   try{
    for(let i=0;i<[252,336,264][k];i++){
     const data=Buffer.from(await p.evaluate(([i,k])=>captureStill(i,k),[i,k]),'base64')
     if(data.length<12000)throw Error('Empty frame '+i)
     if(!ff.stdin.write(data))await once(ff.stdin,'drain')
     if(i===32||k===1&&[60,96,134,196,227,285,316].includes(i)){
      fs.writeFileSync(path.join(dir,name+i+'.jpg'),data)
     }
    }
   }finally{ff.stdin.end()}
   if((await done)[0]!==0)throw Error('Encoding failed')
   console.log(dst,fs.statSync(dst).size)
  }
  fs.copyFileSync(path.join(__dirname,sourced?'shijo-source-review.html':'shijo-review.html'),path.join(dir,'町人小记.html'),fs.constants.COPYFILE_EXCL)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
