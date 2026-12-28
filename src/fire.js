// Host injects the elements and navigation primitives. Coordinates and time are in host units.
function positive(x){
  if(!Number.isFinite(x)||x<=0)throw RangeError('positive value')
  return x
}
function unit(x){
  if(!Number.isFinite(x)||x<0||x>1)throw RangeError('fraction')
  return x
}
function point(p){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw RangeError('position')
  return p
}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}

export function createFireWorld({sites,materials,wind=[0,0],range=12,dt=.1,drying=20,
  transfer=.35,transmit=()=>1,emit=()=>{}},{createSurface,createReactions,createSpatialGrid}){
  positive(dt);positive(drying);positive(transfer)
  const grid=createSpatialGrid(positive(range)),field=createSurface(sites.length,1)
  const burning=new Set(),active=new Set(),incoming=new Map(),neighbors=new Map()
  let tick=0,radius=0,wx,wy
  function setWind(x,y){
    const length=Math.hypot(x,y)
    if(!Number.isFinite(length))throw RangeError('wind')
    wx=x/Math.max(1,length);wy=y/Math.max(1,length)
  }
  setWind(...wind)
  const states=sites.map((site,i)=>{
    const {x,y,material,width=0,depth=0,moisture=0}=point(site)
    const m=materials[material]
    if(!Object.hasOwn(materials,material)||!m||![width,depth,m.duration].every(n=>Number.isFinite(n)&&n>=0))
      throw RangeError('site')
    grid.add(x,y,i)
    radius=Math.max(radius,Math.hypot(width,depth)*.5)
    if(moisture)active.add(i)
    return {i,x,y,w:width*.5,h:depth*.5,threshold:positive(m.threshold??1),
      growth:positive(m.growth??3),output:positive(m.output??1),duration:m.duration,
      fuel:m.duration,heat:0,moisture:unit(moisture),power:0,steam:0,start:-1,end:-1,
      hits:0,wet:-1,damage:0,stage:'cold',from:null}
  })
  function record(s){
    field.set(s.i,s.power>0?1:s.duration&&!s.fuel?2:s.moisture?3:0,
      {depth:s.power||s.moisture,source:s.from})
  }
  for(const i of active)record(states[i])
  // Cache only geometry. Wind, barriers and wetness are live inputs.
  function nearby(a){
    if(neighbors.has(a.i))return neighbors.get(a.i)
    const list=[]
    grid.visit(a.x,a.y,range+radius+Math.hypot(a.w,a.h),i=>{
      const b=states[i]
      if(a===b||!b.duration)return
      const x=b.x-a.x,y=b.y-a.y,length=Math.hypot(x,y)||1
      const gap=Math.hypot(Math.max(0,Math.abs(x)-a.w-b.w),Math.max(0,Math.abs(y)-a.h-b.h))
      if(gap<range)list.push({b,x:x/length,y:y/length,strength:1-gap/range})
    })
    neighbors.set(a.i,list)
    return list
  }
  function event(type,s,source){emit({type,tick,i:s.i,source})}
  function stop(s,source){
    burning.delete(s.i);s.end=tick;s.power=0;s.heat=0
    s.stage=s.fuel?'quenched':'spent'
    event(s.stage,s,source)
  }
  const queue=createReactions([
    {type:'water',run:({i,amount,source})=>{
      const s=states[i]
      active.add(i);s.wet=tick;s.hits++
      s.steam=Math.min(1,s.steam+Math.min(amount,s.power+s.heat/s.threshold))
      s.moisture=Math.min(1,s.moisture+amount)
      s.heat=Math.max(0,s.heat-amount*s.threshold)
      if(s.power>0){
        s.power=Math.max(0,s.power-amount)
        if(!s.power)stop(s,source)
      }
      record(s);event('water',s,source)
    }},
    {type:'heat',run:({i,amount,source})=>{
      const s=states[i]
      if(!s.fuel||s.power||s.moisture>=.5)return
      active.add(i)
      s.heat+=amount*(1-s.moisture)
      if(s.heat>=s.threshold){
        s.start=tick;s.end=-1;s.power=.05;s.heat=0;s.from=source
        s.stage='growing';burning.add(i);record(s);event('ignite',s,source)
      }
    }}
  ],{budget:Math.max(512,sites.length*3)})
  function send(type,i,amount,source){
    if(!Number.isInteger(i)||!states[i])throw RangeError('site index')
    return queue.push({type,i,amount:positive(amount),source,priority:type==='water'?1:0})
  }
  function step(){
    tick++
    // Queue heat together with external events. Water always has priority.
    for(const [i,h] of incoming)send('heat',i,h.sum,h.source)
    incoming.clear()
    queue.step()
    for(const i of active){
      const a=states[i]
      a.steam=Math.max(0,a.steam-dt/3.6)
      if(a.moisture){
        a.moisture=Math.max(0,a.moisture-dt/drying)
        if(!a.power)record(a)
      }
      if(!a.power){
        a.heat=Math.max(0,a.heat-dt*.01*a.threshold)
        if(!a.heat&&!a.moisture&&!a.steam)active.delete(i)
        continue
      }
      a.fuel=Math.max(0,a.fuel-dt*a.power)
      a.damage=1-a.fuel/a.duration
      if(!a.fuel){stop(a,i);record(a);continue}
      a.power=Math.min(1,a.power+dt*(1-a.moisture*2)/a.growth,a.fuel/dt)
      if(a.power<=0){stop(a,i);record(a);continue}
      a.stage=a.damage>.85?'fading':a.power<.8?'growing':'burning'
      if(a.stage==='fading')a.power=Math.min(a.power,Math.sqrt((1-a.damage)/.15))
      record(a)
      for(const {b,x,y,strength} of nearby(a)){
        if(!b.fuel||b.power||b.moisture>=.5)continue
        const flow=dt*transfer*a.output*a.power*strength*(1+.72*(wx*x+wy*y))*unit(transmit(i,b.i))
        if(flow<=0)continue
        let h=incoming.get(b.i)
        if(!h)incoming.set(b.i,h={sum:0,peak:0})
        h.sum+=flow
        if(flow>h.peak){h.peak=flow;h.source=i}
      }
    }
  }
  return {field,states,burning,active,step,setWind,dt,get tick(){return tick},
    get dropped(){return queue.dropped},
    ignite:(i,source)=>send('heat',i,states[i]?.threshold,source),
    heat:(i,amount,source)=>send('heat',i,amount,source),
    water:(i,amount=1,source)=>send('water',i,amount,source)}
}

// Select effects without owning shaders, particle assets or scene coordinates.
export function fireAppearance(state,{surface='wall',delay=0,flammable=true}={}){
  const profile={wall:'plume',beam:'lateral',floor:'low',roof:'updraft',fabric:'flicker'}[surface]
  if(typeof profile!=='string'||!Number.isFinite(delay)||delay<0)throw RangeError('surface')
  const intensity=flammable?state.power*Math.min(1,Math.max(0,(state.damage-delay)*10)):0
  return {profile,intensity,steam:state.steam,soot:state.damage,wet:state.moisture}
}

// Step after the world. Route returns walkable waypoints ending at a service position,
// or null if unreachable. Reservations last through filling and delivery respectively.
export function createFireResponse(world,{people,wells,route,sight=50,speed=4,
  fill=3.45,aim=1.55,recover=.8,bucket=.65,canHelp=()=>true,canSee=()=>true,
  escape=()=>null,canMove=()=>true}){
  for(const v of [sight,speed,fill,aim,recover,bucket])positive(v)
  wells.forEach(point)
  const agents=people.map((p,id)=>({...point(p),id,mode:'idle',since:0,angle:0,travel:0,
    well:null,target:null,full:false,path:[],ready:0,draw:-Infinity,impact:-Infinity}))
  const claimed=new Set(),busy=new Set(),{dt,states,burning}=world
  let last=world.tick
  function release(a){
    busy.delete(a.well);claimed.delete(a.target)
    a.well=a.target=null
  }
  function mode(a,name,t){
    a.mode=name;a.since=t;a.stuck=0
  }
  function idle(a,t){
    if(a.mode==='aim')a.impact=-Infinity
    if(a.mode==='fill')a.draw=-Infinity
    release(a);mode(a,'idle',t);a.ready=t+.5;a.path=[]
  }
  function go(a,path,name,t){
    if(!Array.isArray(path)||!path.length)throw RangeError('route')
    a.path=path.map(point);mode(a,name,t)
  }
  function decide(a,t){
    a.ready=t+.5
    const fires=Array.from(burning,i=>states[i]).filter(s=>distance(a,s)<=sight&&canSee(a,s))
      .sort((b,c)=>distance(a,b)-distance(a,c))
    if(!fires.length)return
    if(canHelp(a)){
      const options=a.full?[null]:wells.filter(w=>distance(a,w)<=sight)
        .sort((b,c)=>distance(a,b)-distance(a,c))
      let waiting=false
      for(const s of fires){
        if(claimed.has(s.i)){waiting=true;continue}
        for(const w of options){
          if(w&&busy.has(w)){waiting=true;continue}
          const fetch=w?route(a,w,'well'):null
          if(w&&!fetch)continue
          const carry=route(w?fetch.at(-1):a,s,'fire')
          if(!carry)continue
          claimed.add(s.i);a.target=s.i
          if(w){
            busy.add(w);a.well=w;go(a,fetch,'fetch',t)
          }else go(a,carry,'carry',t)
          return
        }
      }
      if(waiting&&options.length)return
    }
    const path=escape(a,fires)
    if(path)go(a,path,'escape',t)
  }
  function move(a,t){
    let left=speed*dt
    while(left>0&&a.path.length){
      const p=a.path[0],d=distance(a,p),r=d?Math.min(1,left/d):1
      const dx=p.x-a.x,dy=p.y-a.y
      const next={x:a.x+dx*r,y:a.y+dy*r}
      if(!canMove(a,next,agents)){
        if((a.stuck+=dt)>2)idle(a,t)
        return
      }
      if(d)a.angle=Math.atan2(dy,dx)
      a.stuck=0;a.x=next.x;a.y=next.y;a.travel+=r*d;left-=r*d
      if(r<1)return
      a.path.shift()
    }
    if(a.path.length)return
    if(a.mode==='escape'){idle(a,t);return}
    const target=a.well??states[a.target]
    a.angle=Math.atan2(target.y-a.y,target.x-a.x)
    if(a.well){a.draw=t;mode(a,'fill',t)}
    else{a.impact=t+aim;mode(a,'aim',t)}
  }
  function step(){
    if(world.tick!==last+1)throw Error('step after each world tick')
    const t=(++last)*dt
    for(const a of agents){
      if(a.mode==='recover'){
        if(t-a.since>=recover)idle(a,t)
        continue
      }
      if(a.target!==null&&!burning.has(a.target))idle(a,t)
      if(a.mode==='idle'){
        if(t>=a.ready)decide(a,t)
      }else if(a.mode==='fill'){
        if(t-a.since<fill)continue
        busy.delete(a.well);a.well=null;a.full=true
        const path=route(a,states[a.target],'fire')
        if(path)go(a,path,'carry',t)
        else idle(a,t)
      }else if(a.mode==='aim'){
        if(t+1e-8>=a.impact){
          world.water(a.target,bucket,a.id);a.full=false;mode(a,'recover',t)
        }
      }else move(a,t)
    }
  }
  return {agents,step}
}
