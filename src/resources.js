// A lease pins one decoded value. Eviction never invalidates a live lease.
export function createResourcePool({load, budget=0, bytes=value=>value.byteLength, dispose=()=>{}}={}){
  if([load, bytes, dispose].some(fn=>typeof fn!=='function'))throw new TypeError('Expected resource callbacks')
  if(!Number.isSafeInteger(budget)||budget<0)throw new RangeError('Invalid byte budget')
  const entries=new Map(), idle=new Set()
  let resident=0,closed=false
  function discard(e){
    entries.delete(e.key)
    idle.delete(e)
    resident-=e.size
    dispose(e.value,e.key)
  }
  function trim(){
    for(const e of idle){
      if(!closed&&resident<=budget)break
      discard(e)
    }
  }
  function acquire(key){
    if(closed)throw Error('Resource pool closed')
    let e=entries.get(key)
    if(!e){
      const controller=new AbortController()
      e={key,controller,refs:0,ready:false}
      entries.set(key,e)
      e.promise=Promise.resolve().then(()=>{
        controller.signal.throwIfAborted()
        return load(key,controller.signal)
      }).then(value=>{
        try{
          const size=bytes(value,key)
          controller.signal.throwIfAborted()
          if(!Number.isSafeInteger(size)||size<0)throw new RangeError('Invalid resource size')
          e.size=size
        }catch(error){
          dispose(value,key)
          throw error
        }
        e.value=value
        e.ready=true
        resident+=e.size
        trim()
        return value
      }).catch(error=>{
        // A new request for the same key may already have started.
        if(entries.get(key)===e)entries.delete(key)
        throw error
      })
    }
    idle.delete(e)
    e.refs++
    let released=false
    function release(){
      if(released)return
      released=true
      if(--e.refs||entries.get(key)!==e)return
      if(!e.ready){
        entries.delete(key)
        e.controller.abort()
      }else{
        idle.add(e)
        trim()
      }
    }
    return {promise:e.promise,release}
  }
  function close(){closed=true;trim()}
  function stats(){return {entries:entries.size,idle:idle.size,bytes:resident}}
  return {acquire,stats,close}
}
