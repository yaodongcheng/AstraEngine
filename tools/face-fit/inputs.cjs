// The actor packs are data. Never execute their inline scripts to read a mesh.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sha=data=>require('node:crypto').createHash('sha256').update(data).digest('hex')
const lib=path.resolve(__dirname,'../../ResourceLibrary')
const root=path.join(lib,'reference/studies/kyoto-cast-local')
function read(file,hash){
 const b=fs.readFileSync(path.join(root,file))
 if(hash)assert.equal(sha(b),hash,file)
 return b.toString()
}
function extract(version){
 assert.match(version,/^r\d+[a-z]?$/)
 const dir=path.join(root,version)
 assert(!fs.existsSync(dir),'Use a fresh research directory')
 const table=fs.readFileSync(path.join(lib,'characters/jp-sengoku/packages/general-1.1.0/Metadata/角色表.json'))
 assert.equal(sha(table),'9a0ad6f43075662a291f69d1beee93bbcf681041c4891aebb7d7df30148c9577')
 const allowed=new Set(JSON.parse(table).characters.filter(r=>!r.person&&r.identityGroup!=='历史人物').map(r=>r.id))
 const page=read('r120/京之町.html','b73d04df73c31ba1c7fd99e7a85fbe5d6d6b36c6b891cb4dab06c05e4558d1cc')
 const base=JSON.parse(page.split('const people=await actorRenderer(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0])
 const pool=JSON.parse(read('r120/residents.js','1c1371f990206b429aa7a9bf799d29c0f70e62fff5ab1a377cfd185b789163f7').slice('window.shijoPool='.length,-2))
 assert.deepEqual(pool.candidates.slice().sort(),[...allowed].sort())
 const ids=[...pool.base,pool.faces.find(f=>f.model===10).code]
 assert.deepEqual(ids,['J2-a11_0014','J2-a11_0038','J2-a11_0042','J2-a11_0040','J1-a10_0828','J1-a10_0830','J2-a11_0046'])
 assert(ids.every(id=>allowed.has(id)))
 const meshes=base.meshes.concat(pool.meshes)
 const skin=(list,model)=>{
  const parts=list.filter(m=>m.part===1&&m.model===model)
  assert.equal(parts.length,1)
  const {v,i,shape,sourceMesh,count}=parts[0]
  return {model,sourceMesh,count,shape,v,i}
 }
 const samples=ids.map((id,k)=>({id,...skin(meshes,k===6?10:k)}))
 const raw=read('r96/portrait.js','5ff44fc258cd42aee48e48742380217154bd81157963bad70a5c70b8191147f3')
 const portrait=JSON.parse(raw.split('})(window.shijoPool,')[1].split(');')[0])
 fs.mkdirSync(dir)
 fs.writeFileSync(path.join(dir,'library.json'),JSON.stringify(samples))
 fs.writeFileSync(path.join(dir,'challenge.json'),JSON.stringify({id:'r96',...skin(portrait.meshes,54)}))
}
module.exports={root,read,sha}
if(require.main===module)extract(process.argv[2])
