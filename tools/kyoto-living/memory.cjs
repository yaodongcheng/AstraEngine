const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{gzipSync}=require('node:zlib')
const [pw,dir,res='1920',label='memory',kind='standard',release='short',options='']=process.argv.slice(2)
const query='?clean&light=0'+(options?'&'+options:'')
const w=+res,root=path.resolve(dir),output=path.join(root,label+'-'+w+'.json')
const source=fs.readFileSync(path.join(__dirname,'../kyoto-actor/memory.cjs'),'utf8').replaceAll('\r','')
// Reuse the R20 WDDM census, scoped to the browser's own process group.
const probe=source.slice(source.indexOf('async function measure('),source.indexOf('async function trial('))
assert(probe.includes('SystemInfo.getProcessInfo')&&probe.includes('GPUProcessMemory'))
const measure=Function('assert','execFileSync',probe+'\nreturn measure')(assert,require('node:child_process').execFileSync)
const record={w,kind,label,query,release,rows:[],errors:[]},store=async(cdp,name,page)=>{
 const row=await measure(cdp,name,page)
 row.measured=Date.now()
 if(page)row.extra=await page.evaluate(()=>{
  const s=templeStats
  const bytes=x=>new TextEncoder().encode(JSON.stringify(x)).byteLength
  const a=life.actors
  const schema=a.map(({uid,name,sex,age,rank,face,role,biz,start,end,schedule,temper,home,relation,outfit,width,height,color})=>
   ({uid,name,sex,age,rank,face,role,shop:biz.id,start,end,schedule,temper,home,relation,outfit,width,height,color}))
  const p=life.ward.parts
  const seen=new Set()
  for(const item of p)for(const slot of [item,...(item.lods||[])])for(const key of ['v','i'])if(slot?.[key])seen.add(slot[key].buffer)
  const costume=[...seen].reduce((n,b)=>n+b.byteLength,0)
  const arrays=a.filter(v=>v.palette).reduce((n,a)=>n+a.palette.byteLength,0)
  return {logic:a.length,near:life.near.length,count:p.length,costume,arrays,census:JSON.stringify(schema),first:bytes(schema[0]||null),
   snapshot:bytes(life.snapshot()),tiles:s.soilTiles,live:s.resident,missing:s.missing,wake:s.wake,performance:s.performance,failures:s.failures}
 })
 if(row.extra){
  const {census}=row.extra
  row.extra.recordBytes=Buffer.byteLength(census);row.extra.recordGzip=gzipSync(census).length
  delete row.extra.census
 }
 record.rows.push(row)
}
async function main(){
 assert(!fs.existsSync(output))
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 const file=path.join(root,kind==='native'?'原图全模.html':'京之町.html')
 record.sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
 record.browser=b.version()
 try{
  const cdp=await b.newBrowserCDPSession()
  const context=await b.newContext({offline:true,viewport:{width:w,height:w*9/16}})
  const blank=await context.newPage()
  await blank.waitForTimeout(1400)
  await store(cdp,'blank')
  const p=await context.newPage()
  p.on('pageerror',e=>record.errors.push(e.message))
  const start=Date.now()
  await p.goto(pathToFileURL(file).href+query+'&people=0',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>55,null,{timeout:90000})
  record.warmMs=Date.now()-start
  for(const n of (kind==='native'?[0,1,10]:[0,1,10,50,100,200,null])){
   await p.evaluate(n=>{life.reset(n,'life');review.go(0)},n)
   await p.waitForTimeout(2160)
   await store(cdp,'crowd-'+(n??'all'),p)
  }
  if(kind!=='native'){
   await p.evaluate(()=>life.focus(0,1.28,35))
   await p.waitForTimeout(2200);await store(cdp,'close',p)
   for(const idx of [2,24,70,0]){
    await p.evaluate(i=>review.go(i),idx)
    await p.waitForTimeout(2650);await store(cdp,'view-'+idx,p)
   }
  }
  await p.evaluate(()=>{life.reset(0,'life');review.go(0)})
  await p.waitForTimeout(2600);await store(cdp,'return-empty',p)
  const session=await context.newCDPSession(p)
  await session.send('HeapProfiler.collectGarbage')
  await session.detach()
  await p.waitForTimeout(960);await store(cdp,'afterGC',p)
  await p.close();await blank.bringToFront()
  record.closed=Date.now()
  await blank.waitForTimeout(3500);await store(cdp,'closed')
  if(release==='extended'){
   for(const sec of [15,40,75]){
    await blank.waitForTimeout(Math.max(1,sec*1000+record.closed-Date.now()))
    await store(cdp,'closed-'+sec)
   }
   for(let i=0;i<2;i++){
    const r=await context.newPage()
    r.on('pageerror',e=>record.errors.push(e.message))
    await r.goto(pathToFileURL(file).href+query,{timeout:90000})
    await r.waitForFunction(()=>window.templeStats?.frames>250,null,{timeout:90000})
    await store(cdp,'reopen-'+i,r)
    await r.close();await blank.bringToFront()
    await blank.waitForTimeout(5000)
    await store(cdp,'close-again-'+i)
   }
  }
  assert(!record.errors.length)
 }finally{
  fs.writeFileSync(output,JSON.stringify(record,null,2),{flag:'wx'})
  await b.close()
 }
}
main()
