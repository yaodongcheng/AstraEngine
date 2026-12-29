const soilMap=gl.createTexture(),strataTarget=gl.TEXTURE_2D_ARRAY
bind(0,strataTarget,soilMap)
gl.texStorage3D(strataTarget,11,gl.RGBA8,1024,1024,4)
for(let j=0;j<2;j++){
 const pair=await unpackSoil(soilBook[j],7537+j*231)
 for(let k=0;k<2;k++)gl.texSubImage3D(strataTarget,0,0,0,2*j+k,1024,1024,1,gl.RGBA,gl.UNSIGNED_BYTE,pair[k])
 soilBook[j]=null
}
gl.generateMipmap(strataTarget)
gl.texParameteri(strataTarget,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
if(af)gl.texParameterf(strataTarget,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
stats.strataBytes=16*(4**11-1)/3
