// The current 11/14 skin uses four or eight weights. Keep the original
// materials and offsets, but upload every visible skeleton in a single atlas.
function streetBatch(rig,meshes,stats,jawAngle,express=null,bodies=null,head=null,aimRig=null){
 const capacity=64,baseWidth=7+3*rig.n,width=baseWidth+(head?3:0),stride=28+16*rig.n
 const controls=head?new Float32Array(12*capacity):null
 const rest={blink:0,gaze:0,lift:0,frown:0,jaw:0,smile:0,question:0}
 const poses=new Float32Array(capacity*stride)
 const slots=new Uint32Array(capacity*meshes.length*2)
 const stream=gl.createBuffer(),faces=new WeakMap()
 for(const m of meshes){
  m.main=[];m.depth=[]
  gl.bindVertexArray(m.vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  gl.enableVertexAttribArray(6)
  gl.vertexAttribDivisor(6,1)
 }
 gl.bindVertexArray(null)
 function prepare(sim,fr,palette){
  const start=performance.now()
  let used=0,seen=0,tools=0,close=0
  const projected=head?Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight*16/9)*focal/36:0
  let detailed=0,animated=0
  for(const m of meshes){m.main.length=m.depth.length=0}
  for(const a of sim.actors){
   a.paletteSlot=-1
   if(express&&sim.hideForReview?.(a))continue
   const point=sim.fittingPoint?.(a)??a
   const dist=hypot(point.x-eye[0],point.y-eye[1],point.z+1.5-eye[2])
   const view=visible(fr,{center:[point.x,point.y,point.z+.87],radius:1.46})
   const cast=dist<25
   if(!view&&!cast)continue
   const slot=used++,off=slot*stride
   if(slot>=capacity)throw Error('Street palette capacity')
   a.paletteSlot=slot
   const subject=sim.tryOn?.(a)??a
   const focus=subject.address?.focus
   const heading=point.angle+(focus?.body.yaw??0)
   const c=cos(heading),s=sin(heading),k=a.scale
   const pose=rig.sample(subject,sim.clock)
   const adapt=bodies?.[a.kind]
   if(adapt)adapt(pose)
   if(focus)aimRig.turn(pose,a.kind,focus)
   if(view)seen++
   if(express){
    const size=(a.kind>=4?.25:.2)*k*projected/Math.max(.1,dist)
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
   for(const m of meshes){
    if(m.adultOnly&&adapt)continue
    if(a.gear){
     if(!shijoWorn(m,a))continue
    }else{
     if(m.model!=null&&m.model!==a.kind)continue
     if(express&&(m.model==null&&m.shape&&(m.id!=='face'+a.kind||m.far!==(dist>6.5))||m.slot!=null&&a.suit[m.slot]!==m.variant))continue
    }
    if(m.labels&&m.id!==a.hat&&!m.labels.includes(subject.libraryClip))continue
    if(view){m.main.push(slot);if(m.labels&&m.id!==a.hat)tools++}
    if(cast)m.depth.push(slot)
   }
  }
  let count=0
  for(const m of meshes)for(const kind of ['main','depth']){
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
   instances:0,passes:0,sceneTriangles:0,animationMs:performance.now()-start})
 }
 function draw(m,kind){
  const key=kind==='depth'?'depth':'main',n=m[key].length
  gl.bindBuffer(gl.ARRAY_BUFFER,stream)
  gl.vertexAttribIPointer(6,1,gl.UNSIGNED_INT,4,m[key+'Offset'])
  gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,n)
  stats.draws++;stats.triangles+=n*m.count/3
  stats.instances+=n
  if(kind==='pass')stats.sceneTriangles+=n*m.count/3
 }
 return {prepare,draw,width,capacity,active:(m,kind)=>m[kind==='depth'?'depth':'main'].length>0}
}
