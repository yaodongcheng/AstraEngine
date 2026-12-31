// Inspect the local release, including the separate resident pack and source files.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {gunzipSync}=require('node:zlib')
const {shijoAttach,shijoWorn,shijoRoster,shijoWear}=require('./shijo-roster.js')
const {streetPeople}=require('./street-people.js'),{travellerKind}=require('./shijo-life.js')
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex')
const read=name=>fs.readFileSync(path.join(root,name))
const parse=file=>JSON.parse(read(file))
assert.match(process.argv[2],/^r\d+[a-z]?$/)
const root=path.resolve(__dirname,'../../ResourceLibrary/reference/studies/kyoto-cast-local',process.argv[2])
const models='../../../../characters/jp-sengoku/packages/general-1.1.0/'
const manifest=parse('manifest.json')
const table=new Map(parse(models+'Metadata/角色表.json').characters.map(r=>[r.id,r]))
const people=read('京之町.html').toString(),raw=read('residents.js').toString()
assert.equal(sha(people),manifest.html)
assert.equal(sha(raw),manifest.pack)
assert(people.includes('<script src="residents.js"></script>'))
const pool=JSON.parse(raw.slice('window.shijoPool='.length,-2))
assert.deepEqual(pool.faces,manifest.faces)
assert.deepEqual(pool.pieces,manifest.pieces)
const baseline=read('../r84/京之町.html').toString()
assert.equal(sha(baseline),'2543751a288ccc878cf3d06bed9802a5d491f0aadc663de4915257a6727e4f42')
const data=people.split('const people=await actorRenderer(shijoAttach(')[1].split(',window.shijoPool,shijoSurfaces)')[0]
assert.equal(sha(data),sha(baseline.split('const people=await actorRenderer(')[1].split(',anim)')[0]))
for(const [key,r] of Object.entries(manifest.voices))assert.equal(sha(read('voice/'+key+'.mp3')),r.sha256)
for(const id of [...pool.base,...Object.keys(pool.sources),...pool.candidates]){
 const r=table.get(id)
 assert(r&&r.identityGroup!=='历史人物'&&!r.person,id)
 if(pool.sources[id]){
  const src=pool.sources[id],slot=r.models[0]
  assert.equal(src.path,slot.entries[0])
  assert.equal(src.sha256,slot.files.find(f=>f.path===src.path).sha256)
  assert.equal(src.sha256,sha(read(models+src.path)))
 }
}
const surface=JSON.parse(people.split('const shijoSurfaces=')[1].split('\n')[0])
const page=shijoAttach(JSON.parse(data),pool,surface)
assert.equal(page.library.manifest.clips.length,49)
const heads=new Set(),positions=new Set()
function unpack(m,k,T){
 const buf=gunzipSync(Buffer.from(m[k],'base64'))
 return new T(buf.buffer,buf.byteOffset,buf.length/T.BYTES_PER_ELEMENT)
}
for(const [i,m] of page.meshes.entries()){
 if(m.part===1){
  heads.add(m.model)
  const v=unpack(m,'v',Float32Array)
  positions.add(sha(v.filter((_,i)=>i%12<3)))
  assert(m.muscles&&m.lids)
 }
 if(!m.donor)continue
 assert(pool.sources[m.donor]&&page.maps[m.texId])
 assert.equal(unpack(m,'v',Float32Array).length,12*m.count)
 assert(unpack(m,'i',Uint16Array).every(k=>k<m.count))
 const w=unpack(m,'w',Float32Array),j=unpack(m,'j',Uint8Array)
 assert.equal(j.length,w.length)
 for(let t=0;t<w.length;t+=m.width){
  let total=0
  for(let k=t;k<t+m.width;k++){total+=w[k];assert(j[k]<68)}
  assert(Math.abs(total-1)<.0001)
 }
 if(surface.slots[i]>=0)assert(surface.normals[surface.slots[i]])
 if(surface.occlusion[i])assert.equal(gunzipSync(Buffer.from(surface.occlusion[i],'base64')).length,m.count)
}
assert.equal(heads.size,54)
assert.equal(positions.size,54)
for(const n of [18,36,54]){
 const select=shijoRoster(pool,n)
 const sim=streetPeople(page.library.manifest,()=>0,()=>true,n,{pool,forStreet:()=>({
  traveller:travellerKind,sourced:true,assign:(a,k)=>Object.assign(a,select(a,k))})})
 const seen=new Set(),outfits=new Set()
 let options=0
 for(const a of sim.actors){
  seen.add(a.identity)
  outfits.add(a.gear.join('|'))
  assert(!a.gear.includes('J2-a01_1429'))
  assert.equal(page.meshes.filter(m=>m.part===1&&shijoWorn(m,a)).length,1)
  for(const [i,items] of a.candidates.entries()){
   for(const {code} of items){
    shijoWear(a,i,code)
    const drawn=page.meshes.filter(m=>m.wear?.[0]===i&&shijoWorn(m,a))
    assert(drawn.length>0&&drawn.every(m=>m.wear[1]===code),a.identity+' '+i+' '+code)
    options++
   }
   shijoWear(a,i,a.initialGear[i])
  }
 }
 assert.equal(seen.size,n);assert.equal(outfits.size,n)
 console.log(n,'unique identities and outfits,',options,'slot options checked')
}
console.log(positions.size,'unique heads,',pool.pieces.length,'imported pieces, 49 clips, source hashes and weights verified')
