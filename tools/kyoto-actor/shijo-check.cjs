// Headless Chrome on the target machine, no synthetic frame clock.
// Save each run in a separate directory to keep earlier measurements intact.
const {chromium}=require(process.env.PW||'playwright'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const [revision,output]=process.argv.slice(2)
if(!/^r\d+[a-z]?$/.test(revision)||!output)throw Error('revision and new review directory required')
const dir=path.resolve(output)+path.sep
fs.mkdirSync(dir)
const src=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local',revision,'京之町.html')
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(pathToFileURL(src).href)
 await p.waitForFunction(()=>window.templeStats?.frames>8)
const bench=await p.evaluate(async()=>{
 const raf=()=>new Promise(r=>requestAnimationFrame(r))
 const gl=document.querySelector('#view').getContext('webgl2')
 const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 const result=[]
 for(const n of [18,36,54]){
  const menu=document.querySelector('#streetDock select')
  menu.value=n+' 人';menu.onchange()
  for(let i=0;i<50;i++)await raf()
  const intervals=[],seen=[]
  let prev=await raf(),frames=templeStats.frames
  for(let i=0;i<120;i++){
   const t=await raf()
   intervals.push(t-prev);prev=t;seen.push(templeStats.people.visible)
  }
  const s=templeStats.people
  result.push({n,frames:templeStats.frames-frames,count:life.actors.length,view:life.camera,
   fps:120000/intervals.reduce((a,b)=>a+b),p95:intervals.slice().sort((a,b)=>a-b)[113],
   visible:[Math.min(...seen),Math.max(...seen)],bytes:[s.geometryBytes,s.textureBytes,s.shadowBytes,s.paletteBytes],gl:gl.getError(),intervals})
 }
 return {gpu,viewport:[innerWidth,innerHeight],result}
})
console.log(bench.gpu,JSON.stringify(bench.result.map(({intervals,...o})=>o)))
fs.writeFileSync(dir+'性能实测.json',JSON.stringify(bench,null,2))
 for(const r of bench.result)if(r.frames!==120||r.gl||r.n!==r.count)throw Error('Invalid sample')
 await p.setViewportSize({width:640,height:360})
const result=await p.evaluate(async()=>{
 const wait=async n=>{while(n--)await new Promise(requestAnimationFrame)}
 const select=document.querySelector('#streetDock select')
 const gl=document.querySelector('#view').getContext('webgl2')
 const btn=s=>[...document.querySelectorAll('#shijoTools button')].find(x=>x.textContent.startsWith(s)).click()
 let checks=0
 const validate=()=>{if(gl.getError()||!templeStats.people.visible)throw Error('empty view');checks++}
 for(const n of [18,36,54]){
  select.value=n+' 人';select.onchange()
  for(const v of ['street','shop','high','follow',...([...document.querySelectorAll('#streetDock button')].some(x=>x.textContent==='逛市')?['market']:[])]){
   life.view(v);await wait(5);validate()
   if(new Set(life.actors.map(a=>a.kind)).size!==6)throw Error('missing role')
  }
 }
 life.view('street')
 const pause=[...document.querySelectorAll('#streetDock button')].find(x=>x.textContent==='暂停')
 pause.click();const t=life.clock;await wait(8);if(t!==life.clock)throw Error('pause');pause.click()
 document.querySelector('#streetDock').hidden=true
 const canvas=document.querySelector('#view'),sheet=document.createElement('canvas')
 sheet.width=1440;sheet.height=6*162
 const ctx=sheet.getContext('2d')
 let changes=0
 for(let k=0;k<6;k++){
  life.inspect(k,'portrait')
  for(const [i,n] of ['左侧','右侧','耳后','正面','背面'].entries()){
   btn(n);await wait(4);validate();ctx.drawImage(canvas,i*288,k*162,288,162)
  }
  life.inspect(k,'wardrobe')
  const a=life.actors[life.info.travellers+k]
  btn('织丰原套')
  const slots=document.querySelector('[aria-label="表情"]')?['织丰上装','织丰下装','织丰腰饰']:['花纹','短袴','腰包']
  for(const [slot,n] of slots.entries()){
   const old=a.suit.slice();btn(n);await wait(3);validate()
   if(a.suit.some((x,i)=>x!==(old[i]^(i===slot?1:0))))throw Error('slot')
   changes++
  }
  btn('织丰原套')
  if(a.suit.some(Boolean))throw Error('restore')
 }
 const menu=document.querySelector('[aria-label="试穿动作"]')||document.querySelector('#shijoTools select')
 life.inspect(0,'wardrobe')
 const selectModel=life.tryOn;let sample;life.tryOn=a=>sample=selectModel(a)
 for(let i=1;i<menu.options.length;i++){
  menu.selectedIndex=i;menu.onchange();await wait(14);validate()
  if(sample.libraryClip!==menu.value)throw Error('clip '+sample.libraryClip+' vs '+menu.value)
 }
 return {checks,changes,sheet:sheet.toDataURL('image/jpeg',.91)}
})
console.log(result.checks,result.changes)
fs.writeFileSync(dir+'六人镜位.jpg',Buffer.from(result.sheet.split(',')[1],'base64'))
if(await p.locator('[aria-label="表情"]').count()){
 await p.setViewportSize({width:864,height:576})
 fs.mkdirSync(dir+'views')
 for(let k=0;k<6;k++)for(let j=0;j<9;j++){
  await p.evaluate(async ([k,j])=>{
   life.inspect(k,'portrait')
   document.querySelector('[aria-label="表情"]').selectedIndex=j<5?j+1:1
   document.querySelectorAll('#shijoTools button')[j<5?0:j-4].click()
   for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
  },[k,j])
  await p.screenshot({path:dir+'views/'+k+'-'+j+'.jpg',quality:90})
 }
}

 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
