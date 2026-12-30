// Technical buffer probe only. No scene, character assets, render timing or FPS.
// Compare the city's own pose writer against WebGL2 transform feedback. The
// seven per-instance texels stay private even when a baked frame is shared.
const assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {packAffine,affineBones}=require('./affine.js')

// The bank is scoped to ONE binding and ONE authored clip. Row keys are
// actual clip frame indices, never bins of unrelated procedural actors.
function plan(frames,props,clipFrames,limit){
 assert([props,clipFrames,limit].every(Number.isSafeInteger)&&props>=0&&clipFrames>0&&limit>0)
 assert(frames.length+props<=limit,'Instance texture height exceeded')
 const slots=new Map(),indices=[],sources=[]
 for(const key of frames){
  assert(key===null||Number.isInteger(key)&&key>=0&&key<clipFrames,'Invalid frame')
  if(key===null||!slots.has(key)){
   if(key!==null)slots.set(key,sources.length)
   indices.push(sources.length)
   sources.push(key)
  }else indices.push(slots.get(key))
 }
 const objectsStart=sources.length
 for(let i=0;i<props;i++)indices.push(objectsStart+i)
 return {indices,sources,objectsStart,rows:objectsStart+props}
}

// Run inside an isolated offline Chrome tab. Read back all four columns of
// every matrix, plus a four-influence skinned point with its instance offset.
function verifyGPU({n,rows,table,packed,glsl,stream},bindSkin){
 const gl=document.createElement('canvas').getContext('webgl2')
 if(!gl)throw Error('WebGL2 required')
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE)
 const count=table.length/28,width=7+3*n
 if(Math.max(count,rows,width)>limit)throw Error('GPU texture dimensions')
 const program=gl.createProgram()
 function shader(type,source){
  const s=gl.createShader(type)
  gl.shaderSource(s,source);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 precision highp int;
 uniform highp sampler2D poses,instances;
 ${stream?'layout(location=0) in vec3 pos; layout(location=1) in vec3 normal; out vec4 direction;':'out vec4 c0,c1,c2,c3;'}
 out vec4 point;
 int row;
 vec4 readRow(int k){return texelFetch(poses,ivec2(k,row),0);}
 ${glsl}
 void main(){
  vec4 actor=texelFetch(instances,ivec2(0,gl_InstanceID),0);
  row=int(actor.w);
  ${stream?`mat4 s=citySkin();
  point=s*vec4(pos,1.)+vec4(actor.xyz,0.);
  direction=vec4(normalize(mat3(s)*normal),0.);`:`int j=gl_VertexID;
  mat4 b=bone(j);
  c0=b[0];c1=b[1];c2=b[2];c3=b[3];
  mat4 s=b*.5+bone((j+1)%${n})*.25+bone((j+2)%${n})*.125+bone((j+3)%${n})*.125;
  point=s*vec4(.27,.18,1.24,1.)+vec4(actor.xyz,0.);`}
  gl_Position=vec4(0.,0.,0.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 color;void main(){color=vec4(0.);}')
 gl.transformFeedbackVaryings(program,stream?['point','direction']:['c0','c1','c2','c3','point'],gl.INTERLEAVED_ATTRIBS)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 function texture(unit,name,w,h,data){
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
   gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,data)
  gl.uniform1i(gl.getUniformLocation(program,name),unit)
 }
 const data=new Float32Array(Uint8Array.from(atob(packed),c=>c.charCodeAt(0)).buffer)
 texture(0,'poses',width,rows,data)
 texture(1,'instances',7,count,new Float32Array(table))
 if(stream){
  bindSkin(gl,{...stream,joints:new Uint8Array(stream.joints),weights:new Float32Array(stream.weights)})
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(stream.vertices),gl.STATIC_DRAW)
  for(const i of [0,1]){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i)
  }
 }
 const vertices=stream?stream.count:n
 const out=new Float32Array(vertices*count*(stream?8:20)),buffer=gl.createBuffer(),target=gl.TRANSFORM_FEEDBACK_BUFFER
 gl.bindBuffer(target,buffer);gl.bufferData(target,out.byteLength,gl.STREAM_READ)
 gl.bindBufferBase(target,0,buffer)
 gl.enable(gl.RASTERIZER_DISCARD)
 gl.beginTransformFeedback(gl.POINTS)
 gl.drawArraysInstanced(gl.POINTS,0,vertices,count)
 gl.endTransformFeedback()
 gl.getBufferSubData(target,0,out)
 const error=gl.getError()
 if(error||gl.isContextLost())throw Error('WebGL error '+error)
 const bytes=new Uint8Array(out.buffer),chunks=[]
 for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)))
 return {gpu,limit,feedback:btoa(chunks.join(''))}
}

async function probe(browser,independent){
 const h=humanoid(),rig=livingRig(anim,h),n=h.n,people=1000,props=64,clipFrames=60
 const shared=Array.from({length:clipFrames},(_,frame)=>
  rig.sample({id:7,motion:'行走',motionTime:frame/60},frame/60).slice())
 assert.notDeepEqual(shared[0],shared[17])
 const keys=Array.from({length:people},(_,i)=>i<independent?null:(i*7)%clipFrames)
 const {indices,sources,rows}=plan(keys,props,clipFrames,2048)
 const stride=28+n*16,temp=new Float32Array(stride*rows),table=new Float32Array(28*indices.length)
 const reference=[]
 for(let i=0;i<indices.length;i++){
  const object=i>=people
  const pose=object?new Float32Array(n*16):keys[i]===null?
   rig.sample({id:i,motion:'行礼',motionTime:i/people*1.8},i/people*1.8).slice():shared[keys[i]]
  if(object)for(let k=0;k<pose.length;k+=16){
   for(const d of [0,5,10,15])pose[k+d]=1
   pose[k+12]=(i-people)*.001
  }
  reference.push(pose)
  temp.set(pose,indices[i]*stride+28)
  table.set([(i%40)*.25,Math.floor(i/40)*.25,i/4096,indices[i]],28*i)
 }
 const length=packAffine(temp,rows,n),packed=Buffer.from(temp.buffer,0,length*4).toString('base64')
 const page=await browser.newPage({offline:true})
 let res
 try{res=await page.evaluate(verifyGPU,{n,rows,packed,table:[...table],glsl:affineBones()})}
 finally{await page.close()}
 const raw=Buffer.from(res.feedback,'base64'),got=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
 assert.equal(got.length,n*indices.length*20)
 let matrixError=0,pointError=0
 for(const [i,m] of reference.entries())for(let j=0;j<n;j++){
  const offset=20*(i*n+j)
  for(let c=0;c<16;c++)matrixError=Math.max(matrixError,Math.abs(got[offset+c]-m[16*j+c]))
  for(let d=0;d<4;d++){
   let x=d===3?0:table[28*i+d]
   for(let l=0;l<4;l++){
    const k=16*((j+l)%n)+d
    x+=[.5,.25,.125,.125][l]*(.27*m[k]+.18*m[k+4]+1.24*m[k+8]+m[k+12])
   }
   pointError=Math.max(pointError,Math.abs(x-got[offset+16+d]))
  }
 }
 assert.equal(matrixError,0)
 assert(pointError<.00001,'Four-weight deviation '+pointError)
 return {gpu:res.gpu,maxTextureSize:res.limit,people,props,independent,sharedFrames:sources.length-independent,
  rows,instances:indices.length,texelBytes:length*4+table.byteLength,matrices:n*indices.length,matrixError,pointError}
}
async function main(){
 const browser=await require(process.argv[2]).chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const reports=[]
  for(const n of [1000,100])reports.push(await probe(browser,n))
  console.log(JSON.stringify({browser:browser.version(),reports},null,2))
 }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={plan,verifyGPU}
