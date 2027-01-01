// Store translation at the authored pivot. Rotate the pivot only AFTER
// interpolation, layer masks and fades. This avoids chords through the arc.
export function townPivot(out,pose,pivots,sign=1){
 if(pivots.length*7!==pose.length*3)throw Error('Invalid motion pivots')
 if(out!==pose)out.set(pose)
 for(let i=0,j=0;i<pose.length;i+=7,j+=3){
  const x=pose[i+3],y=pose[i+4],z=pose[i+5],w=pose[i+6]
  const a=pivots[j],b=pivots[j+1],c=pivots[j+2]
  const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a)
  out[i]+=sign*(a+w*tx+y*tz-z*ty)
  out[i+1]+=sign*(b+w*ty+z*tx-x*tz)
  out[i+2]+=sign*(c+w*tz+x*ty-y*tx)
 }
 return out
}
// Apply the offline arm fits only to their own copies of the recorded clips.
// Navigation owns the actor transform. Missing library data fails at load.
export async function townPlayer(anim,human,bank,poseCache=null){
 if(poseCache&&poseCache.human!==human)throw Error('Pose cache requires the same human rig')
 const {manifest,data,pivots}=bank
 if(manifest.human&&manifest.human!==human.hash)throw Error('Different human bind')
 const solved=pivots?new Float32Array(human.n*7):null
 const resolve=p=>pivots?townPivot(solved,p,pivots):p
 const packed=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const bytes=await new Response(new Blob([packed]).stream()
  .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const raw=new Float32Array(bytes),clips=new Map(),states=new WeakMap()
 const {n,parents,bind,rest,index}=human
 const writer=poseCache?null:anim.createPoseWriter(parents,bind),skin=poseCache?null:new Float32Array(n*16)
 // Each cache belongs to one calibrated library. Never mutate a shared row
 // when applying clothing, child proportions, speech or gaze.
 const tiers=new WeakMap(),rows=new Map(),pick={},stats={samples:0,hits:0}
 const sampleRow=rest.slice()
 function level(actor,pixels,protect){
  if(protect||pixels>=24)return 0
  const lod=anim.animationLOD(pixels,[12],tiers.get(actor),.1)
  tiers.set(actor,lod)
  return lod+1
 }
 function shared(clip,frame,lod){
  const stride=Math.max(1,Math.round((clip.frames-1)/clip.duration/(lod===1?30:15)))
  const {row}=anim.samplePoseRows(pick,{first:0,n:clip.frames},frame,{stride,interpolate:false})
  const key=clip.name+'/'+row
  stats.samples++
  let data=rows.get(key)
  if(data)stats.hits++
  else{
   if(rows.size>=128){
    const first=rows.keys().next().value
    data=rows.get(first);rows.delete(first)
   }else data=new Float32Array(skin.length)
   anim.samplePose(sampleRow,clip.keys,clip.frames,row)
   writer.write(data,0,resolve(sampleRow))
   rows.set(key,data)
  }
  skin.set(data)
  return skin
 }
 let offset=0
 for(const info of manifest.clips){
  const end=offset+info.frames*n*7
  const clip={...info,keys:raw.subarray(offset,end)}
  const contact=bank.contacts?.[info.hash]
  const fit=contact?.values??(info.name==='锻打'?bank.strike:info.name==='称米'?bank.rice:null)
  if(fit){
   const joints=contact?.joints??(info.name==='称米'?[index.upperarm_l,index.lowerarm_l,index.hand_l,
    index.upperarm_r,index.lowerarm_r,index.hand_r]:[index.upperarm_r,index.lowerarm_r,index.hand_r])
   if(fit.length!==info.frames*joints.length*4)throw Error('Wrong arm frame count')
   clip.keys=clip.keys.slice()
   for(let f=0;f<info.frames;f++)for(const [k,joint] of joints.entries()){
    const start=(f*joints.length+k)*4
    clip.keys.set(fit.slice(start,start+4),(f*n+joint)*7+3)
   }
  }
  for(const label of [info.name,...info.aliases]){
   if(clips.has(label))throw Error('Duplicate town motion '+label)
   clips.set(label,clip)
  }
  offset=end
 }
 if(offset!==raw.length||manifest.clips.length!==49||clips.size!==52)throw Error('Incomplete town motion bank')
 const work={rice:'称米',silk:'展开绢布',greens:'整理货物',anvil:'锻打',herbs:'研药'}
 const tools={pole:'挑担',sack:'搬运米袋',crate:'搬箱',hamper:'搬箱',bucket:'提桶',broom:'扫地',
  pestle:'研药',hammer:'锻打',hoe:'锄地',ledger:'记账',masu:'称米',fan:'展扇',bolt:'展开绢布',
  juzu:'诵念',parasol:'撑伞'}
 const actions={交谈:'交谈',应答:'交谈',结伴:'交谈',逃跑:'避火',参拜:'行礼',验收:'拿取',
  核账:'记账',点账:'记账',清扫:'扫地',称量:'称米',理布:'展开绢布',看货:'观察',避雨:'观察',
  备货:'整理货物',收摊:'整理货物',送客:'行礼',就寝:'侧卧'}
 const once=new Set(['起步','停步','坐下','起身','行礼','互礼','回头','点头','交接','拿取','开门','关门','惊讶','侧卧','诵念'])
 function select(a){
  const act=a.activity||a.action,speed=a.speed||0,tool=a.handTool
  if(a.shutter)return a.shutter.opening?'开门':'关门'
  if(a.rite)return a.rite.kind==='chant'?'诵念':'互礼'
  if(a.exchange||a.handoff>.05)return '交接'
  if(a.inspection)return '拿取'
  if(a.lying>.01)return '侧卧'
  if(act==='坐下'||act==='起身')return act
  if(a.restWeight>.05)return a.sleep>.1?'打盹':a.restStyle==='盘坐'?'盘坐':'正坐'
  if(a.cart)return '推车'
  if(a.parasol&&!a.parasol.stowed&&tool==='parasol')return '撑伞'
  if(act==='取水'||act==='泼水')return act
  if(a.station&&work[a.station.kind])return work[a.station.kind]
  if(a.carry||a.purchaseItem||a.yoke?.loaded)return tools[tool]||'搬箱'
  if(tool&&tools[tool])return tools[tool]
  if(a.greet>.05)return '行礼'
  if(a.speech>=0)return '交谈'
  if(act==='避火'||act==='逃跑')return '避火'
  if(clips.has(act))return act
  if(speed>.08)return speed>2.35?'奔跑':speed>1.59?'小跑':'行走'
  if(Math.abs(a.turnRate||0)>.45)return '转身'
  if(Object.hasOwn(actions,act))return actions[act]
  if(a.work>.4)return '整理货物'
  if(Math.abs(a.look||0)>.23)return '回头'
  return '静立'
 }
 const upper=Float32Array.from(human.names,k=>/^(spine|clavicle|upperarm|lowerarm|hand|neck|head|thumb|pinky|index|middle|ring|ik_hand)/.test(k)?1:0)
 const overlay=rest.slice()
 function sample(a,time,still=false,level=0){
  const manual=!!a.motion
  const target=still?'静立':manual?a.motion:select(a)
  let state=states.get(a)
  if(!state||time<state.last||time-state.last>.6){
   state={pose:rest.slice(),from:rest.slice(),last:time,speed:a.speed||0}
   states.set(a,state)
  }
  const speed=a.speed||0
  state.last=time
  let label=target
  if(!manual&&!still){
   if(target==='行走'&&state.speed<=.08)state.start=time
   if(state.speed>.08&&speed<=.08)state.stop=time
   if(target==='行走'&&time-state.start<.36)label='起步'
   if(target==='静立'&&time-state.stop<.52)label='停步'
  }
  state.speed=speed
  const clip=clips.get(label)
  if(!clip)throw Error('Unknown town motion '+label)
  if(label!==state.label||manual!==state.manual||state.still!==still){
   state.fade=!!state.label&&(!manual||a.blendClips)&&!still&&!a.shutter
   if(state.cached)anim.samplePose(state.from,state.cached.keys,state.cached.frames,state.frame)
   else state.from.set(state.pose)
   state.label=label;state.since=time;state.manual=manual;state.still=still
  }
  const age=time-state.since,duration=clip.duration
  let t=age
  if(still)t=0
  else if(manual)t=(a.motionTime??time)%duration
  else if(a.shutter)t=a.shutter.elapsed
  else if(a.rite)t=a.rite.elapsed/a.rite.duration*duration
  else if(a.exchange)t=a.exchange.elapsed
  else if((label==='坐下'||label==='起身')&&Number.isFinite(a.restPhase))t=duration*(label==='坐下'?a.restPhase:1-a.restPhase)
  else if(label==='侧卧'&&a.lying>0)t=4.2*a.lying+Math.min(age,4)*a.lying
  else if(label==='撑伞'&&a.parasol){
   const p=a.parasol
   t=p.phase==='opening'?.75+p.elapsed:p.phase==='closing'?5.78+p.elapsed:p.phase==='folded'?0:2.43+age%3.35
  }else if(label==='起步')t=duration*age/.36
  else if(label==='停步')t=duration*age/.52
  else if(clip.speed>0)t=((a.phase||0)%2)*duration/2
  else if(!once.has(clip.name))t=(age+(label==='静立'?(a.id||0)*.371:0))%duration
  const frame=Math.min(1,Math.max(0,t/duration))*(clip.frames-1)
  a.libraryClip=clip.name;a.libraryFrame=frame
  if((poseCache||pivots)&&level&&manual&&!still&&!(state.fade&&age<.14)){
   state.cached=clip;state.frame=frame
   return poseCache?poseCache.select(clip,frame,level,a.kind):shared(clip,frame,level)
  }
  state.cached=null
  anim.samplePose(state.pose,clip.keys,clip.frames,frame)
  if(!manual&&!still&&a.shutter){
   // The street controller already follows the door. Strip the track's
   // lateral root travel once, keeping the hands relative to the actor.
   state.pose[index.pelvis*7]=0
  }
  if(!manual&&!still&&speed>.08&&!clip.speed&&['撑伞','交谈','让路','点头','回头','指向'].includes(label)){
   const walk=clips.get('行走')
   anim.samplePose(overlay,walk.keys,walk.frames,((a.phase||0)%2)*(walk.frames-1)/2)
   anim.mixPose(state.pose,overlay,state.pose,1,upper)
  }
  if(state.fade&&age<.14)anim.mixPose(state.pose,state.from,state.pose,age/.14)
  if(poseCache)return poseCache.live(resolve(state.pose))
  writer.write(skin,0,resolve(state.pose))
  return skin
 }
 return {n,human,sample,resolve,level:pivots?level:null,poseStats:stats,presets:[...clips.keys()],clips,select,manifest,
  compactLOD:()=>n,contacts:()=>{},stride:()=>1.235}
}
