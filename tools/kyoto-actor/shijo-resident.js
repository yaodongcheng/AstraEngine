// Texture slots refer to the final roster after shijoAttach's face substitutions.
// Keep every worn part ready for camera cuts, even while outside the frustum.
export function streetMapSlots(meshes,actors,offset,worn){
 const slots=new Set([3])
 for(const m of meshes){
  if(!actors.some(a=>worn(m,a)))continue
  slots.add(m.texId??m.part)
  if(m.normalSlot>=0)slots.add(offset+m.normalSlot)
 }
 return slots
}

// Prepare missing records while the previous crowd keeps drawing. Publish the
// new bindings and costumes together, then release unreferenced GPU objects.
export function streetMapStore(resolve,load,dispose,publish,stats){
 let current=new Map(),tail=Promise.resolve()
 Object.assign(stats,{mapLoads:0,mapFrees:0,mapPeak:0,mapCount:0,textureBytes:0})
 async function change(plan){
  const request=plan()
  if(!request)return
  const refs=new Map([...request.slots].map(slot=>[slot,resolve(slot)]))
  const keep=new Set(refs.values())
  const missing=[...keep].filter(id=>!current.has(id)),added=new Map()
  let bytes=stats.textureBytes
  try{
   for(let i=0;i<missing.length;i+=8){
    const results=await Promise.allSettled(missing.slice(i,i+8).map(async id=>{
     const record=await load(id)
     added.set(id,record)
     bytes+=record.bytes
     stats.mapPeak=Math.max(stats.mapPeak,bytes)
    }))
    const failed=results.find(x=>x.status==='rejected')
    if(failed)throw failed.reason
   }
  }catch(error){
   for(const r of added.values())dispose(r)
   throw error
  }
  const next=new Map([...keep].map(id=>[id,current.get(id)??added.get(id)]))
  publish(new Map([...refs].map(([slot,id])=>[slot,next.get(id)])))
  for(const [id,r] of current)if(!keep.has(id)){
   dispose(r);bytes-=r.bytes;stats.mapFrees++
  }
  current=next
  stats.textureBytes=bytes
  stats.mapCount=current.size
  stats.mapLoads+=added.size
  request.commit()
 }
 return plan=>{
  const task=tail.then(()=>change(plan))
  tail=task.catch(()=>{})
  return task
 }
}

// Keep the original roster, poses and camera until the selected outfit is ready.
// Evaluate changes in input order so fast changes to two slots both survive.
export function streetOutfitChange(sim,people,person,changes,refresh){
 return people.reside(()=>{
  if(!sim.actors.includes(person))return null
  const draft={...person,gear:person.gear.slice()}
  for(const [i,code] of changes)shijoWear(draft,i,code)
  return {actors:sim.actors.map(a=>a===person?draft:a),commit(){
   person.gear=draft.gear
   person.suit=draft.suit
  }}
 }).finally(refresh)
}
