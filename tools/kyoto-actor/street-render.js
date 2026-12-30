// The current 11/14 skin uses four or eight weights. Keep the original
// materials and offsets, but upload every visible skeleton in a single atlas.
function streetBatch(rig,meshes,stats,jawAngle){
 const capacity=64,width=7+3*rig.n,stride=28+16*rig.n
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
  for(const m of meshes){m.main.length=m.depth.length=0}
  for(const a of sim.actors){
   a.paletteSlot=-1
   const dist=hypot(a.x-eye[0],a.y-eye[1],a.z+1.5-eye[2])
   const view=visible(fr,{center:[a.x,a.y,a.z+.87],radius:1.46})
   const cast=dist<25
   if(!view&&!cast)continue
   const slot=used++,off=slot*stride
   if(slot>=capacity)throw Error('Street palette capacity')
   a.paletteSlot=slot
   const c=cos(a.angle),s=sin(a.angle),k=a.scale
   if(view)seen++
   if(!faces.has(a))faces.set(a,expressionController())
   const face=faces.get(a).sample(0,sim.clock+a.seed,dist,view,0,0,a.speed*.5,a.speech)
   if(face.near)close++
   const theta=face.jaw*jawAngle
   poses.set([s*k,-c*k,0,0,c*k,s*k,0,0,0,0,k,0,a.x,a.y,a.z,1,
    face.blink,.002*face.weights[0],cos(theta)-1,sin(theta),...a.coat,...a.trousers],off)
   // townPlayer reuses its output scratch space, so copy before sampling
   // the next person. The per-actor animation state remains independent.
   poses.set(rig.sample(a,sim.clock),off+28)
   for(const m of meshes){
    if(m.labels&&m.id!==a.hat&&!m.labels.includes(a.libraryClip))continue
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
   bind(5,gl.TEXTURE_2D,palette)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,width,used,gl.RGBA,gl.FLOAT,poses)
  }
  Object.assign(stats,{visible:seen,submitted:used,logic:sim.actors.length,tools,close,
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
