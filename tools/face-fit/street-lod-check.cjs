// Use the live street controls and WebGL counters, including the previously cached gear.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const folder=path.join(root,version)
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.join(folder,'京之町.html')).href,{timeout:120000})
  await p.waitForFunction(()=>window.templeStats?.frames>=12,null,{timeout:125000})
  const log=await p.evaluate(async body=>{
   const gl=document.querySelector('#view').getContext('webgl2')
   const wait=async(k=4)=>{
    const start=templeStats.frames
    while(templeStats.frames<start+k)await new Promise(requestAnimationFrame)
    if(gl.getError())throw Error('WebGL error')
   }
   const pick=key=>document.querySelector('select[aria-label="'+key+'"]')
   const pop=document.querySelector('#streetDock select')
   const poses=[],equipment=[],residency=[]
   const streaming=templeStats.people.mapCount>0
   for(const n of streaming?[18,36,54,18,54]:[18,36,54]){
    pop.value=n+' 人'
    const start=performance.now()
    await pop.onchange()
    const elapsed=performance.now()-start
    await wait(10)
    const s=templeStats.people
    if(life.actors.length!==n||!s.tiers[0]||!s.tiers[1]||s.faceFull<=s.faceDrawn)throw Error('No LOD '+n)
    if(body&&(!(s.bodyFull>s.bodyDrawn)||!s.savedByGroup.every(x=>x>0)))throw Error('Missing gear LOD')
    poses.push([n,s.tiers,s.faceFull,s.faceDrawn,s.bodyFull,s.bodyDrawn,s.savedByGroup])
    if(streaming){
     const previous=residency.find(x=>x.n===n)
     if(previous&&(previous.bytes!==s.textureBytes||previous.maps!==s.mapCount))throw Error('Resident leak')
     if(s.mapLoads-s.mapFrees!==s.mapCount)throw Error('Texture lifetime mismatch')
     residency.push({n,elapsed,bytes:s.textureBytes,maps:s.mapCount,peak:s.mapPeak,loads:s.mapLoads,frees:s.mapFrees})
    }
   }
   const which=pick('人物'),slots=['头具','上身','下身','鞋子'].map(pick)
   life.view('wardrobe')
   const snapshot=async()=>{
    await wait()
    const s=templeStats.people
    if(s.tiers[2]!==1||s.faceFull!==s.faceDrawn||!s.faceFull)throw Error('Inspection detail')
    if(body&&(!s.bodyFull||s.bodyFull!==s.bodyDrawn||s.bodyExtra))throw Error('Outfit detail')
    return s.sceneTriangles
   }
   for(const i of [0,1,2,3,4,5,10,23,42]){
    which.selectedIndex=i
    which.onchange()
    const a=life.actors[(life.info.travellers+i)%life.actors.length]
    const initial=await snapshot()
    for(const [k,field] of slots.entries()){
     const old=a.gear[k],item=[...field.options].find(o=>o.value!==old)
     if(!item)continue
     field.value=item.value
     const before=templeStats.people.textureBytes
     await field.onchange()
     const worn=templeStats.people.textureBytes
     const changed=await snapshot()
     if(a.gear[k]!==item.value)throw Error('Gear did not switch')
     field.value=old
     await field.onchange()
     const restored=await snapshot()
     if(a.gear[k]!==old||initial!==restored)throw Error('Restore mismatch')
     if(templeStats.people.textureBytes!==before)throw Error('Gear texture leak')
     equipment.push({id:a.identity,k,old,code:item.value,initial,changed,restored,before,worn})
    }
   }
   life.view('street')
   await wait(8)
   const s=templeStats.people
   if(!s.tiers[0]||!s.tiers[1])throw Error('Stuck on full detail')
   const final=s.tiers,zoom=[]
   if(body){
    // Freeze motion only. Exercise the actual wheel handler at each lens step.
    const toggle=[...document.querySelectorAll('#streetDock button')].find(x=>x.textContent.startsWith('暂停'))
    toggle.click()
    if(!life.paused)throw Error('Street pause failed')
    const clock=life.clock,canvas=document.querySelector('#view')
    let previous=30
    for(const lens of [15,...Array.from({length:46},(_,i)=>16+i),...Array.from({length:46},(_,i)=>60-i)]){
     canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:(previous-lens)/.018}))
     previous=lens
     await wait(1)
     const t=templeStats.people
     if(life.clock!==clock||!t.bodyDrawn||t.bodyDrawn>t.bodyFull||!t.faceDrawn)throw Error('Zoom regression')
     zoom.push([lens,...t.tiers,t.bodyFull,t.bodyDrawn,t.faceFull,t.faceDrawn])
    }
    const [wide,tele,end]=[zoom[0],zoom[46],zoom.at(-1)]
    if(tele[3]<=wide[3]||tele[5]/tele[4]<=wide[5]/wide[4]||end[1]<=tele[1])throw Error('No zoom response')
    toggle.click()
   }
   return {poses,equipment,final,zoom,residency}
  },!!JSON.parse(fs.readFileSync(path.join(folder,'lod.json'))).body)
  assert.deepEqual(errors,[])
  assert.equal(new Set(log.equipment.filter(r=>r.changed!==r.initial).map(r=>r.k)).size,4)
  fs.writeFileSync(path.join(folder,'wardrobe.json'),JSON.stringify(log,null,2),{flag:'wx'})
  console.log(log.poses,log.equipment.length,'restored',log.final,log.zoom.length,'zoom steps')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
