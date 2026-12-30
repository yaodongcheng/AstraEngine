// Reference points on the original two-weight sole. Preserve its arch,
// ankle roll and ball-of-foot blend. Coordinates are camera-relative metres.
export function solePair(out,o,a,index,side,pad,eye){
 const {palette:m,angle,width:w,height:h}=a
 const c=Math.cos(angle),s=Math.sin(angle)
 const x=.103*side,j=index[side>0?'foot_r':'foot_l']*16,k=index[side>0?'ball_r':'ball_l']*16
 for(let i=0;i<2;i++){
  const y=i?.114:-.048,t=i?.211:0
  const X=(1-t)*(m[j]*x+m[j+4]*y+m[j+12])+t*(m[k]*x+m[k+4]*y+m[k+12])
  const Y=(1-t)*(m[j+1]*x+m[j+5]*y+m[j+13])+t*(m[k+1]*x+m[k+5]*y+m[k+13])
  const Z=(1-t)*(m[j+2]*x+m[j+6]*y+m[j+14])+t*(m[k+2]*x+m[k+6]*y+m[k+14])
  out[o]=a.x-eye[0]+w*(X*s+Y*c)
  out[o+1]=a.y-eye[1]+w*(Y*s-X*c)
  out[o+2]=a.z+pad-eye[2]+Z*h
  out[o+3]=w
  o+=4
 }
}
// Approximate the small area of sky hidden by each sole. Sample the resolved
// depth *without* attaching that texture to the destination. Reuse the scene
// color. No full-screen copy, terrain texture, ground decal or new physics.
function closeSoles(index,limit,stat,audit){
 const shader=program(`
 uniform mat4 vp;
 layout(location=0) in vec4 heel;
 layout(location=1) in vec4 toe;
 flat out vec4 h,t;
 out vec3 ray;
 void main(){
  h=heel;t=toe;
  vec3 r=vec3(vp[0].x,vp[1].x,vp[2].x),u=vec3(vp[0].y,vp[1].y,vp[2].y),f=vec3(vp[0].w,vp[1].w,vp[2].w);
  vec3 center=(h.xyz+t.xyz)*.5;
  float z=dot(center,f);
  vec2 mid=vec2(dot(r,center),dot(u,center))/max(.12,z);
  vec2 scale=vec2(length(r),length(u));
  float width=.25*h.w+.5*length(h.xyz-t.xyz);
  vec2 halfBox=width*(scale+abs(mid))/max(.08,z-width);
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 ndc=z<=width?corner:mid+corner*halfBox;
  gl_Position=vec4(ndc,0.,1.);
  if(z< -width)gl_Position.x=2.;
  ray=f+r*(ndc.x/dot(r,r))+u*(ndc.y/dot(u,u));
 }`,`
 uniform highp sampler2D zTex;
 flat in vec4 h,t;
 in vec3 ray;
 out vec4 ink;
 void main(){
  float d=texelFetch(zTex,ivec2(gl_FragCoord.xy),0).r;
  float forward=.08/(1.-d*(1.-.08/1250.));
  vec3 p=forward*ray;
  vec2 span=t.xy-h.xy;
  float at=clamp(dot(p.xy-h.xy,span)/max(.0001,dot(span,span)),0.,1.);
  vec3 gap=mix(h.xyz,t.xyz,at)-p;
  float drop=max(gap.z,0.);
  float radial=dot(gap.xy,gap.xy);
  float r=(.065+.009*at)*h.w+.39*drop;
  float soft=.32*exp2(-1.28*radial/(r*r)-18.*drop);
  float halo=.134*exp2(-125.*radial-11.*drop);
  float fade=(1.-smoothstep(6.,11.,forward))*smoothstep(-.023,.003,gap.z);
  ink=vec4(0.,0.,0.,(soft+halo)*fade);
 }`)
 const vao=gl.createVertexArray(),store=gl.createBuffer()
 const rows=new Float32Array(limit*2*8)
 const framebuffer=gl.createFramebuffer()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,store)
 gl.bufferData(gl.ARRAY_BUFFER,rows.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i)
  gl.vertexAttribDivisor(i,1)
 }
 gl.bindVertexArray(null)
 let n=0,attached=null
 stat.soleBytes=rows.byteLength
 return {
  begin(){n=0;stat.solePairs=0;if(audit)stat.heights=[]},
  push(a,pad){
   for(let side=-1;side<=1;side+=2){
    const o=n*8
    solePair(rows,o,a,index,side,pad,eye)
    if(audit&&a===life.trail){
     const sample=i=>rows[i+2]+eye[2]-ground(rows[i]+eye[0],rows[i+1]+eye[1])
     stat.heights.push([side,sample(o),sample(o+4)])
    }
    n++
   }
  },
  draw(frame,matrix){
   stat.solePairs=n
   if(!n||stat.hideSoles)return
   gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
   if(attached!==frame.color){
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frame.color,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Missing contact buffer')
    attached=frame.color
   }
   gl.useProgram(shader.id);gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,store);gl.bufferSubData(gl.ARRAY_BUFFER,0,rows,0,n*8)
   bind(1,gl.TEXTURE_2D,frame.depth)
   gl.uniform1i(shader.loc.zTex,1);gl.uniformMatrix4fv(shader.loc.vp,false,matrix)
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND)
   gl.blendFuncSeparate(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
   gl.disable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
   gl.bindVertexArray(null)
   stat.draws++;stat.triangles+=n*2
  }
 }
}
