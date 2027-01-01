// Four pedestrian streams on the surveyed open section of Shijo street.
// The two return bends are concentric. Each pedestrian owns an arc length,
// a travelled distance and a clip clock. No animation curves are synthesized.
export function streetPeople(manifest,ground,free,count=36,cast=null){
 const clips=new Map(manifest.clips.map(c=>[c.name,c]))
 const {PI,sin,cos,hypot,min,max}=Math
 const west=-32,east=12,center=-197.53,span=east-west
 const colours=[
  [.8,.96,1.43,.29],[1.94,.97,.62,.87],[1.05,1.62,1.39,.91],
  [2.32,1.98,1.47,.92],[1.47,1.19,1.58,.69],[1.75,1.37,.67,.9],
  [.73,.8,.78,.86],[1.29,1.55,1.84,.84],[1.33,.65,.55,.84],
  [1.2,1.31,.79,.84],[1.78,1.78,1.65,.82],[.65,1.04,1.02,.9]
 ]
 const bottoms=[[.78,.85,1.18,.87],[.86,.69,.58,.35],[.58,.63,.68,.87],
  [1.17,.96,.69,.65],[.63,.79,.81,.86],[1.03,.79,.74,.53]]
 const actors=[],lanes=[],info={logic:count,travellers:count*2/3,moving:0,turns:0,aiMs:0}
 const sim={actors,clock:0,info,paused:false}
 if(cast?.pool)cast=cast.forStreet(count)
 if(![18,36,54].includes(count))throw RangeError('Street population')
 // A fixed seed keeps camera and performance comparisons repeatable.
 function noise(i){const x=sin(i*78.233+73.31)*45671.52;return x-Math.floor(x)}
 function person(motion,hat=''){
  const id=actors.length+1,seed=noise(id)*23
  const a={id,seed,hat,motion,motionTime:0,speech:-1,speed:0,phase:0,scale:.926+.127*noise(id+93),
   coat:colours[Math.floor(noise(id+174)*colours.length)],trousers:bottoms[Math.floor(noise(id+19)*bottoms.length)]}
  actors.push(a)
  return a
 }
 function lanePose(s,r,lateral){
  const curve=PI*r
  let x,y,q
  if(s<span){x=west+s;y=-r;q=0}
  else if(s<span+curve){q=(s-span)/r;x=east+r*sin(q);y=-r*cos(q)}
  else if(s<2*span+curve){x=east-(s-span-curve);y=r;q=PI}
  else{q=PI+(s-2*span-curve)/r;x=west+r*sin(q);y=-r*cos(q)}
  return [x-sin(q)*lateral,center+y+cos(q)*lateral,q]
 }
 function place(a,x,y,angle,dt){
  if(!free(x,y))throw Error('Street route blocked at '+x+','+y)
  a.x=x;a.y=y;a.angle=angle
  const z=ground(x,y)
  a.z=a.z===undefined?z:a.z+(z-a.z)*min(1,dt*19)
 }
 const hats=['','suge','','tenugui','','sandogasa','','']
 const actions=['行走','搬箱','行走','提桶','小跑','行走','搬运米袋','行走','行走','提桶','行走','搬箱','行走','小跑','行走','行走','搬运米袋','行走']
 const perLane=info.travellers/2
 for(const [k,r] of [.94,2.46].entries()){
  const length=2*(span+PI*r),step=length/perLane
  const line=[]
  for(let i=0;i<perLane;i++){
   const j=(i*7+k*9)%actions.length
   const a=person(actions[j],hats[(i+3*k)%hats.length])
   if(cast)cast.assign(a,cast.traveller(a.id,a.motion),true)
   const clip=clips.get(a.motion)
   a.r=r;a.length=length;a.role='traveller';a.clip=clip;a.blendClips=true
   a.arc=(length+(i+.39+.33*k+.4*(noise(87+i+23*k)-.5))*step)%length
   a.cruise=clip.speed*a.scale*(a.strideScale??1)*(.89+.19*noise(37+a.id))
   if(cast&&[2,3].includes(a.kind))a.cruise*=.86
   a.speed=a.cruise;a.motionTime=a.seed%clip.duration
   a.travelled=0
   a.gait=a.motionTime/clip.duration
   // Only the outer stream can stop by the stalls. Alternate sides each lap.
   if(cast?.sourced&&k===1&&a.motion==='行走'){
    const stalls=[(count>=36?-2.8:-10.8)-west,span+PI*r+east-(count>=36?5.1:-16.8)]
    const next=stalls.findIndex(s=>s>a.arc+1)
    a.stalls=stalls
    a.visit=next<0?0:next
    a.destination=(stalls[a.visit]-a.arc+length)%length
    if(a.destination<1)a.destination+=length
   }
   line.push(a)
  }
  lanes.push(line)
 }
 function worker(x,y,angle,motion,hat){
  const a=person(motion,hat)
  if(cast)cast.assign(a,motion==='扫地'?1:0)
  a.role='shop';a.motionTime=a.seed%clips.get(motion).duration
  place(a,x,center+y,angle,0)
  return a
 }
 // Leave space for the carried load, the tool sweep and both listeners.
 function pair(x,side,stock,hat,k=0){
  const y=side*4.01
  const a=worker(x-.79,y+.14*side,-.19*side,stock||'交谈',hat)
  const b=worker(x+.79,y-.14*side,PI-.19*side,'观察',stock?'':'tenugui')
  a.partner=b.id;b.partner=a.id
  a.blendClips=b.blendClips=true
  a.stock=stock;b.stock=null
  a.offset=b.offset=noise(a.id+41)*14
  a.lead=true
  if(cast){
   cast.assign(a,k);cast.assign(b,k+1)
   if(!stock&&k===0)a.offset=b.offset=0
  }
 }
 if(cast){
  pair(-10.8,-1,null,'',0)
  pair(-16.8,1,null,'',2)
  pair(-5.6,1,null,'',4)
 }else{
 pair(-16.8,1,'称米','tenugui')
 pair(-10.8,-1,null,'')
 worker(-17,-3.97,2.9,'扫地','suge')
 worker(-5.6,3.98,-.94,'观察','')
 }
 if(count>=36){
  pair(-2.8,-1,'展开绢布','')
  pair(5.1,1,cast?'称米':null,'sandogasa')
  worker(8.2,-4.03,2.58,'扫地','tenugui')
  worker(-25.7,4.02,-.48,'观察','')
 }
 if(count===54){
  pair(-23.2,-1,null,'',2)
  pair(9.7,1,'称米','tenugui')
  pair(-28.5,1,null,'',4)
 }
 if(actors.length!==count)throw Error('Street population mismatch')
 const speech=clips.get('交谈').duration,nod=clips.get('点头').duration,turn=speech+nod
 function perform(a,name,age){
  a.motion=name
  a.motionTime=age%clips.get(name).duration
 }
 function stroll(a,dt){
  const atStall=a.destination!=null&&a.destination-a.travelled<.025
  const waiting=a.speed<.065&&(atStall||a.blocked||a.queued)
  if(waiting){
   a.stopped=(a.stopped||0)+dt
   const elapsed=a.stopped
   const stop=clips.get('停步').duration
   const respond=atStall?(a.kind>=4?'围观':'行礼'):a.blocked?'让路':'观察'
   if(elapsed<stop)perform(a,'停步',elapsed)
   else if(elapsed<stop+clips.get(respond).duration)perform(a,respond,elapsed-stop)
   else perform(a,'静立',elapsed-stop-clips.get(respond).duration)
   if(atStall){
    // Both walks have the shops on their right. Turn back before departing.
    const remain=stop+clips.get(respond).duration-elapsed
    a.angle-=1.31*max(0,min(1,elapsed/.84,remain/.84))
    if(remain<=0){
     const previous=a.stalls[a.visit]
     a.visit=1-a.visit
     a.destination+=(a.stalls[a.visit]-previous+a.length)%a.length
    }
   }
   return
  }
  if(a.stopped){
   a.stopped=0
   a.departure=a.travelled
   a.gait=0
  }
  // Advance the start clip by distance too, so a queue cannot walk in place.
  if(a.departure!=null){
   const progress=(a.travelled-a.departure)/(.62*a.scale*(a.strideScale??1))
   if(progress<1){
    perform(a,'起步',progress*clips.get('起步').duration)
    return
   }
   a.departure=null
  }
  let playback=a.clip
  if(playback.name==='小跑'&&a.speed<(a.motion==='行走'?1.54:1.38)*a.scale)playback=clips.get('行走')
  a.gait=(a.gait+a.advance/(a.scale*(a.strideScale??1)*playback.speed*playback.duration))%1
  perform(a,playback.name,a.gait*playback.duration)
 }
 function step(dt,viewer){
  const t=sim.clock+=dt
  let moving=0
  for(const line of lanes){
   for(const [i,a] of line.entries()){
    const gap=(line[(i+1)%line.length].arc-a.arc+a.length)%a.length
    let room=max(0,gap-1.48)
    a.queued=room<.12
    a.blocked=false
    let pace=min(a.cruise,room*.92)
    if(a.destination!=null){
     room=min(room,max(0,a.destination-a.travelled))
     pace=min(pace,Math.sqrt(3*room))
    }
    if(viewer){
     const dx=viewer[0]-a.x,dy=viewer[1]-a.y
     const along=dx*cos(a.heading)+dy*sin(a.heading)
     if(along>0&&along<2&&Math.abs(dx*sin(a.heading)-dy*cos(a.heading))<.54){
      a.blocked=true
      room=min(room,max(0,along-.86))
      pace=min(pace,room*1.65)
     }
    }
    a.speed+=max(-dt*3.5,min(dt*1.35,pace-a.speed))
    if((a.queued||a.blocked)&&a.speed<.065&&pace<.065)a.speed=0
    a.advance=min(a.speed*dt,room)
   }
   for(const a of line){
    a.arc+=a.advance
    if(a.arc>=a.length){a.arc-=a.length;info.turns++}
    a.travelled+=a.advance
    const lateral=.165*sin(a.arc*4*PI/a.length+a.seed)+.105*sin(a.arc*8*PI/a.length)
    const [x,y,angle]=lanePose(a.arc,a.r,lateral)
    place(a,x,y,angle,dt)
    a.heading=angle
    if(a.clip.name==='行走'||a.clip.name==='小跑')stroll(a,dt)
    else perform(a,a.clip.name,a.motionTime+a.advance/(a.scale*(a.strideScale??1)*a.clip.speed))
    if(a.speed>.05)moving++
   }
  }
  for(const a of actors){
   if(a.role==='traveller')continue
   if(cast?.sourced&&a.partner&&actors[a.partner-1].stock){
    const watch=clips.get('观察').duration,point=clips.get('指向').duration
    const beat=(t+a.offset)%(watch+point+nod+clips.get('行礼').duration)
    a.speech=-1
    if(beat<watch)perform(a,'观察',beat)
    else if(beat<watch+point)perform(a,'指向',beat-watch)
    else if(beat<watch+point+nod)perform(a,'点头',beat-watch-point)
    else perform(a,'行礼',beat-watch-point-nod)
   }else if(a.partner&&!a.stock){
    const beat=(t+a.offset+(a.lead?0:turn))%(2*turn)
    a.motion=beat<speech?'交谈':beat<turn+speech?'观察':'点头'
    a.motionTime=beat<speech?beat:beat<turn+speech?(beat-speech)*clips.get('观察').duration/turn:beat-turn-speech
    a.speech=a.motion==='交谈'?beat%1.45:-1
    if(cast&&a.kind>=4&&a.motion==='交谈'&&a.lead){
     a.motion='指向'
     a.motionTime*=clips.get(a.motion).duration/speech
    }
   }else a.motionTime=(a.motionTime+dt)%clips.get(a.motion).duration
  }
  info.moving=moving
 }
 sim.tick=(dt,viewer)=>{
  if(sim.paused)return
  const start=performance.now()
  while(dt>0){const h=min(dt,.04);step(h,viewer);dt-=h}
  info.aiMs=performance.now()-start
 }
 step(0)
 return sim
}
