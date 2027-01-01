async function actorRenderer(input,anim){
 const human=cityRigOrder(humanoid()).human
 const rig=input.library?await townPlayer(anim,human,input.library):livingRig(anim,human,null,streetWalk(anim,human,input.walk))
 const shadow=gpu.shadowMap(gl,1536)
 rig.enableStride?.(true,true)
 const statsB=stats.people={bones:rig.n,geometryBytes:0,shadowBytes:shadow.size**2*4,textureBytes:0,animationMs:0}
 const passes=new Map()
 const crowd=input.crowd===true
 const shijo=!!input.shijo
 const sourced=!!input.sourced
 const finish=sourced&&typeof shijoSurfaces!=='undefined'
 for(const width of new Set(input.meshes.map(m=>m.width))){
 const vertex=`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec2 texcoord;
 layout(location=3) in vec4 faceDelta;
 ${sourced?'layout(location=4) in vec4 eyeRegion; layout(location=5) in vec4 lipBrow; layout(location=7) in vec4 lidFit;':''}
 out vec3 P,N;
 ${finish?'layout(location=12) in float cavity; out vec4 restSurface; out float accessLight;':''}
 out vec3 propColor;
 out float oralLight;
 out vec2 uv;
 ${shijo?'out vec2 iris; uniform vec4 shape;':''}
 uniform float itemState;
 uniform highp int part;
 uniform mat4 vp;
 uniform highp sampler2D poseMap;
 ${crowd?`
 layout(location=6) in uint instance;
 flat out vec4 clothDye;
 vec4 readRow(int i){return texelFetch(poseMap,ivec2(i,int(instance)),0);}
 ${affineBones()}`:`
 uniform vec3 expression;
 uniform vec2 jawTurn;
 uniform mat4 transform;
 mat4 bone(int i){
  return mat4(texelFetch(poseMap,ivec2(0,i),0),texelFetch(poseMap,ivec2(1,i),0),
              texelFetch(poseMap,ivec2(2,i),0),texelFetch(poseMap,ivec2(3,i),0));
 }`}
 ${skinGLSL(width)}
 void main(){
  ${crowd?`mat4 transform=mat4(readRow(0),readRow(1),readRow(2),readRow(3));
  vec4 face=readRow(4);
  vec3 expression=vec3(face.xy,0.);
  vec2 jawTurn=face.zw;
  clothDye=readRow(part==10||part==13&&faceDelta.w<-.5?6:5);`:''}
  vec3 q=pos,localNormal=normal;
  ${finish?'restSurface=vec4(pos,faceDelta.w);accessLight=cavity;':''}
  mat4 skin=citySkin();
  propColor=faceDelta.xyz;
  ${shijo?'iris=vec2(100.);':''}
  // Reduce skylight behind the incisors, in the mouth's rest space.
  oralLight=.13+.65*smoothstep(.097,.121,pos.y);
  if(part==12){
   q.x+=min(itemState,0.);
   // The exchange clip's grip helper coincides with the right wrist.
   // Place the parcel between the two recorded hands without bending them.
   if(itemState==2.){
    vec3 l=(bone(${human.index.hand_l})*vec4(-.275,.055,.808,1.)).xyz;
    vec3 r=(bone(${human.index.hand_r})*vec4(.275,.055,.808,1.)).xyz;
    skin=mat4(1.);
    q=(pos-vec3(0.,.37,1.022))*.76+(l+r)*.5+vec3(0.,.092,.012);
   }
   ${input.library?`int part=int(faceDelta.w);vec3 moved=q,dyed=propColor;vec4 size=vec4(0.,0.,0.,itemState);vec4 lookData=vec4(0.);
   ${wardrobeParasolGLSL()}
   propColor=dyed;q=moved;`:''}
  }else{
   ${sourced?sourceVertex():shijo?shijoVertex():`
   // Apply the source jaw hinge in bind space, before the city head pose.
   mat2 delta=faceDelta.y*mat2(jawTurn.x,jawTurn.y,-jawTurn.y,jawTurn.x);
   q.yz+=delta*(q.yz-vec2(${input.jawPivot.join(',')}));
   localNormal.yz+=delta*normal.yz;
   q.z+=dot(faceDelta.xzw,expression);
   `}
  }
  mat4 T=transform*skin;
  P=(T*vec4(q,1.)).xyz;
  N=mat3(T)*localNormal;
  uv=texcoord;
  gl_Position=vp*vec4(P,1.);
 }`
 const material=`
 in vec2 uv;
 uniform highp int part;
 uniform sampler2D albedo;
 `
 const pass=program(vertex,material+`
 ${crowd?'flat in vec4 clothDye;':''}
 in vec3 P,N,propColor;
 ${shijo?'in vec2 iris; uniform float cut;':''}
 in float oralLight;
 uniform int style;
 uniform sampler2D weave,shine;
 uniform vec3 sun,eye,sky;
 uniform vec4 weather;
 uniform mat4 detail,light,shade,roof;
 uniform highp sampler2DShadow detailTex,lightTex,body,roofTex;
 uniform float plane;
 ${finish?shijoMaterialInputs():''}
 out vec4 pixel;
 void main(){
  if(P.z<plane)discard;
  vec3 n=normalize(N),v=normalize(eye-P);
  if(dot(n,v)<0.)n=-n;
  vec4 tex=texture(albedo,uv);
  float coverage=1.;
  if(part==0||part==8){
   if(tex.a<.08)discard;
   coverage=smoothstep(.08,.91,tex.a);
  }
  vec3 c=part==12?propColor:tex.rgb;
  ${finish?`
  // The static street set stores dye and iris masks in albedo channels.
  // Decode only those pieces. Keep the fitted six and facial atlases intact.
  if(streetMask>0){
   float l=dot(c,vec3(.26,.60,.14));
   if(part==1){
    c*=vec3(.88,.835,.801);
   }else if(part==0&&streetMask==4){
    c=vec3(.26,.20,.157)*(.69+.54*l);
    coverage*=.57;
   }else if(part==0||part==8){
    c=vec3(.046,.037,.033)+l*(streetMask==2?vec3(.30,.29,.27):vec3(.105,.092,.085));
   }else if(part==7){
    float dark=smoothstep(.09,.36,min(c.r,c.g)-c.b);
    c=mix(vec3(.71,.64,.57)*min(1.,l*1.24),vec3(.125,.079,.054)*l,dark);
   }else if(part==14)c=vec3(.72,.545,.43)*(.62+.47*l);
   else if(part==15)c=vec3(.48,.36,.235)*(.26+.77*l);
   else if(streetMask==6)c=vec3(.109,.109,.118)*(.31+.78*l);
   else if(part==6)c=(streetMask==3?vec3(.64,.50,.31):streetMask==5?vec3(.21,.265,.321):vec3(.41,.37,.30))*(.30+.76*l);
   else if(part==13)c=vec3(.92,.88,.83)*(.23+.52*l)*mix(vec3(1.),clothDye.rgb,.63);
  }`:''}
  ${sourced?sourceMaterial():shijo?shijoMaterial():''}
  if(part==4||part==6${finish?'&&streetMask!=6':''})c=pow(c,vec3(.80))*1.16;
  float gloss=part==7?.062:part==1?.009:part==0?.015:.004;
  float rough=.65;
  if(part>=9&&part<12${shijo?'&&!(part==11&&cut>.5)':''}){
   vec3 dp=dFdx(P),dq=dFdy(P);
   vec2 du=dFdx(uv),dv=dFdy(uv);
   vec3 t=cross(dq,n)*du.x+cross(n,dp)*dv.x;
   vec3 b=cross(dq,n)*du.y+cross(n,dp)*dv.y;
   float scale=inversesqrt(max(1.e-13,max(dot(t,t),dot(b,b))));
   vec2 xy=texture(weave,uv).rg*2.-1.;
   n=normalize(n*sqrt(max(.08,1.-dot(xy,xy)))+(t*xy.x-b*xy.y)*scale);
   vec3 response=texture(shine,uv).rgb;
   rough=clamp(1.-response.g,.32,.93);
   gloss=.008+.042*response.r;
   c=pow(max(tex.rgb,vec3(.001)),vec3(.89))*1.12;
   ${crowd?`if(part!=11){
    float tone=dot(c,vec3(.24,.62,.14));
    c=mix(c,clothDye.rgb*tone,clothDye.a);
    ${shijo?`if(cut>.5){
      vec2 tile=fract(uv*vec2(38.,34.))-.5;
      float motif=1.-smoothstep(.035,.073,abs(length(tile)-.27));
      vec3 dye=part==9?vec3(.68,1.23,1.24):vec3(1.54,1.32,.95);
      c=mix(c*dye,vec3(.81,.69,.45),.58*motif*(1.-smoothstep(.08,.45,length(fwidth(uv)*34.))));
    }`:''}
   }`:''}
  }
  ${finish?shijoLighting():`vec4 p=vec4(P+n*.006,1.);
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
  if(part==2)color*=${sourced?'(.34+.44*oralLight)':'oralLight'};
  if(part>=9&&part<12){
   float fuzz=pow(1.-abs(dot(v,n)),3.);
   color+=amb*(c*.042+rough*(.092*fuzz+.015*max(n.z,0.)));
  }
  if(part==1||part==3||part==14){
   color+=amb*c*.085;
   float soft=max(0.,.23-.23*abs(dot(n,sun)));
   color+=.12*amb*color+direct*c*vec3(.095,.048,.027)*soft;
  }
  if(part==7){
   vec3 reflection=reflect(-v,n);
   float catchlight=pow(max(0.,dot(reflection,normalize(v+vec3(-.33,.26,.61)))),170.);
   color+=amb*(.018+1.14*catchlight);
  }
  color=mix(color*mix(.63,1.,weather.x),sky,(1.-exp(-length(eye-P)*weather.z))*.35);`}
  color=color*(2.1*color+.155)/(color*(2.08*color+.84)+.28);
  if(style==1)color=vec3(.12+.44*max(0.,dot(n,normalize(v+vec3(.65,-.56,.88)))));
  if(style==2)color=pow(tex.rgb,vec3(2.2));
  pixel=vec4(pow(max(color,vec3(0)),vec3(.45455)),coverage);
 }`),depth=program(vertex,material+`
 void main(){if((part==0||part==8)&&texture(albedo,uv).a<.44)discard;}`)
 passes.set(width,{pass,depth})
 }
 const filter=gl.getExtension('EXT_texture_filter_anisotropic')
 const images=finish?input.maps.concat(shijoSurfaces.normals):input.maps
 const resident=!!input.streetMaps
 async function loadMap(url,index){
  if(!url)return null
  let img=new Image()
  img.src=url
  await img.decode()
  const normal=index>=input.maps.length
  if(input.pool&&(normal?index-input.maps.length>=input.pool.detail:index>=input.pool.offset)){
   const scale=(normal?384:768)/Math.max(img.width,img.height)
   if(scale<1)img=await createImageBitmap(img,{resizeWidth:Math.round(img.width*scale),resizeHeight:Math.round(img.height*scale),resizeQuality:'high',premultiplyAlpha:'none'})
  }
  const tex=gl.createTexture(),rg=resident&&normal
  try{
  bind(0,gl.TEXTURE_2D,tex)
  // shijoLighting reads only .rg from detailNormal. Keep both channels at 8 bits.
  gl.texImage2D(gl.TEXTURE_2D,0,rg?gl.RG8:gl.RGBA8,rg?gl.RG:gl.RGBA,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)
  gl.generateMipmap(gl.TEXTURE_2D)
  if(filter)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  if(resident)return {tex,bytes:streetTextureBytes(img.width,img.height,rg?2:4)}
  statsB.textureBytes+=Math.ceil(img.width*img.height*16/3)
  return tex
  }catch(error){gl.deleteTexture(tex);throw error}
  finally{img.close?.()}
 }
 const textures=[]
 if(!resident)for(let i=0;i<images.length;i+=12)
  textures.push(...await Promise.all(images.slice(i,i+12).map((url,j)=>loadMap(url,i+j))))
 const fabric=[]
 let loadFabric
 if(input.outfit){
  const bc=gl.getExtension('WEBGL_compressed_texture_s3tc'),rg=gl.getExtension('EXT_texture_compression_rgtc')
  if(!bc||!rg)throw Error('Shokuho requires S3TC and RGTC')
  const formats={DXT1:bc.COMPRESSED_RGB_S3TC_DXT1_EXT,DXT5:bc.COMPRESSED_RGBA_S3TC_DXT5_EXT,BC5:rg.COMPRESSED_RED_GREEN_RGTC2_EXT}
  function upload({width,height,levels,format,bytes}){
   const texture=gl.createTexture(),data=Uint8Array.fromBase64(bytes)
   bind(0,gl.TEXTURE_2D,texture)
   let offset=0
   for(let level=0;level<levels;level++){
    const w=Math.max(1,width>>level),h=Math.max(1,height>>level)
    const end=offset+Math.ceil(w/4)*Math.ceil(h/4)*(format==='DXT1'?8:16)
    gl.compressedTexImage2D(gl.TEXTURE_2D,level,formats[format],w,h,0,data.subarray(offset,end))
    offset=end
   }
   if(offset!==data.length)throw Error('Incorrect compressed texture size')
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,levels-1)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   if(filter)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,4)
   if(resident)return {tex:texture,bytes:offset}
   statsB.textureBytes+=offset
   return texture
  }
  loadFabric=index=>{
   const maps=[]
   try{
    for(const m of input.outfit[index].maps)maps.push(upload(m))
    return {tex:maps[0].tex,group:maps.map(m=>m.tex),bytes:maps.reduce((n,m)=>n+m.bytes,0)}
   }catch(error){for(const m of maps)gl.deleteTexture(m.tex);throw error}
  }
  if(!resident)for(const layer of input.outfit){
   const group=layer.maps.map(upload)
   fabric.push(group)
   if(sourced)textures[8+fabric.length]=group[0]
   else textures.push(group[0])
  }
 }
 // Vertex-painted study parts share a complete sampler with the cloth.
 if(shijo&&!sourced)textures[1]=textures[9]
 if(sourced)textures[1]=textures[3]
 const decode=str=>new Response(new Blob([Uint8Array.fromBase64(str)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 let updateGrip
 const meshes=await Promise.all(input.meshes.concat(input.props||[]).map(async({v,i,j,w,muscles,lids,width,count,part,id,labels,grips,shape,slot,variant,far,model,texId,adultOnly},index)=>{
  const [verts,indices,joints,weights,fields,fit]=await Promise.all([v,i,j,w,muscles,lids].map(s=>s?decode(s):null))
  // Coarser meshes reuse the full binding, UVs, muscle and eyelid buffers.
  // Finish decoding before touching a VAO, since meshes load concurrently.
  const facial=[1,2,7,8].includes(part)
  const bodyLod=!facial&&!!input.bodyLod
  const chain=bodyLod||facial?input.faceLod?.[index]:null
  const levels=chain?await Promise.all(chain.map(async code=>{
   if(bodyLod&&code===1)return null
   const bytes=code?await decode(code):new ArrayBuffer(0)
   if(bodyLod){
    const ids=new Uint16Array(bytes)
    for(let i=1;i<ids.length;i++)ids[i]+=ids[i-1]
    if(!ids.length||ids.some(i=>i>=count))throw Error('Invalid outfit LOD')
   }
   return bytes
  })):null
  let elements=indices,ranges
  if(levels){
   const buffers=[...levels,indices]
   elements=new Uint8Array(buffers.reduce((s,b)=>s+(b?.byteLength??0),0))
   let offset=0
   ranges=buffers.map(buf=>{
    if(!buf)return null
    if(buf.byteLength%6||buf.byteLength>indices.byteLength)throw Error('Invalid mesh LOD')
    elements.set(new Uint8Array(buf),offset)
    const range={offset,count:buf.byteLength/2}
    offset+=buf.byteLength
    return range
   })
   if(!ranges[1])ranges[1]=ranges[2]
  }
  const blackCap=finish&&fitShijoCap(input.meshes[index],new Float32Array(verts))
  const lanes=input.compact?input.meshes[index]?.lanes??width:width
  const stride=input.compact?input.meshes[index]?.stride??12:12
  if(input.compact&&verts.byteLength!==stride*count*4)throw Error('Invalid vertex stride')
  const mask=finish&&shijoSurfaces.occlusion[index]
  const cavity=mask?await decode(mask):null
  const normalSlot=finish?shijoSurfaces.slots[index]??-1:-1
  const variants=grips?new Map(await Promise.all(Object.entries(grips).map(async([name,raw])=>[name,await decode(raw)]))):null
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  for(const [target,data] of [[gl.ARRAY_BUFFER,verts],[gl.ELEMENT_ARRAY_BUFFER,elements]]){
   const buffer=gl.createBuffer()
   gl.bindBuffer(target,buffer);gl.bufferData(target,data,gl.STATIC_DRAW)
   if(variants&&target===gl.ARRAY_BUFFER){
    let current=verts
    updateGrip=name=>{
     const next=variants.get(name)||verts
     if(next===current)return
     gl.bindBuffer(target,buffer)
     gl.bufferSubData(target,0,new Uint8Array(next))
     current=next
    }
   }
   statsB.geometryBytes+=data.byteLength
  }
  for(const [a,n,k] of [[0,3,0],[1,3,3],[2,2,6],[3,4,8]]){

   if(k>=stride)continue
   gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,stride*4,k*4)
  }
  if(fit){
   if(fit.byteLength!==count*4)throw Error('Eyelid fit count')
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,fit,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(7)
   gl.vertexAttribPointer(7,4,gl.BYTE,true,4,0)
   statsB.geometryBytes+=fit.byteLength
  }
  if(fields){
   if(fields.byteLength!==count*8)throw Error('Face influence count')
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,fields,gl.STATIC_DRAW)
   for(const at of [4,5]){
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at,4,gl.UNSIGNED_BYTE,true,8,(at-4)*4)
   }
   statsB.geometryBytes+=fields.byteLength
  }
  if(cavity){
   if(cavity.byteLength!==count)throw Error('Surface visibility count')
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,cavity,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(12)
   gl.vertexAttribPointer(12,1,gl.UNSIGNED_BYTE,true,1,0)
   statsB.geometryBytes+=cavity.byteLength
  }
  const skin=input.compact?expandStreetSkin(width,lanes,new Uint8Array(joints),new Float32Array(weights),count):
   {joints:new Uint8Array(joints),weights:new Float32Array(weights)}
  if(skin.weights)bindSkin(gl,{width,count,...skin})
  else{
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,skin.joints,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(8)
   gl.vertexAttribIPointer(8,4,gl.UNSIGNED_BYTE,4,0)
  }
  statsB.geometryBytes+=skin.joints.byteLength+(skin.weights?.byteLength??0)
  gl.bindVertexArray(null)
  const {wear,donor}=input.meshes[index]??{}
  const streetMask=blackCap?6:!donor?.startsWith('npc')?0:part===0&&!wear?4:donor==='npc154_00'?5:
   donor==='npc304_60'?3:['npc301_00','npc155_00'].includes(donor)?2:1
  return {vao,count:indices.byteLength/2,ranges,bodyLod,part,width,id,labels,shape,slot,variant,far,model,texId,adultOnly,normalSlot,wear,streetMask}
 }))
 statsB.faces=meshes.map(m=>m.count/3)
 const bodies=input.bodies?.map((b,k)=>{
  if(!b)return null
  const adapt=bodyPalette(human,b)
  adapt.eyeHeight=meshes.find(m=>m.model===k&&m.part===1).shape[2]
  return adapt
 })
 const head=bodies?[12,13,14].map(j=>-human.bind[16*human.index.head+j]):null
 const batch=crowd?streetBatch(rig,meshes,statsB,input.jawAngle,shijo?shijoFace:null,bodies,head,sourced?shijoAimRig(human,bodies,meshes):null):null
 const palette=gl.createTexture()
 bind(5,gl.TEXTURE_2D,palette)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,crowd?batch.width:4,crowd?batch.capacity:rig.n)
 for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
 statsB.paletteBytes=crowd?batch.width*batch.capacity*16:rig.n*64
 const expressions=expressionController()
 let shade,lighting,pose,world,facial
 const layouts=new Map([...passes.keys()].map(w=>[w,meshes.filter(m=>m.width===w)]))
 let reside
 if(resident){
  const {aliases,shared}=input.streetMaps
  const transition=streetMapStore(id=>shared[id]??id,id=>{
   if(id>=9&&id<=11)return loadFabric(id-9)
   const url=images[aliases[id]??id]
   if(!url)throw Error('Missing street map '+id)
   return loadMap(url,id)
  },r=>{
   for(const texture of r.group??[r.tex])gl.deleteTexture(texture)
  },records=>{
   textures.length=fabric.length=0
   for(const [slot,record] of records){
    textures[slot]=record.tex
    if(record.group)fabric[slot-9]=record.group
   }
   textures[1]=textures[3]
  },statsB)
  reside=plan=>transition(()=>{
   const next=plan()
   return next&&{slots:streetMapSlots(meshes,next.actors,input.maps.length,shijoWorn),commit:next.commit}
  })
 }
 function draw(kind,vp,from,plane,reflection=false){
  if(!statsB.submitted)return
  const list=reflection?'mirror':kind
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE)
  for(const [layout,programs] of passes){
   const shader=programs[kind],u=shader.loc
   gl.useProgram(shader.id)
  gl.uniformMatrix4fv(u.vp,false,vp)
  bind(5,gl.TEXTURE_2D,palette);gl.uniform1i(u.poseMap,5)
  if(!crowd){
  gl.uniformMatrix4fv(u.transform,false,world)
  gl.uniform3f(u.expression,facial.blink,.002*facial.weights[0],.002*facial.weights[1])
  const angle=input.jawAngle*facial.jaw
  gl.uniform2f(u.jawTurn,cos(angle)-1,sin(angle))
  }
  if(kind==='pass'){
   gl.uniform1i(u.style,window.life.style||0)
   const {conditions,localMatrix,lightMatrix,roof}=lighting
   for(const [key,unit,texture] of [['body',9,shadow.texture],['lightTex',3,farMap.texture],['detailTex',4,nearMap.texture],['roofTex',10,overhead.texture]]){
    bind(unit,gl.TEXTURE_2D,texture);gl.uniform1i(u[key],unit)
   }
   for(const [key,matrix] of Object.entries({detail:localMatrix,light:lightMatrix,shade,roof}))gl.uniformMatrix4fv(u[key],false,matrix)
   gl.uniform1f(u.plane,plane);gl.uniform3fv(u.eye,from);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.sky,conditions.fogColor)
   gl.uniform4f(u.weather,daylight,weather.preset.light,conditions.fog,weather.rain)
   if(finish){
    gl.uniform1f(u.waterDepth,weather.s.water)
    gl.uniform1i(u.detailNormal,11)
    gl.vertexAttrib1f(12,1)
   }
  }
  const alpha=kind==='pass'&&plane===-500
  if(alpha)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  if(input.compact){
   gl.vertexAttrib4f(3,0,0,0,0)
   gl.vertexAttrib4f(9,1,0,0,0)
  }
  gl.uniform1i(u.albedo,7)
  if(kind==='pass'){gl.uniform1i(u.weave,6);gl.uniform1i(u.shine,8)}
  let lastPart,lastCut,lastItem,lastNormal,lastFabric,lastMask,lastAlbedo
  for(const mesh of layouts.get(layout)){
   const {vao,count,part,width,id,labels}=mesh
   if(crowd?!batch.active(mesh,list):labels&&!labels.includes(statsB.walk))continue
   // Count omitted submeshes without any VAO, texture or uniform changes.
   if(crowd&&mesh.ranges?.[reflection?mesh.mirrorTier:mesh.tier]?.count===0){batch.draw(mesh,list);continue}
   if(shijo){
    if(mesh.shape)gl.uniform4fv(u.shape,mesh.shape)
    const cut=mesh.variant||0
    if(kind==='pass'&&cut!==lastCut)gl.uniform1f(u.cut,lastCut=cut)
   }
   if(id==='crate'&&statsB.walk==='交接'&&(statsB.clipTime<.24||statsB.clipTime>1.51))continue
   const item=id==='door'?doorOffset:id==='parasol'?open:id==='crate'&&statsB.walk==='交接'?2:0
   if(lastItem!==item)gl.uniform1f(u.itemState,lastItem=item)
   const albedo=textures[mesh.texId??part]||textures[1]
   if((kind==='pass'||lastAlbedo===undefined||part===0||part===8)&&lastAlbedo!==albedo)
    bind(7,gl.TEXTURE_2D,lastAlbedo=albedo)
   if(kind==='pass'){
    if(finish){
     if(lastNormal!==mesh.normalSlot){
      lastNormal=mesh.normalSlot
      bind(11,gl.TEXTURE_2D,lastNormal>=0?textures[input.maps.length+lastNormal]:textures[1])
      gl.uniform1i(u.useNormal,+(lastNormal>=0))
     }
     const type=shijoFabric(mesh)
     if(lastFabric!==type)gl.uniform1i(u.fabricType,lastFabric=type)
     if(lastMask!==mesh.streetMask)gl.uniform1i(u.streetMask,lastMask=mesh.streetMask)
    }
    if(lastPart===undefined||lastPart!==part&&part>=9&&part<=11){
     bind(6,gl.TEXTURE_2D,fabric[part-9]?.[1]||textures[1])
     bind(8,gl.TEXTURE_2D,fabric[part-9]?.[2]||textures[1])
    }
   }
   if(lastPart!==part)gl.uniform1i(u.part,lastPart=part)
   gl.bindVertexArray(vao)
   if(crowd)batch.draw(mesh,list)
   else{
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
    statsB.draws++;statsB.triangles+=count/3
   }
  }
  gl.bindVertexArray(null)
  if(alpha)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  if(input.compact){
   gl.vertexAttrib4f(3,0,0,0,1)
   gl.vertexAttrib4f(9,0,0,0,1)
  }
 }
 }
 let doorOffset=0,open=0
 function prepare(sim,fr,pixels,lights){
  lighting=lights
  statsB.draws=statsB.triangles=0
  if(crowd){
   batch.prepare(sim,fr,palette,lights.views)
   shade=sunShadowMatrix(sun,eye,23)
   shadow.draw(()=>draw('depth',shade))
   return
  }
  const a=sim.actor
  statsB.visible=+visible(fr,{center:[a.x,a.y,a.z+.87],radius:1.14})
  statsB.submitted=+(statsB.visible||hypot(a.x-eye[0],a.y-eye[1])<26)
  const t=performance.now(),c=cos(a.angle),s=sin(a.angle)
  rig.contacts(a,ground)
  const startFace=performance.now()
  const distance=hypot(a.x-eye[0],a.y-eye[1],a.z+1.55-eye[2])
  const faceDistance=sim.replyTime>=0&&sim.inspect?Math.min(distance,2):distance
  const seen=sim.expressive&&statsB.visible&&faceDistance<3.3&&visible(fr,{center:[a.x,a.y,a.z+1.55],radius:.27})
    &&(eye[0]-a.x)*c+(eye[1]-a.y)*s>-.18*distance
  facial=expressions.sample(sim.expression,sim.clock,faceDistance,seen,a.eyeLead,a.greet,a.strength,sim.replyTime)
  a.nod=facial.nod;a.tilt=facial.tilt
  statsB.faceMs=performance.now()-startFace
  statsB.faceActive=facial.near;statsB.jaw=facial.jaw;statsB.smile=facial.weights[0];statsB.blink=facial.blink
  if(input.library)a.speech=sim.replyTime
  pose=rig.sample(a,sim.clock)
  statsB.walk=input.library?a.libraryClip:a.streetWalk===false?'R5':input.walk.name
  updateGrip?.(statsB.walk)
  if(input.library){
   const clip=rig.clips.get(a.libraryClip)
   const t=a.libraryFrame*clip.duration/(clip.frames-1)
   statsB.clipTime=t
   if(a.libraryClip==='撑伞'){
    const x=Math.max(0,Math.min(1,((t<4?(t-.75)/1.68:(7.1-t)/1.32)-.25)/.51))
    open=x*x*(3-2*x)*4095/4096
   }
   if(a.libraryClip==='开门'||a.libraryClip==='关门'){
    const x=Math.max(0,Math.min(1,(t-.44)/1.76)),u=x*x*(3-2*x)
    doorOffset=-1.42*.84*(a.libraryClip==='开门'?u:1-u)
   }
  }
  statsB.captureWeight=a.captureWeight
  statsB.legWeight=a.legWeight
  bind(5,gl.TEXTURE_2D,palette)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,rig.n,gl.RGBA,gl.FLOAT,pose)
  world=[s,-c,0,0,c,s,0,0,0,0,1,0,a.x,a.y,a.z,1]
  statsB.animationMs=performance.now()-t
  shade=sunShadowMatrix(sun,eye,23)
  shadow.draw(()=>draw('depth',shade))
 }
 const assign=sourced?(a,k,travelling)=>{
  sourceCast(a,k,travelling,bodies?.[k])
  a.eyeHeight=meshes.find(m=>m.model===k&&m.part===1).shape[2]
 }:shijo?shijoCast:null
 const cast=shijo?{assign,traveller:travellerKind,sourced}:null
 if(input.pool){
  cast.pool=input.pool
  cast.forStreet=count=>{
   const select=shijoRoster(input.pool,count)
   return {...cast,assign(a,k,travelling){
    const profile=select(a,k,travelling)
    assign(a,profile.kind,travelling)
    Object.assign(a,profile)
    shijoWear(a,0,a.gear[0])
    a.eyeHeight=meshes.find(m=>m.model===a.faceId&&m.part===1).shape[2]
   }}
  }
 }
 return {prepare,shadow,reside,library:rig.manifest,cast,get shade(){return shade},show:(...args)=>draw('pass',...args)}
}
