// The caller owns the clock and applies emitted events after each step.
function positive(n,label){
  if(!Number.isFinite(n)||n<=0) throw new RangeError(label)
  return n
}
function count(n,label){
  if(!Number.isSafeInteger(n)||n<1) throw new RangeError(label)
  return n
}

export function createStatuses(definitions, {target, emit=()=>{}, resistance=()=>0}={}){
  const active=new Map()
  let now=0
  for(const d of Object.values(definitions)){
    positive(d.duration,'duration')
    if(d.period!==undefined && positive(d.period,'period')<1e-6) throw new RangeError('period')
    if(d.limit!==undefined) count(d.limit,'limit')
  }
  function notify(type,s){emit({type,...s,target,time:now})}
  function remove(id,type='remove'){
    const s=active.get(id)
    if(!s) return false
    active.delete(id)
    notify(type,s)
    return true
  }
  function apply(id,{source,chain,intensity=1}={}){
    if(!Object.hasOwn(definitions,id)) throw new RangeError('status')
    const d=definitions[id], power=positive(intensity,'intensity')*(1-resistance(id,source))
    if(!Number.isFinite(power)) throw new RangeError('resistance')
    if(power<=0) return false
    const old=active.get(id)
    if(d.strongest && old?.intensity>power) return false
    for(const other of d.excludes??[]) remove(other,'transform')
    const s=active.get(id)??{id,start:now,next:now+(d.period??Infinity),layers:0}
    const layers=Math.min(d.limit??1,s.layers+1)
    const type=!s.layers?'apply':layers>s.layers?'stack':'refresh'
    Object.assign(s,{source,chain,layers,intensity:power,remaining:d.duration})
    active.set(id,s)
    notify(type,s)
    return true
  }
  return {
    apply,remove,
    get size(){return active.size},
    get time(){return now},
    get:id=>active.get(id),
    values:()=>active.values(),
    clear(){for(const id of active.keys()) remove(id)},
    allows(action){
      for(const id of active.keys()) if(definitions[id].blocks?.includes(action)) return false
      return true
    },
    multiplier(attribute){
      let factor=1
      for(const [id,s] of active) factor*=(definitions[id].multipliers?.[attribute]??1)**s.layers
      return factor
    },
    step(dt){
      if(positive(dt,'dt')>1) throw new RangeError('step too large')
      now+=dt
      for(const [id,s] of active){
        s.remaining-=dt
        const end=now+Math.min(s.remaining,0)
        while(s.next<=end+1e-9){
          notify('tick',s)
          s.next+=definitions[id].period
        }
        if(s.remaining<=1e-9) remove(id,'expire')
      }
    },
    save(){return {now,states:Array.from(active.values(),s=>({...s,next:Number.isFinite(s.next)?s.next:null}))}},
    restore(snapshot){
      const states=new Map()
      if(!Number.isFinite(snapshot.now)||snapshot.now<0) throw new RangeError('time')
      for(const s of snapshot.states){
        if(!Object.hasOwn(definitions,s.id)||states.has(s.id)) throw new RangeError('status')
        const d=definitions[s.id]
        if(count(s.layers,'layers')>(d.limit??1)||!Number.isFinite(s.start)||s.start>snapshot.now||
          (d.period && (!Number.isFinite(s.next)||s.next<=snapshot.now))) throw new RangeError('state')
        positive(s.remaining,'remaining')
        positive(s.intensity,'intensity')
        states.set(s.id,{...s,next:d.period?s.next:Infinity})
      }
      active.clear()
      now=snapshot.now
      for(const [id,s] of states) active.set(id,s)
    }
  }
}

// Each layer is a distinct support surface. Kind 0 is empty, ttl 0 is persistent.
export function createSurface(width,height,layers=1){
  const area=count(width,'width')*count(height,'height'), n=area*count(layers,'layers')
  const kind=new Uint16Array(n), ttl=new Float64Array(n), amount=new Float32Array(n)
  const active=new Set(), timed=new Set(), dirty=new Set(), sources=new Map()
  function index(x,y,layer=0){
    return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(layer)&&
      x>=0&&x<width&&y>=0&&y<height&&layer>=0&&layer<layers ? layer*area+y*width+x : -1
  }
  function set(i,value,{duration=0,depth=1,source}={}){
    if(!Number.isInteger(i)||i<0||i>=n||!Number.isInteger(value)||value<0||value>65535||
       !Number.isFinite(duration)||duration<0||!Number.isFinite(depth)||depth<0) throw new RangeError('cell')
    kind[i]=value
    amount[i]=value?depth:0
    ttl[i]=value?duration:0
    if(value) active.add(i)
    else active.delete(i)
    if(ttl[i]) timed.add(i)
    else timed.delete(i)
    if(value && source!==undefined) sources.set(i,source)
    else sources.delete(i)
    dirty.add(i)
  }
  return {width,height,layers,index,set,kind,amount,ttl,active,dirty,sources,
    neighbors(i,visit){
      if(i%width>0) visit(i-1)
      if(i%width<width-1) visit(i+1)
      if(i%area>=width) visit(i-width)
      if(i%area<area-width) visit(i+width)
    },
    step(dt,onExpire){
      positive(dt,'dt')
      for(const i of timed) if((ttl[i]-=dt)<=1e-9){
        const value=kind[i],source=sources.get(i)
        set(i,0)
        onExpire?.(i,value,source)
      }
    }
  }
}

// A continuous coverage layer independent of the discrete surface material.
export function createCoverageField({width,height,cell=1,origin=[0,0],bytes}){
  const length=count(width,'width')*count(height,'height')
  positive(cell,'cell')
  const [x0,y0]=origin
  bytes??=new Uint8Array(length)
  if(!(bytes instanceof Uint8Array)||bytes.length!==length||![x0,y0].every(Number.isFinite))
    throw RangeError('field')
  let dirty=null
  function mark(i,j){
    if(!dirty)dirty={left:i,right:i,bottom:j,top:j}
    dirty.left=Math.min(i,dirty.left);dirty.right=Math.max(i,dirty.right)
    dirty.bottom=Math.min(j,dirty.bottom);dirty.top=Math.max(j,dirty.top)
  }
  return {
    bytes,
    clear(){bytes.fill(0);mark(0,0);mark(width-1,height-1)},
    takeDirty(){const box=dirty;dirty=null;return box},
    sample(x,y){
      const i=Math.floor((x-x0)/cell),j=Math.floor((y-y0)/cell)
      return i>=0&&i<width&&j>=0&&j<height?bytes[j*width+i]/255:0
    },
    stamp(x,y,{along,across,strength,angle=0}){
      positive(along,'along');positive(across,'across')
      if(![x,y,angle,strength].every(Number.isFinite)||strength<0||strength>1)throw RangeError('stamp')
      const cx=(x-x0)/cell-.5,cy=(y-y0)/cell-.5,r=Math.max(along,across)/cell
      const c=Math.cos(angle),s=Math.sin(angle)
      for(let j=Math.max(0,Math.floor(cy-r));j<=Math.min(height-1,cy+r);j++){
        for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(width-1,cx+r);i++){
          const u=((i-cx)*c+(j-cy)*s)*cell/along,v=((j-cy)*c-(i-cx)*s)*cell/across
          const q=u*u+v*v,k=j*width+i
          if(q>=1)continue
          const amount=Math.round((255-bytes[k])*strength*(1-q))
          if(amount){bytes[k]+=amount;mark(i,j)}
        }
      }
    }
  }
}

// One generation per step. Rules are selected at dispatch against live state.
export function createReactions(rules,{budget=512,maxDepth=32}={}){
  count(budget,'budget')
  count(maxDepth,'maxDepth')
  const table=new Map()
  for(const r of rules){
    if(!table.has(r.type)) table.set(r.type,[])
    table.get(r.type).push(r)
  }
  for(const list of table.values()) list.sort((a,b)=>(b.priority??0)-(a.priority??0))
  let queue=[],seen=new Set(),sequence=0,dropped=0,running=false
  function enqueue(event,parent){
    const depth=parent?parent.depth+1:0
    if(depth>maxDepth||queue.length>=budget){dropped++;return false}
    if(event.key!==undefined){
      if(seen.has(event.key)) return false
      seen.add(event.key)
    }
    queue.push({...event,depth,chain:parent?.chain??event.chain??++sequence,source:event.source??parent?.source})
    return true
  }
  return {
    push:event=>enqueue(event),
    get dropped(){return dropped},
    get pending(){return queue.length},
    step(context){
      if(running) throw Error('reaction reentry')
      running=true
      const batch=queue
      queue=[]
      seen=new Set()
      let fired=0
      try{
        batch.sort((a,b)=>(b.priority??0)-(a.priority??0))
        for(const event of batch){
          const rule=table.get(event.type)?.find(r=>!r.when||r.when(event,context))
          if(rule){
            rule.run(event,child=>enqueue(child,event),context)
            fired++
          }
        }
      }finally{running=false}
      return fired
    }
  }
}
