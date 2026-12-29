// Independent check on the two unmodified offline packages. Count submitted
// triangles with the same camera and clock, including the river and high views.
const {resolve,join}=require('node:path')
const fs=require('node:fs'),assert=require('node:assert/strict')
const [pw,root]=process.argv.slice(2),dest=join(root,'reflection.json')
const {chromium}=require(resolve(pw))
assert(!fs.existsSync(dest))
async function probe(id){
 const dir=join(root,id+'-zip-all')
 const input=JSON.parse(fs.readFileSync(join(dir,'log.json')))
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(input.file)).digest('hex'),input.sha)
 const b=await chromium.launch({channel:'chrome'})
 try{
   const errors=[]
   const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(require('../../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/fixed-clock.cjs'))
   await p.goto(require('node:url').pathToFileURL(input.file).href+'?clean&light=0')
   await p.waitForFunction(()=>window.waitingFrame?.()&&window.review,null,{polling:80,timeout:80000})
   await p.evaluate(()=>nextFrames(20))
   const rows=[]
   for(const n of [1,19,11,30,36,41]){
     const d=await p.evaluate(async n=>{
       review.go(n-1);await nextFrames(16)
       const {device,eye,frames,reflectionTriangles,groundDrawn,tri,nearFallback,missing,soilTiles}=templeStats
       return {n,device,eye,frames,reflectionTriangles,groundDrawn,tri,nearFallback,missing,relief:soilTiles.triangles}
     },n)
     rows.push(d)
   }
   return {id,sha:input.sha,rows,errors}
 }finally{await b.close()}
}
async function main(){
 const a=await probe('r16a'),b=await probe('r17d')
 fs.writeFileSync(dest,JSON.stringify([a,b],null,2),{flag:'wx'})
 assert.deepEqual([...a.errors,...b.errors],[])
 for(let i=0;i<a.rows.length;i++){
   const x=a.rows[i],y=b.rows[i]
   console.log(x.n,x.reflectionTriangles,y.reflectionTriangles,x.relief,y.relief)
   for(const k of ['n','device','eye','frames','groundDrawn','tri'])assert.deepEqual(x[k],y[k])
   assert.equal(x.missing+y.missing+x.nearFallback+y.nearFallback,0)
   if(x.n===1)assert.ok(y.reflectionTriangles<x.reflectionTriangles)
   if([11,30,36,41].includes(x.n))assert.equal(y.reflectionTriangles,x.reflectionTriangles)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
