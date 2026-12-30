// Same vertex stream is submitted to the sun, reflected camera and street.
async function actorRenderer(input,anim){
 const rig=townRig(anim),shadow=gpu.shadowMap(gl,1536)
 const statsB=stats.people={bones:rig.n,geometryBytes:0,shadowBytes:shadow.size**2*4,textureBytes:0,animationMs:0}
 const vertex=`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec2 texcoord;
 layout(location=3) in vec4 joint;
 layout(location=4) in vec3 tint;
 layout(location=5) in vec3 lid;
 uniform mat4 vp,transform;
 uniform highp sampler2D poseMap;
 mat4 bone(int i){
  return mat4(texelFetch(poseMap,ivec2(0,i),0),texelFetch(poseMap,ivec2(1,i),0),
              texelFetch(poseMap,ivec2(2,i),0),texelFetch(poseMap,ivec2(3,i),0));
 }
 uniform float blink;
 uniform vec4 expression;
 uniform float jaw;
 uniform int faceStart;
 out vec3 P,N,dyed;
 out vec2 uv;
 flat out int part;
 void main(){
  mat4 skin=bone(int(joint.y))*(1.-joint.w)+bone(int(joint.z))*joint.w;
  mat4 model=transform*skin;
  part=int(joint.x);
  bool chin=part==13||part==19||part==20||(part==16&&pos.z<1.53);
  vec3 moved=pos+lid*(chin?jaw:blink);
  int landmark=gl_VertexID-faceStart;
  if(part==16 && landmark>=0 && landmark<468 && any(notEqual(expression,vec4(0.))))
   moved+=(bone(landmark+${rig.n})*expression).xyz;
  uv=texcoord;dyed=tint;
  if(part>=17&&part<=19){
   if(any(notEqual(expression,vec4(0.)))){
    vec3 a=(bone(int(texcoord.x)+${rig.n})*expression).xyz;
    vec3 b=(bone(int(texcoord.y)+${rig.n})*expression).xyz;
    moved+=mix(a,b,tint.x);
   }
   if(part==17)dyed.yz+=(moved.xz-pos.xz)*vec2(-1000.,1000.);
  }
  P=(model*vec4(moved,1.)).xyz;
  N=mat3(model)*normal;
  gl_Position=vp*vec4(P,1.);
 }`
 const pass=program(vertex,`
 in vec3 P,N,dyed;
 in vec2 uv;
 flat in int part;
 uniform vec3 sun,eye,sky;
 uniform vec4 weather;
 uniform mat4 detail,light,shade,roof;
 uniform highp sampler2DShadow detailTex,lightTex,body,roofTex;
 uniform sampler2D fabric,face,hair;
 uniform vec2 gaze;
 uniform float closeup,jaw;
 uniform float blink;
 uniform float plane;
 out vec4 pixel;
 void main(){
  if(P.z<plane)discard;
  vec3 n=normalize(N),v=normalize(eye-P);
  if(dot(n,v)<0.)n=-n;
  vec3 c;
  float coverage=1.;
  float gloss=.012,cornea=0.,skin=0.,moist=0.;
  if(part==0){
   c=texture(fabric,uv).rgb;
   vec2 threads=uv*vec2(1536.,1024.)*5.2;
   vec2 fade=1.-smoothstep(vec2(.15),vec2(.86),fwidth(threads));
   c*=1.04+.083*dot(fade,sin(threads*6.283));
  }else if(part==1){
   c=vec3(.165,.15,.155);
  }else if(part==2||part==6){
   float strand=sin((uv.x*7.+uv.y*31.)*6.283);
   c=(part==6?vec3(.53,.268,.193):vec3(.693,.553,.369))*(.89+.135*strand);
  }else if(part==3){
   c=texture(face,vec2(143.+35.*uv.x,311.+53.*uv.y)/vec2(textureSize(face,0))).rgb*(.96+.04*cos(uv.y*15.));gloss=.021;
  }else if(part==10||part==11){
   vec4 f=texture(hair,uv);
   if(part==10){
    if(plane< -400.){
     coverage=smoothstep(.13,.86,f.a);
     if(coverage<.045)discard;
    }else if(f.a<.44)discard;
   }
   c=pow(max(vec3(.001),dyed*f.rgb),vec3(.455));gloss=.023;
  }else if(part==12||part==13){
   c=pow(max(vec3(.001),dyed),vec3(.455));gloss=.019;
  }else if(part==20){
   // Continuous neck shading in the reference pose, reusing the existing cheek grain.
   vec2 tile=abs(fract(uv*vec2(.022,.018)+.43)-.5)*2.;
   vec2 at=vec2(129.,330.)+tile*vec2(47.,56.);
   vec3 grain=texture(face,at/vec2(textureSize(face,0))).rgb;
   float throat=exp(-pow(abs(abs(uv.x)-.29*(uv.y+160.))*.10,2.));
   float shade=.81+.1*throat-.12*smoothstep(-118.,-80.,uv.y);
   c=mix(vec3(.735,.465,.339),grain,.69)*shade*pow(max(dyed,vec3(.01)),vec3(.32));
   gloss=.013;
  }else if(part==17){
   // Iris projection in socket space. Moving the eyelid clips the pupil
   // without rescaling it. Skylight glints are independent of the iris.
   vec2 coord=dyed.yz;
   float t=dyed.x;
   float corners=smoothstep(8.,14.,abs(coord.x));
   float lidShadow=smoothstep(.02,.43,t);
   vec3 white=mix(vec3(.595,.511,.456),vec3(.51,.244,.185),corners);
   vec2 iris=(coord-gaze*vec2(3.05,2.3))/5.92;
   float r=length(iris);
   float aa=clamp(fwidth(r),.03,.32);
   float pupil=1.-smoothstep(.396-aa,.396+aa,r);
   vec3 brown=vec3(.274,.145,.072);
   if(closeup>0.){
    float angle=atan(iris.y,iris.x);
    brown*=1.+closeup*(.086*sin(angle*34.+r*2.)+.073*sin(angle*57.-r*8.)-.19*iris.y);
    vec2 glint=(coord-vec2(-1.55,1.57))/5.64-gaze*.12;
    glint+=vec2(0.,dot(n,v)-.95)*.55;
    cornea=closeup*(.45*exp(-dot(glint,glint)*41.)+.08*exp(-dot(glint*vec2(2.,8.),glint*vec2(2.,8.))));
   }
   brown=mix(brown,vec3(.079,.051,.045),smoothstep(.76,1.,r));
   brown=mix(brown,vec3(.038,.024,.021),pupil);
   c=mix(brown,white,smoothstep(1.-aa,1.+aa,r));
   c*=mix(.52,1.,lidShadow)*(1.-.33*smoothstep(.82,1.,t))*(1.-.48*blink);
   moist=closeup*smoothstep(.8,.96,t)*(1.-blink);
   gloss=.081;
  }else if(part==19){
   float side=abs(2.*dyed.z-1.);
   float gap=abs(fract(dyed.y/7.85+.02)-.5)*2.;
   float edge=.31-.046*gap*gap-.12*side;
   float enamel=(1.-smoothstep(edge-.035,edge+.035,dyed.x))*smoothstep(.14,.53,jaw);
   enamel*=smoothstep(.0,.13,gap)*(1.-smoothstep(.52,.89,side));
   c=mix(vec3(.116,.038,.033),vec3(.49,.394,.313),enamel);
   c*=.77+.19*sin(dyed.x*3.14);gloss=.001;
  }else if(part==18){
   c=vec3(.116,.069,.048);gloss=.007;
  }else{
   vec2 sampleUV=uv;
   gloss=.016;
   if(part==16&&closeup>0.){
    vec2 pixels=vec2(textureSize(face,0));
    vec2 eyeUV=uv*pixels;
    skin=closeup;
    float lip=length((eyeUV-vec2(322.,451.))/vec2(87.,25.));
    gloss+=.065*moist+.024*skin*(1.-smoothstep(.26,1.,lip));
   }
   c=texture(face,sampleUV).rgb*pow(max(vec3(.001),dyed),vec3(.455));
  }
  vec4 p=vec4(P+n*.006,1.);
  vec3 d=(detail*p).xyz*.5+.5,f=(light*p).xyz*.5+.5,b=(shade*p).xyz*.5+.5;
  float sh=texture(detailTex,d-vec3(0,0,.00017));
  sh=mix(sh,texture(lightTex,f-vec3(0,0,.00009)),smoothstep(.42,.49,max(abs(d.x-.5),abs(d.y-.5))));
  if(max(abs(b.x-.5),abs(b.y-.5))<.49)sh*=texture(body,b-vec3(0,0,.00042));
  float open=texture(roofTex,(roof*p).xyz*.5+.5-vec3(0,0,.00022));
  vec3 amb=mix(vec3(.34,.253,.195),vec3(.47,.545,.63),n.z*.5+.5)*mix(.49,.93,open);
  amb*=mix(vec3(.078,.118,.221),vec3(.84+.16*weather.y),weather.x);
  vec3 direct=mix(vec3(2.51,1.12,.49),vec3(3.24,2.62,1.86),smoothstep(.22,.56,sun.z))*sh*mix(.02,weather.y,weather.x);
  float spec=pow(max(dot(n,normalize(sun+v)),0.),38.);
  vec3 color=pow(max(c,vec3(.02)),vec3(2.16))*(amb+direct*max(dot(n,sun),0.))*(1.-.19*weather.w*open)+gloss*spec*direct;
  if(part==16&&closeup>0.){
   float soft=max(0.,.23-.23*abs(dot(n,sun)));
   float sheen=.012*pow(1.-max(0.,dot(n,v)),3.)+.006*max(n.z,0.);
   color+=skin*(.14*amb*color+direct*c*vec3(.095,.048,.027)*soft+amb*sheen);
  }
  if(part==17)color+=amb*vec3(.96,1.,1.09)*(cornea+moist*.051);
  color=mix(color*mix(.63,1.,weather.x),sky,(1.-exp(-length(eye-P)*weather.z))*.35);
  color=color*(2.1*color+.155)/(color*(2.08*color+.84)+.28);
  pixel=vec4(pow(max(color,vec3(0)),vec3(.45455)),coverage);
 }`),depth=program(vertex,`in vec2 uv;flat in int part;uniform sampler2D hair;void main(){if(part==10&&texture(hair,uv).a<.44)discard;}`)
 const filter=gl.getExtension('EXT_texture_filter_anisotropic')
 const textures=await Promise.all(input.maps.map(async (url,layer)=>{
  const tex=gl.createTexture(),img=new Image()
  img.src=url;await img.decode()
  bind(0,gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
  if(filter&&layer===0)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  statsB.textureBytes+=Math.ceil(img.width*img.height*16/3)
  return tex
 }))
 const decode=str=>new Response(new Blob([Uint8Array.fromBase64(str)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 let shapes,faceStart
 const meshes=await Promise.all(input.meshes.map(async({v,i,stride})=>{
  const [vb,ib]=await Promise.all([decode(v),decode(i)])
  let verts=columns(new Uint8Array(vb),stride,true).buffer
  let indices=columns(new Uint8Array(ib),1,true).buffer
  if(stride===18){
   faceStart=verts.byteLength/(stride*4)-801
   shapes=faceShapes(new Float32Array(verts),faceStart)
   const eyeFit=fitEyes(new Float32Array(verts),new Uint32Array(indices),faceStart)
   const mouth=fitPortrait(eyeFit.vertices,eyeFit.indices,faceStart)
   verts=mouth.vertices.buffer;indices=mouth.indices.buffer
   statsB.mouth={removed:mouth.cut,added:mouth.added}
   statsB.eyes={removed:eyeFit.cut,added:eyeFit.added}
  }
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  for(const [target,data] of [[gl.ARRAY_BUFFER,verts],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
   gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW)
   statsB.geometryBytes+=data.byteLength
  }
  for(const [a,n,k] of [[0,3,0],[1,3,3],[2,2,6],[3,4,8],[4,3,12],[5,3,15]]){
   if(k>=stride)continue
   gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,stride*4,k*4)
  }
  const count=gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)/4
  gl.bindVertexArray(null)
  return {vao,count}
 }))
 statsB.faces=meshes.map(m=>m.count/3)
 const palette=gl.createTexture()
 bind(5,gl.TEXTURE_2D,palette)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,4,rig.n+468)
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,rig.n,4,468,gl.RGBA,gl.FLOAT,shapes)
 for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
 statsB.paletteBytes=rig.n*64
 statsB.morphBytes=shapes.byteLength
 const expressions=expressionController()
 let shade,lighting,pose,world,facial
 function draw(shader,vp,from,plane){
  if(!statsB.submitted)return
  const u=shader.loc
  gl.useProgram(shader.id);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE)
  gl.uniformMatrix4fv(u.vp,false,vp);gl.uniformMatrix4fv(u.transform,false,world)
  bind(5,gl.TEXTURE_2D,palette);gl.uniform1i(u.poseMap,5);gl.uniform1f(u.blink,.098+.902*facial.blink);gl.uniform1f(u.jaw,facial.jaw)
  gl.uniform1i(u.faceStart,faceStart)
  const [smile,brow,knit,mouth]=facial.weights,gain=facial.near?facial.gain:0
  gl.uniform4f(u.expression,gain*smile,gain*brow,gain*knit,gain*mouth)
  bind(7,gl.TEXTURE_2D,textures[1]);gl.uniform1i(u.hair,7)
  if(shader===pass){
   gl.uniform2fv(u.gaze,facial.gaze);gl.uniform1f(u.closeup,gain)
   const {conditions,localMatrix,lightMatrix,roof}=lighting
   for(const [key,unit,texture] of [['fabric',6,textures[0]],['face',8,textures[2]],['body',9,shadow.texture],['lightTex',3,farMap.texture],['detailTex',4,nearMap.texture],['roofTex',10,overhead.texture]]){
    bind(unit,gl.TEXTURE_2D,texture);gl.uniform1i(u[key],unit)
   }
   for(const [key,matrix] of Object.entries({detail:localMatrix,light:lightMatrix,shade,roof}))gl.uniformMatrix4fv(u[key],false,matrix)
   gl.uniform1f(u.plane,plane);gl.uniform3fv(u.eye,from);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.sky,conditions.fogColor)
   gl.uniform4f(u.weather,daylight,weather.preset.light,conditions.fog,weather.rain)
  }
  const alpha=shader===pass&&plane===-500
  if(alpha)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  for(const {vao,count} of meshes){
   gl.bindVertexArray(vao)
   gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
   statsB.draws++;statsB.triangles+=count/3
  }
  gl.bindVertexArray(null)
  if(alpha)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
 }
 function prepare(sim,fr,pixels,lights){
  const a=sim.actor
  lighting=lights
  statsB.draws=statsB.triangles=0
  statsB.visible=+visible(fr,{center:[a.x,a.y,a.z+.87],radius:1.14})
  statsB.submitted=+(statsB.visible||hypot(a.x-eye[0],a.y-eye[1])<26)
  const t=performance.now(),c=cos(a.angle),s=sin(a.angle)
  a.slope=ground(a.x+.103*s,a.y-.103*c)-ground(a.x-.103*s,a.y+.103*c)
  const startFace=performance.now()
  const distance=hypot(a.x-eye[0],a.y-eye[1],a.z+1.55-eye[2])
  const seen=sim.expressive&&statsB.visible&&distance<3.3&&visible(fr,{center:[a.x,a.y,a.z+1.55],radius:.27})
    &&(eye[0]-a.x)*c+(eye[1]-a.y)*s>-.18*distance
  facial=expressions.sample(sim.expression,sim.clock,distance,seen,a.eyeLead,a.greet,a.strength,sim.replyTime)
  a.nod=facial.nod;a.tilt=facial.tilt
  statsB.faceMs=performance.now()-startFace
  statsB.faceActive=facial.near;statsB.jaw=facial.jaw;statsB.smile=facial.weights[0];statsB.blink=facial.blink
  pose=rig.sample(a,sim.clock)
  bind(5,gl.TEXTURE_2D,palette)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,rig.n,gl.RGBA,gl.FLOAT,pose)
  world=[s,-c,0,0,c,s,0,0,0,0,1,0,a.x,a.y,a.z,1]
  statsB.animationMs=performance.now()-t
  shade=sunShadowMatrix(sun,eye,23)
  shadow.draw(()=>draw(depth,shade))
 }
 return {prepare,shadow,get shade(){return shade},show:(...args)=>draw(pass,...args)}
}
