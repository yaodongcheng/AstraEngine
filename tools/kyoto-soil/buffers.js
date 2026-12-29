 if(models){
  const idx=new Uint32Array(data,8+nv*36,ni),v=new Uint32Array(data,8,9*nv)
  const pool=new Set(),lookup=new Uint32Array(nv)
  let byteLength=0,host=0
  for(const parts of Object.values(models))for(const q of parts)for(const r of q.levels||q.ranges){
   const [i,n]=r,s=i>=ni?extraIndices:idx,j=i>=ni?i-ni:i
   let count=0
   for(let k=j;k<j+n;k++)if(!lookup[s[k]])lookup[s[k]]=++count
   const out=count<65536?new Uint16Array(n):new Uint32Array(n),a=new Uint32Array(count*9)
   count=0
   for(let k=j;k<j+n;k++){
    const b=s[k],p=lookup[b]-1
    out[k-j]=p
    if(p===count){
     for(let h=0;h<9;h++)a[p*9+h]=v[b*9+h]
     count++
    }
   }
   for(let k=j;k<j+n;k++)lookup[s[k]]=0
   r.type=out.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
   r.v=a;r.e=out
   host+=a.byteLength+out.byteLength
  }
  function bind(r){
   r.age=stats.frames
   if(r.vao){gl.bindVertexArray(r.vao);return}
   gl.bindVertexArray(r.vao=gl.createVertexArray())
   gl.bindBuffer(gl.ARRAY_BUFFER,r.vb=gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,r.v,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.ib=gl.createBuffer())
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,r.e,gl.STATIC_DRAW)
   for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,offset)
   }
   byteLength+=r.v.byteLength+r.e.byteLength
   pool.add(r)
  }
  function trim(age){
   for(const r of pool)if(stats.frames-r.age>=age){
    pool.delete(r)
    gl.deleteVertexArray(r.vao);gl.deleteBuffer(r.vb);gl.deleteBuffer(r.ib)
    r.vao=r.vb=r.ib=null
    byteLength-=r.v.byteLength+r.e.byteLength
   }
  }
  return {get byteLength(){return byteLength},bind,trim,host,dispose(){trim(0)}}
 }