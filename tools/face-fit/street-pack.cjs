// Offline A/B probe. Both pages run the r120 scene, with a fixed starting kit.
// The split page is a snapshot. Reassembly verifies storage, not live streaming.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gzipSync,gunzipSync}=require('node:zlib')
const {root,read,sha}=require('./inputs.cjs')
const {shijoAttach,shijoRoster,shijoWorn}=require('../kyoto-actor/shijo-roster.js')
const {streetPeople}=require('../kyoto-actor/street-people.js')
const {travellerKind}=require('../kyoto-actor/shijo-life.js')
const rev=process.argv[2],audit=process.argv[3]==='audit'
assert.match(rev,/^r\d+[a-z]?$/)
const dest=path.join(root,rev)
if(!audit)fs.mkdirSync(dest)
const meta=JSON.parse(read('r120/manifest.json'))
const html=read('r120/京之町.html',meta.html),pack=read('r120/residents.js',meta.pack)
const start='const people=await actorRenderer(shijoAttach('
const blob=html.split(start)[1].split(',window.shijoPool,shijoSurfaces)')[0]
const surface=html.split('const shijoSurfaces=')[1].split('\n')[0]
const data=JSON.parse(blob),pool=JSON.parse(pack.slice('window.shijoPool='.length,-2)),surf=JSON.parse(surface)
const baseLength=data.meshes.length
const attached=shijoAttach({...data,meshes:data.meshes.map(m=>({...m})),maps:data.maps.slice()},
 {...pool,meshes:pool.meshes.map(m=>({...m}))},{...surf,slots:surf.slots.slice(),occlusion:[],normals:[]})
const meshes=attached.meshes,allTex=attached.maps.concat(surf.normals,pool.normals)
const normals=surf.slots.concat(pool.meshes.map(m=>m.detail!=null?m.detail+surf.normals.length:-1))
const voice=Object.entries(meta.voices).reduce((s,[k,v])=>{
 const bytes=fs.readFileSync(path.join(root,'r120/voice',k+'.mp3'))
 assert.equal(sha(bytes),v.sha256)
 return s+bytes.length
},0)
const measure=x=>({bytes:Buffer.byteLength(x),gzip:gzipSync(x,{level:1}).length})
const total=(...parts)=>({bytes:voice+parts.reduce((s,x)=>s+x.bytes,0),gzip:voice+parts.reduce((s,x)=>s+x.gzip,0)})
const full=audit?JSON.parse(read(rev+'/sizes.json')).full:total(measure(html),measure(pack))
const sum=(rows,fn)=>rows.reduce((s,x)=>s+fn(x),0)
const face=meshes.filter(m=>m.part===1)
const ids=face.map(m=>pool.base[m.model]??pool.faces.find(x=>x.model===m.model).code)
const catalog=JSON.parse(read('r145/bench.json'))
const heads=ids.map(id=>catalog.find(x=>x.slot===1&&x.id===id))
assert.equal(new Set(ids).size,54)
assert(heads.every(h=>h.metrics&&h.group!=='历史人物'))
const original=face.map(m=>[m.v,m.i,m.j,m.w,m.lids,m.muscles])
const report={base:meta.html,pack:meta.pack,voice,full,meshes:meshes.length,
 clips:data.library.manifest.clips.length,pieces:pool.pieces.length,
 heads:{ids,estimated:heads.filter(h=>h.estimate).length,
  raw:sum(original,a=>sum(a,x=>gunzipSync(Buffer.from(x,'base64')).length)),
  packed:sum(original,a=>sum(a,x=>x.length)),vertices:sum(face,m=>m.count),
  triangles:sum(face,m=>gunzipSync(Buffer.from(m.i,'base64')).length/6),
  unifiedTriangles:10498*heads.length,unifiedVertices:5414*heads.length},
 textureChars:sum(allTex.filter(Boolean),x=>x.length)+sum(data.outfit,x=>sum(x.maps,y=>y.bytes.length)),
 modes:{}}
assert.equal(report.clips,49)
const replace=(s,from,to)=>{
 const at=s.indexOf(from)
 assert(at>=0&&s.indexOf(from,at+from.length)<0,from.slice(0,60))
 return s.slice(0,at)+to+s.slice(at+from.length)
}
const skeleton=replace(replace(html,blob,'__ACTORS__'),surface,'__MATERIALS__')
const common=source=>replace(source,'life.tick(Math.min(.08,dt*.001));life.updateFrame()',
 'life.tick(1/60);life.updateFrame()')
const write=(dir,file,bytes)=>fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'})
const setup=name=>{
 const folder=path.join(dest,name)
 fs.mkdirSync(folder)
 fs.cpSync(path.join(root,'r120/voice'),path.join(folder,'voice'),{recursive:true})
 return folder
}
if(!audit){
 const baseDir=setup('full')
 write(baseDir,'京之町.html',common(html))
 write(baseDir,'residents.js',pack)
}
const breakdown={}
for(const n of [18,36,54]){
 const folder=audit?null:setup(String(n))
 const pick=shijoRoster(pool,n)
 const {actors}=streetPeople(data.library.manifest,()=>0,()=>true,n,{pool,forStreet:()=>({
  traveller:travellerKind,sourced:true,assign:(a,k)=>Object.assign(a,pick(a,k))})})
 const roster=actors.map(a=>[a.identity,a.gear])
 const keep=meshes.map(m=>actors.some(a=>shijoWorn(m,a)))
 assert.equal(meshes.filter((m,i)=>keep[i]&&m.part===1).length,n)
 const used=new Set([3,...data.props.map(m=>m.texId??m.part)])
 let cached=0,tri=0,headTri=0
 for(const [i,m] of meshes.entries()){
  if(!keep[i])continue
  used.add(m.texId??m.part)
  if(normals[i]>=0)used.add(attached.maps.length+normals[i])
  const count=actors.filter(a=>shijoWorn(m,a)).length
  cached+=count
  const faces=count*gunzipSync(Buffer.from(m.i,'base64')).length/6
  tri+=faces
  if(m.part===1)headTri+=faces
 }
 // Keep numeric slots stable through shijoAttach, including the three remapped faces.
 // Store cold fields separately and verify exact restoration of all original inputs.
 const cold={}
 function partition(key,items,active,shell=()=>null){
  const list=items.map((x,i)=>{
   if(!x||active(i))return x
   ;(cold[key]??={})[i]=x
   return shell(x)
  })
  const restored=list.slice()
  for(const [i,x] of Object.entries(cold[key]||{}))restored[i]=x
  assert.deepEqual(restored,items)
  return list
 }
 const split=(key,obj,offset)=>({
  ...obj,meshes:partition(key+'.meshes',obj.meshes,i=>keep[i+offset],
   m=>({model:m.model,part:m.part,donor:m.donor,texId:m.texId,detail:m.detail})),
  maps:partition(key+'.maps',obj.maps,i=>used.has(i+(offset?data.maps.length:0)))})
 const base=split('base',data,0),extra=split('extra',pool,baseLength)
 const materials={...surf}
 for(const [key,x,src,offset,normal] of [['base',materials,surf,0,0],['extra',extra,pool,baseLength,surf.normals.length]]){
  x.normals=partition(key+'.normals',src.normals,i=>used.has(attached.maps.length+normal+i))
  x.occlusion=partition(key+'.occlusion',src.occlusion,i=>keep[i+offset])
 }
 if(audit){
  const previous=JSON.parse(read(rev+'/sizes.json'))
  assert.equal(previous.base,meta.html)
  assert.equal(previous.pack,meta.pack)
  assert.deepEqual(previous.modes[n].roster,roster)
  assert.deepEqual(JSON.parse(read(rev+'/'+n+'/cold.json')),JSON.parse(JSON.stringify(cold)))
  const reasons=new Map()
  function tag(k,r){
   if(!reasons.has(k))reasons.set(k,new Set())
   reasons.get(k).add(r)
  }
  const category=i=>!meshes[i].wear?'bodyOrIdentity':meshes[i].wear[0]===0?'headwear':'clothesAndShoes'
  for(const [i,m] of meshes.entries()){
   tag(m.texId??m.part,category(i))
   if(normals[i]>=0)tag(attached.maps.length+normals[i],category(i))
  }
  const counts={}
  for(const [key,fields] of Object.entries(cold)){
   const [group,kind]=key.split('.')
   const offset=group==='base'?0:kind==='maps'?data.maps.length:kind==='normals'?surf.normals.length:baseLength
   for(const [idx,fragment] of Object.entries(fields)){
    const index=Number(idx)+offset
    let name
    if(kind==='maps'||kind==='normals'){
     const refs=reasons.get(index+(kind==='normals'?attached.maps.length:0))
     name=!refs?'unreferenced':refs.size>1?'shared':[...refs][0]
    }else name=category(index)
    counts[name]=(counts[name]||0)+Buffer.byteLength(JSON.stringify(fragment))
   }
  }
  breakdown[n]=counts
  continue
 }
 const coldText=JSON.stringify(cold)
 const js='window.shijoPool='+JSON.stringify(extra)+';\n'
 let page=replace(replace(skeleton,'__ACTORS__',JSON.stringify(base)),'__MATERIALS__',JSON.stringify(materials))
 page=replace(page,'async function actorRenderer(input,anim){',`async function actorRenderer(input,anim){
 const live=input.meshes.map(m=>!!m.v)
 input.meshes=input.meshes.filter((_,i)=>live[i])
 for(const key of ['slots','occlusion'])shijoSurfaces[key]=shijoSurfaces[key].filter((_,i)=>live[i])`)
 page=replace(page,'const controls=head?new Float32Array',`const wardrobe=new WeakMap()
 function worn(a){
  const last=wardrobe.get(a)
  if(last&&last.face===a.faceId&&last.kind===a.kind&&a.gear.every((v,i)=>last.gear[i]===v))return last.list
  const list=meshes.filter(m=>shijoWorn(m,a))
  wardrobe.set(a,{face:a.faceId,kind:a.kind,gear:a.gear.slice(),list})
  return list
 }
 const controls=head?new Float32Array`)
 page=replace(page,'for(const m of meshes){\n    if(m.adultOnly&&adapt)continue',
 'for(const m of a.gear?worn(a):meshes){\n    if(m.adultOnly&&adapt)continue')
 // Remove only the redundant predicate inside this loop. Props still follow the clip.
 page=replace(page,'if(a.gear){\n     if(!shijoWorn(m,a))continue\n    }else{','if(!a.gear){')
 page=replace(page,'count([18,36,54].includes(+paramsK.get(\'people\'))?+paramsK.get(\'people\'):36)',
 'count('+n+');size.disabled=true;size.title="固定装配测试"')
 page=replace(page,'<body>','<body><div style="position:fixed;z-index:200;right:0;top:0;background:#222;color:white">固定穿戴性能实验 · 不支持换装</div>')
 const packed=total(measure(page),measure(js)),deferred=measure(coldText)
 report.modes[n]={roster,packed,deferred,kept:keep.filter(Boolean).length,images:allTex.filter((x,i)=>x&&used.has(i)).length,
  fullChecks:n*meshes.length,cached,tri,headTri,unifiedDelta:10498*n-headTri}
 write(folder,'京之町.html',common(page))
 write(folder,'residents.js',js)
 write(folder,'cold.json',coldText)
 console.log(n,{packed,deferred,cached,tri,headTri})
}
if(audit){
 write(dest,'breakdown.json',JSON.stringify(breakdown,null,2))
 console.log(breakdown)
}else{
 write(dest,'sizes.json',JSON.stringify(report,null,2))
 console.log({full,voice,textureChars:report.textureChars})
}
