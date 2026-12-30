// One row per submitted resident, also referenced by worn parts. No CPU skinning.
async function livingRenderer(input,anim){
 const {human,reindex}=cityRigOrder(humanoid())
 const walk=input.walk&&!paramsK.has('legacyWalk')?passerWalk(anim,human,input.walk):null
 const rig=livingRig(anim,human,null,walk?.pose),ward=wardrobe(human,paramsK.has('distinct'),paramsK.has('rites'),paramsK.has('yoke'),paramsK.has('locks'),paramsK.has('parasols'),paramsK.has('bundle'),paramsK.has('wares')?shopWares:null)
 rig.enableStride?.(paramsK.has('stride'),paramsK.has('plant'))
 rig.enableFocus?.(paramsK.has('focusPose'))
 rig.bindTools?.(ward.parts)
 // Retain the wardrobe and scenery helpers. In library builds replace
 // the entire body sampler before the first frame, including LOD poses.
 if(input.library)Object.assign(rig,await townPlayer(anim,human,input.library))
 const coarseBones=rig.compactLOD(!paramsK.has('fullRig'))
 const shadow=gpu.shadowMap(gl,1536),tex=gl.TEXTURE_2D
 const width=rig.n*4+7,cap=1024
 const affine=paramsK.has('affine'),gpuWidth=affine?rig.n*3+7:width
 const data=new Float32Array(width*4*cap)
 const stat=stats.people={bones:rig.n,coarseBones,geometryBytes:0,textureBytes:0,shadowBytes:shadow.size**2*4,paletteBytes:gpuWidth*16*cap,paletteStagingBytes:data.byteLength}
 stat.rigOrder='UE4';stat.reference='Astra-N';stat.remapped={}
 const textiles=paramsK.has('textiles'),damp=paramsK.has('damp'),splash=damp&&paramsK.has('splash')
 const faceRows=paramsK.has('headRanges')||paramsK.has('faceRows')
 const vertex=`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec2 texcoord;
 layout(location=3) in vec4 joint;
 layout(location=4) in vec3 tint;
 layout(location=5) in vec3 lid;
 layout(location=6) in uint instance;
 layout(location=7) in float region;
 uniform mat4 vp;
 uniform highp sampler2D poseMap,profiles;
 uniform int faceStart,debugJoint;
 out vec3 P,N,dyed;
 ${damp?'out vec4 soak;':''}${splash?'out vec2 bindXY;':''}
 out vec3 facialZone,templeUV;
 out vec2 uv;
 flat out int part;
 flat out vec4 eyes,paint,lookData;
 flat out vec3 debugColor;
 vec4 readRow(int i){return texelFetch(poseMap,ivec2(i,int(instance)),0);}
 ${affine?affineBones():'mat4 bone(int i){int n=7+i*4;return mat4(readRow(n),readRow(n+1),readRow(n+2),readRow(n+3));}'}
 vec4 prop(int i,int k){return texelFetch(profiles,ivec2(i,k),0);}
 vec3 shape(int i,vec4 w){return (mat4(prop(i,0),prop(i,1),prop(i,2),prop(i,3))*w).xyz;}
 void main(){
  vec4 a=readRow(0),body=readRow(1),expression=readRow(2);
  eyes=readRow(3);paint=readRow(4);lookData=readRow(5);
  vec4 size=readRow(6);
  part=int(joint.x);uv=texcoord;
  ${splash?'bindXY=pos.xy;':''}
  ${damp?`
  int weatherBits=int(lookData.w);
  lookData.w=float(weatherBits&7);
  soak=vec4(vec3((weatherBits>>3)&127,(weatherBits>>10)&127,(weatherBits>>17)&127)/127.,part==49?5.:pos.z);`:''}dyed=tint;facialZone=vec3(0.);
  templeUV=vec3(0.);
  ${wardrobeHideGLSL(human)}
  if((part>=10&&part<=12&&body.w>.5)||(part==13&&paint.w>.5)){
   gl_Position=vec4(0.,0.,2.,1.);return;
  }
  mat4 skin=bone(int(joint.y));
  if(joint.w>0.)skin=skin*(1.-joint.w)+bone(int(joint.z))*joint.w;
  float weight=(debugJoint==int(joint.y)?1.-joint.w:0.)+(debugJoint==int(joint.z)?joint.w:0.);
  debugColor=vec3(weight,sin(weight*3.14159)*.78,.2+.6*(1.-weight));
  bool chin=part==13||part==19||(part==20&&texcoord.y>0.)||((part==16||part==20)&&pos.z<1.53);
  vec3 moved=part==36?pos:pos+lid*(chin?eyes.w:lookData.x);
  if(part==36){
   facialZone=vec3(pos.x,pos.z,lid.z);
   if(${paramsK.has('fibres')?'true':'false'}){
    // Rest-space coordinates follow the temples even during a head turn.
    templeUV.xy=vec2(pos.y,lid.z);
    templeUV.z=smoothstep(.014,.086,pos.y);
   }
  }
  bool morph=eyes.z>0.;
  if(part==16){
   int id=${faceRows?'int(texcoord.x)':'gl_VertexID-faceStart'},k=4+int(body.z)*2;
   vec4 face=prop(id,k);
   uv=face.xy;
   vec4 depthZone=prop(id,k+1);
   moved+=vec3(face.zw,depthZone.x);
   facialZone=depthZone.yzw;
   if(morph)moved+=shape(id,expression);
  }else if(part==20){
   int id=int(texcoord.x),k=4+int(body.z)*2;
   vec4 face=prop(id,k);
   float ring=texcoord.y,decay=1.-smoothstep(0.,4.,ring);
   vec2 cheek=prop(205,k).xy;
   uv=face.xy;
   facialZone=vec3(cheek+vec2(pos.x*.29,pos.z*.24-.37),decay);
   moved+=vec3(face.zw,prop(id,k+1).x)*decay;
   if(morph)moved+=shape(id,expression)*decay;
  }else if(part>=17&&part<=19&&morph){
   moved+=mix(shape(int(texcoord.x),expression),shape(int(texcoord.y),expression),tint.x);
   if(part==17)dyed.yz+=(moved.xz-pos.xz)*vec2(-1000.,1000.);
  }
  if(part>=10&&part<=20){
   if((part==16||part==20)&&${paramsK.has('atlasEdge')?'false':'true'}){
    // The front photograph has no valid samples behind the jaw. Use
    // a local cheek patch for both sides of the shared UV boundary.
    vec2 cheek=prop(205,4+int(body.z)*2).xy;
    vec2 q=vec2(pos.y-.044,pos.z-1.543);
    float side=smoothstep(.043,.066,abs(pos.x))*(1.-smoothstep(.038,.071,pos.y));
    float fade=side*(1.-smoothstep(1.564,1.596,pos.z))*smoothstep(1.462,1.513,pos.z);
    templeUV=vec3(cheek+q*vec2(.66,-.52),fade);
   }
   float jaw=(1.-smoothstep(1.48,1.56,pos.z))*smoothstep(1.41,1.48,pos.z);
   moved.x*=1.+size.x+size.y*jaw;
   moved.y+=size.z*smoothstep(.071,.115,pos.y);
   if(${paramsK.has('complexion')?'true':'false'}&&(part==16||part==20)){
    // These fields decay before the eye sockets, lips, ears and collar.
    // Shared face/neck boundary uses the same reference space on either side.
    vec2 bridge=(pos.xz-vec2(0.,1.553))/vec2(.022,.029);
    vec2 cheek=(vec2(abs(pos.x),pos.z)-vec2(.046,1.547))/vec2(.027,.028);
    float nose=1.-smoothstep(.05,1.,dot(bridge,bridge));
    float arch=1.-smoothstep(.05,1.,dot(cheek,cheek));
    moved.y+=nose*size.z*.82+arch*size.x*.066;
    moved.x+=sign(pos.x)*arch*size.y*.061;
   }
  }else if(part>=30&&int(joint.y)==${human.index.head})moved.x*=1.+size.x;
  if(part==36&&pos.y>.045&&pos.z>1.566){
   float hairline=smoothstep(.045,.089,pos.y)*(1.-smoothstep(1.625,1.665,pos.z));
   if(${paramsK.has('roots')||paramsK.has('wisps')?'true':'false'}){
    // Leave room for the soft edge above the forehead. Burying
    // the first row in the skull exposes a hard triangle contour.
    float sweep=sin(pos.x*57.+body.z*.71);
    moved.z+=hairline*(.004+.0012*sin(151.*pos.x)+.0026*sweep);
    moved.y-=hairline*(.0056+.0011*sweep);
    if(${paramsK.has('locks')?'true':'false'}&&(body.z==6.||body.z==7.))moved.y-=hairline*(body.z==6.?.0038:.0028);
    templeUV.z=smoothstep(.045,.073,pos.y);
    if(${paramsK.has('wisps')?'true':'false'}&&lid.z<0.){
     float tail=-lid.z;
     float flow=sin(pos.x*88.+body.z*1.53);
     float tip=.55*flow+.45*sin(pos.x*317.+body.z*.79);
     moved.x+=tail*(.003*flow+.002);
     moved.z+=tail*(.0016+.0032*tip);
     facialZone.z=tail*(.77+.14*flow);
    }
   }else{
   float lock=sin(288.*pos.x+.84*cos(471.*pos.x+120.*pos.z))+sin(110.*pos.x);
   moved.z+=hairline*(.006+.0024*lock+.004*sin(pos.x*59.+body.z));
   moved.y-=hairline*(.010+.0017*lock);
   }
  }
  ${typeof wardrobeInkGLSL==='function'?wardrobeInkGLSL():''}
  ${paramsK.has('parasols')&&typeof wardrobeParasolGLSL==='function'?wardrobeParasolGLSL():''}
  vec3 p=(skin*vec4(moved,1.)).xyz;
  ${typeof wardrobeDrapeGLSL==='function'?wardrobeDrapeGLSL(paramsK.has('lap'),affine,human):''}
  float c=cos(a.w),s=sin(a.w);
  mat3 frame=mat3(s,-c,0.,c,s,0.,0.,0.,1.);
  vec3 scale=vec3(body.y,body.y,body.x);
  P=a.xyz+frame*(p*scale);
  N=frame*((mat3(skin)*normal)/scale);
  if((int(size.w)&512)!=0 && joint.y==${human.index.root}. && (part==30||part==31||part==44)){
   float roll=1.-2.*fract(size.w);
   if(part==44){
    part=30;
    float lift=1.-smoothstep(.48,.99,roll);
    p.y-=.25*lift;
    p.z+=.118*lift;
   }else if(roll<.99985){
    float dir=sign(pos.y);
    float start=dir>0.?mix(.407,.945,roll):mix(.42,.905,roll);
    float arc=max(0.,abs(pos.y)-start);
    if(arc>0.){
     float phi=arc*(16.1+3.45*arc);
     float sn=sin(phi),cs=cos(phi);
     float r=.069-pos.z-.043*arc;
     p.y=dir*(start+sn*r);
     p.z=.069-cs*r;
     vec3 n=vec3(normal.x,normal.y*cs-dir*normal.z*sn,normal.z*cs+dir*normal.y*sn);
     N=frame*(n/scale);
    }
   }
   P=a.xyz+frame*(p*scale);
  }
  gl_Position=vp*vec4(P,1.);
 }`
 const fabricLight=`/* LIGHT */`
 const pass=program(vertex,(paramsK.has('fibres')?'#define COMBED_HAIR\n':'')+(paramsK.has('complexion')?'#define STREET_PORTRAIT\n':'')+(damp?weatheringGLSL(fabricLight,splash):fabricLight))
 const depth=program(vertex,`in vec2 uv;flat in int part;uniform sampler2D hair;void main(){if(part==10&&texture(hair,uv).a<.44)discard;}`)
 const filter=gl.getExtension('EXT_texture_filter_anisotropic')
 const textures=await Promise.all(input.maps.map(async(url,j)=>{
  const img=new Image()
  img.src=url;await img.decode()
  const t=gl.createTexture();bind(0,tex,t)
  gl.texImage2D(tex,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img)
  for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,v,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(tex)
  if(!j&&filter)gl.texParameterf(tex,filter.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  stat.textureBytes+=Math.ceil(img.width*img.height*16/3)
  return t
 }))
 function floats(w,h,values){
  const t=gl.createTexture();bind(5,tex,t)
  gl.texStorage2D(tex,1,gl.RGBA32F,w,h)
  for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(tex,k,gl.NEAREST)
  if(values)gl.texSubImage2D(tex,0,0,0,w,h,gl.RGBA,gl.FLOAT,values)
  return t
 }
 const palette=floats(gpuWidth,cap)
 let profiles,faceStart
 function facialMap(v){
  const shapes=faceShapes(v,faceStart),buf=new Float32Array(468*20*4)
  for(let j=0;j<468;j++){
   for(let i=0;i<4;i++)buf.set(shapes.subarray(16*j+4*i,16*j+4*i+4),(i*468+j)*4)
   const ref=input.profiles[0][j],k=(faceStart+j)*18
   // Close the seam at the neck and keep the animated lid and mouth rims on their sockets.
   const fall=(x,r)=>max(0,1-x/r)
   const fade=min(1,abs(v[k+2]-1.581)*44,abs(v[k+2]-1.5)*52)*fall(abs(v[k]),.079)*fall(abs(v[k+2]-1.55),.10)
   for(let i=0;i<8;i++){
    const [u,t,x,y,z]=input.profiles[i][j],a=((4+i*2)*468+j)*4
    buf.set([u,t,(ref[2]-x)*fade,(z-ref[4])*fade],a)
    const f=input.profiles[i],l=f[61],r=f[291],mid=f[13],top=f[0],bottom=f[17]
    const lipU=(u-mid[0])/(.55*(r[0]-l[0]))
    const lipV=(t-(top[1]+bottom[1])*.5)/(.56*(bottom[1]-top[1]))
    const nose=hypot((u-f[1][0])/.054,(t-f[1][1])/.076)
    buf.set([(y-ref[3])*fade,lipU,lipV,max(0,1-nose)],a+468*4)
   }
  }
  stat.morphBytes=buf.byteLength
  profiles=floats(468,20,buf)
 }
 const draws=[],ids=gl.createBuffer(),rows=new Uint32Array(cap*3*(Object.keys(ward.slots).length+3))
 gl.bindBuffer(gl.ARRAY_BUFFER,ids);gl.bufferData(gl.ARRAY_BUFFER,rows.byteLength,gl.DYNAMIC_DRAW)
 stat.geometryBytes+=rows.byteLength
 function mesh(v,stride,indices,key){
  const vb=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);stat.geometryBytes+=v.byteLength
  let panel,region
  if(key==='body'){
   region=new Uint8Array(v.length/stride)
   input.pieces.forEach(({base,count},k)=>region.fill(k+1,base,base+count))
   panel=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,panel);gl.bufferData(gl.ARRAY_BUFFER,region,gl.STATIC_DRAW)
   stat.geometryBytes+=region.byteLength
  }
  return indices.map((i,j)=>{
   const vao=gl.createVertexArray()
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb)
   for(const [slot,n,k] of [[0,3,0],[1,3,3],[2,2,6],[3,4,8],[4,3,12],[5,3,15]]){
    if(k>=stride)continue
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,n,gl.FLOAT,false,stride*4,k*4)
   }
   if(panel){
    gl.bindBuffer(gl.ARRAY_BUFFER,panel)
    gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,1,gl.UNSIGNED_BYTE,false,1,0)
   }
   const compact=paramsK.has('panelSpans')
   const garment=region&&(compact||paramsK.has('innerLayers'))&&(compact?garmentSpans:garmentLists)(i,region,paramsK.has('panelAudit'))
   const payload=garment?garment.elements:i
   const elements=gl.createBuffer()
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,payload,gl.STATIC_DRAW);stat.geometryBytes+=payload.byteLength
   gl.bindBuffer(gl.ARRAY_BUFFER,ids)
   gl.enableVertexAttribArray(6);gl.vertexAttribDivisor(6,1)
   gl.bindVertexArray(null)
   const draw={vao,key,lod:j,count:i.length,casters:[],main:[],water:[],offset:0}
   draws.push(draw)
   if(garment){
    ;(stat.layerLists??=[]).push({lod:j,source:i.byteLength,bytes:payload.byteLength,compact,ranges:garment.ranges})
    draw.indexType=gl.UNSIGNED_SHORT
    const variants=garment.ranges.map(({count,start},r)=>{
     if(!r)return draw
     const piece={vao,key,lod:j,count,start,indexType:gl.UNSIGNED_SHORT,casters:[],main:[],water:[],offset:0}
     draws.push(piece)
     return piece
    })
    draw.layers=Array.from(garment.lookup,r=>variants[r])
   }
   if(key==='bolt'&&textiles){
    const lots=new Map()
    draw.tinted=item=>{
     if(!boltTints.has(item))return draw
     if(lots.has(item))return lots.get(item)
     // One 3-byte tint stream per visible fabric/LOD. Reuse all positions,
     // skin weights, UVs, normals, instance IDs and the original index buffer.
     const colors=boltColors(v,item),vao=gl.createVertexArray()
     gl.bindVertexArray(vao)
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
     gl.bindBuffer(gl.ARRAY_BUFFER,vb)
     for(const [attr,n,k] of [[0,3,0],[1,3,3],[2,2,6],[3,4,8],[5,3,15]]){
      gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,n,gl.FLOAT,false,stride*4,k*4)
     }
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
     gl.bufferData(gl.ARRAY_BUFFER,colors,gl.STATIC_DRAW)
     stat.geometryBytes+=colors.byteLength
     stat.tintBytes=(stat.tintBytes||0)+colors.byteLength
     gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,3,gl.UNSIGNED_BYTE,true,3,0)
     gl.bindBuffer(gl.ARRAY_BUFFER,ids)
     gl.enableVertexAttribArray(6);gl.vertexAttribDivisor(6,1)
     gl.bindVertexArray(null)
     const painted={vao,key,lod:j,count:i.length,casters:[],main:[],water:[],offset:0}
     draws.push(painted);lots.set(item,painted)
     return painted
    }
   }
   if(key==='head'&&paramsK.has('headRanges')){
    const offsets=hiddenHeadOffsets(v,i,stride)
    ;(stat.headRanges??=[]).push(offsets)
    const byOffset=new Map([[0,draw]])
    draw.variants=offsets.map(start=>{
     if(!byOffset.has(start)){
      const range={vao,key,lod:j,count:i.length-start,start:start*4,casters:[],main:[],water:[],offset:0}
      draws.push(range);byOffset.set(start,range)
     }
     return byOffset.get(start)
    })
   }
   return draw
  })
 }
 const decode=async(str,stride)=>{
  const s=new Blob([Uint8Array.fromBase64(str)]).stream().pipeThrough(new DecompressionStream('gzip'))
  return columns(new Uint8Array(await new Response(s).arrayBuffer()),stride,true).buffer
 }
 const [body,head]=await Promise.all(input.meshes.map(async({v,i,stride})=>{
  let vertices=new Float32Array(await decode(v,stride)),indices=new Uint32Array(await decode(i,1))
  if(stride===12)wardrobeTailor(vertices,input.pieces,paramsK.has('plainCloth')?0:2)
  if(stride===12&&paramsK.has('drapery')&&!paramsK.has('plainCloth'))draperyTailor(vertices,input.pieces)
  if(stride===18){
   faceStart=vertices.length/18-801
   facialMap(vertices)
   const eyeFit=fitEyes(vertices,indices,faceStart)
   const mouth=fitPortrait(eyeFit.vertices,eyeFit.indices,faceStart)
   vertices=mouth.vertices;indices=mouth.indices
   bindNeck(vertices,faceStart)
   if(faceRows)stat.explicitRows=bindFaceRows(vertices,faceStart)
  }
  stat.remapped[stride===18?'head':'body']=reindex(vertices,stride)
  const levels=panelLevels(vertices,indices,stride,input.pieces)
  if(stride===12&&typeof wardrobeElbows==='function')wardrobeElbows(vertices,input.pieces,rig.human)
  if(stride===12&&typeof wardrobeFingers==='function')wardrobeFingers(vertices,levels,input.pieces,rig.human)
  return mesh(vertices,stride,levels,stride===18?'head':'body')
 }))
 stat.faces=body.map((b,j)=>(b.count+head[j].count)/3)
 const accessories=new Map(ward.parts.map(p=>[p.id,{p,levels:[]}]))
 if(paramsK.has('apronLap')&&paramsK.has('lap')){
  const p=draperyApron(ward,human)
  accessories.set(p.id,{p,levels:[]})
 }
 function part(id,lod,item){
  const cache=accessories.get(id)
  if(!cache)throw Error('Unknown item '+id)
  const {p,levels}=cache
  const index=p.lods?.[min(2,lod)]?min(2,lod):0
  if(!levels[index]){
   const piece=p.lods?.[index]||p
   levels[index]=mesh(piece.v,18,[piece.i],id)[0]
  }
  const original=levels[index]
  return original.tinted&&item?original.tinted(item):original
 }
 const goods=['cart','stock'].map(kind=>{
  const {v,i}=tailor(0,kind),buf=new Float32Array(v.length/12*18)
  for(let k=0,q=0;k<v.length;k+=12,q+=18){
   buf.set(v.subarray(k,k+12),q)
   const m=v[k+8]
   buf[q+8]=m===21?34:33
   buf.set(m===20?[.435,.289,.165]:m===21?[.18,.16,.14]:[.616,.463,.283],q+12)
  }
  return mesh(buf,18,[new Uint32Array(i)],kind)[0]
 })
 let lighting,shade,debug=0,joint=0
 const panels=paramsK.has('sliding')?[false,true].map(fixed=>{
  const m=shojiLeaf(fixed)
  return mesh(m.v,18,[m.i],fixed?'door-jamb':'door-slider')[0]
 }):null
 function draw(shader,vp,from,plane){
  if(!stat.submitted&&!stat.panels)return
  const u=shader.loc
  gl.useProgram(shader.id);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE)
  gl.uniformMatrix4fv(u.vp,false,vp)
  bind(5,tex,palette);gl.uniform1i(u.poseMap,5)
  bind(13,tex,profiles);gl.uniform1i(u.profiles,13)
  if(!faceRows)gl.uniform1i(u.faceStart,faceStart)
  bind(7,tex,textures[1]);gl.uniform1i(u.hair,7)
  if(shader===pass){
   const {conditions,localMatrix,lightMatrix,roof}=lighting
   // Unit 14 is the persistent leaf alpha map. Unit 11 is rebound by scene() and post.
   for(const [key,unit,texture] of [['fabric',6,textures[0]],['face',8,textures[2]],['body',9,shadow.texture],['lightTex',3,farMap.texture],['detailTex',4,nearMap.texture],['roofTex',10,overhead.texture],['atlas',11,textures[3]]]){
    bind(unit,tex,texture);gl.uniform1i(u[key],unit)
   }
   for(const [key,matrix] of Object.entries({detail:localMatrix,light:lightMatrix,shade,roof}))gl.uniformMatrix4fv(u[key],false,matrix)
   gl.uniform1f(u.plane,plane);gl.uniform3fv(u.eye,from);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.sky,conditions.fogColor)
   gl.uniform4f(u.weather,daylight,weather.preset.light,conditions.fog,weather.rain)
   gl.uniform1i(u.diagnostic,debug);gl.uniform1i(u.debugJoint,joint)
   bind(12,tex,textures[4]);gl.uniform1i(u.secondAtlas,12)
   gl.uniform4fv(u.ember,life.ember)
   gl.uniform4fv(u.oilLamp,life.lamp)
   gl.uniform4fv(u.nightLamp,life.nightLamp)
   gl.uniformMatrix4fv(u.streetFire,false,life.streetFire)
   gl.uniformMatrix4fv(u.streetFace,false,life.streetFace)
   gl.uniformMatrix4fv(u.walkLight,false,life.walkLight)
  }
  const alpha=shader===pass&&plane===-500
  if(alpha)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  for(const d of draws){
   const list=shader===depth?d.casters:alpha?d.main:d.water
   if(!list.length)continue
   gl.bindVertexArray(d.vao);gl.bindBuffer(gl.ARRAY_BUFFER,ids)
   gl.vertexAttribIPointer(6,1,gl.UNSIGNED_INT,4,4*(shader===depth?d.offset:d.offset+d.casters.length+(alpha?0:d.main.length)))
   gl.drawElementsInstanced(gl.TRIANGLES,d.count,d.indexType||gl.UNSIGNED_INT,d.start||0,list.length)
   stat.draws++;stat.triangles+=d.count*list.length/3
   stat[shader===depth?'shadowTri':alpha?'viewTri':'mirrorTri']+=d.count*list.length/3
  }
  gl.bindVertexArray(null)
  if(alpha)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
 }
 const soles=paramsK.has('soleAO')?closeSoles(rig.human.index,cap,stat,paramsK.has('soleAudit')):null
 const pilot=paramsK.has('unculled')
 const single=paramsK.has('singleList')
 function prepare(sim,fr,pixels,lights){
  rig.linkActors?.(sim.byId)
  soles?.begin()
  lighting=lights
  const begin=performance.now()
  for(const d of draws)d.main.length=d.casters.length=d.water.length=0
  Object.assign(stat,{shadowTri:0,viewTri:0,mirrorTri:0,reflected:0,casting:0})
  Object.assign(stat,{triangles:0,draws:0,visible:0,submitted:0,updated:0,culled:0,faceActive:0,faceMs:0,carts:0,goods:0,lods:[0,0,0,0]})
  let row=0
  const handLamps=sim.walkLight??=new Float32Array(16)
  handLamps.fill(0)
  const carriers=[]
  const take=()=>{if(row===cap)throw Error('Resident allocation exceeded');return row++}
  const at=r=>r*width*4
  debug=sim.debug||0;joint=sim.joint||0
  const mirrorTest=(x,y,z,w,v)=>visible(lights.mf,{center:[x,y,z],radius:hypot(w,w,v)})&&
    lights.mask.intersects({center:[x,y,z],half:[w,w,v]},lights.mirrored)
  const still=sim.mode==='still'
  if(walk){stat.walk=input.walk.name;stat.walkers=0}
  if(input.library)stat.clips={}
  function prop(a,stock,x,y,w,seen,casts,wet){
   if(!seen&&!casts&&!wet)return
   const idx=take(),base=at(idx)
   const q=stock?0:-(a.cartDistance??a.distance??0)/.425,cs=cos(q),sn=sin(q)
   data.fill(0,base,base+28)
   data.set([x,y,ground(x,y),stock?Math.atan2(-a.biz.c,-a.biz.v):a.angle,1,w],base)
   data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,
    1,0,0,0,0,cs,sn,0,0,-sn,cs,0,0,1.23*(1-cs)+.425*sn,.425*(1-cs)-1.23*sn,1],base+28)
   const item=goods[+stock]
   if(seen)item.main.push(idx)
   if(casts)item.casters.push(idx)
   if(wet)item.water.push(idx)
   if(stock)stat.goods++;else stat.carts++
  }
  stat.parked=0
  stat.counterGoods=0
  stat.counters=[]
  if(textiles)stat.textiles=[]
  const parcel=stat.playerParcel=playerParcel(sim,eye,ward)
  if(parcel&&!parcel.hands){
   const {x,y,z,e,prop}=parcel
   const idx=take(),o=at(idx),k=o+28+16*rig.human.index.ik_hand_gun
   data.fill(0,o,o+28)
   data.set([x,y,z+ward.exchange(e.item).base,e.yaw,1,1],o)
   data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,-.37,-1.02,1],k)
   part(prop,0,e.item).main.push(idx)
   part(prop,input.native?0:1,e.item).casters.push(idx)
   if(single||mirrorTest(x,y,z+.15,.48,.32))part(prop,0,e.item).water.push(idx)
   stat.goods++
  }
  // A purchase put away in the back room has its own transform. Never
  // depend on the shopper still being nearby or on any selling stock.
  stat.stored=0;stat.storedSeen=0
  if(!sim.fitting&&sim.bundleOwners)for(const person of sim.bundleOwners){
   const pack=person.putAway
   if(!pack)continue
   stat.stored++
   const {anchor:[x,y,z],yaw,item}=pack
   const d=hypot(x-eye[0],y-eye[1],z-eye[2])
   if(d>124)continue
   const seen=visible(fr,{center:[x,y,z+.12],radius:.44})
   const wet=single?seen:mirrorTest(x,y,z+.12,.44,.31)
   if(!seen&&d>=28&&!wet)continue
   const {base,prop}=ward.exchange(item)
   const idx=take(),o=at(idx),k=o+28+16*rig.human.index.ik_hand_gun
   data.fill(0,o,o+28)
   data.set([x,y,z+base,yaw,1,1],o)
   data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,-.37,-1.02,1],k)
   const level=input.native||d<5?0:d<13?1:2
   if(seen){part(prop,level,item).main.push(idx);stat.storedSeen++}
   if(d<28)part(prop,input.native?0:max(1,level),item).casters.push(idx)
   if(wet)part(prop,input.native?0:max(1,level),item).water.push(idx)
   if(textiles&&seen)stat.textiles.push({uid:person.uid,item,stored:true})
   stat.goods++
  }
  const stalls=sim.displayStalls??=sim.shops.filter(b=>b.exchangeDesk)
  for(const b of stalls){
   if(!b.owner||b.owner.exchange||!b.stock)continue
   const item=b.showItem?.()
   if(!item)continue
   if(parcel?.uid===b.id&&parcel.e.giver&&parcel.e.item===item)continue
   const {guest,host,anchor:[x,y,z]}=b.exchangeDesk
   const d=hypot(x-eye[0],y-eye[1],z-eye[2])
   if(d>124)continue
   const seen=visible(fr,{center:[x,y,z+.15],radius:.51}),casts=d<28
   const wet=single?seen:mirrorTest(x,y,z+.15,.48,.32)
   if(!seen&&!wet&&!casts)continue
   const {base,prop}=ward.exchange(item)
   const idx=take(),o=at(idx),k=o+28+16*rig.human.index.ik_hand_gun
   data.fill(0,o,o+28)
   data.set([x,y,z+base,Math.atan2(host[1]-guest[1],host[0]-guest[0]),1,1],o)
   data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,-.37,-1.02,1],k)
   const l=input.native||d<5?0:d<13?1:2
   if(seen)part(prop,l,item).main.push(idx)
   if(casts)part(prop,input.native?0:max(1,l),item).casters.push(idx)
   if(wet)part(prop,input.native?0:max(1,l),item).water.push(idx)
   stat.counters.push({id:b.id,prop,item,seen})
   if(textiles&&prop==='bolt'&&seen)stat.textiles.push({uid:b.id,item,counter:true})
   stat.goods++;stat.counterGoods++
  }
  for(const person of sim.vehicles){
   const park=person.parked
   if(!park)continue
   stat.parked++
   const {x,y,width}=park,d=hypot(eye[0]-x,eye[1]-y)
   if(d>124)continue
   const z=ground(x,y)+.84
   const seen=visible(fr,{center:[x,y,z],radius:2.45})
   prop(park,false,x,y,width,seen,d<28,single?seen:mirrorTest(x,y,z,2.45,1.48))
  }
  // A shoulder pole may stay outside while its owner is inside or away on fire duty.
  // Neither the owner's visibility nor their current pose owns the grounded instance.
  stat.racks=0;stat.racksSeen=0
  for(const person of sim.porters||[]){
   const k=person.yoke
   if(k?.phase!=='parked')continue
   stat.racks++
   const {x,y,z,angle}=k,d=hypot(eye[0]-x,eye[1]-y,eye[2]-z-.62)
   if(d>124)continue
   const seen=visible(fr,{center:[x,y,z+.62],radius:1.8})
   const wet=single?seen:mirrorTest(x,y,z+.62,1.8,1.05)
   if(!seen&&!wet&&d>=28)continue
   const idx=take(),o=at(idx)
   data.fill(0,o,o+28)
   data.set([x,y,z,angle,person.height,person.width],o)
   rig.parkYoke(person,data,o+28)
   const level=input.native?0:d<6?0:d<17?1:2
   const rack=part('poleRack',level)
   if(seen){rack.main.push(idx);stat.racksSeen++}
   if(d<28)rack.casters.push(idx)
   if(wet)rack.water.push(idx)
  }
  for(const a of sim.near){
   const dx=eye[0]-a.x,dy=eye[1]-a.y,d=hypot(dx,dy,eye[2]-a.z-1.1)
   if(d>124)continue
   const lifting=a.yoke?.phase==='lower'||a.yoke?.phase==='raise'
   const radius=a.cart?2.45:a.exchange||a.yoke||a.parasol?1.94:a.bedding?1.84:1.36
   const seen=visible(fr,{center:[a.x,a.y,a.z+.94],radius})
   const occluded=seen&&!a.exchange&&!a.yoke&&!pilot&&d>12&&lights.solid.blocked(a.x,a.y,a.z+.94,.72,.72,1.1)
   const casts=d<28
   if(occluded)stat.culled++
   const visibleNow=seen&&!occluded
   const reflected=single?visibleNow:mirrorTest(a.x,a.y,a.z+1.09,radius,1.48)
   const hasStock=!a.rank&&a.biz.stock>0&&!a.biz.exchangeDesk
   const stack=hasStock?a.biz.at(a.biz.entry+.64,8.4):null
   const stackSeen=hasStock&&visible(fr,{center:[...stack,a.z+.48],radius:1.54})
   const stackWet=hasStock&&mirrorTest(...stack,a.z+.48,1.2,.9)
   if(!visibleNow&&!casts&&!reflected&&!stackSeen&&!stackWet)continue
   if(reflected)stat.reflected++
   if(casts)stat.casting++
   if(visibleNow)stat.visible++
   const r=take(),o=at(r),c=cos(a.angle),s=sin(a.angle)
   const xfer=parcel?.uid===a.uid?parcel.e:a.exchange
   const wardrobeKey=[a.outfit,a.motion,a.role,a.activity,a.greet>.1,a.carry,a.work>.4,a.cart,a.hat,a.sex,a.face,a.handoff>.45,a.transferType,a.transferItem,a.transaction,a.cargo,a.restWeight>.03,!!a.inside,!!a.rescue,a.purchaseItem,!!a.lantern,xfer?.id,xfer?.item,xfer?.holder,xfer?.giver,xfer?.committed,a.inspection?.item,a.station?.kind,a.rite?.kind,a.yoke?.phase,a.yoke?.item,a.yoke?.loaded,!!a.parasol,!!a.parasol?.stowed,a.pack?.phase,a.pack?.item,a.pack&&Math.sign(a.pack.elapsed-a.pack.duration*.5),!a.rank&&a.biz.exchangeDesk?a.biz.showItem?.():'',!!a.bedding].join('/')
   if(!a.suit||wardrobeKey!==a.suitKey){
    a.suit=xfer?.player?duringTrade(a,xfer,()=>ward.dress(a,a.overrides||{})):ward.dress(a,a.overrides||{});a.suitKey=wardrobeKey
   }
   const suit=rig.closeLedger?.(a,sim.clock,a.suit)??a.suit
   const changedTool=a.handTool!==suit.tool
   a.handTool=suit.tool
   const h=a.height,w=a.width,face=a.profile??(a.sex==='女'?(a.age<31?4:a.age<45?2:a.age<59?5:6):a.face===0&&a.id%2===0?7:a.face??0)
   a.portrait=face
   const lod=a.lod=a.manualLOD??(input.native?0:anim.animationLOD(pixels*1.7*h/max(.1,d),[376,162,66],a.lod))
   stat.lods[lod]++
   const level=visibleNow||pilot?lod:reflected&&!single?max(1,lod):max(2,lod)
   // The 46 m depth map samples a person at ~57 pixels. Keep the full silhouette nearby.
   const locked=single||input.native||a.manualLOD!=null
   const lot=textiles&&(suit.prop==='bolt'||suit.packed==='bolt')?
    (suit.packed==='bolt'?a.pack?.item:boltLot(a,xfer)||a.pack?.item):null
   if(lot&&visibleNow)stat.textiles.push({uid:a.uid,item:lot})
   const submit=(l,k)=>{
    const torso=body[l]
    ;(torso.layers?torso.layers[suit.mask&511]:torso)[k].push(r)
    const piece=head[l],range=piece.variants?.[(suit.hideHair?1:0)|(suit.hideBeard?2:0)]||piece
    range[k].push(r)
    for(const id of suit.items)part(id==='apron'&&(suit.mask&520)===8&&accessories.has('apronLap')?'apronLap':id,l,lot)[k].push(r)
   }
   if(visibleNow)submit(level,'main')
   if(casts)submit(locked?level:max(level,d<4?1:2),'casters')
   if(reflected)submit(locked?level:max(level,d<2.5?0:d<7?1:2),'water')
   stat.submitted++
   const color=suit.color||a.color
   const pad=a.restWeight&&!a.rank&&Number.isFinite(a.biz.floorZ)?clamp(a.biz.floorZ-a.z,0,.09)*(a.bedding?1:a.restWeight):0
   data.set([a.x,a.y,a.z+pad,a.angle,h,w,face,+!!suit.hideHair],o)
   data.fill(0,o+8,o+16)
   data.set([...color,+!!suit.hideBeard,.098,face===3||face===6?.78:a.age>50?.34:0,.91+((a.id*7)%13)*.013,face,
    (a.id%11-5)*.009+(face===7?.044:0),(a.id%7-3)*.024+(a.sex==='女'?-.075:0),((a.id*11)%13-6)*.00092,suit.mask||0],o+16)
   if(damp)data[o+23]=packWeathering(face,a)
   if(suit.bedding)data[o+27]+=.5*(1-rig.bedRoll(a.bedRoll??1))
   const laid=a.lying||0,headZ=a.z+(1.55-.603*(a.restWeight||0)-.76*laid)*h
   const close=visibleNow&&d<3.75&&visible(fr,{center:[a.x+.66*c*laid,a.y+.66*s*laid,headZ],radius:.32})&&(laid>.34||dx*c+dy*s>-.18*d)
   if(close||a.facial?.near){
    const time=performance.now()
    a.emote??=expressionController()
    const f=a.facial=a.emote.sample(a.expression||0,still?0:sim.clock+(a.id%13)*.32,hypot(dx-.66*c*laid,dy-.66*s*laid,eye[2]-headZ),close,
      rig.focusEye?.(a,sim.clock,still)??a.eyeLead??(a.look||0)*.58,a.greet,a.strength,a.replyTime??a.speech??-1)
    if(!paramsK.has('oldEmote'))socialFace(a,f,sim,eye,headZ)
    if(f.near&&paramsK.has('rites')&&(a.rite||a.motion)){
     const r=rig.ritePose?.(a,a.motionTime)
     if(r)prayerFace(f,r)
    }
    a.nod=f.nod;a.tilt=f.tilt
    if(f.near){
     stat.faceActive++
     const sleep=a.sleep||0,awake=1-sleep
     for(let k=0;k<4;k++)data[o+8+k]=f.weights[k]*f.gain*awake
     data.set([f.gaze[0]*awake,f.gaze[1]*awake-.2*sleep,f.gain,f.jaw*awake],o+12)
     data[o+20]+=.902*max(f.blink,sleep)
    }
    stat.faceMs+=performance.now()-time
   }
   if(a.sleep>0)data[o+20]=max(data[o+20],.098+.902*a.sleep)
   const opening=a.parasol&&(a.parasol.phase==='opening'||a.parasol.phase==='closing'||a.parasol.back>0&&a.parasol.back<1)
   const every=pilot||opening||a.pack&&a.pack.phase!=='worn'||lifting||xfer||a.shutter||a.wasPassing||(a.inspection||a.station||suit.prop==='lantern')&&d<15?1:level===0?1:level===1?2:level===2?3:5
   a.wasPassing=!!xfer
   if(!a.palette||changedTool||(stats.frames+a.id)%every===0||a.lodPrev!==level){
    a.poseLOD=level;a.poseVisible=!!visibleNow
    if(level===0&&!a.motion)rig.contacts(a,ground)
    else if(level<2){
     const x=.103*w*s,y=-.103*w*c
     a.contactR=(ground(a.x+x,a.y+y)-a.z)/h;a.contactL=(ground(a.x-x,a.y-y)-a.z)/h
     a.slope=a.contactR-a.contactL
    }else a.contactR=a.contactL=a.slope=0
    a.palette??=new Float32Array(16*rig.n)
    a.palette.set(xfer?.player?duringTrade(a,xfer,()=>rig.sample(a,sim.clock,still)):rig.sample(a,sim.clock,still));a.lodPrev=level
    stat.updated++
   }
   if(walk&&a.captureWeight>0)stat.walkers++
   if(input.library&&a.libraryClip)stat.clips[a.libraryClip]=(stat.clips[a.libraryClip]||0)+1
   if(suit.prop==='ledger'&&!suit.bedding&&Number.isFinite(a.ledgerOpen)&&Number.isFinite(a.ledgerProgress)){
    data[o+27]+=(Math.round(clamp(a.ledgerOpen,0,1)*63)*512+Math.round(clamp(a.ledgerProgress,0,1)*511))/32768
   }
   if(suit.prop==='parasol'&&!suit.bedding)data[o+27]+=Math.round(clamp(a.parasol?.open??0,0,1)*4095)/4096
   data.set(a.palette,o+28)
   if(soles&&visibleNow&&d<12&&!debug)soles.push(a,pad)
   if(suit.prop==='lantern'&&d<16&&daylight<.97&&!paramsK.has('unlit')){
    const xyz=ward.lanternLight(a,a.palette)
    if(xyz)carriers.push({xyz,d,id:a.id})
   }
   if(a.cart||!a.parked&&a.motion==='推车')prop(a,false,a.x,a.y,w,visibleNow,casts,reflected)
   if(hasStock)prop(a,true,...stack,1,stackSeen,casts,stackWet)
  }
  stat.panels=0
  function submitDoors(X,Y,Z,c,v,s,open){
   const z=Z+1.49*s
   for(let k=0;k<2;k++){
    const shift=k?0:1.42*open
    const u=(k?-.0075:-1.424)+shift,t=k?4.51:4.416
    const x=X+s*(c*u-v*t),y=Y-s*(v*u+c*t)
    const d=hypot(x-eye[0],y-eye[1],z-eye[2])
    if(d>124)continue
    const seen=visible(fr,{center:[x,y,z],radius:1.71*s})
    const wet=single?seen:mirrorTest(x,y,z,.88*s,1.5*s)
    if(!seen&&d>=28&&!wet)continue
    const idx=take(),o=at(idx),item=panels[k]
    data.fill(0,o,o+28)
    data.set([X+c*shift*s,Y-v*shift*s,Z,Math.atan2(c,v),s,s],o)
    data.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],o+28)
    if(seen)item.main.push(idx)
    if(d<28)item.casters.push(idx)
    if(wet)item.water.push(idx)
    stat.panels++
   }
  }
  if(panels){
   const a=sim.fitting?.actor
   if(a){
    if(a.sliding&&['开门','关门'].includes(a.motion)){
     const demo=rig.shutterDemo?.(a,a.motionTime)
     if(demo){
      const {scale:s,open}=demo,c=-sin(a.angle),v=-cos(a.angle)
      submitDoors(a.x+s*(1.055*c+3.825*v),a.y+s*(-1.055*v+3.825*c),a.z,c,v,s,open)
     }
    }
   }else for(const b of sim.shutters||[])submitDoors(b.x,b.y,b.floorZ,b.c,b.v,b.s,b.shutter.open)
  }
  stat.handLights=0
  if(carriers.length){
   carriers.sort((a,b)=>a.d-b.d)
   const limit=carriers[4]?.d??16
   for(const {xyz,d,id} of carriers.slice(0,4)){
    const a=min(1,(limit-d)/2.4)*(1-daylight)*(.94+.05*sin(7.4*sim.clock+id))
    if(a>0)handLamps.set([...xyz,a],4*stat.handLights++)
   }
  }
  let count=0
  for(const d of draws){
   d.offset=count
   rows.set(d.casters,count);count+=d.casters.length
   rows.set(d.main,count);count+=d.main.length
   rows.set(d.water,count);count+=d.water.length
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,ids)
  if(count)gl.bufferSubData(gl.ARRAY_BUFFER,0,rows,0,count)
  bind(5,tex,palette)
  const end=affine?packAffine(data,row,rig.n):at(row)
  if(row)gl.texSubImage2D(tex,0,0,0,gpuWidth,row,gl.RGBA,gl.FLOAT,data.subarray(0,end))
  stat.animationMs=performance.now()-begin
  stat.uploadBytes=end*4+count*4
  shade=sunShadowMatrix(sun,eye,23)
  shadow.draw(()=>draw(depth,shade))
 }
 return {prepare,ward,rig,shadow,soles,walkStride:rig.stride??walk?.stride,get shade(){return shade},show:(...args)=>draw(pass,...args)}
}
