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
// Ignore triangle order and winding. The second signature also ignores
// vertex numbering. Equal degree signatures are only candidates for a match.
function signatures(indices,count){
 assert.equal(indices.length%6,0)
 const degrees=new Uint32Array(count),faces=[]
 for(let i=0;i<indices.length;i+=6){
  const tri=[0,2,4].map(offset=>indices.readUInt16LE(i+offset))
  for(const j of tri){assert(j<count);degrees[j]++}
  faces.push(tri)
 }
 function digest(values){
  return hash(faces.map(tri=>tri.map(j=>values?values[j]:j).sort((a,b)=>a-b).join(',')).sort().join('|'))
 }
 return [digest(),digest(degrees)]
}
const groups=new Map(),coords=new Set(),models=new Set(),counts=new Set()
const connectivity=new Set(),degreeGroups=new Map()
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
 const [unordered,degree]=signatures(indices,m.count)
 counts.add(m.count)
 connectivity.add(unordered)
 const signature=m.count+'-'+degree
 if(!degreeGroups.has(signature))degreeGroups.set(signature,[])
 degreeGroups.get(signature).push(code)
 groups.get(key).ids.push(code)
}
assert.equal(models.size,pool.base.length+pool.faces.length)
const layout=[...groups.values()].sort((a,b)=>b.ids.length-a.ids.length)
console.log(JSON.stringify({version,tableHash:hash(source),total:records.length,eligible:allowed.size,
 eligibleWithAge:eligible.filter(r=>r.ageGroup&&r.ageGroup!=='未标').length,
 fitted:models.size,uniquePositions:coords.size,indexLayouts:groups.size,
 vertexCounts:counts.size,unorderedLayouts:connectivity.size,degreeSignatures:degreeGroups.size,
 possibleMatches:[...degreeGroups.values()].filter(ids=>ids.length>1),layout},null,2))
