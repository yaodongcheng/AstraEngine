// Aggregate the measured camera path, keeping GPU query time separate from CPU submission.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [root,folder='cross',label='route']=process.argv.slice(2)
const base=path.resolve(root),expected=require(path.join(base,'sources.json')).reports[0].sha
const read=f=>JSON.parse(fs.readFileSync(path.join(base,folder,f),'utf8'))
const save=(ext,content)=>fs.writeFileSync(path.join(base,label+'.'+ext),content,{flag:'wx'})
const pct=(a,p=.95)=>a.sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]
const max=a=>a.reduce((s,x)=>Math.max(s,x),-Infinity)
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
const mib=b=>b/1048576
const result=[1920,1280].map(w=>{
 const meta=read(w+'-meta.json'),data=read(w+'-all-cross.json')
 assert.equal(meta.sha,expected);assert.equal(meta.msaa,4)
 assert.deepEqual(read(w+'-errors.json'),[])
 const {frames:f,summary:s,measures,dist}=data
 const worst=[],blocks=[]
 let t=0,empty=null
 for(const row of f){
  t+=row.dt
  if(row.visible===0){
   if(!empty){
    empty={t:t*.001,from:row.dist,meters:0,seconds:0}
    worst.push(empty)
   }
   empty.seconds+=row.dt*.001;empty.meters=row.dist-empty.from
  }else empty=null
  const idx=Math.floor(row.dist/10)
  ;(blocks[idx]??=[]).push(row)
 }
 const samples=blocks.map((rows,i)=>{
  const series=k=>rows.map(x=>x[k])
  return {m:10*i,eye:[rows[0].x,rows[0].y,rows[0].z],frame:rows[0].frame,count:rows.length,
   visible:avg(series('visible')),peak:max(series('visible')),local:avg(series('local')),activity:avg(series('walking')),
   calls:max(series('draws')),tri:max(series('tri'))/1e6,cpu:pct(series('cpu')),ai:pct(series('ai')),pose:pct(series('pose')),
   dt:max(series('dt')),over:series('dt').filter(n=>n>17).length,cache:mib(max(series('resident'))),
   heap:mib(max(series('heap'))),missing:max(series('missing')),empty:rows.filter(r=>!r.visible).length}
 })
 const pages=measures.map(q=>[q.dist,q.tiles.active,q.tiles.made,q.tiles.deleted,mib(q.tiles.bytes)])
 return {w,h:meta.height,device:meta.device,version:meta.browser,msaa:meta.msaa,sha:meta.sha,dir:folder,route:data.route,origin:data.eye,final:data.eyeEnd,
   count:f.length,t:t*.001,dist,finish:data.stoppedAt,fps:s.fps,low:s.low,ms:s.ms,gpu:s.gpu,failures:data.failures,paths:data.failedRoutes,
   empty:f.filter(a=>a.visible===0).length,quiet:worst.sort((a,b)=>b.meters-a.meters).slice(0,5),samples,pages}
})
save('json',JSON.stringify(result))
const html=fs.readFileSync(path.join(__dirname,'route-report.html'),'utf8')
save('html',html.replace('/* REPORT */',()=>JSON.stringify(result).replaceAll('<','\\u003c')).replaceAll('@label',label))
console.log(result.map(x=>[x.w,x.finish,x.dist,x.empty,x.quiet[0],x.pages.at(-1)]))
