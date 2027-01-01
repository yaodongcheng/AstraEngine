// Fresh study only. The r84 actor payload, town, lighting and clips stay pinned.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local')
const models=path.resolve(__dirname,'../../ResourceLibrary/characters/jp-sengoku/packages/general-1.1.0')
const version=process.argv[2]
assert.match(version,/^r\d+[a-z]?$/)
const out=path.join(root,version)
assert(!fs.existsSync(out),'Use a fresh revision')
const prior=path.join(root,'r84')
const old=fs.readFileSync(path.join(prior,'京之町.html'),'utf8')
const baseline='2543751a288ccc878cf3d06bed9802a5d491f0aadc663de4915257a6727e4f42'
assert.equal(sha(old),baseline)
const manifest=JSON.parse(fs.readFileSync(path.join(prior,'manifest.json')))
const rig=require('../kyoto-living/rig-order.js').cityRigOrder(require('./humanoid.js').humanoid()).human
const pool=JSON.parse(require('node:child_process').execFileSync('python',['-B',path.join(__dirname,'shijo-pool.py'),models],
 {input:JSON.stringify(rig.names),maxBuffer:320<<20,stdio:['pipe','pipe','inherit']}))
pool.base=manifest.sources.map(x=>x.character)
// A UV-only correction does not change visibility. Check the complete bake
// input (positions, normals, triangles and grouping) before sharing any masks.
function bakeKey(meshes){
 const hash=require('node:crypto').createHash('sha256')
 for(const m of meshes){
  const v=require('node:zlib').gunzipSync(Buffer.from(m.v,'base64'))
  hash.update(JSON.stringify([m.model,m.part,m.wear,m.i]))
  for(let i=0;i<v.length;i+=48)hash.update(v.subarray(i,i+24))
 }
 return hash.digest('hex')
}
if(process.argv[3]){
 assert.match(process.argv[3],/^r\d+[a-z]?$/)
 const prev=path.join(root,process.argv[3])
 const raw=fs.readFileSync(path.join(prev,'residents.js'),'utf8')
 assert.equal(sha(raw),JSON.parse(fs.readFileSync(path.join(prev,'manifest.json'))).pack)
 const cache=JSON.parse(raw.slice('window.shijoPool='.length,-2))
 assert.equal(bakeKey(pool.meshes),bakeKey(cache.meshes))
 pool.occlusion=cache.occlusion
}else pool.occlusion=require('./shijo-occlusion.cjs').bake(pool.meshes)
const {faces,pieces,base,sources,skips,candidates}=pool
const pack='window.shijoPool='+JSON.stringify(pool)+';\n'
const code=n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8').replaceAll('\r','').replaceAll('export function','function')
const start=old.indexOf('function shijoCast('),end=old.indexOf(' window.review={views,go,move')
const payload=old.split('const people=await actorRenderer(')[1].split(',anim)')[0]
assert(start>0&&end>start&&payload.length>100000000)
const script=['shijo-roster','shijo-life','shijo-source','shijo-material','shijo-body','shijo-focus','shijo-inspect','street-render','street-people','cast-render','street'].map(code).join('\n')
const prefix=old.slice(0,start).replace('<script>','<script src="residents.js"></script><script>')
let html=prefix+script.replace('ACTOR_DATA',()=>'shijoAttach('+payload+',window.shijoPool,shijoSurfaces)')+'\n'+old.slice(end)
const bytes=Buffer.byteLength(pack)
for(let i=0;i<3;i++)html=html.replace(/installBytes=\d+/,'installBytes='+(bytes+Buffer.byteLength(html)))
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(m[1])
const report={version,baseline,html:sha(html),bytes:Buffer.byteLength(html),pack:sha(pack),packBytes:bytes,
 content:manifest.content,focus:manifest.focus,voices:manifest.voices,base,faces,pieces,sources,skips,candidates,
 meshes:pool.meshes.length,materials:pool.maps.length,normals:pool.normals.length}
fs.mkdirSync(out)
fs.cpSync(path.join(prior,'voice'),path.join(out,'voice'),{recursive:true})
fs.writeFileSync(path.join(out,'residents.js'),pack)
fs.writeFileSync(path.join(out,'京之町.html'),html)
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2))
console.log(version,report.html,bytes+report.bytes,report.meshes,faces.length+base.length,pieces.length)
