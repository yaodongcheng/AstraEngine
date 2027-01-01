const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.env.PW||'playwright-core')
const {root}=require('./inputs.cjs')
const [version,run,limit]=process.argv.slice(2)
assert.match(version,/^r\d+[a-z]?$/)
assert.match(run,/^[a-z0-9-]+$/)
const dir=path.join(root,version),out=path.join(dir,run)
fs.mkdirSync(out)
async function capture(){
 const b=await chromium.launch({channel:'chrome'})
 const log={errors:[],frames:[]}
 try{
  const p=await b.newPage({viewport:{width:960,height:860}})
  p.on('pageerror',e=>{console.log(e.stack?.slice(0,440));log.errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  p.setDefaultTimeout(180000)
  await p.goto(pathToFileURL(path.join(dir,'检查台.html')).href)
  await p.waitForFunction(()=>window.benchReady||document.querySelector('#bench p').textContent!=='加载中')
  if(!await p.evaluate(()=>window.benchReady)){
   await p.waitForFunction(()=>window.benchReady,null,{timeout:4000})
  }
  log.gpu=await p.evaluate(()=>{
   document.querySelector('#bench').hidden=true
   const gl=document.querySelector('#view').getContext('webgl2')
   return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  console.log(log.gpu)
  const rows=JSON.parse(fs.readFileSync(path.join(dir,'bench.json')))
  const seen=new Set()
  const queue=limit&&limit!=='all'?limit.split(',').map(i=>rows[+i]):[...rows.filter(r=>r.atlasScale),...rows]
  for(const r of queue){
   if(!r.key||seen.has(r.variant))continue
   seen.add(r.variant)
   const angles=['正面','斜侧']
   if(limit&&r.group==='历史人物')angles.push('左侧','右侧','耳后')
   for(const angle of angles){
    await p.evaluate(a=>headView(a),angle)
    for(const mode of r.metrics?['src','fit']:['src']){
     const {count,image}=await p.evaluate(async({r,mode})=>{
      const count=await inspectHead(r,mode)
      const view=document.querySelector('#view')
      const crop=document.createElement('canvas')
      crop.width=380;crop.height=390
      const ctx=crop.getContext('2d')
      const k=view.width/960,l=view.height/860
      ctx.drawImage(view,290*k,202*l,380*k,390*l,0,0,380,390)
      if(!ctx.getImageData(190,195,1,1).data[3])throw Error('Empty capture')
      return {count,image:crop.toDataURL('image/jpeg',.95).split(',')[1]}
     },{r,mode})
     const name=r.num+'-'+angle+'-'+mode+'.jpg'
     const bytes=Buffer.from(image,'base64')
     assert(bytes.length>6000,'No visible scene')
     fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'})
     log.frames.push({name,variant:r.variant,count,angle,mode})
    }
   }
   if(seen.size%20===0||limit)console.log(seen.size,r.id,log.frames.length)
   fs.writeFileSync(path.join(out,'captures.json'),JSON.stringify(log))
  }
  assert.deepEqual(log.errors,[])
 } finally {await b.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
