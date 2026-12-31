// Compile a fresh, self-contained street directly from the supplied models.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const sha=x=>createHash('sha256').update(x).digest('hex')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version)
assert(!fs.existsSync(out),'Use a fresh revision')
const base='1afe58929429fa087e77a6c903e6c8a925fcb00fb42aef96ee72c6ef1ce30fc8'
const original=fs.readFileSync(path.join(root,'r47/京之町.html'),'utf8')
assert.equal(sha(original),base)
const host=JSON.parse(original.split('const people=await actorRenderer(')[1].split(',anim)')[0])
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const archive=path.join(root,'京之町角色上传','京之町角色-9套.zip')
const models=path.resolve(__dirname,'../../ResourceLibrary/characters/jp-sengoku/packages/general-1.1.0')
const imported=JSON.parse(execFileSync('python',['-B',path.join(__dirname,'shijo-import.py'),archive,models],
 {input:JSON.stringify(rig.names),maxBuffer:240<<20}))
const {outfit,props}=host
const library=require('./town-library.cjs')(rig)
assert.deepEqual(library.manifest,host.library.manifest)
assert.equal(library.data,host.library.data)
library.contacts=host.library.contacts
assert.equal(library.manifest.clips.length,49)
const shared=host.meshes.filter(m=>[3,5].includes(m.part)).map(m=>({...m,adultOnly:true}))
const cloth=host.meshes.filter(m=>[9,10,11].includes(m.part)).map(m=>({...m,slot:m.part-9,variant:0}))
assert.deepEqual(cloth.map(m=>m.slot),[0,1,2])
const maps=Array(12).fill(null)
for(const m of shared)maps[m.part]=host.maps[m.part]
maps.push(...imported.maps)
for(const m of imported.meshes)m.texId+=12
for(const r of imported.sources){
 const parts=imported.meshes.filter(m=>m.model===r.kind)
 assert.equal(parts.filter(m=>m.part===1).length,1)
 for(let slot=0;slot<3;slot++)assert(parts.some(m=>m.slot===slot))
}
const bodies=imported.sources.map(r=>r.bind??null)
const data={library,props,outfit,bodies,meshes:[...imported.meshes,...shared,...cloth],maps,crowd:true,shijo:true,sourced:true,jawAngle:0}
const occlusion=require('./shijo-occlusion.cjs').bake(data.meshes)
const surfaces={occlusion,normals:imported.normals,slots:data.meshes.map(m=>imported.normalSlots[m.model+'/'+m.sourceMesh]??-1)}
const source=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8').replaceAll('\r','').replaceAll('export function','function')
const start=original.indexOf('function streetBatch('),end=original.indexOf(' window.review={views,go,move')
assert(start>0&&end>start)
const pack=process.argv[3]||path.join(root,'r80/voice')
function savedTracks(){
 const page=fs.readFileSync(path.join(root,'r80/京之町.html'),'utf8')
 assert.equal(sha(page),'2f0e27510893524bf95373c1eb02a45e061b2552b7af9816f193af1ae9fc12c2')
 return JSON.parse(page.split('const shijoSpeechBank=')[1].split('\n')[0])
}
const voices=process.argv[3]?JSON.parse(fs.readFileSync(path.join(pack,'tracks.json'),'utf8')):savedTracks()
for(const [key,line] of Object.entries(voices)){
 assert(/^(zh|ja)-(warm|angry|care)$/.test(key)&&/^[A-Za-z0-9+/]+=*$/.test(line))
 assert(Buffer.from(line,'base64').length%3===0&&fs.existsSync(path.join(pack,key+'.mp3')))
}
// Bundle the public functions from the locked, installed offline consumer.
const consumer=path.resolve(process.argv[4]??path.join(root,'focus-0.30.0'))
const installed=require('node:module').createRequire(path.join(consumer,'package.json'))
const engine='astra-engine-0.30.0.tgz'
const checksum=sha(fs.readFileSync(path.join(consumer,engine)))
const lock=JSON.parse(fs.readFileSync(path.join(consumer,'package-lock.json'),'utf8')).packages['node_modules/@astra/engine']
assert.equal(lock.version,'0.30.0')
assert.equal(lock.integrity,'sha512-'+createHash('sha512').update(fs.readFileSync(path.join(consumer,engine))).digest('base64'))
assert(installed.resolve('@astra/engine/focus').startsWith(path.join(consumer,'node_modules','@astra','engine')+path.sep))
const focus=installed('@astra/engine/focus').createFocusTracker
const delta=installed('@astra/engine/motion').angleDelta
const tracker='const streetFocus=(()=>{'+delta+';return '+focus+'})()\nconst streetAttention='+installed('@astra/engine/focus').createAttention+'\n'
const script='const shijoSpeechBank='+JSON.stringify(voices)+'\n'+tracker+'const shijoSurfaces='+JSON.stringify(surfaces)+'\n'+['shijo-life','shijo-source','shijo-material','shijo-body','shijo-focus','shijo-inspect','street-render','street-people','cast-render','street'].map(source).join('\n')
let text=original.slice(0,start)+script.replace('ACTOR_DATA',()=>JSON.stringify(data))+'\n'+original.slice(end)
text=text.replace('京之町 · 四条市人群 | Astra','京之町 · 四条市町人 | Astra')
for(let i=0;i<3;i++)text=text.replace(/installBytes=\d+/,'installBytes='+Buffer.byteLength(text))
for(const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
const manifest={version,base,html:sha(text),bytes:Buffer.byteLength(text),archive:sha(fs.readFileSync(archive)),sources:imported.sources,
 library:library.manifest,crowd:{sizes:[18,36,54],default:36},shared:'r47 contact fits. Adults only use r47 hands, limbs and shoes.',outfit:outfit.map(x=>x.mat),
 parts:imported.meshes.map(({model,part,sourceMesh,slot,texId,count,width})=>({model,part,sourceMesh,slot,texId,count,width}))}
fs.mkdirSync(out)
manifest.focus={engine,sha256:checksum}
manifest.content={characters:'general-1.1.0',animation:'general-1.1.4/additional/town-1.0.0'}
manifest.surfaces={normalHashes:imported.normalHashes,slots:surfaces.slots,occlusionHash:sha(JSON.stringify(occlusion)),shader:sha(source('shijo-material'))}
if(pack){
 fs.mkdirSync(path.join(out,'voice'))
 manifest.voices={}
 for(const key of Object.keys(voices)){
  const file=key+'.mp3',audio=fs.readFileSync(path.join(pack,file))
  fs.writeFileSync(path.join(out,'voice',file),audio)
  manifest.voices[key]={bytes:audio.length,sha256:sha(audio)}
 }
}
fs.writeFileSync(path.join(out,'京之町.html'),text)
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2))
console.log(version,manifest.html,manifest.bytes,manifest.parts.length)
