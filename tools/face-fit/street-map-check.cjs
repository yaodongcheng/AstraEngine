// Exercise real wardrobe controls in the 18-person street, where many
// alternate sets are cold. Hold the simulation clock while switching outfits.
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version,'cold')
fs.mkdirSync(out)
async function replay(b,revision){
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let step=0,hold=false
  const choices=[[0,['npc311_00','woven','woven','npc311_00']],
   [1,['npc154_00','npc132_00','npc156_00','npc156_00']],
   [4,['npc196_00','base5','base5','npc150_00']]]
  const images=[],swaps=[]
  window.requestAnimationFrame=fn=>raf(function run(){
   if(hold)return raf(run)
   const frame=window.templeStats?.frames||0
   fn(1000+(window.life?frame:++step)*1000/60)
   if(!window.life||frame===templeStats.frames||window.done||frame<48)return
   const pos=frame-48,index=Math.floor(pos/24),local=pos%24
   const [i,set]=choices[index],a=life.actors[life.info.travellers+i]
   if(!local)life.inspect(i,'wardrobe')
   if(local%8!==7)return
   const s=templeStats.people,canvas=document.querySelector('#view')
   if(canvas.getContext('webgl2').getError())throw Error('WebGL error')
   const target=local===15?set:a.initialGear
   if(!a.gear.every((code,k)=>target[k]===code))throw Error('Wrong wardrobe state')
   images.push({image:canvas.toDataURL().split(',')[1],actor:a.identity,gear:a.gear.slice(),
    clock:life.clock,triangles:s.triangles,bytes:s.textureBytes,loads:s.mapLoads})
   if(local===23){
    if(index===choices.length-1)window.done={images,swaps}
    return
   }
   const start=performance.now()
   hold=true
   Promise.all(['头具','上身','下身','鞋子'].map((name,k)=>{
    const field=document.querySelector('select[aria-label="'+name+'"]')
    field.value=(local===7?set:a.initialGear)[k]
    if(!field.value)throw Error('Unavailable slot '+name)
    return field.onchange()
   })).then(()=>{swaps.push(performance.now()-start);hold=false})
    .catch(err=>{window.done={failure:err.message}})
  })
 })
 const url=pathToFileURL(path.join(root,revision,'京之町.html'))
 url.search='?clean=1&people=18'
 await p.goto(url.href,{timeout:155000})
 await p.waitForFunction(()=>window.done,null,{timeout:155000})
 const result=await p.evaluate(()=>window.done)
 await p.close()
 assert.deepEqual(errors,[])
 assert(!result.failure,result.failure)
 for(const [i,r] of result.images.entries()){
  fs.writeFileSync(path.join(out,revision+'-'+i+'.png'),Buffer.from(r.image,'base64'),{flag:'wx'})
  delete r.image
  if(i%3===2)assert.equal(r.bytes,result.images[i-2].bytes)
 }
 fs.writeFileSync(path.join(out,revision+'.json'),JSON.stringify(result,null,2),{flag:'wx'})
 console.log(revision,result.images.map(x=>[x.bytes,x.loads]),result.swaps)
 return result.images.map(({bytes,loads,...rest})=>rest)
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{assert.deepEqual(await replay(b,'r154'),await replay(b,version))}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
