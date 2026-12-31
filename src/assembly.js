// Compile the immutable part catalogue once. Asset handles stay opaque and
// shared. A selection contains only ids, so no GPU state enters a save.
export function compileAssembly({rig, slots, required=[], sockets={}, items}){
  const name=x=>typeof x==='string'&&x.length>0
  function check(value,why){
    if(!value)throw new TypeError('Assembly: '+why)
  }
  function keys(list,label){
    check(Array.isArray(list)&&list.every(name)&&new Set(list).size===list.length,label)
    return Object.freeze([...list])
  }
  check(name(rig),'rig')
  const order=keys(slots,'slots'), mandatory=keys(required,'required')
  const table=new Map(), anchors=Object.freeze({...sockets})
  for(const slot of mandatory)check(order.includes(slot),'unknown required '+slot)
  for(const [id,anchor] of Object.entries(anchors))
    check(name(id)&&(name(anchor)||Number.isInteger(anchor)&&anchor>=0),'socket '+id)
  for(const item of items){
    const {id,slot,parts,mask=0}=item
    check(name(id)&&!table.has(id),'duplicate or invalid id '+id)
    check(order.includes(slot),'slot '+slot)
    check((item.rig??rig)===rig,'rig mismatch '+id)
    check(Number.isInteger(mask)&&mask>=0&&mask<=0xffffffff,'mask '+id)
    const hide=keys(item.hide??[],'hide '+id)
    for(const other of hide)check(order.indexOf(other)>order.indexOf(slot),'hide order '+other)
    const uses=keys(item.uses??[],'uses '+id)
    for(const key of uses)check(Object.hasOwn(anchors,key),'socket '+key)
    check(Array.isArray(parts)&&parts.length&&parts.every(p=>p!=null),'parts '+id)
    table.set(id,Object.freeze({id,slot,mask,hide,uses,parts:Object.freeze([...parts])}))
  }
  function dress(selection){
    check(selection&&typeof selection==='object'&&!Array.isArray(selection),'selection')
    for(const slot of Object.keys(selection))check(order.includes(slot),'unknown slot '+slot)
    const worn=Object.create(null),hidden=new Set(),occupied=new Set(),visible=[],parts=[]
    let mask=0
    for(const slot of order){
      const id=Object.hasOwn(selection,slot)?selection[slot]:null
      if(id==null){check(!mandatory.includes(slot),'missing '+slot);continue}
      const item=table.get(id)
      check(item?.slot===slot,'invalid '+slot+' item '+id)
      worn[slot]=id
      if(hidden.has(slot))continue
      for(const key of item.uses){
        check(!occupied.has(key),'occupied '+key)
        occupied.add(key)
      }
      for(const key of item.hide)hidden.add(key)
      mask=(mask|item.mask)>>>0
      visible.push(item)
      parts.push(...item.parts)
    }
    Object.freeze(worn)
    return Object.freeze({rig,worn,mask,sockets:anchors,visible:Object.freeze(visible),
      parts:Object.freeze(parts),change:patch=>dress({...worn,...patch})})
  }
  return dress
}
