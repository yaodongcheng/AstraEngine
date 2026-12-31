// Face ids and wardrobe ids are independent of the six motion/body profiles.
// Reserve the first six shop subjects for the existing dialogue and camera cuts.
export function shijoRoster(pool,count){
 const first=count*2/3+1
 const byId=new Map()
 const outfits=new Set()
 const issued={M:0,F:0,C:0}
 const unused=pool.faces.slice()
 // Interleave source families even at 18 people.
 unused.sort((a,b)=>(a.model*31%53)-(b.model*31%53))
 const choices=['头具','上身','下身','鞋子']
 function select(a,k,travelling){
  if(byId.has(a.id))return byId.get(a.id)
  const fixed=a.id>=first&&a.id<first+6
  let person
  if(fixed){
   const model=a.id-first
   person={model,code:pool.base[model],group:model>=4?'C':model%2?'F':'M',fitted:true}
  }else{
   const childOK=['行走','小跑','交谈','观察'].includes(a.motion)
   const prefer=k>=4&&childOK?'C':k%2?'F':'M'
   const index=[prefer,...(a.motion==='小跑'?['C']:[]),'M','F',...(childOK?['C']:[])].map(group=>unused.findIndex(x=>x.group===group)).find(i=>i>=0)
   if(index==null)throw Error('No compatible face for '+a.id)
   person=unused.splice(index,1)[0]
  }
  const {model,code,group,fitted}=person
  const kind=fixed?model:group==='C'?4+(model%2):group==='F'?(k===3?3:1):(k===2?2:0)
  const candidates=choices.map((_,slot)=>pool.pieces.filter(p=>!p.manual&&p.group===group&&p.slot===slot))
  if(group==='F'&&!fitted)candidates[0].push({code:pool.base[3],label:'拢发'},{code:pool.base[1],label:'软帽'})
  if(fitted)candidates[0].unshift({code,label:'原头饰'})
  const compatible=group==='C'?[4,5]:group==='M'?[0,2]:[1,3]
  for(const slot of [1,2]){
   for(const profile of compatible)candidates[slot].push({code:'base'+profile,label:['蓝袴','粉衣','灰衣','米衣','蓝童衣','红童衣'][profile]})
   candidates[slot].push({code:'woven',label:'织丰'})
  }
  if(group==='C'){
   for(const profile of compatible)candidates[3].push({code:'base'+profile,label:profile===4?'男童鞋':'女童鞋'})
  }else candidates[3].push({code:'town',label:'町鞋'})
  const gear=candidates.map((list,i)=>list[(model*[5,5,7,11][i]+Math.floor(model/3)+i)%list.length].code)
  if(fitted)gear[0]=code
  else gear[0]=candidates[0][issued[group]++%candidates[0].length].code
  if(fixed){
   gear[1]=gear[2]='base'+model
   gear[3]=group==='C'?'base'+model:'town'
  }else{
   // Do not issue the exact same ensemble twice. Keep the fitted hairline.
   for(const i of [3,2,1,0]){
    if(!outfits.has(gear.join('/')))break
    for(const item of candidates[i]){
     gear[i]=item.code
     if(!outfits.has(gear.join('/')))break
    }
   }
  }
  outfits.add(gear.join('/'))
  for(const p of pool.pieces)if(p.manual&&p.group===group)candidates[p.slot].push(p)
  const result={kind,faceId:model,identity:code,gear,candidates,initialGear:gear.slice()}
  if(!fixed){
   const dyes=[[.23,.32,.40],[.55,.37,.26],[.39,.46,.34],[.32,.29,.34],[.60,.51,.38],
    [.38,.43,.49],[.32,.39,.38],[.51,.30,.28],[.52,.46,.45],[.67,.61,.49],[.44,.43,.36]]
   result.streetDye=[...dyes[(model*7)%dyes.length].map(v=>v*1.72),.53]
   result.trousers=[...dyes[(model*3+2)%dyes.length].map(v=>v*1.34),.74]
  }
  byId.set(a.id,result)
  return result
 }
 return select
}

export function shijoWear(a,slot,code){
 if(!a.candidates[slot]?.some(item=>item.code===code))throw RangeError('Incompatible garment')
 a.gear[slot]=code
 // Cloth dye and the old stage controller still read these three flags.
 a.suit=[+(a.gear[1]!=='woven'),+(a.gear[2]!=='woven'),+(a.gear[2]!=='woven')]
}

export function shijoWorn(m,a){
 if(m.wear)return a.gear[m.wear[0]]===m.wear[1]
 if(m.part===14)return a.kind===m.model
 return m.model==null||m.model===a.faceId
}

// Keep the six fitted meshes and all reference animation streams unmodified.
export function shijoAttach(input,pool,surfaces){
 for(const m of input.meshes){
  if(m.part===5)m.wear=[3,'town']
  if(m.part===15)m.wear=[3,'base'+m.model]
  if(m.slot!=null)m.wear=[m.slot===0?1:2,m.variant?'base'+m.model:'woven']
  if(m.part===0||m.part===6)m.wear=[0,pool.base[m.model]]
 }
 const offset=input.maps.length,detail=surfaces.normals.length
 const neutral=new Map()
 for(const m of pool.meshes)if(m.part===1)neutral.set(m.donor,m.texId)
 const clean={'npc219_00':'npc301_00','npc217_00':'npc156_00','npc216_00':'npc152_00'}
 for(const m of pool.meshes){
  if(m.part===1&&clean[m.donor])m.texId=neutral.get(clean[m.donor])
  m.texId+=offset
  input.meshes.push(m)
  surfaces.slots.push(m.detail!=null?m.detail+detail:-1)
 }
 surfaces.occlusion.push(...pool.occlusion)
 input.maps.push(...pool.maps)
 surfaces.normals.push(...pool.normals)
 input.pool={base:pool.base,faces:pool.faces,pieces:pool.pieces,offset,detail}
 return input
}
