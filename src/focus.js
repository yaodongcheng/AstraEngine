// Standalone entries also run as data URLs without a module resolver.
function angleDelta(from,to){
  return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}

// One attention owner per observer. A target identifies a subject, not a
// snapshot of its position. Leases are independent of clips and cameras.
export function createAttention({grace=.25}={}){
  if(!Number.isFinite(grace)||grace<0)throw RangeError('attention grace')
  const leases=new Map()
  let serial=0,owner=null
  function begin(target,{priority=0,duration=Infinity}={}){
    if(target==null||!Number.isFinite(priority)||typeof duration!=='number'||!(duration>0))
      throw RangeError('attention request')
    const id=++serial
    leases.set(id,{id,target,priority,remaining:duration,point:null,missing:0})
    return id
  }
  function end(id,delay=0){
    if(!Number.isFinite(delay)||delay<0)throw RangeError('attention delay')
    const item=leases.get(id)
    if(!item)return false
    if(delay)item.remaining=Math.min(item.remaining,delay)
    else{
      leases.delete(id)
      if(owner===item)owner=null
    }
    return true
  }
  function step(dt,resolve){
    if(!Number.isFinite(dt)||dt<0||typeof resolve!=='function')throw RangeError('attention step')
    if(!dt)return owner
    let best=null
    for(const item of leases.values()){
      item.remaining-=dt
      if(item.remaining<=1e-9){end(item.id);continue}
      const p=resolve(item.target)
      if(p==null){
        item.missing+=dt
        if(item.missing>=grace){end(item.id);continue}
        if(!item.point)continue
      }else{
        if(!Number.isFinite(p[0])||!Number.isFinite(p[1])||!Number.isFinite(p[2]))throw RangeError('attention point')
        item.point??=[0,0,0]
        for(let i=0;i<3;i++)item.point[i]=p[i]
        item.missing=0
      }
      if(!best||item.priority>best.priority||item.priority===best.priority&&item===owner)best=item
    }
    owner=best
    return owner
  }
  function reset(){leases.clear();owner=null}
  return {begin,end,step,reset,get current(){return owner}}
}

// World Z up. Each yaw/pitch is incremental relative to its parent.
// The caller supplies the unmodified heading, never the previous output.
export function createFocusTracker({
  eyes=[.31,.19],head=[.82,.48],torso=[.52,.22],
  speeds=[8,3.6,2,1.85],turnThreshold=.57
}={}){
  const {PI,min,max,abs,hypot,atan2,exp,sign}=Math
  const modes=['eyes','head','torso','body']
  const limits=[...eyes,...head,...torso]
  if([eyes,head,torso].some(v=>v.length!==2)||limits.some(x=>!Number.isFinite(x)||x<0||x>PI)||
     speeds.length!==4||Array.from(speeds).some(x=>!Number.isFinite(x)||x<=0)||
     !Number.isFinite(turnThreshold)||turnThreshold<0||turnThreshold>PI)throw RangeError('focus configuration')
  const [ey,ep,hy,hp,ty,tp]=limits
  const [es,hs,ts,bs]=speeds
  const E={},H={},T={},B={}
  const pose={eyes:E,head:H,torso:T,body:B}
  const clamp=(x,r)=>min(r,max(-r,x))
  const excess=(x,r)=>x-clamp(x,r)
  const vector=v=>v&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2])
  let side,drive
  function reset(){
    for(const part of [E,H,T,B])part.yaw=part.pitch=0
    side=drive=pose.yaw=pose.pitch=pose.weight=0
    pose.distance=0
    pose.limited=false
    return pose
  }
  reset()
  function step(dt,origin,facing,target,mode='body',weight=1){
    const level=modes.indexOf(mode)
    if(!Number.isFinite(dt)||dt<0||!vector(origin)||!Number.isFinite(facing)||level<0||
       (target!=null&&!vector(target))||!Number.isFinite(weight)||weight<0||weight>1)throw RangeError('focus input')
    if(!dt)return pose
    const x=target?target[0]-origin[0]:0,y=target?target[1]-origin[1]:0,z=target?target[2]-origin[2]:0
    const flat=hypot(x,y),distance=hypot(flat,z)
    if(!Number.isFinite(distance))throw RangeError('focus distance')
    if(distance<1e-6)weight=0
    let yaw=flat<1e-6?pose.yaw:angleDelta(facing,atan2(y,x))
    // Keep the chosen shoulder for targets jittering across the rear seam.
    if(weight&&abs(yaw)>PI-.12&&side)yaw=side*abs(yaw)
    if(weight&&abs(yaw)>.1)side=sign(yaw)
    if(!weight)side=0
    const pitch=atan2(z,flat)*weight
    yaw*=weight
    pose.distance=distance
    pose.limited=abs(pitch)>ep+(level>=1?hp:0)+(level>=2?tp:0)||
      (level<3&&abs(yaw)>ey+(level>=1?hy:0)+(level>=2?ty:0))
    // Bounded substeps preserve the handoff when the render rate changes.
    const count=min(120,Math.ceil(dt*120)),h=min(1,dt)/count
    const follow=(a,b,rate,speed)=>a+clamp((b-a)*(1-exp(-rate*h)),speed*h)
    for(let i=0;i<count;i++){
      pose.weight=follow(pose.weight,weight,18,6)
      drive=follow(drive,level===3?yaw:0,6,5)
      const root=level===3?excess(drive,turnThreshold)*.93:0
      B.yaw=follow(B.yaw,root,5,bs)
      const local=yaw-B.yaw
      const chest=excess(local,.26)*.48
      T.yaw=follow(T.yaw,level>=2?clamp(chest,ty):0,7,ts)
      T.pitch=follow(T.pitch,level>=2?clamp(excess(pitch,.14)*.32,tp):0,7,ts)
      const neck=(angle,limit,eyeLimit)=>level>=1?clamp(angle-clamp(angle*.27,eyeLimit*.68),limit):0
      H.yaw=follow(H.yaw,neck(local-T.yaw,hy,ey),12,hs)
      H.pitch=follow(H.pitch,neck(pitch-T.pitch,hp,ep),12,hs)
      E.yaw=follow(E.yaw,clamp(local-T.yaw-H.yaw,ey),42,es)
      E.pitch=follow(E.pitch,clamp(pitch-T.pitch-H.pitch,ep),42,es)
    }
    pose.yaw=B.yaw+T.yaw+H.yaw+E.yaw
    pose.pitch=T.pitch+H.pitch+E.pitch
    return pose
  }
  return {step,reset,pose}
}
