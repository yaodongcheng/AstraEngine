// The current 11/14 skin uses four or eight weights. Keep the original
// materials and offsets, but upload every visible skeleton in a single atlas.
function streetBatch(rig,meshes,stats,jawAngle,express=null,bodies=null,head=null,aimRig=null){
 const capacity=64,baseWidth=7+3*rig.n,width=baseWidth+(head?3:0),stride=28+16*rig.n
 const controls=head?new Float32Array(12*capacity):null
 const rest={blink:0,gaze:0,lift:0,frown:0,jaw:0,smile:0,question:0}
 const poses=new Float32Array(capacity*stride)
 const slots=new Uint32Array(capacity*meshes.length*3)
 const standard=['main','depth'],separate=[...standard,'mirror']
 const keyFor=kind=>kind==='pass'?'main':kind
 const stream=gl.createBuffer(),faces=new WeakMap()
 const useLod=meshes.some(m=>m.ranges)
 const levels=useLod?new WeakMap():null
 const outfits=meshes.some(m=>m.ranges&&m.bodyLod)?new WeakMap():null
 const waterLevels=new WeakMap(),waterOutfits=new WeakMap()
 const worn=useLod?new WeakMap():null
 function outfit(a){
  const last=worn.get(a)
  if(last&&last.face===a.faceId&&last.kind===a.kind&&last.gear.every((v,i)=>v===a.gear[i]))return last.list
  const list=meshes.filter(m=>shijoWorn(m,a))
  worn.set(a,{face:a.faceId,kind:a.kind,gear:a.gear.slice(),list})
  return list
 }
 for(const m of meshes){
  m.main=[];m.depth=[];m.mirror=[]
  if(m.ranges&&m.bodyLod){
   m.groups={main:[[],[],[]],depth:[[],[],[]],mirror:[[],[],[]]}
   m.category=m.part===0||m.part===6?0:m.part===3||m.part===14?1:m.part===5||m.part===15?2:3
  }
  gl.bindVertexArray(m.vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  gl.enableVertexAttribArray(6)
  gl.vertexAttribDivisor(6,1)
 }
 gl.bindVertexArray(null)
 function prepare(sim,fr,palette,views){
  const start=performance.now()
  let used=0,seen=0,tools=0,close=0
  let reflected=0,casters=0
  const lists=views?separate:standard
  const review=['portrait','wardrobe','pair','talk'].includes(sim.camera)
  const projected=head?Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight*16/9)*focal/36:0
  let detailed=0,animated=0
  const tiers=useLod?[0,0,0]:null
  if(useLod)Object.assign(stats,{tiers,faceFull:0,faceDrawn:0,faceSkipped:0,
   bodyFull:0,bodyDrawn:0,bodyExtra:0,savedByGroup:[0,0,0,0]})
  for(const m of meshes){
   m.main.length=m.depth.length=m.mirror.length=0
   if(m.groups)for(let i=0;i<3;i++)m.groups.main[i].length=m.groups.depth[i].length=m.groups.mirror[i].length=0
   else if(m.ranges)m.tier=m.mirrorTier=0
  }
  for(const a of sim.actors){
   a.paletteSlot=-1
   if(express&&sim.hideForReview?.(a))continue
   const point=sim.fittingPoint?.(a)??a
   const dist=hypot(point.x-eye[0],point.y-eye[1],point.z+1.5-eye[2])
   const center=[point.x,point.y,point.z+.87]
   const view=visible(fr,{center,radius:1.46})
   // Preserve the original main list. The water mask includes the existing
   // distortion guard band. Extend bounds for hand-held items and headwear.
   const reach=Math.max(1.65,1.65*a.scale)
   const mirror=views&&view&&(review||views.mask.intersects({center,half:[reach,reach,reach]},views.mirrored))
   const cast=dist<25&&(!views||review||view||streetShadowReach(fr,center,reach,views.sun)||
    streetShadowReach(views.mf,center,reach,views.sun))
   if(mirror)reflected++
   if(cast)casters++
   // Maintain the original hysteresis even while the caster is culled.
   if(!view&&dist>=25)continue
   const subject=sim.tryOn?.(a)??a
   const size=(a.kind>=4?.25:.2)*a.scale*projected/Math.max(.1,dist)
   let tier=2,garment=2,waterFace=2,waterSuit=2
   if(useLod){
    // Dialogue partners are in front of the camera. The rest of the street
    // may still be present solely to cast shadows behind them.
    const inspect=subject.previewMood||subject.address||sim.camera==='portrait'||
      sim.camera==='wardrobe'||(sim.camera==='pair'&&view&&dist<3.5)
    tier=streetFaceTier(detailLevel,size,levels.get(a),inspect)
    levels.set(a,tier)
    if(outfits){
     // Sleeves and hems cover many more pixels than the facial features.
     garment=inspect?2:detailLevel([1/20,1/40,0],1,Math.max(.001,size),1,outfits.get(a)??0,.16)
     outfits.set(a,garment)
    }
    if(mirror&&!review&&!inspect){
     const pixels=size*views.scale
     waterFace=Math.min(tier,streetFaceTier(detailLevel,pixels,waterLevels.get(a)))
     waterLevels.set(a,waterFace)
     waterSuit=Math.min(garment,detailLevel([1/20,1/40,0],1,Math.max(.001,pixels),1,waterOutfits.get(a)??0,.16))
     waterOutfits.set(a,waterSuit)
    }else{waterFace=tier;waterSuit=garment}
   }
   if(!view&&!cast)continue
   if(useLod)tiers[tier]++
   const slot=used++,off=slot*stride
   if(slot>=capacity)throw Error('Street palette capacity')
   a.paletteSlot=slot
   const focus=subject.address?.focus
   const heading=point.angle+(focus?.body.yaw??0)
   const c=cos(heading),s=sin(heading),k=a.scale
   const rate=rig.level?.(a,size,review||!!subject.address||!!subject.previewMood)||0
   const pose=rig.sample(subject,sim.clock,false,rate)
   const adapt=bodies?.[a.kind]
   if(adapt)adapt(pose)
   if(focus)aimRig.turn(pose,a.kind,focus)
   if(view)seen++
   if(express){
    const detail=!controls||subject.previewMood?2:view?faceDetail(size):0
    if(detail>1)detailed++
    if(detail>0)animated++
    const f=a.emotion=detail>0?express(subject,sim.actors,sim.clock,pose):rest
    if(controls)controls.set([f.squeeze??0,f.wide??0,f.inner??0,f.brow??0,
     f.drop??0,f.press??0,f.pout??0,f.skew??0,f.flare??0,f.wink??0,f.part??0,detail],slot*12)
    if(dist<4&&view)close++
    poses.set([s*k,-c*k,0,f.gaze,c*k,s*k,0,f.lift,0,0,k,f.frown,point.x,point.y,point.z,a.kind,
     f.blink,f.smile,f.jaw,f.question,...(a.suit[0]===1?(a.streetDye??[1,1,1,0]):a.coat),...a.trousers],off)
   }else{
   if(!faces.has(a))faces.set(a,expressionController())
   const face=faces.get(a).sample(0,sim.clock+a.seed,dist,view,0,0,a.speed*.5,a.speech)
   if(face.near)close++
   const theta=face.jaw*jawAngle
   poses.set([s*k,-c*k,0,0,c*k,s*k,0,0,0,0,k,0,a.x,a.y,a.z,1,
    face.blink,.002*face.weights[0],cos(theta)-1,sin(theta),...a.coat,...a.trousers],off)
   }
   // townPlayer reuses its output scratch space, so copy before sampling
   // the next person. The per-actor animation state remains independent.
   poses.set(pose,off+28)
   if(head&&express&&(a.emotion.pitch||a.emotion.roll)){
    const blend=Math.min(1,controls[slot*12+11])
    shijoLaughPose(poses.subarray(off+28,off+stride),adapt?.head??head,a.emotion.pitch*blend,a.emotion.roll*blend)
   }
   if(focus&&a.emotion!==rest){
    aimRig.eyes(poses.subarray(off+28,off+stride),a,subject.address)
    poses[off+3]=a.emotion.gaze
    poses[off+7]=a.emotion.lift
   }
   const cached=useLod&&a.gear
   for(const m of cached?outfit(a):meshes){
    if(m.adultOnly&&adapt)continue
    if(a.gear){
     if(!cached&&!shijoWorn(m,a))continue
    }else{
     if(m.model!=null&&m.model!==a.kind)continue
     if(express&&(m.model==null&&m.shape&&(m.id!=='face'+a.kind||m.far!==(dist>6.5))||m.slot!=null&&a.suit[m.slot]!==m.variant))continue
    }
    if(m.labels&&m.id!==a.hat&&!m.labels.includes(subject.libraryClip))continue
    // Faces use the closest instance. A widely shared garment needs a
    // separate list per index range, with identical choices for shadow casters.
    if(m.groups){
     const bucket=garment===1&&m.ranges[1]===m.ranges[2]?2:garment
     if(view)m.groups.main[bucket].push(slot)
     if(mirror)m.groups.mirror[waterSuit===1&&m.ranges[1]===m.ranges[2]?2:waterSuit].push(slot)
     if(cast)m.groups.depth[bucket].push(slot)
     continue
    }
    if(m.ranges){
     m.tier=Math.max(m.tier,tier)
     if(mirror)m.mirrorTier=Math.max(m.mirrorTier,waterFace)
    }
    if(view){m.main.push(slot);if(m.labels&&m.id!==a.hat)tools++}
    if(mirror)m.mirror.push(slot)
    if(cast)m.depth.push(slot)
   }
  }
  let count=0
  for(const m of meshes)for(const kind of lists){
   if(m.groups){
    for(let i=0;i<3;i++){
     const list=m.groups[kind][i]
     if(!list.length)continue
     list.offset=count*4
     m[kind].push(i)
     slots.set(list,count);count+=list.length
    }
    continue
   }
   m[kind+'Offset']=count*4
   slots.set(m[kind],count);count+=m[kind].length
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  gl.bufferData(gl.ARRAY_BUFFER,slots.subarray(0,count),gl.STREAM_DRAW)
  if(used){
   packAffine(poses,used,rig.n)
   // Append three expression texels after the last joint. Work backwards
   // so that rows still waiting for expansion cannot be overwritten.
   if(controls)for(let i=used-1;i>=0;i--){
    const start=i*width*4
    if(i)poses.copyWithin(start,i*baseWidth*4,(i+1)*baseWidth*4)
    poses.set(controls.subarray(i*12,i*12+12),start+baseWidth*4)
   }
   bind(5,gl.TEXTURE_2D,palette)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,used,gl.RGBA,gl.FLOAT,poses)
  }
  Object.assign(stats,{visible:seen,submitted:used,logic:sim.actors.length,tools,close,detailed,animated,
   reflected,casters,mirrorTriangles:0,instances:0,passes:0,sceneTriangles:0,animationMs:performance.now()-start})
 }
 function draw(m,kind){
  const key=keyFor(kind),n=m[key].length
  if(m.groups){
   gl.bindBuffer(gl.ARRAY_BUFFER,stream)
   stats.bodyExtra+=n-1
   for(const i of m[key]){
    const list=m.groups[key][i],range=m.ranges[i],instances=list.length
    gl.vertexAttribIPointer(6,1,gl.UNSIGNED_INT,4,list.offset)
    gl.drawElementsInstanced(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset,instances)
    const full=m.count*instances/3,drawn=range.count*instances/3
    stats.bodyFull+=full;stats.bodyDrawn+=drawn;stats.savedByGroup[m.category]+=full-drawn
    stats.draws++;stats.triangles+=drawn;stats.instances+=instances
    if(kind!=='depth')stats.sceneTriangles+=drawn
    if(kind==='mirror')stats.mirrorTriangles+=drawn
   }
   return
  }
  const range=m.ranges?.[key==='mirror'?m.mirrorTier:m.tier]
  const count=range?range.count:m.count
  if(range){
   stats.faceFull+=n*m.count/3
   stats.faceDrawn+=n*count/3
   if(!count){stats.faceSkipped++;return}
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  gl.vertexAttribIPointer(6,1,gl.UNSIGNED_INT,4,m[key+'Offset'])
  gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,range?.offset??0,n)
  stats.draws++;stats.triangles+=n*count/3
  stats.instances+=n
  if(kind!=='depth')stats.sceneTriangles+=n*count/3
  if(kind==='mirror')stats.mirrorTriangles+=n*count/3
 }
 return {prepare,draw,width,capacity,active:(m,kind)=>m[keyFor(kind)].length>0}
}
