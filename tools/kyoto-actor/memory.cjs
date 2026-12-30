// Isolated Chrome sessions, Windows WDDM process counters. No other processes
// are included. Browser private bytes exclude shared pages, GPU counters do not.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const [pw,dir,width,label='memory']=process.argv.slice(2)
const w=Number(width)
const samples=[]
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function measure(cdp,stage,page){
 const perf=page?await page.evaluate(()=>({
  eye:review.coords(),msaa:templeStats.msaa,frames:templeStats.frames,heap:performance.memory.usedJSHeapSize,
  device:templeStats.device,people:templeStats.people,ground:templeStats.groundBuffers
 })):null
 const {processInfo}=await cdp.send('SystemInfo.getProcessInfo')
 const ids=processInfo.map(p=>Number(p.id))
 assert(ids.length>0&&ids.every(n=>Number.isSafeInteger(n)&&n>0))
 const command=[
  '$ids=@('+ids.join(',')+')',
  '$mem=Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -ErrorAction Stop | Where-Object { $_.Name -match "^pid_([0-9]+)_" -and $ids -contains [int]$matches[1] }',
  '$chrome=Get-Process -Id $ids -ErrorAction SilentlyContinue',
  '[pscustomobject]@{count=@($chrome).Count;gpuCount=@($mem).Count;dedicated=($mem|Measure-Object DedicatedUsage -Sum).Sum;shared=($mem|Measure-Object SharedUsage -Sum).Sum;privateBytes=($chrome|Measure-Object PrivateMemorySize64 -Sum).Sum;working=($chrome|Measure-Object WorkingSet64 -Sum).Sum}|ConvertTo-Json -Compress'
 ].join(';')
 const raw=execFileSync('pwsh.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',timeout:12000,stdio:['ignore','pipe','pipe']})
 const stats=JSON.parse(raw)
 if(page){assert(stats.dedicated>0);assert.equal(perf.msaa,4)}
 console.log(stage, ...['dedicated','shared','privateBytes'].map(k=>Math.round(stats[k]/1048576)),Math.round((perf?.heap||0)/1048576))
 return {stage,stats,perf}
}
async function trial(name,input){
 const b=await require(pw).chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 try{
  const sample={name,version:b.version(),sha:require('node:crypto').createHash('sha256').update(fs.readFileSync(input)).digest('hex'),rows:[]}
  samples.push(sample)
  const cdp=await b.newBrowserCDPSession()
  const options={offline:true,viewport:{width:w,height:w*9/16}}
  const blank=await b.newPage(options)
  await wait(1400)
  sample.rows.push(await measure(cdp,name+'-blank'))
  const p=await b.newPage(options)
  const start=Date.now()
  await p.goto(pathToFileURL(input).href+'?view=0&light=0&clean',{timeout:90000})
  await p.waitForFunction(()=>window.templeStats?.frames>50,null,{timeout:90000})
  sample.warmMs=Date.now()-start
  await wait(1400)
  sample.rows.push(await measure(cdp,name+'-street',p))
  if(name!=='base'){
   await p.keyboard.press('p')
   await wait(1900)
   sample.rows.push(await measure(cdp,name+'-near',p))
   assert(sample.rows.at(-1).perf.people.faceActive)
   const pageSession=await p.context().newCDPSession(p)
   // Diagnostic GC only in this memory run, never in any throughput profile.
   await pageSession.send('HeapProfiler.collectGarbage')
   await wait(750)
   sample.rows.push(await measure(cdp,name+'-afterGC',p))
   await pageSession.detach()
  }
  await p.close()
  await blank.bringToFront()
  await wait(3000)
  sample.rows.push(await measure(cdp,name+'-closed'))
 }finally{await b.close()}
}
async function main(){
 const out=path.join(dir,label+'-'+w+'.json')
 assert(!fs.existsSync(out))
 try{
  await trial('base',path.resolve(dir,'../../../kyoto-soil-r19e/京之町高清.html'))
  await trial('candidate',path.join(dir,'四条町人.html'))
  assert.deepEqual(samples[0].rows[1].perf.eye,samples[1].rows[1].perf.eye)
 }finally{fs.writeFileSync(out,JSON.stringify({w,samples},null,2),{flag:'wx'})}
}
main()
