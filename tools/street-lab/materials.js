const surface=gl.createTexture()
const images=await Promise.all(__JPG__.map(async src=>{
  const img=new Image()
  img.src='data:image/jpeg;base64,'+src
  await img.decode()
  if(img.width!==1024||img.height!==1024)throw Error('material size')
  return img
}))
bind(6,array,surface)
gl.texStorage3D(array,11,gl.RGBA8,1024,1024,4)
const conversion=gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL)
gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
// Pack all seven sampled channels, retaining the original spatial resolution.
// GPU copies keep linear data away from canvas colour conversion.
{
 const pack=program(source.fullscreen,`
 in vec2 uv;
 uniform sampler2D rgb,arm;
 uniform bool normalLayer;
 out vec4 packedValue;
 void main(){
   ivec2 p=ivec2(gl_FragCoord.xy);
   vec3 a=texelFetch(arm,p,0).rgb;
   packedValue=vec4(texelFetch(rgb,p,0).rgb,normalLayer?a.g:a.r);
 }`)
 const scratch=gl.createFramebuffer(),tmp=gl.createTexture(),arm=gl.createTexture()
 gl.bindFramebuffer(gl.FRAMEBUFFER,scratch)
 gl.viewport(0,0,1024,1024);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
 gl.useProgram(pack.id)
 gl.uniform1i(pack.loc.rgb,0);gl.uniform1i(pack.loc.arm,1)
 function put(unit,target,img){
   bind(unit,tex2,target)
   gl.texParameteri(tex2,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
   gl.texImage2D(tex2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   img.removeAttribute('src')
 }
 for(let i=0;i<4;i++){
   const offset=i<2?0:3
   if(i%2===0)put(1,arm,images[offset+2])
   put(0,tmp,images[offset+i%2])
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,surface,0,i)
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('material framebuffer')
   gl.uniform1i(pack.loc.normalLayer,i%2)
   gl.drawArrays(gl.TRIANGLES,0,3)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.deleteTexture(tmp);gl.deleteTexture(arm);gl.deleteFramebuffer(scratch);gl.deleteProgram(pack.id)
}
images.length=0
gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,conversion)
bind(6,array,surface)
gl.generateMipmap(array)
const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
if(aniso)gl.texParameterf(array,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
stats.surfaceBytes=4*4*(4**11-1)/3
