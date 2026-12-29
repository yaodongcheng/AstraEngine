"""Instrument a fresh local copy only. Never use timing probes as a visual candidate."""
from pathlib import Path
import subprocess, sys
playwright, rev, output = sys.argv[1:]
root = Path(output).resolve()
area = Path(__file__).resolve().parents[2]/'ResourceLibrary/architecture/jp-sengoku/studies'
if rev not in ('r16a','r17a','r17c','r17d','r18a','r18b','r18c','r18d','r18e','r18f','r19e'):
    raise ValueError('unknown candidate')
file = area/('kyoto-soil-'+rev)/'京之町高清.html'
h=file.read_text('utf8')
h=h.replace('if(pending.length<6){current=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,current)}','')
i=h.rindex(' function shadow(map,')
h=h[:i]+"""const ex17=gl.getExtension('EXT_disjoint_timer_query_webgl2'),q17=[],trace17=window.profile17=[]
let time17=null
function start17(){
 if(!ex17)return
 if(gl.getParameter(ex17.GPU_DISJOINT_EXT)){while(q17.length)gl.deleteQuery(q17.pop()[0])}
 while(q17.length&&gl.getQueryParameter(q17[0][0],gl.QUERY_RESULT_AVAILABLE)){
 const [q,n,f]=q17.shift()
 trace17.push([f,n,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6])
 gl.deleteQuery(q)}
 time17=gl.createQuery();gl.beginQuery(ex17.TIME_ELAPSED_EXT,time17)
}
function mark17(n,last=false){
 if(!time17)return
 gl.endQuery(ex17.TIME_ELAPSED_EXT);q17.push([time17,n,stats.frames])
 time17=null
 if(!last){time17=gl.createQuery();gl.beginQuery(ex17.TIME_ELAPSED_EXT,time17)}
}
"""+h[i:]
for anchor,tag in [('   move(Math.min(.08,dt*.001))','start17()'),('   const soilPages=nearSoil','mark17("shadows")'),('   scene(mirrored,','mark17("pages")'),('   scene(camera.matrix,','mark17("mirror")'),('   const [tri,calls]=draw(list,u','mark17("sky")'),('   gl.uniform3fv(u.groundEye,eye)','mark17("city")'),('   const m=stats.soilTiles','mark17("terrain")'),('   drawSpray(camera.matrix','mark17("relief")'),('   counter.end(dt,list.length)','mark17("post",true)')]:
 i=h.rindex(anchor);h=h[:i]+tag+';'+h[i:]
h=h.replace('if(!stats.frames){progress(94','if(!stats.frames){mark17("init",true);progress(94').replace('if(!stats.frames){progress(98','if(!stats.frames){mark17("init",true);progress(98').replace('shadow(overhead,roof);overheadReady=true','shadow(overhead,roof);mark17("block",true);overheadReady=true')
dest=root/(rev+'-profile.html')
with dest.open('x',encoding='utf8') as o:o.write(h)
code=r"""
const {chromium}=require(process.argv[1])
;(async()=>{const b=await chromium.launch({channel:'chrome'})
try{const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
await p.goto(require('node:url').pathToFileURL(process.argv[2]).href+'?clean&light=0')
await p.waitForFunction(()=>window.review?.ready()&&templeStats.frames>32,null,{timeout:85000})
await p.evaluate(()=>review.go(0))
await p.keyboard.down('w')
await p.waitForFunction(()=>templeStats.frames>=128)
await p.keyboard.up('w')
let obj=await p.evaluate(()=>{const s=templeStats;return {rows:profile17.filter(r=>r[0]>39),tri:s.tri,refl:s.reflectionTriangles,ground:s.groundDrawn,cpu:s.performance.cpuMs,calls:s.calls,device:s.device}})
require('fs').writeFileSync(process.argv[3],JSON.stringify(obj),{flag:'wx'})
const {rows,...other}=obj
console.log(other)
for(let k of new Set(rows.map(r=>r[1]))){let times=rows.filter(r=>r[1]===k).map(r=>r[2]).sort((a,b)=>a-b)
 console.log(k,times.length,times[times.length>>1],times.at(-1))}
}finally{await b.close()}})()"""
subprocess.run(['node','-e',code,playwright,dest,dest.with_suffix('.json')],check=True)