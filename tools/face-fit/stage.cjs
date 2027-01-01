// Build a sibling of r119. The source pages remain byte-identical.
const {root,read,sha}=require('./inputs.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [version,dest=version]=process.argv.slice(2)
for(const id of [version,dest])assert.match(id,/^r\d+[a-z]?$/)
const out=path.join(root,dest)
const file=path.join(out,'京之町.html')
if(dest!==version)fs.mkdirSync(out)
assert(!fs.existsSync(file),'Use a fresh study')
const results=JSON.parse(read(version+'/results.json'))
const {gunzipSync,gzipSync}=require('node:zlib')
const source=JSON.parse(read(version+'/library.json'))
assert.equal(results.template,'J2-a11_0046')
assert.equal(results.results.length,7)
const data=results.results.map(({id,shape},k)=>{
 const bytes=key=>{
  const b=fs.readFileSync(path.join(root,version,k+'-'+key+'.bin'))
  assert.equal(b.length,results.vertices*4*(key.endsWith('uv')?2:6))
  return b.toString('base64')
 }
 const packed=(key,width)=>{
  const b=fs.readFileSync(path.join(root,version,k+'-'+key+'.bin'))
  assert.equal(b.length,results.vertices*width)
  return require('node:zlib').gzipSync(b).toString('base64')
 }
 const bind={lids:packed('lids',4)}
 if(results.controls>238)bind.muscles=packed('muscles',8)
 if(k===4||k===5){
  const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('../kyoto-actor/humanoid.js').humanoid()).human
  const joints=['head','neck_01','spine_03'].map(key=>rig.names.indexOf(key))
  assert(joints.every(j=>j>=0))
  bind.j=require('node:zlib').gzipSync(Buffer.alloc(results.vertices*4,Buffer.from([...joints,0]))).toString('base64')
  bind.w=packed('neck',16)
 }
 const uv=results.controls>238?{uv:bytes('param-uv'),refined:bytes('free-uv')}:{uv:bytes('uv')}
 let oral
 if(results.controls>238&&(k===4||k===5)){
  // The child asset stores gums and teeth inside the face draw call.
  // Reuse only those triangles, with the donor's own weights and UVs.
  const as=(key,T)=>{
   const buf=gunzipSync(Buffer.from(source[k][key],'base64'))
   return new T(buf.buffer,buf.byteOffset,buf.length/T.BYTES_PER_ELEMENT)
  }
  const ids=as('i',Uint16Array),verts=as('v',Float32Array),keep=[]
  for(let j=0;j<ids.length;j+=3){
   const tri=ids.subarray(j,j+3)
   const mask=tri.map(i=>+(verts[12*i+10]<0))
   assert(mask.every(m=>m===mask[0]))
   if(mask[0])keep.push(...tri)
  }
  assert(keep.length>0&&keep.length<ids.length)
  oral=gzipSync(Buffer.from(Uint16Array.from(keep).buffer)).toString('base64')
  console.log(id,'oral triangles',keep.length/3)
 }
 return {id,shape,bind,oral,target:k===6?54:k,param:bytes('param'),free:bytes('free'),...uv}
})
read('r90/residents.js','bf1c59b2c41813949751c01652b537083680ca4b32d3ce34533a1599bb2b9641')
read('r96/portrait.js','5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
let page=read('r119/京之町.html','23c3f240595875cd22ac91a0d7f466f57591cc5e42e422ca8887dda9a09e0ac0')
function patch(key,value){
 const i=page.indexOf(key)
 assert(i>=0&&page.indexOf(key,i+1)<0,key)
 page=page.slice(0,i)+value+page.slice(i+key.length)
}
function addHeads(input,surfaces){
 const skin=id=>input.meshes.find(m=>m.part===1&&m.model===id)
 const base=skin(10)
 if(base.donor!=='J2-a11_0046'||base.count!==5414)throw Error('Unexpected canonical skin')
 const index=input.meshes.indexOf(base)
 for(const [i,row] of window.fitStudy.rows.entries()){
  const target=skin(row.target)
  const j=input.meshes.indexOf(target)
  input.meshes.push({...base,...row.bind,model:100+i,shape:row.shape,texId:target.texId,donor:target.donor})
  surfaces.slots.push(surfaces.slots[j])
  surfaces.occlusion.push(surfaces.occlusion[index])
  if(row.oral){
   input.meshes.push({...target,model:200+i,i:row.oral})
   surfaces.slots.push(surfaces.slots[j])
   surfaces.occlusion.push(surfaces.occlusion[j])
  }
 }
}
const editor=fs.readFileSync(path.join(__dirname,'editor.js'),'utf8').replaceAll('export ','')
const client=fs.readFileSync(path.join(__dirname,'panel.js'),'utf8')
const jaw=results.controls>238?fs.readFileSync(path.join(root,version,'fields.bin')).toString('base64'):null
patch('<body>',`<body><script>;(function(){const jawStream=${JSON.stringify(jaw)},rows=${JSON.stringify(data)}
${editor}
${client}
})()</script>`)
patch('<title>京之町 · 四条市 · 女子表情 | Astra</title>', '<title>四条市 · 通用捏脸研究 | Astra</title>')
patch('input.pool={base:pool.base',`;(${addHeads})(input,surfaces)
 input.pool={base:pool.base`)
patch('function shijoWorn(m,a){',`function shijoWorn(m,a){
 if(m.part===1){
  const f=window.fitStudy
  if(m.model>=200)return f.mode!=='original'&&m.model-200===a.faceId
  if(m.model>=100)return f.mode!=='original'&&f.rows[m.model-100].target===a.faceId
  if(f.mode!=='original'&&f.rows.some(row=>row.target===a.faceId))return false
 }`)
patch('gl.bufferData(target,data,gl.STATIC_DRAW)',`gl.bufferData(target,data,gl.STATIC_DRAW)
   if(part===1&&model>=100&&model<200&&target===gl.ARRAY_BUFFER)
    window.fitStudy.bind(model-100,gl,buffer,verts,indices)`)
patch("donor==='locks'?-3:model===54?-1:","donor==='locks'?-3:(model===54||model===106)?-1:")
if(jaw)patch('+(mesh.model===54&&window.portraitMotion)','+((mesh.model===54||mesh.model===106)&&window.portraitMotion)')
if(jaw)patch('if(portraitMotion&&part==1)iris=vec2','if(part==1&&faceDelta.z< -1.5)iris=vec2(0.,3.);else if(portraitMotion&&part==1)iris=vec2')
patch('gl.uniform1i(u.streetMask,mesh.streetMask)','gl.uniform1i(u.streetMask,part===1&&window.fitStudy.gray?-9:mesh.streetMask)')
patch('float mu=max(0.,dot(-v,sun));\n  float fog=1.-exp(-distanceM',`if(part==1&&iris.y>1.)color*=mix(vec3(1.),vec3(.095,.043,.05),smoothstep(1.,2.8,iris.y));
  if(streetMask==-9 && part==1){
    vec3 nn=normalize(geometric);
    color=vec3(.13+.41*max(0.,dot(nn,normalize(vec3(.44,.23,.84))))+.12*max(0.,dot(nn,v)));
  }
  float mu=max(0.,dot(-v,sun));
  float fog=1.-exp(-distanceM`)
patch("if(pick.selectedIndex===1&&!paramsK.has('reaction'))mood.selectedIndex=living.index",
 'mood.selectedIndex=1;window.fitStudy.mount({pick,actor,mood,view,sync,sim,toggle})')
patch("toggle.hidden=look.hidden=pick.selectedIndex!==1||!fitting()", "toggle.hidden=true;look.hidden=pick.selectedIndex!==1||!fitting()")
patch("finishToggle.hidden=toggle.hidden||actor().faceId!==54","finishToggle.hidden=look.hidden||actor().faceId!==54")
patch("closeButton.hidden=toggle.hidden||mode!=='portrait'","closeButton.hidden=look.hidden||mode!=='portrait'")
fs.cpSync(path.join(root,'r119/voice'),path.join(out,'voice'),{recursive:true,errorOnExist:true,force:false})
fs.writeFileSync(file,page,{flag:'wx'})
fs.writeFileSync(path.join(out,'stage.json'),JSON.stringify({version,dest,page:sha(page),basis:results.basis,rows:data.map(r=>r.id)},null,2))
console.log(file)
