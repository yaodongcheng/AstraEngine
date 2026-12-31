// Manual-equivalent switches, short motion and timing probes. No frame substitution.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [revision,run]=process.argv.slice(2)
assert.match(revision,/^r\d+[a-z]?$/)
assert.match(run,/^[a-z0-9-]+$/)
const dir=path.join(root,revision,run)
fs.mkdirSync(dir)
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.setDefaultTimeout(120000)
 p.setDefaultNavigationTimeout(300000)
 await p.goto(pathToFileURL(path.join(root,revision,'京之町.html')).href)
 await p.waitForFunction(()=>window.templeStats?.frames>6)
 const photo=async name=>{
  await p.evaluate(async()=>{for(let j=0;j<6;j++)await new Promise(requestAnimationFrame)})
  await p.screenshot({path:path.join(dir,name+'.jpg'),quality:94})
 }
 for(const i of [0,1,2,3,4,5]){
  await p.locator('[aria-label="拟合样本"]').selectOption({index:i})
  await p.locator('#fitting nav button').nth(3).click()
  await p.locator('#fitting input[type=number]').fill(String(417+i))
  await p.locator('#fitting section button').first().click()
  assert(await p.evaluate(()=>fitStudy.values.some(x=>x!==0)&&fitStudy.mode==='edit'&&fitStudy.actor().faceId===fitStudy.index))
  await photo('seed'+i)
 }
 await p.locator('[aria-label="拟合样本"]').selectOption({index:6})
 assert(await p.locator('#fitting section').isHidden())
 await p.evaluate(()=>{document.querySelector('#fitting').style.display='none';document.querySelector('#streetDock').style.opacity=0})
 for(const i of [6,0,1,2,3,4,5]){
  await p.evaluate(k=>fitStudy.choose(k),i)
  for(const j of [2,3,4]){
   await p.evaluate(index=>{
    const m=document.querySelector('[aria-label="表情"]')
    m.selectedIndex=index;m.onchange()
   },j)
   await photo(i+'-mood'+j)
  }
 }
 const page=fs.readFileSync(path.join(root,revision,'京之町.html'),'utf8')
 const manifest=JSON.parse(page.split('const people=await actorRenderer(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0]).library.manifest
 const result=await p.evaluate(async library=>{
  const raf=()=>new Promise(requestAnimationFrame)
  const wait=async n=>{for(let j=0;j<n;j++)await raf()}
  const f=fitStudy,sim=f.sim,g=document.querySelector('#view').getContext('webgl2')
  const validate=()=>{if(g.getError()||!templeStats.people.visible)throw Error('Empty or GL error')}
  const select=title=>document.querySelector('[aria-label="'+title+'"]')
  const changes=[]
  for(const i of [0,1,2,3,4,5]){
   f.choose(i);sim.view('wardrobe');await wait(4)
   const a=f.actor()
   for(const [slot,key] of ['头具','上身','下身','鞋子'].entries()){
    const field=select(key),old=a.gear.slice()
    const next=[...field.options].find(o=>o.value!==old[slot])
    if(!next)continue
    field.value=next.value;field.onchange();await wait(3);validate()
    if(a.gear.some((v,k)=>v!==(slot===k?next.value:old[k])))throw Error('Gear isolation')
    changes.push([i,key,next.value])
    field.value=old[slot];field.onchange();await wait(2);validate()
    if(a.gear.join('|')!==old.join('|'))throw Error('Gear restore')
   }
  }
  f.choose(0);sim.view('wardrobe');await wait(4)
  const motion=select('试穿动作'),clips=[],previous=sim.tryOn
  // Only eight are exposed by the unmodified wardrobe. Exercise the
  // remaining embedded tracks on this transient test instance.
  const exposed=motion.length-1
  for(const {name} of library)if(![...motion.options].some(o=>o.value===name))motion.add(new Option(name))
  let current
  sim.tryOn=a=>{const r=previous(a);if(a===f.actor())current=r;return r}
  for(let j=1;j<motion.options.length;j++){
   motion.selectedIndex=j;motion.onchange();await wait(3);validate()
   const first=current?.libraryFrame
   await wait(5);validate()
   clips.push([motion.value,current?.libraryClip,first,current?.libraryFrame])
  }
  sim.tryOn=previous
  sim.view('street')
  const measurements=[]
  for(const n of [18,36,54]){
   const menu=document.querySelector('#streetDock select')
   menu.value=n+' 人';menu.onchange();sim.view('street');await wait(50)
   const dt=[],visible=[]
   let last=await raf(),start=templeStats.frames
   for(let j=0;j<120;j++){
    const now=await raf()
    dt.push(now-last);last=now;visible.push(templeStats.people.visible)
   }
   validate()
   const stats=templeStats.people
   measurements.push({n,actual:sim.actors.length,frames:templeStats.frames-start,
    fps:120000/dt.reduce((s,t)=>s+t,0),p95:dt.slice().sort((a,b)=>a-b)[113],
    visible:[Math.min(...visible),Math.max(...visible)],geometry:stats.geometryBytes,textures:stats.textureBytes})
  }
  return {exposed,clips,changes,measurements}
 },manifest.clips)
 fs.writeFileSync(path.join(dir,'play.json'),JSON.stringify({...result,errors},null,2))
 console.log(result.changes.length,result.clips.length,result.clips.filter(([a,b])=>a!==b).slice(0,4),result.measurements)
 assert.deepEqual(errors,[])
 assert.equal(result.clips.length,49)
 assert(result.clips.every(([a,b,start,end])=>a===b&&Number.isFinite(start)&&end>start))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
