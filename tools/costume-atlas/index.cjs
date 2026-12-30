const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict')
function inspect(file){
 const fd=fs.openSync(file,'r')
 try{
  let chunk
  if(file.endsWith('.glb')){
   const header=Buffer.alloc(20)
   fs.readSync(fd,header)
   assert.equal(header.toString('ascii',0,4),'glTF')
   assert.equal(header.readUInt32LE(4),2)
   assert.equal(header.readUInt32LE(8),fs.fstatSync(fd).size)
   assert.equal(header.toString('ascii',16,20),'JSON')
   chunk=Buffer.alloc(header.readUInt32LE(12))
   assert.equal(fs.readSync(fd,chunk),chunk.length)
  }else chunk=fs.readFileSync(fd)
  const g=JSON.parse(chunk),parts=(g.meshes||[]).flatMap(m=>m.primitives)
  const external=[...g.buffers||[],...g.images||[]].map(r=>r.uri).filter(u=>u&&!u.startsWith('data:'))
  const triangles=parts.reduce((n,p)=>{
   assert.equal(p.mode??4,4)
   return n+g.accessors[p.indices??p.attributes.POSITION].count/3
  },0)
  return {triangles,parts:parts.length,weighted:parts.filter(p=>p.attributes.JOINTS_0!=null&&p.attributes.WEIGHTS_0!=null).length,
    skins:(g.skins||[]).map(s=>s.joints.length),animationCount:g.animations?.length||0,external}
 }finally{fs.closeSync(fd)}
}
function audit(root){
 const seen=new Map(),groups=[]
 function add(f){
  const name=path.relative(root,f)
  if(!seen.has(name)){
   const info=fs.existsSync(f)?{bytes:fs.statSync(f).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')}:{missing:true}
   seen.set(name,{name,...info})
  }
  return name
 }
 function folder(title,sub,pattern){
  const base=path.join(root,sub)
  for(const file of fs.readdirSync(base).filter(f=>pattern.test(f))){
   const absolute=path.join(base,file),r=inspect(absolute)
   r.external=r.external.map(u=>add(path.resolve(base,decodeURIComponent(u))))
   groups.push({title,file:add(absolute),...r})
  }
 }
 const index='历史人物模型一览.csv'
 add(path.join(root,index))
 for(const line of fs.readFileSync(path.join(root,index),'utf8').split(/\r?\n/)){
  if(!line.startsWith('仁王1,'))continue
  for(const id of new Set(line.match(/a10_\d+/g))){
   folder('仁王一代 · '+line.split(',')[1], 'models/'+id,/\.gltf$/)
  }
 }
 folder('仁王一代 · 动作','motion_lab/starter',/^combat.*\.glb$/)
 folder('仁王二代 · 藤吉郎','nioh2/tokichiro',/_skin\.glb$/)
 folder('仁王二代 · 人物样本','nioh2/people',/^npc_.*\.glb$/)
 for(const f of ['motion_lab/starter/guide.csv','nioh2/tokichiro/forms.csv','nioh2/people/parts.csv'])add(path.join(root,f))
 return {groups,files:[...seen.values()]}
}
function join(records,prior,kits){
 // Item IDs are not unique in some XML files. Compare rows in source order.
 assert.equal(prior.length,records.items.length)
 const projected=records.items.map(({levels,parts,...r})=>({...r,parts:parts.map(({weights,vertices,...p})=>p)}))
 assert.deepEqual(projected,prior)
 const oldKeys=new Set(kits.map(s=>s.mod+'/'+s.key))
 const all=records.sets.map(({image,source,civil,...s})=>s)
 assert.deepEqual(all.filter(s=>oldKeys.has(s.mod+'/'+s.key)),kits)
 const lookup=new Map()
 for(const r of records.items){
  const id=r.mod+'/'+r.id
  if(lookup.has(id))assert.equal(lookup.get(id).mesh,r.mesh)
  lookup.set(id,r)
  if(r.parts.length)assert.equal(r.parts.reduce((n,p)=>n+p.faces,0),r.lod[r.levels.indexOf(0)])
 }
 for(const kit of all)for(const id of kit.items)assert(lookup.get(kit.mod+'/'+id)?.parts.length,id)
}
module.exports={inspect,join}
if(require.main===module){
 const [folder,source]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync(path.join(folder,f),'utf8'))
 const records=read('records.json')
 join(records,read('../resolved.json'),read('../sets.json'))
 const details=audit(source)
 fs.writeFileSync(path.join(folder,'sources.json'),JSON.stringify(details),{flag:'wx'})
 console.log(details.groups.length,details.files.length,details.files.filter(f=>f.missing).length)
}
