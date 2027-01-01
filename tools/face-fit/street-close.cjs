// Original live camera, lighting, wardrobe and actor picker. Save raw lossless frames.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const version=process.argv[2],trial=process.argv[3]||'close'
assert.match(version,/^r\d+[a-z]?$/)
assert.match(trial,/^[a-z0-9-]+$/)
const folder=path.join(root,version,trial)
fs.mkdirSync(folder)
const cameras={left:'左侧',right:'右侧',rear:'耳后',back:'背面',outfit:'正面',blink:'正面',smile:'正面',front:'正面'}
const poses=[]
for(let i=0;i<54;i++)for(const [view,button] of Object.entries(cameras)){
 if(i>=6&&!['front','outfit'].includes(view))continue
 poses.push({i,view,button,mood:view==='blink'?2:view==='smile'?4:1})
}
async function shoot(browser,rev){
 const dir=path.join(folder,rev)
 fs.mkdirSync(dir)
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[],rows=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.exposeFunction('recordShot',(data,base64)=>{
  assert.deepEqual(data.pose,poses[rows.length])
  const {i,view}=data.pose
  fs.writeFileSync(path.join(dir,i+'-'+view+'.png'),Buffer.from(base64,'base64'),{flag:'wx'})
  rows.push(data)
 })
 await page.addInitScript(poses=>{
  const raf=window.requestAnimationFrame.bind(window)
  let last=-1,step=0,task=Promise.resolve()
  window.requestAnimationFrame=fn=>raf(t=>{
   if(last!==t){last=t;step++}
   const f=window.templeStats?.frames||0
   fn(1000+(window.life?f:step)*1000/60)
   if(window.captured||!window.life||!templeStats.people||f===templeStats.frames)return
   const elapsed=templeStats.frames-48
   if(elapsed<0)return
   const k=Math.floor(elapsed/8),pose=poses[k]
   if(!pose)return
   if(elapsed%8===0){
    life.inspect(pose.i,pose.view==='outfit'?'wardrobe':'portrait')
    const mood=document.querySelector('select[aria-label="表情"]')
    mood.selectedIndex=pose.mood;mood.onchange()
    const button=[...document.querySelectorAll('#shijoTools button')].find(x=>x.textContent===pose.button)
    if(!button||button.hidden)throw Error('Missing orbit '+pose.button)
    button.click()
   }
   if(elapsed%8!==7)return
   const a=life.actors[(life.info.travellers+pose.i)%life.actors.length]
   const s=templeStats.people,canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2')
   const data={pose,identity:a.identity,gear:a.gear.slice(),clock:life.clock,camera:life.camera,
    counts:[s.submitted,s.visible,s.draws,s.instances,s.triangles],error:gl.getError(),
    gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
   const bytes=canvas.toDataURL('image/png').split(',')[1]
   task=task.then(()=>window.recordShot(data,bytes))
   if(k===poses.length-1)task.then(()=>{window.captured=true})
  })
 },poses)
 const url=pathToFileURL(path.join(root,rev,'京之町.html'))
 url.search='?people=54&clean=1'
 await page.goto(url.href,{timeout:125000})
 await page.waitForFunction(()=>window.captured,null,{timeout:200000})
 await page.close()
 fs.writeFileSync(path.join(dir,'shots.json'),JSON.stringify(rows),{flag:'wx'})
 assert.deepEqual(errors,[])
 assert.equal(rows.length,poses.length)
 assert.equal(new Set(rows.map(x=>x.identity)).size,54)
 assert(rows.every(r=>r.error===0&&r.counts[0]===1&&r.counts[1]===1))
 console.log(rev,rows.length,'close frames')
 return rows
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const meta=JSON.parse(fs.readFileSync(path.join(root,version,'lod.json')))
  const before=await shoot(b,meta.rigHash?'r157':'r120'),after=await shoot(b,version)
  for(let i=0;i<before.length;i++)assert.deepEqual(before[i],after[i])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
