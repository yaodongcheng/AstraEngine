// Generate index-only LODs for the actual 54-person, four-slot r120 street.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {gunzipSync,gzipSync}=require('node:zlib')
const {root,read,sha}=require('./inputs.cjs')
const actor=path.resolve(__dirname,'../kyoto-actor')
const source=name=>fs.readFileSync(path.join(actor,name+'.js'),'utf8').replaceAll('\r','').replaceAll('export function','function')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
// JP56 is an import format. r158 remains an archived experiment only.
assert.notEqual(process.argv[3],'jp56','r158 withdrawn: retain the UE4 Mannequin human rig')
const out=path.join(root,version)
const plugin=process.env.MESHOPT_SIMPLIFIER||'D:/AstraProjects/Taikou3d/labs/front/node_modules/three/examples/jsm/libs/meshopt_simplifier.module.js'
const fingerprint=sha(fs.readFileSync(plugin))
assert.equal(fingerprint,'614402ffac05c8a40711f0d9a5d9a904dadc3ee2e7ed56d4568751dbd7fc8c35')
const original=read('r120/京之町.html','b73d04df73c31ba1c7fd99e7a85fbe5d6d6b36c6b891cb4dab06c05e4558d1cc')
const raw=read('r120/residents.js','1c1371f990206b429aa7a9bf799d29c0f70e62fff5ab1a377cfd185b789163f7')
const pack=JSON.parse(raw.slice('window.shijoPool='.length,-2))
const before='const people=await actorRenderer(shijoAttach('
const after=',window.shijoPool,shijoSurfaces)'
const data=JSON.parse(original.split(before)[1].split(after)[0])
const all=data.meshes.concat(pack.meshes)
const decode=(s,T)=>new T(Uint8Array.from(gunzipSync(Buffer.from(s,'base64'))).buffer)
const encode=a=>gzipSync(Buffer.from(a.buffer,a.byteOffset,a.byteLength),{level:9}).toString('base64')
const ratios={1:[.10,.35],2:[0,.25],7:[.13,.4],8:[0,.35]}
const standard=process.argv[3]==='human'
const perView=standard||process.argv[3]==='views'
const resident=perView||process.argv[3]==='resident'
const compact=resident||process.argv[3]==='compact'
const body=compact||process.argv[3]==='body'
assert(body||process.argv[3]===undefined)
const gear={0:[.16,.46],6:[.18,.5],3:[.12,.4],14:[.12,.4],5:[.1,.34],15:[.1,.34],
 9:[.12,.38],10:[.12,.38],11:[.12,.38],13:[.12,.38]}
// Keep each significant joint in its own attribute channel. The remaining
// influences share a residual channel only if a mesh exceeds the 32-field limit.
function skinAttributes(m,v){
 const joints=decode(m.j,Uint8Array),weights=decode(m.w,Float32Array)
 assert.equal(joints.length,m.width*m.count)
 assert.equal(weights.length,joints.length)
 const totals=new Map()
 for(const [i,j] of joints.entries())if(weights[i]>0)totals.set(j,(totals.get(j)||0)+weights[i])
 const channels=new Map([...totals].sort((a,b)=>b[1]-a[1]).map(([j],i)=>[j,5+Math.min(26,i)]))
 const stride=5+Math.min(27,channels.size),attr=new Float32Array(m.count*stride)
 for(let i=0;i<m.count;i++){
  attr.set(v.subarray(i*12+3,i*12+8),i*stride)
  for(let n=i*m.width;n<(i+1)*m.width;n++)if(weights[n]>0)attr[i*stride+channels.get(joints[n])]+=weights[n]
 }
 return {attr,fields:[.002,.002,.002,.009,.009,...Array(stride-5).fill(.025)]}
}
function build(simplifier,m,rows){
 const idx=decode(m.i,Uint16Array),v=decode(m.v,Float32Array)
 assert.equal(v.length,m.count*12)
 const suit=gear[m.part]
 // Independent collapses can expose a garment's tightly overlaid lining.
 // Keep the imported multi-piece lower outfits together at original detail.
 // Small parts also cost more in split draws than they save in indices.
 if(suit&&(m.part===13&&m.wear?.[0]===2||idx.length<3*1800))return null
 let attr,fields
 if(suit)({attr,fields}=skinAttributes(m,v))
 else{
  assert(!m.wear&&m.model!=null)
  attr=new Float32Array(m.count*6)
  fields=[.002,.002,.002,.008,.008,.003]
  for(let i=0;i<m.count;i++){
   attr.set(v.subarray(i*12+3,i*12+8),i*6)
   attr[i*6+5]=v[i*12+9]
  }
 }
 const record={model:m.model,part:m.part,original:idx.length/3,tiers:[],errors:[]}
 rows.push(record)
 const chain=(suit||ratios[m.part]).map((ratio,k)=>{
  if(!ratio){
   record.tiers.push(0);record.errors.push(null)
   return null
  }
  const target=Math.max(3,Math.floor(idx.length/3*ratio)*3)
  // Locking every edge of a narrow hair card often leaves no interior.
  // Allow a short silhouette change there, keep other open seams fixed.
  const hair=m.part===0
  const limit=hair?(k?.0016:.004):suit?(k?.002:.005):(k?.002:.004)
  const [low,error]=simplifier.simplifyWithAttributes(idx,v,12,attr,fields.length,fields,
   null,target,limit,hair?['ErrorAbsolute']:['ErrorAbsolute','LockBorder'])
  assert(low.length>0&&low.length%3===0&&low.length<=idx.length&&low.every(x=>x<m.count))
  if(suit&&low.length>=idx.length*.96){
   record.tiers.push(record.original);record.errors.push(0)
   return 1 // reuse the original range
  }
  record.tiers.push(low.length/3);record.errors.push(error)
  if(suit){
   // Consecutive vertex indices are often close. Store modulo-65536 deltas.
   const delta=Uint16Array.from(low,(x,i)=>x-(low[i-1]||0))
   const encoded=encode(delta),check=decode(encoded,Uint16Array)
   for(let i=1;i<check.length;i++)check[i]+=check[i-1]
   assert.deepEqual(check,Uint16Array.from(low))
   return encoded
  }
  const encoded=encode(Uint16Array.from(low))
  assert.deepEqual(decode(encoded,Uint16Array),Uint16Array.from(low))
  return encoded
 })
 return chain[0]===1?null:chain
}
async function main(){
 const {MeshoptSimplifier:simplifier}=await import(pathToFileURL(plugin).href)
 await simplifier.ready
 const rows=[]
 const groups=all.map(m=>ratios[m.part]||body&&gear[m.part]?build(simplifier,m,rows):null)
 assert.equal(rows.filter(m=>m.part===1).length,54)
 assert(rows.every(r=>r.tiers[0]<=r.tiers[1]&&r.tiers[1]<=r.original))
 const summary={}
 for(const part of Object.keys(body?{...ratios,...gear}:ratios)){
  const parts=rows.filter(r=>r.part===+part)
  summary[part]=parts.reduce((v,r)=>v.map((x,i)=>x+(i===2?r.original:r.tiers[i])),[0,0,0])
 }
 let page=original
 let residents=raw
 const streams={skinBeforeGzipSaved:0,rigidGpuSaved:0,deltaSaved:0,verticesByLanes:{}}
 function replace(from,to){
  const at=page.indexOf(from)
  assert(at>=0&&page.indexOf(from,at+from.length)<0)
  page=page.slice(0,at)+to+page.slice(at+from.length)
 }
 function update(file,start,stop,digest){
  const end=page.indexOf(stop,page.indexOf(start))
  const text=page.slice(page.lastIndexOf(start,end),end)
  assert.equal(sha(text),digest)
  replace(text,source(file))
 }
 update('street-render','// The current 11/14 skin','\n// Four pedestrian streams on the surveyed','d08dd8df96296df23abb4003a6cba006abeeedba49b56d347c931fda376c28ed')
 update('cast-render','async function actorRenderer(input,anim){','\n'+before,'8da4c6741e61fa584cff2ea8c0b65a2b5954585916e02d404893076017c33bc2')
 let rigHash
 if(standard){
  const {calibration,resource}=require('../kyoto-actor/human-calibration.cjs')
  const {humanMotion}=require('../kyoto-actor/human-motion.js')
  const {humanoid}=require('../kyoto-actor/humanoid.js')
  const {cityRigOrder}=require('../kyoto-living/rig-order.js')
  const {townPlayer,townPivot}=require('../kyoto-actor/town-player.js')
  const anim=require('@astra/engine/animation')
  const master=calibration()
  rigHash=master.hash
  const common=resource(master).replaceAll('export ','')
  const city=cityRigOrder(humanoid()).human
  const player=await townPlayer(anim,city,data.library)
  const bridge=humanMotion(anim.createPoseWriter,{...master,bind:Buffer.from(master.bind.buffer).toString('base64')}).adapter(city,city.names)
  const previous=JSON.stringify(data)
  // Resolve every contact edit before changing the joint frames.
  const {manifest}=data.library
  const raw=new Float32Array(manifest.clips.reduce((a,c)=>a+c.frames,0)*476)
  let pos=0
  for(const c of manifest.clips){
   const {keys}=player.clips.get(c.name)
   for(let i=0;i<keys.length;i+=476){
    townPivot(raw.subarray(pos,pos+476),bridge.convert(keys,i),bridge.pivots,-1)
    pos+=476
   }
  }
  data.library={manifest:{...manifest,human:rigHash},pivots:bridge.pivots,data:encode(raw)}
  const begin=page.indexOf('const anim=(()=>{')
  const stop=page.indexOf('return {mixPose,samplePose,createPoseWriter,createLimbIK,animationGraph}})()',begin)
  assert(begin>=0&&stop>begin&&stop-begin<60000)
  const engine=source('../../src/animation')
  replace(page.slice(begin,stop)+'return {mixPose,','const anim=(()=>{'+engine+'\nreturn {animationLOD,samplePoseRows,mixPose,')
  const playerStart=page.indexOf('async function townPlayer(')
  const playerEnd=page.indexOf('\n}',page.indexOf('compactLOD:()=>n,contacts:',playerStart))
  assert(playerStart>0&&playerEnd>playerStart&&playerEnd-playerStart<12500)
  replace(page.slice(playerStart,playerEnd+2),source('town-player').replace('export async function','async function'))
  replace(previous,JSON.stringify(data))
  replace('async function actorRenderer(input,anim){\n const human=cityRigOrder(humanoid()).human',
   common+'\nasync function actorRenderer(input,anim){\n const human=humanMotion(anim.createPoseWriter,humanCalibration).rig\n if(input.library.manifest.human!==human.hash)throw Error("Uncalibrated motion library")')
  // Centre offsets in the already fitted mesh are in authoring space.
  // Keep them out of the reference FK and use them only after skinning.
  replace('const adapt=bodyPalette(human,b)','const adapt=bodyPalette(meshFrame,b)')
  replace('const head=bodies?[12,13,14].map(j=>-human.bind','const head=bodies?[12,13,14].map(j=>-meshFrame.bind')
  replace('shijoAimRig(human,bodies,meshes):null','shijoAimRig(meshFrame,bodies,meshes):null')
  replace('const statsB=stats.people={bones:rig.n,','const meshFrame={...human,bind:Float32Array.from('+JSON.stringify(Array.from(city.bind))+')}\n const statsB=stats.people={rig:human.hash,poseStats:rig.poseStats,bones:rig.n,')
 }
 if(compact){
  const {trimStreetSkin,expandStreetSkin}=await import('../kyoto-actor/shijo-skin.js')
  const previous=JSON.stringify(data)
  for(const m of all){
   const ids=decode(m.j,Uint8Array),values=decode(m.w,Float32Array)
   const skin=trimStreetSkin(m.width,ids,values)
   const check=expandStreetSkin(m.width,skin.lanes,skin.joints,skin.weights,m.count)
   if(!check.weights)streams.rigidGpuSaved+=16*m.count
   assert(values.every((w,i)=>w===(check.weights?check.weights[i]:+(i%4===0))&&(!w||ids[i]===check.joints[i])))
   m.lanes=skin.lanes
   streams.verticesByLanes[m.lanes]=(streams.verticesByLanes[m.lanes]||0)+m.count
   if(m.lanes<m.width){
    m.j=encode(skin.joints);m.w=encode(skin.weights)
    assert.deepEqual(decode(m.j,Uint8Array),skin.joints)
    assert.deepEqual(decode(m.w,Float32Array),skin.weights)
    streams.skinBeforeGzipSaved+=5*m.count*(m.width-m.lanes)
   }
   // The fitted cap mutates a 12-float vertex record during loading.
   const v=decode(m.v,Float32Array)
   if(m.part!==6&&v.every((x,i)=>i%12<8||x===0)){
    m.stride=8
    const short=v.filter((x,i)=>i%12<8)
    m.v=encode(short)
    assert.deepEqual(decode(m.v,Float32Array),short)
    streams.deltaSaved+=16*m.count
   }
  }
  if(resident){
   const {shijoAttach}=await import('../kyoto-actor/shijo-roster.js')
   const clone=o=>({...o,maps:o.maps.slice(),meshes:o.meshes.map(m=>({...m}))})
   const attached=shijoAttach(clone(data),clone(pack),{normals:[],occlusion:[],slots:[]})
   const used=new Set([3,...attached.meshes.concat(data.props).map(m=>m.texId??m.part)])
   const aliases={},shared={},removed=[]
   // Keep indirect IDs stable, including the headwear/face substitutions.
   // Equal source bytes may still have different upload sizes across the two sets.
   for(let i=0;i<pack.maps.length;i++){
    const id=i+data.maps.length,url=pack.maps[i]
    if(!used.has(id)){
     pack.maps[i]=null;removed.push(id)
    }else if(url&&data.maps.includes(url)){
     const original=data.maps.indexOf(url)
     aliases[id]=original
     if(url.startsWith('data:image/png;')){
      const header=Buffer.from(url.split(',')[1],'base64')
      if(Math.max(header.readUInt32BE(16),header.readUInt32BE(20))<=768)shared[id]=original
     }
     pack.maps[i]=null
    }
   }
   data.streetMaps={aliases,shared,removed}
   console.log(data.streetMaps)
  }
  replace(previous,JSON.stringify(data))
  residents='window.shijoPool='+JSON.stringify(pack)+';\n'
 }
 if(perView){
  // Calculate the existing water footprint once, before palette assembly.
  const prepare='people.prepare(life,fr,pixels,{conditions,localMatrix,lightMatrix,roof,solid})'
  const begin=page.indexOf('const mask=surveyTiles(')
  const end=page.indexOf('for(const c of clusters)if(visible(mf,c))',begin)
  assert(begin>page.indexOf(prepare)&&end>begin&&end-begin<600)
  const survey=page.slice(begin,end)
  replace(survey,'')
  replace(prepare,survey+prepare.replace('solid}', 'solid,views:{mask,mirrored,mf,sun,scale:Math.max(mirror.w/w,mirror.h/h)}}'))
  replace('people.show(mirrored,reflectedEye,water)','people.show(mirrored,reflectedEye,water,true)')
 }
 let extra=''
 if(resident){
  const budget=fs.readFileSync(path.resolve(__dirname,'../../src/budget.js'),'utf8').replaceAll('\r','')
  const bytes=budget.slice(0,budget.indexOf('// Stages are ordered')).replace('export function textureBytes','function textureBytes')
  assert(bytes.includes('function textureBytes')&&!bytes.includes('export '))
  extra=source('shijo-resident')+'\nconst streetTextureBytes=(()=>{'+bytes+'\nreturn textureBytes})()\n'
  replace('street=streetPeople(people.library,ground,free,n,people.cast)\n  street.paused=!!wasPaused',
   'const next=streetPeople(people.library,ground,free,n,people.cast)\n  const commit=()=>{street=next;street.paused=!!wasPaused')
  replace("a.motion==='搬箱'&&a.x>-18))\n }\n count(", "a.motion==='搬箱'&&a.x>-18))}\n  if(street)return people.reside(()=>({actors:next.actors,commit}))\n  commit()\n }\n count(")
  replace("size.onchange=()=>{count(parseInt(size.value,10));size.blur();view('street')}",
   "size.onchange=async()=>{size.blur();try{await count(parseInt(size.value,10));view('street')}finally{size.selectedIndex=[18,36,54].indexOf(street.actors.length)}}")
  replace('return sim\n})()\n$(\'help\')', "return sim\n})()\nawait people.reside(()=>({actors:life.actors,commit(){}}))\n$('help')")
  replace("const slots=pool?['头具','上身','下身','鞋子'].map", "const equip=changes=>streetOutfitChange(sim,people,actor(),changes,()=>sync(sim.camera))\n const slots=pool?['头具','上身','下身','鞋子'].map")
  replace('field.onchange=()=>{shijoWear(actor(),i,field.value);field.blur()}','field.onchange=()=>{field.blur();return equip([[i,field.value]])}')
  replace("if(pool){for(const i of [1,2])shijoWear(actor(),i,'woven')}","if(pool)return equip([[1,'woven'],[2,'woven']])")
  replace("if(pool)actor().initialGear.forEach((code,i)=>shijoWear(actor(),i,code))","if(pool)return equip(actor().initialGear.map((code,i)=>[i,code]))")
 }
 replace(before,source('shijo-lod')+'\n'+(compact?source('shijo-skin'):'')+'\n'+extra+'const people=await actorRenderer(Object.assign(shijoAttach(')
 replace(after,after+', {compact:'+compact+',faceLod:paramsK.get("faceLod")==="0"?null:window.streetFaceLevels,bodyLod:'+body+'&&paramsK.get("bodyLod")!=="0"})')
 replace('<script src="residents.js"></script>','<script src="residents.js"></script><script src="face-levels.js"></script>')
 const levels='window.streetFaceLevels='+JSON.stringify(groups)+';\n'
 const manifest=JSON.parse(read('r120/manifest.json'))
 for(const [k,v] of Object.entries(manifest.voices))assert.equal(sha(fs.readFileSync(path.join(root,'r120/voice',k+'.mp3'))),v.sha256)
 for(let i=0;i<2;i++)page=page.replace(/installBytes=\d+/,'installBytes='+(Buffer.byteLength(residents)+Buffer.byteLength(page)+levels.length))
 const stats={rigHash,body,compact,resident,perView,streetMaps:data.streetMaps,streams,base:manifest.html,pack:manifest.pack,residents:sha(residents),html:sha(page),meshopt:fingerprint,levels:sha(levels),levelBytes:levels.length,
  extra:Buffer.byteLength(page)-Buffer.byteLength(original)+levels.length+Buffer.byteLength(residents)-Buffer.byteLength(raw),summary,rows}
 console.log(stats.extra,streams,summary)
 fs.mkdirSync(out)
 fs.cpSync(path.join(root,'r120/voice'),path.join(out,'voice'),{recursive:true})
 for(const [file,value] of Object.entries({'京之町.html':page,'residents.js':residents,'face-levels.js':levels,'lod.json':JSON.stringify(stats,null,2)}))
  fs.writeFileSync(path.join(out,file),value,{flag:'wx'})
}
main().catch(e=>{console.error(e);process.exitCode=1})
