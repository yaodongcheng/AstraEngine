// Offline negative control for the r49a generated heads. A miss does not
// identify the replacement, which still needs a source-to-output comparison.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const {gunzipSync}=require('node:zlib')
const {head}=require('./shijo-mesh.cjs')
const root=path.resolve(__dirname,'../../ResourceLibrary/characters/studies/kyoto-cast-local')
const sha=b=>createHash('sha256').update(b).digest('hex')
const raw=s=>gunzipSync(Buffer.from(s,'base64'))

function read(rev){
 assert.match(rev,/^r\d+[a-z]?$/)
 const dir=path.join(root,rev)
 const meta=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')))
 const page=fs.readFileSync(path.join(dir,'京之町.html'))
 assert.equal(sha(page),meta.html,'Page and manifest differ')
 const payload=page.toString().split('const people=await actorRenderer(')[1]
 assert(payload,'Unknown scene format')
 return JSON.parse(payload.split(',anim)')[0])
}
function geometry(mesh){
 const v=raw(mesh.v)
 assert.equal(v.length,48*mesh.count,'Expected 12 floats per vertex')
 const xyz=Buffer.alloc(mesh.count*12)
 for(let i=0;i<mesh.count;i++)v.copy(xyz,i*12,i*48,i*48+12)
 return createHash('sha256').update(xyz).update(raw(mesh.i)).digest('hex')
}
const identical=(a,b)=>['v','i','j','w'].every(k=>raw(a[k]).equals(raw(b[k])))
const known=new Map()
for(let i=0;i<12;i++){
 const mesh=head(i%6,i>=6)
 known.set(geometry(mesh),mesh)
}
const revision=process.argv[2]
const data=read(revision),base=read('r47')
const generated=[]
for(const [index,mesh] of data.meshes.entries()){
 const match=known.get(geometry(mesh))
 if(match)generated.push({index,kind:match.id,far:match.far,allStreams:identical(mesh,match)})
}
const retained=base.meshes.filter(m=>[9,10,11].includes(m.part)&&
 data.meshes.some(t=>t.part===m.part&&identical(m,t))).map(m=>m.part)
console.log(JSON.stringify({revision,generated,retained,
 sameMotionBank:base.library.data===data.library.data,
 status:generated.length?'generated geometry detected':'no exact match; source unverified'},null,2))
if(process.argv.includes('--exclude-generated')&&generated.length)process.exitCode=1
