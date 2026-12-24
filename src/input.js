// Age only when the host advances the relevant gameplay clock.
export function createCommandBuffer({capacity=1,compare=()=>0}={}){
  if(!Number.isSafeInteger(capacity)||capacity<1||typeof compare!=='function')throw RangeError('queue')
  const items=[]
  let seq=0
  return {
    get length(){return items.length},
    get first(){return items[0]?.value},
    push(value,ttl=Infinity,{replace=false,inclusive=false}={}){
      if(typeof ttl!=='number'||!(ttl>=0))throw RangeError('ttl')
      if(replace)items.length=0
      const entry={value,age:0,seq:seq++,ttl,inclusive}
      items.push(entry)
      items.sort((a,b)=>compare(a.value,b.value)||a.seq-b.seq)
      if(items.length>capacity)return items.pop()!==entry
      return true
    },
    advance(dt,valid){
      if(!Number.isFinite(dt)||dt<0)throw RangeError('time')
      for(let i=items.length-1;i>=0;i--){
        const e=items[i]
        e.age+=dt
        if((e.inclusive?e.age>e.ttl:e.age>=e.ttl)||(valid&&!valid(e.value)))items.splice(i,1)
      }
    },
    consume(accept){
      for(const e of items)if(accept(e.value,e.age)){
        const index=items.indexOf(e)
        if(index!==-1)items.splice(index,1)
        return true
      }
      return false
    },
    some(fn){return items.some(e=>fn(e.value,e.age))},
    values(){return items.map(e=>e.value)},
    clear(){items.length=0}
  }
}
export function radialStick(x=0,y=0,deadZone=.15){
  if(![x,y,deadZone].every(Number.isFinite)||deadZone<0||deadZone>=1)throw RangeError('stick')
  const size=Math.hypot(x,y)
  if(size<=deadZone)return [0,0]
  const gain=Math.min(1,(size-deadZone)/(1-deadZone))/size
  return [gain*x,gain*y]
}
export function triggerPressed(value,held,down=.36,up=.22){
  if(![value,down,up].every(Number.isFinite)||up<0||down>1||down<up)throw RangeError('trigger')
  return value>(held?up:down)
}
