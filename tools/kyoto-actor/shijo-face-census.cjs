// Read-only census of the actual fitted street meshes. No media exports.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {gunzipSync}=require('node:zlib')
const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex')
const version=process.argv[2]||'r120'
assert.match(version,/^r\d+[a-z]?$/)
const library=path.resolve(__dirname,'../../ResourceLibrary')
const dir=path.join(library,'reference/studies/kyoto-cast-local',version)
const source=fs.readFileSync(path.join(library,'characters/jp-sengoku/packages/general-1.1.0/Metadata/角色表.json'))
const records=JSON.parse(source).characters
const eligible=records.filter(r=>r.identityGroup!=='历史人物'&&!r.person)
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')))
function read(name,key){
 const data=fs.readFileSync(path.join(dir,name))
 assert.equal(hash(data),manifest[key])
 return data.toString()
}
const page=read('京之町.html','html'),raw=read('residents.js','pack')
const base=JSON.parse(page.split('const people=await actorRenderer(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0])
const pool=JSON.parse(raw.slice('window.shijoPool='.length,-2))
const allowed=new Set(eligible.map(r=>r.id))
const used=[...pool.base,...Object.keys(pool.sources),...pool.faces.map(f=>f.code)]
assert(used.every(id=>allowed.has(id)),'An assigned identity is no longer eligible')
assert.deepEqual([...pool.candidates].sort(),[...allowed].sort(),'Rebuild the candidate list before fitting')
const groups=new Map(),coords=new Set(),models=new Set()
for(const m of base.meshes.concat(pool.meshes))if(m.part===1){
 const vertices=gunzipSync(Buffer.from(m.v,'base64')),indices=gunzipSync(Buffer.from(m.i,'base64'))
 assert.equal(vertices.length,m.count*48)
 const xyz=Buffer.alloc(12*m.count)
 for(let i=0;i<m.count;i++)vertices.copy(xyz,i*12,i*48,i*48+12)
 coords.add(hash(xyz))
 assert(!models.has(m.model))
 models.add(m.model)
 const key=m.count+'-'+hash(indices)
 if(!groups.has(key))groups.set(key,{vertices:m.count,triangles:indices.length/6,ids:[]})
 const code=pool.base[m.model]??pool.faces.find(r=>r.model===m.model)?.code
 assert(allowed.has(code))
 groups.get(key).ids.push(code)
}
assert.equal(models.size,pool.base.length+pool.faces.length)
const layout=[...groups.values()].sort((a,b)=>b.ids.length-a.ids.length)
console.log(JSON.stringify({version,tableHash:hash(source),total:records.length,eligible:allowed.size,
 eligibleWithAge:eligible.filter(r=>r.ageGroup&&r.ageGroup!=='未标').length,
 fitted:models.size,uniquePositions:coords.size,indexLayouts:groups.size,layout},null,2))
