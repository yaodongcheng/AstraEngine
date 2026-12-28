// Extend the verified export. All recipe, texture and map bytes come from the pinned input.
const fs=require('node:fs'),path=require('node:path')
const prepare=require('./prepare.cjs'),pack=require('./pack.cjs')
const [src,out]=process.argv.slice(2)
if(!src||!out)throw Error('Usage: node tools/kiyosu/build.cjs <kiyosu-speed directory> <new output directory>')
const input=prepare(src)
let text=input.template.toString()
function change(a,b){
 const i=text.indexOf(a)
 if(i<0||i!==text.lastIndexOf(a))throw Error('Unexpected input: '+a)
 text=text.slice(0,i)+b+text.slice(i+a.length)
}
function replaceBlock(start,end,repl){
 const a=text.indexOf(start),b=text.indexOf(end,a+1)
 if(a<0||b<a)throw Error('Missing block '+start)
 change(text.slice(a,b),repl)
}
// The verified template includes a single CRLF at the end of the inserted script.
const life=fs.readFileSync(path.join(__dirname,'lifetime.js'),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd()+'\r\n'
change('const paramsK=new URLSearchParams(location.search)',life+'\nconst paramsK=new URLSearchParams(location.search)')
change('const tex2=gl?.TEXTURE_2D,array=', 'sceneLife.attach(gl)\nconst tex2=gl?.TEXTURE_2D,array=')
change('const loop=frameLoop(t=>{','const loop=sceneLife.loop=frameLoop(t=>{')
change('canvas.onwebglcontextlost=e=>{e.preventDefault();loop.dispose();','canvas.onwebglcontextlost=e=>{if(sceneLife.closed)return;e.preventDefault();loop.dispose();')
// Keep just the original float32 Z values for interpolation.
change('const h=(i,j)=>v[(i+j*W)*9+2]',`const heights=sceneLife.hold(new Float32Array(n))
 for(let k=0;k<n;k++)heights[k]=v[k*9+2]
 const h=(i,j)=>heights[i+j*W]`)
change('return {mesh:page(data),ni,height,tiles}',`const mesh=page(data)
 sceneLife.free(data)
 return {mesh,ni,height,tiles}`)
// Keep occupancy and fine-grained contact surfaces, not the mesh staging arrays.
change('const grid=new Uint8Array(3072*3072),','const grid=sceneLife.hold(new Uint8Array(3072*3072)),')
change('return {W,H,shade}', 'sceneLife.free(relief);sceneLife.free(tint);return {W,H,shade}')
change('return {side,data}', 'sceneLife.free(mic);sceneLife.free(tint);return {side,data}')
for(const name of ['land.data','lanes.shade','data']){
 const end='gl.RGBA,gl.UNSIGNED_BYTE,'+name+')'
 const call=name==='data'?'gl.texImage2D(tex2,0,gl.RGBA,side,side,0,'+end:end
 change(call,call+';sceneLife.free('+name+')')
}
change('buildScrub(make,w);keepDetails(make,w)','buildScrub(make,w);scrubCells.length=0;keepDetails(make,w)')
// Prefill the base mesh at the front of the final allocation. Geometry helpers keep
// using local indices until the single rebasing pass in finish().
change('function workshop(seed=71,extra=false,elementBase=0){','function workshop(seed=71,extra=false,elementBase=0,prefix=null){')
replaceBlock(' const storage=new ArrayBuffer(8+36*(extra?', ' function sample(m,t=rand())',` const start=prefix?new Uint32Array(prefix,0,2)[0]:0
 const room=extra?3220000:lean?799824:869454,limit=extra?8150000:lean?1668975:1929456
 const storage=new ArrayBuffer(8+36*(start+room)+4*(elementBase+limit))
 const vertices=new Float32Array(storage,8,9*(start+room))
 const elements=new Uint32Array(storage,8+36*(start+room),elementBase+limit)
 if(prefix){
  vertices.set(new Float32Array(prefix,8,9*start))
  elements.set(new Uint32Array(prefix,8+36*start,elementBase))
 }
 const v=vertices.subarray(9*start),idx=elements.subarray(elementBase)
 let nv=0,ni=0
`)
replaceBlock('  if(extra){\n    const data=new ArrayBuffer(8+36*nv+4*ni)','  if(nv!==(extra?',`  if(extra){
   for(let i=0;i<ni;i++)idx[i]+=start
   const n=start+nv,l=elementBase+ni
   new Uint32Array(storage,0,2).set([n,l])
   // TypedArray.set handles the overlap when the vertex reservation has slack.
   new Uint32Array(storage,8+36*n,l).set(elements.subarray(0,l))
   return storage
  }
`)
change('workshop(1864,true,new Uint32Array(base,0,2)[1])','workshop(1864,true,new Uint32Array(base,0,2)[1],base)')
replaceBlock(' const extra=w.finish(),a=new Uint32Array(base','\n}\nfunction checkStreet',' return w.finish()')
change('const data=addRiverWorks(w.finish(),groups,models,workshop),triangles=', 'const firstPage=w.finish(),data=addRiverWorks(firstPage,groups,models,workshop),triangles=')
change(' w.joinStaves()',' w.joinStaves();sceneLife.free(firstPage)')
change('if(8+36*nv+ni*4!==data.byteLength)', 'if(8+36*nv+ni*4>data.byteLength)')
change('return {vao,byteLength:data.byteLength-8+', 'return {vao,byteLength:36*nv+ni*4+')
// Grow by whole mesh ranges. Keep two levels of temporary indices for the current group.
change('const out=new Uint32Array(ni*2)', 'let out=new Uint32Array(min(ni*2,1<<22))')
change('  const ranges=[]\n  for(let far=1;far>=0;far--){',`  if(end+2*count>out.length){
   const next=new Uint32Array(min(ni*2,max(end+2*count,Math.ceil(1.5*out.length))))
   next.set(out.subarray(0,end));sceneLife.free(out);out=next
  }
  const ranges=[]
  for(let far=1;far>=0;far--){`)
change('return {base:page(data,makeLevels(data,groups,models)),grid,floors,sight,',`const levels=makeLevels(data,groups,models),base=page(data,levels)
 if(levels)sceneLife.free(levels)
 if(paramsK.has('check'))sceneLife.hold(data)
 else sceneLife.free(data)
 return {base,grid,floors,sight,`)
change('let roadOn=1','stats.releasedStagingBytes=sceneLife.released;let roadOn=1')
const size=input.html.length+Buffer.byteLength(text)-input.template.length
text=text.replace('installBytes='+input.html.length,'installBytes='+size)
const template=Buffer.from(text)
const html=Buffer.from(text.replace(/@@K([123])@@/g,(_,i)=>[input.recipe,input.branch,input.swatch][i-1].toString('base64')))
if(html.length!==size)throw Error('Template')
fs.mkdirSync(out)
for(const [name,source,expected] of [
 ['kiyosu-pack',input,'a221b7c0f9bba0357f3ab1b6f7f7c1b19f2bef53d953f1f6f573e140ba83dc7d'],
 ['kiyosu-life',{...input,template,html},'1eb2418280b603ca78a931cddb9926438c674a1e45faa883b7c638da759d0514']
]){
 const dir=path.join(out,name),file=path.join(dir,'清洲桥市.html')
 fs.mkdirSync(dir)
 pack(source,file)
 if(input.hash(fs.readFileSync(file))!==expected)throw Error('Build differs from the verified '+name+' export')
}
