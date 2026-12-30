// Only simulated ties and settled encounters. Never infer a delivery
// from a destination, an exchanged glance or an uncommitted order.
export function relatedResidents(sim,actor){
 if(!actor||sim.byId.get(actor.uid)!==actor)return []
 const rows=new Map()
 function add(uid,kind,item=null,count=0){
  const other=sim.byId.get(uid)
  if(!other||actor===other)return
  if(!rows.has(uid))rows.set(uid,{uid,name:other.name,kind,item,count})
 }
 for(const e of sim.contacts(actor))add(e.uid,e.kind,e.item,e.count)
 const m=sim.social?.(actor)
 if(m?.peer)add(m.peer.uid,m.kind||'熟人')
 add(actor.relation,'相识')
 if(actor.rank)add(actor.biz?.owner?.uid,'所属店主')
 return [...rows.values()]
}
export function encounterLabel({kind,item,count,name}){
 return kind+' · '+name+(item?'　'+item:'')+(count>0?'　往来 '+count+' 次':'')
}
