// Intents use xyz world positions. Resolve target IDs in the host, never in the renderer.
function point(p){
  if(!Array.isArray(p)||p.length!==3||!Array.from(p).every(Number.isFinite)) throw new TypeError('point')
  return p.slice()
}
export function createAbilities({emit=()=>{},resolve,sweep}={}){
  const live=new Map()
  let serial=0
  function send(type,s,extra={}){
    emit({type,id:s.id,caster:s.caster,ordinal:s.ordinal,target:s.target,
      position:s.position.slice(),payload:s.def.payload,...extra})
  }
  function end(s,reason){
    if(live.delete(s.id)) send('end',s,{reason})
  }
  function cast(caster,definition,intents,modifiers=[]){
    const def=modifiers.reduce((d,modify)=>modify(d),structuredClone(definition))
    const {delay=0,speed=0,duration=0,period=0}=def
    if(![delay,speed,duration,period].every(n=>Number.isFinite(n)&&n>=0)||
       (duration>0&&(period<1e-6||speed))) throw new RangeError('delivery')
    const shots=intents.map(({origin,position,target},ordinal)=>({
      caster,ordinal,target,def,position:point(origin),goal:point(position),
      delay,speed,duration,period,age:0,next:0,started:false
    }))
    return shots.map(s=>{
      s.id=++serial
      live.set(s.id,s)
      send('begin',s)
      return s.id
    })
  }
  function step(dt){
    if(!Number.isFinite(dt)||dt<=0||dt>1) throw new RangeError('dt')
    for(const s of live.values()){
      s.age+=dt
      if(s.age+1e-10<s.delay) continue
      const age=Math.max(0,s.age-s.delay)
      if(s.target!=null && resolve){
        const p=resolve(s.target)
        if(!p){end(s,'lost');continue}
        s.goal=point(p)
      }
      if(!s.started){send('release',s);s.started=true}
      const delta=s.goal.map((v,i)=>v-s.position[i]), distance=Math.hypot(...delta)
      const travel=s.speed?s.speed*Math.min(age,dt):distance
      const reached=travel+1e-9>=distance
      const to=reached?s.goal:s.position.map((v,i)=>v+travel*delta[i]/distance)
      const contact=sweep?.(s.position,to,s)
      s.position=contact?point(contact.position):to
      if(s.duration){
        while(s.next<=age+1e-9 && s.next<s.duration-1e-9){
          send('hit',s,{target:contact?.target??s.target})
          s.next+=s.period
        }
        if(age+1e-9>=s.duration) end(s,'complete')
      }else if(contact||reached){
        send('hit',s,{target:contact?.target??s.target})
        end(s,'complete')
      }else send('flight',s)
    }
  }
  function describe(s){
    return {id:s.id,caster:s.caster,target:s.target,ordinal:s.ordinal,started:s.started,
      phase:!s.started?'pending':s.duration?'active':'flight',age:s.age,
      position:s.position.slice(),payload:structuredClone(s.def.payload)}
  }
  return {
    cast,step,get size(){return live.size},
    inspect(id){const s=live.get(id);return s?describe(s):null},
    cancelWhere(predicate){
      const selected=Array.from(live.values()).filter(s=>predicate(describe(s)))
      for(const s of selected)end(s,'cancel')
      return selected.length
    },
    values:()=>live.values(),
    cancel(id){const s=live.get(id);if(s) end(s,'cancel')},
    clear(){for(const s of live.values()) end(s,'cancel')}
  }
}
