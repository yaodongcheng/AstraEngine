module.exports=({change,before,local,text})=>{
 change('base=page(data,levels)','base=page(data,levels,models)')
 change('function page(data,extraIndices=null){','function page(data,extraIndices=null,models){')
 before(' const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer()',local('buffers.js'))
 change('if(n===1)gl.drawElements(gl.TRIANGLES,range[1],gl.UNSIGNED_INT,4*range[0])\n   else gl.drawElementsInstanced(gl.TRIANGLES,range[1],gl.UNSIGNED_INT,4*range[0],n)',`const type=range.type||gl.UNSIGNED_INT,pos=range.type?0:4*range[0]
   if(range.type)lastBuffer.bind(range);else gl.bindVertexArray(lastBuffer.vao)
   if(n===1)gl.drawElements(gl.TRIANGLES,range[1],type,pos)
   else gl.drawElementsInstanced(gl.TRIANGLES,range[1],type,pos,n)`)
 change('if(pg!==lastBuffer){gl.bindVertexArray(pg.vao);lastBuffer=pg}','lastBuffer=pg')
 change('stats.baseBytes=base.byteLength','stats.baseBytes=base.host')
 before('   const res=pool.stats()','   if(stats.frames%32===0)base.trim(96)')
 change(' const mesh=page(data)\n sceneLife.free(data)',` const strips=[]
 for(let i=0;i<tiles.length;i+=12){
  const part=tiles.slice(i,i+12),k=part[0].first,r=[k,part.reduce((a,t)=>a+t.count,0)]
  strips.push([{ranges:[r]}])
  for(const t of part)t.strip=r
 }
 const mesh=page(data,null,strips)
 sceneLife.free(data)`)
 change('if(r&&r[0]+r[1]===t.first)r[1]+=t.count','if(r&&r[2]===t.strip&&r[0]+r[1]===t.first)r[1]+=t.count')
 change('else ranges.push([t.first,t.count])','else ranges.push([t.first,t.count,t.strip])')
 change('draw(){for(let [first,count] of ranges)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,first*4)}',`draw(){for(let [first,count,r] of ranges){
   bed.mesh.bind(r)
   gl.drawElements(gl.TRIANGLES,count,r.type,(first-r[0])*2)
  }}`)
 change('gl.bindVertexArray(bed.mesh.vao)','if(stats.frames%32===0)bed.mesh.trim(96)')
 change('stats.terrainBytes=bed.mesh.byteLength','stats.terrainBytes=bed.mesh.host')
 before('   const res=pool.stats()','   stats.groundBuffers=bed.mesh.byteLength')
 const t=text(),i=t.indexOf('function makeKeepCover(meta)'),j=t.indexOf(' const N=576,range=3',i)
 change(t.slice(i,j),`function makeKeepCover(){
 const walls=[]
 function collect(list,eye,yaw){
  walls.length=0
  for(const [o,,r,d] of list){
   if(d>6400)break
   if(o.k!=='m'&&o.k!=='c'||r[1]<68000)continue
   const [x,y,z,s]=o.pose,[a,b]=o.rotation,C=a*s,S=b*s
   for(const u of [-5.03125,5.03125]){
    walls.push([x+C*u+4.24*S,y+S*u-4.24*C,x+C*u-4.24*S,y+S*u+4.24*C,z+.18*s,z+5.24*s])
   }
   if(o.k==='c')walls.push([x-5*C+4.28125*S,y-5*S-4.28125*C,x+5*C+4.28125*S,y+5*S-4.28125*C,z+.18*s,z+5.24*s])
  }
  prepare(eye,yaw)
 }
`)
 change('return {prepare,blocked}', 'return {collect,blocked}')
 before(' const keepCover={prepare()', ' const solid=makeKeepCover()')
 before('   scene(mirrored,reflectedEye', '   solid.collect(list,eye,viewYaw)')
 change('function draw(list,u){','function draw(list,u,occlude=false){')
 change('const [tri,calls]=draw(list,u)','const [tri,calls]=draw(list,u,true)')
 // Filter inside each batch to preserve the order even with 48-instance flushes.
 change('   const n=group.length\n   for(let i=0;i<n;i++){\n    let obj=group[i],offset=i*8',`   let n=0
   for(const obj of group){
    if(occlude&&obj.parts?.length===1){
     const p=obj.parts[0],q=p.test,a=q.center,h=q.half
     let hidden
     if(range===meta.catalog.models.D[0].ranges[0]||range===meta.catalog.models.I[0].ranges[0]){
      const t=range===meta.catalog.models.D[0].ranges[0]?meta.catalog.models.D[0].tight:meta.catalog.models.I[0].tight
      const [x,y,z,s]=obj.pose,[c,b]=obj.rotation,v=t.center,g=t.half
      hidden=solid.blocked(x+s*(c*v[0]-b*v[1]),y+s*(b*v[0]+c*v[1]),z+s*v[2],s*(abs(c)*g[0]+abs(b)*g[1]),s*(abs(c)*g[1]+abs(b)*g[0]),s*g[2])
     }else hidden=solid.blocked(a[0],a[1],a[2],h[0]+.09,h[1]+.09,h[2]+.09)
     if(hidden){stats.blocks++;continue}
    }
    const offset=n++*8`)
 before("   gl.uniform4fv(u['posesK[0]']", '   if(!n)continue')
 change(' const [x,y,z]=box.center,h=box.half\n for(const [a,b,c,d] of planes){',` const p=box.center,x=p[0],y=p[1],z=p[2],h=box.half
 for(let j=0;j<planes.length;j++){
  const row=planes[j],a=row[0],b=row[1],c=row[2],d=row[3]`)
 change('   stats.groundBuffers=bed.mesh.byteLength',`   stats.groundBuffers=bed.mesh.byteLength
   stats.meshPeak=max(stats.meshPeak||0,stats.groundBuffers+base.byteLength)`)
}