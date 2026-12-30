// Loaded only in the local study. No change to archived R19e pages.
module.exports=(change,before,source)=>{
 before('function page(data,extraIndices=null,models){',source('surfaces.js')+`
 const keyed=paramsK.has('surfaceTable')&&gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)>16&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096
 function sendSurfaces(table){
  const id=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+16);gl.bindTexture(gl.TEXTURE_2D,id)
  const h=table.length/1024
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,256,h)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,h,gl.RGBA,gl.FLOAT,table)
  return id
 }
 const emptySurface=keyed?sendSurfaces(new Float32Array(1024)):null
 function useSurface(id){
  gl.activeTexture(gl.TEXTURE0+16)
  gl.bindTexture(gl.TEXTURE_2D,id)
 }
 function surfaceCode(v){
  if(!keyed)return v
  return v.replace('layout(location=1) in vec3 n;', 'layout(location=1) in vec3 inputNormal;')
   .replace('layout(location=3) in float material;', 'layout(location=3) in float tagValue; layout(location=4) in float surfaceKey; uniform highp sampler2D surfaces;')
   .replace('void main(){','void main(){ vec3 n=inputNormal;float material=tagValue; if(surfaceKey>0.){int j=int(surfaceKey)-1;vec4 r=texelFetch(surfaces,ivec2(j&255,j>>8),0);n=r.xyz;material=r.w;}')
 }`)
 change('catalog=stats.cityBuffers={before:0','catalog=stats.cityBuffers={surfaceTable:keyed,entries:0,lutBytes:0,compact:0,decoded:0,before:0')
 before('   r.type=r.e.BYTES_PER_ELEMENT===2?',`   if(keyed){
    const q=surfaceStream(r.v,verify)
    if(q){
     if(verify)catalog.decoded+=q.packed.length/6
     r.v=q.packed;r.table=q.table;host+=q.table.byteLength
     catalog.compact++;catalog.entries+=q.used;catalog.lutBytes+=q.table.byteLength
    }
   }`)
 change('if(r.vao){gl.bindVertexArray(r.vao);return}','if(r.vao){if(r.table)useSurface(r.lookup);gl.bindVertexArray(r.vao);return}')
 change(`   for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,offset)
   }`,`   if(r.table){
    for(const [i,size,offset] of [[0,3,0],[2,2,12],[4,1,20]]){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,24,offset)
    }
    r.lookup=sendSurfaces(r.table);byteLength+=r.table.byteLength
   }else for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,36,offset)
   }`)
 before('    r.vao=r.vb=r.ib=null','    if(r.lookup){gl.deleteTexture(r.lookup);r.lookup=null;byteLength-=r.table.byteLength}')
 change('const pass=program(houseVertex,houseFragment),cast=program(houseVertex,source.depth)','const pass=program(surfaceCode(houseVertex),houseFragment),cast=program(surfaceCode(houseVertex),source.depth)')
 before('  gl.uniformMatrix4fv(u.vp,false,mat);gl.uniform1i(u.soil,0);','  if(u.surfaces){gl.uniform1i(u.surfaces,16);useSurface(emptySurface)}')
}
