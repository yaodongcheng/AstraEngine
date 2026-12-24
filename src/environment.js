// Z-up static batches. Vertex layout: position.xyz, tint.rgb, uv, material, layer.
export const surfaces=Object.freeze({
  matte:0, timber:1, bark:2, stone:3, soil:4, sand:5, snow:6, foliage:7,
  metal:8, emissive:9, water:10, woven:11, tile:12, flame:13
})
const finite=(v,n)=>v?.length===n && Array.from(v).every(Number.isFinite)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
function unit(v){
  const length=Math.hypot(...v)
  if(!length || !Number.isFinite(length))throw RangeError('Invalid direction')
  return Array.from(v,x=>x/length)
}
const corners=[[0,0],[1,0],[1,1],[0,1]]
const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]

export function createEnvironmentMesh(){
  let vertices=new Float32Array(10240), indices=new Uint32Array(3072), n=0,k=0
  function grow(array){
    const larger=new array.constructor(array.length*2)
    larger.set(array)
    return larger
  }
  function vertex(p,rgb,material=0,uv=corners[0],layer=0){
    if(!Number.isInteger(material)||material<0||material>13||!Number.isInteger(layer)||layer<0)
      throw RangeError('Invalid material')
    if(n===vertices.length)vertices=grow(vertices)
    const i=n/10
    for(let j=0;j<3;j++)vertices[n++]=p[j]
    for(let j=0;j<3;j++)vertices[n++]=rgb[j]
    vertices[n++]=uv[0];vertices[n++]=uv[1]
    vertices[n++]=material;vertices[n++]=layer
    return i
  }
  function triangle(a,b,c){
    if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(c)||
      Math.min(a,b,c)<0||Math.max(a,b,c)>=n/10)throw RangeError('Invalid triangle')
    if(k===indices.length)indices=grow(indices)
    indices[k++]=a;indices[k++]=b;indices[k++]=c
  }
  function quad(a,b,c,d,color,material=0,layer=0,uv=corners){
    const first=vertex(a,color,material,uv[0],layer)
    vertex(b,color,material,uv[1],layer)
    vertex(c,color,material,uv[2],layer)
    vertex(d,color,material,uv[3],layer)
    triangle(first,first+1,first+2)
    triangle(first,first+2,first+3)
  }
  function box(center,size,color,material=0,angle=0){
    if(!finite(size,3)||size.some(x=>x<=0))throw RangeError('Invalid box')
    const cs=Math.cos(angle),sn=Math.sin(angle)
    const points=Array.from({length:8},(_,i)=>{
      const x=((i&1)-.5)*size[0],y=(((i>>1)&1)-.5)*size[1]
      return [center[0]+x*cs-y*sn,center[1]+x*sn+y*cs,center[2]+((i>>2)-.5)*size[2]]
    })
    for(const [a,b,c,d] of faces)quad(points[a],points[b],points[c],points[d],color,material)
  }
  // Closed tapered rod with a local radial basis, including vertical and horizontal axes.
  function rod(a,b,r0,r1,color,material=0,sides=8){
    if(!Number.isInteger(sides)||sides<3||sides>1024||!Number.isFinite(r0+r1)||r0<=0||r1<0)
      throw RangeError('Invalid rod')
    if(!finite(a,3)||!finite(b,3))throw RangeError('Invalid rod endpoints')
    const axis=unit(Array.from(b,(x,i)=>x-a[i]))
    const u=unit(cross(axis,Math.abs(axis[2])>.95?[0,1,0]:[0,0,1])),v=cross(axis,u)
    const base=vertex(a,color,material), tip=vertex(b,color,material)
    for(let i=0;i<sides;i++){
      const t=i*2*Math.PI/sides, off=u.map((x,j)=>x*Math.cos(t)+v[j]*Math.sin(t))
      vertex(off.map((x,j)=>a[j]+r0*x),color,material)
      if(r1)vertex(off.map((x,j)=>b[j]+r1*x),color,material)
    }
    for(let i=0;i<sides;i++){
      const step=r1?2:1, x=base+2+i*step,y=base+2+((i+1)%sides)*step
      triangle(base,y,x)
      triangle(x,y,r1?x+1:tip)
      if(r1){triangle(x+1,y,y+1);triangle(tip,x+1,y+1)}
    }
  }
  function finish(){
    for(let i=0;i<n;i++)if(!Number.isFinite(vertices[i]))throw RangeError('Invalid vertex')
    return {vertices:vertices.slice(0,n),indices:indices.slice(0,k)}
  }
  return {vertex,triangle,quad,box,rod,finish}
}

// Symmetric orthographic volume centered on the area of interest, looking away from the sun.
export function sunShadowMatrix(direction,center,extent){
  if(!finite(direction,3)||!finite(center,3)||!Number.isFinite(extent)||extent<=0)
    throw RangeError('Invalid shadow volume')
  const z=unit(direction)
  const x=unit(cross(Math.abs(z[2])>.98?[0,1,0]:[0,0,1],z)),y=cross(z,x)
  const columns=[]
  for(let i=0;i<3;i++)columns.push(x[i]/extent,y[i]/extent,-z[i]/(3*extent),0)
  for(let j=0;j<3;j++)columns.push(-center.reduce((s,c,i)=>s+c*columns[i*4+j],0))
  columns.push(1)
  return columns
}

const vertexSource=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 rgb;
layout(location=2) in vec2 tex;
layout(location=3) in vec2 kind;
out vec3 world,tint;
out vec2 uv;
flat out vec2 surface;
uniform mat4 matrix;
uniform float time,wind;
void main(){
  world=p; tint=rgb; uv=tex; surface=kind;
  if(kind.x==7.)world.x+=wind*(1.-tex.y)*(.64*sin(p.x*.57+p.y*.45+time*1.6)+.32*sin(p.y*1.6+time*2.5));
  if(kind.x==13.)world.x+=.012*tex.y*sin(time*9.+p.y);
  gl_Position=matrix*vec4(world,1.);
}`
const varyings=`
in vec3 world,tint;
in vec2 uv;
flat in vec2 surface;
uniform highp sampler2DArray leaves;`
const depthSource=varyings+`
void main(){
  if(surface.x==10.||surface.x==13.)discard;
  if(surface.x==7.&&texture(leaves,vec3(uv,surface.y)).a<.36)discard;
}`
const skyVertex=`
out vec3 ray;
uniform mat4 matrix;
uniform vec3 eye;
void main(){
  vec2 xy=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  vec4 p=inverse(matrix)*vec4(xy,.5,1.);
  ray=p.xyz/p.w-eye;
  gl_Position=vec4(xy,1.,1.);
}`
const shared=`
uniform vec3 eye,sun,zenith,horizon,radiance,ambient,fogColor;
uniform float time,fog,clouds,stars;
uniform highp sampler2D grain;
out vec4 result;
vec3 skyColor(vec3 ray){
  float h=max(0.,ray.z), s=max(0.,dot(ray,sun));
  return mix(horizon,zenith,1.-exp(-3.6*h))+radiance*(.41*pow(s,6.)+.65*pow(s,82.));
}`
const skyFragment=shared+`
in vec3 ray;
float cloud(vec2 p){
  vec3 a=texture(grain,p).rgb;
  vec3 b=texture(grain,p*3.17).rgb;
  return dot(a,vec3(.46,.28,.13))+dot(b,vec3(.065,.045,.02));
}
void main(){
  vec3 r=normalize(ray);
  float h=max(0.,r.z),s=max(0.,dot(r,sun));
  vec3 color=skyColor(r);
  vec2 p=r.xy/(h+.081)*.162+vec2(.124+time*.00078,.82);
  float n=cloud(p);
  float c=smoothstep(.62-.205*clouds,.728-.205*clouds,n)*smoothstep(.01,.18,h);
  float density=clamp(.45+5.*(n-cloud(p+sun.xy*.011))+(n-.57)*1.55,0.,1.);
  vec3 vapor=zenith*.37+horizon*.14+radiance*(.16+density*.68+.68*pow(s,10.));
  vec2 cell=r.xy/(1.+h)*405.;
  float spark=texelFetch(grain,ivec2(floor(cell))&511,0).a;
  color+=stars*step(.994,spark)*(1.-smoothstep(.0,.45,length(fract(cell)-.5)))*smoothstep(.05,.6,h);
  color+=radiance*3.*smoothstep(.99932,.99982,s);
  result=vec4(mix(color,vapor,c*.94),1.);
}`
const fragmentSource=shared+varyings+`
uniform highp sampler2DShadow shadow;
uniform mat4 lightSpace;
uniform float texel,emission,shafts,waterLevel;
uniform int lightCount;
uniform vec4 lamps[8];
uniform vec3 power[8];
float visibility(vec3 p){
  vec3 q=(lightSpace*vec4(p,1.)).xyz*.5+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.498||abs(q.z-.5)>.49)return 1.;
  q.z-=.00021;
  float x=texel*.76;
  float f=texture(shadow,q+vec3(-x,x,0.))+texture(shadow,q+vec3(x,x,0.))
    +texture(shadow,q+vec3(x,-x,0.))+texture(shadow,q+vec3(-x,-x,0.));
  return mix(f*.25,1.,smoothstep(.42,.498,edge));
}
vec3 ocean(vec3 ray,float distanceToEye){
  vec2 p=world.xy;
  vec3 a=texture(grain,p*vec2(.029,.061)+time*vec2(.006,-.003)).rgb;
  vec3 b=texture(grain,p.yx*vec2(.085,.046)+time*vec2(.002,.009)).rgb;
  float crest=sin(p.x*.84+p.y*.234+time*1.5+3.*a.x)*(1.-smoothstep(28.,112.,distanceToEye));
  vec2 detail=texture(grain,p*vec2(.17,.31)+time*vec2(.014,.013)).gb-.5;
  vec3 normal=normalize(vec3((a.yz+b.zy-1.)*vec2(.38,.23)+vec2(.042,.023)*crest+detail*.29,1.));
  vec3 reflected=reflect(ray,normal);
  float fresnel=pow(1.-clamp(dot(-ray,normal),0.,1.),3.);
  vec3 base=tint*(ambient+radiance*.64)*(.85+.43*(a.x+b.y-.8));
  vec3 water=mix(base,skyColor(reflected)*.84,.12+.51*fresnel);
  float glint=pow(max(0.,dot(reflected,sun)),185.);
  water+=radiance*(glint*1.62+.12*pow(max(0.,dot(reflected,sun)),19.));
  float wash=uv.x+.6*crest+1.7*(a.x-.5);
  float foam=(1.-smoothstep(.12,1.65,abs(wash)))*smoothstep(.31,.65,b.y+a.z*.19);
  water=mix(water,radiance*.62+ambient,foam*.83);
  return mix(water,horizon,.86*smoothstep(55.,360.,distanceToEye));
}
void main(){
  int m=int(surface.x);
  vec3 p=world,d=p-eye;
  float dist=length(d);
  vec3 ray=d/max(dist,.001);
  vec3 N=normalize(cross(dFdx(p),dFdy(p)));
  if(m==10){result=vec4(ocean(ray,dist),1.);return;}
  vec2 st=abs(N.z)>.61?p.xy:vec2(abs(N.x)>abs(N.y)?p.y:p.x,p.z);
  vec4 a=texture(grain,st*.073);
  vec4 b=texture(grain,st*.54);
  vec4 c=texture(grain,st*1.76);
  float grit=dot(b.gba-.5,vec3(.35,.51,.66))+dot(c.gba-.5,vec3(.32,.52,.43))+.48*(a.a-.5);
  vec3 albedo=tint;
  float alpha=1.,spec=.016;
  if(m==7){
    vec4 leaf=texture(leaves,vec3(uv,surface.y));
    if(leaf.a<.18)discard;
    alpha=smoothstep(.18,.62,leaf.a);
    albedo*=leaf.rgb/max(.15,leaf.a);
  }else if(m==1||m==2){
    vec2 w=m==2?st.yx:st;
    float distortion=.017*(b.r-.5)+.14*(a.g-.5);
    vec3 rings=texture(grain,(w+vec2(0.,distortion))*vec2(.058,1.32)).rgb;
    albedo*=.48+.55*rings.x+.37*rings.y+.26*rings.z+.25*grit;
    if(m==2)albedo*=.62+.63*smoothstep(.23,.52,rings.g);
    spec=.038;
  }else if(m==3){
    albedo*=.65+.7*a.g+.58*grit;
    N=normalize(N+(b.rgb-.5)*.62);
  }else if(m==4){
    albedo*=.59+.47*a.r+.38*a.g+.62*grit;
    albedo+=vec3(.053,.044,.031)*smoothstep(.7,.86,b.a);
  }else if(m==5){
    float wet=1.-smoothstep(.32,.48,p.z-waterLevel+.102*(a.r-.5)+.04*grit);
    albedo*=1.+.14*grit+.18*(a.r-.5)-wet*.39;
    spec=.014+.34*wet;
  }else if(m==6){
    albedo*=.94+.18*(a.g-.5)+.13*grit;
    N=normalize(N+vec3(a.gb-.5,0.)*.45);
    spec=.16;
  }else if(m==8){
    albedo*=.73+.46*a.g+.24*grit;spec=.58;
  }else if(m==11){
    albedo*=.94+.16*grit+.11*sin(550.*st.y)*max(0.,1.-80.*fwidth(st.y));
  }else if(m==12){
    albedo*=.79+.17*cos(st.x*44.)+.13*grit+.24*a.r;
    spec=.15;
  }else albedo*=.97+.14*grit;
  float sunlit=visibility(p);
  float cosine=m==7?.52+.34*abs(dot(N,sun)):max(0.,dot(N,sun));
  vec3 light=ambient*(.84+.16*N.z)+radiance*cosine*sunlit;
  vec3 gloss=spec*radiance*sunlit*pow(max(0.,dot(reflect(-sun,N),-ray)),35.);
  for(int i=0;i<8;i++){
    if(i>=lightCount)break;
    vec3 delta=lamps[i].xyz-p;
    float r=length(delta);
    vec3 L=delta/max(.001,r);
    float f=max(0.,1.-r/lamps[i].w);
    vec3 local=power[i]*f*f*(.97+.03*sin(time*6.+float(i)));
    light+=local*(.17+.83*max(0.,dot(N,L)));
    gloss+=local*spec*pow(max(0.,dot(reflect(-L,N),-ray)),18.);
  }
  if(m==9||m==13)light+=vec3(emission);
  if(m==13)light+=vec3(1.65+sin(time*11.)*.1);
  vec3 color=albedo*light+gloss;
  float haze=1.-exp(-dist*fog);
  color=mix(color,fogColor,haze);
  if(shafts>0.){
    float scatter=0.;
    for(int j=0;j<8;j++){
      vec3 q=eye+ray*(min(dist,24.)*(float(j)+.5)/8.);
      scatter+=visibility(q);
    }
    color+=radiance*shafts*scatter*.125*(1.-exp(-dist*.09))*(.26+pow(max(0.,dot(ray,sun)),4.));
  }
  result=vec4(color,alpha);
}`

// Inject @astra/engine/webgl so this entry remains independently embeddable.
export function environmentPass(gl,{createProgram,noiseTexture,shadowMap},{resolution=2048,seed=341}={}){
  const programs=[], vao=gl.createVertexArray(), vbo=gl.createBuffer(), ibo=gl.createBuffer()
  const atlas=gl.createTexture()
  let grain,depth,count=0,disposed=false,key='',sky,scene,cast
  function program(v,f){
    const p=createProgram(gl,v,f)
    programs.push(p)
    const loc={}
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(p,i).name
      loc[name.replace('[0]','')]=gl.getUniformLocation(p,name)
    }
    return {p,loc}
  }
  function dispose(){
    if(disposed)return
    disposed=true
    for(const p of programs)gl.deleteProgram(p)
    gl.deleteBuffer(ibo);gl.deleteBuffer(vbo);gl.deleteVertexArray(vao)
    gl.deleteTexture(atlas)
    if(grain)gl.deleteTexture(grain)
    depth?.dispose()
  }
  function bind(unit,target,texture){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(target,texture)
  }
  const array=gl.TEXTURE_2D_ARRAY
  try{
    if(!vao||!vbo||!ibo||!atlas)throw Error('Environment allocation failed')
    sky=program(skyVertex,skyFragment)
    scene=program(vertexSource,fragmentSource)
    cast=program(vertexSource,depthSource)
    gl.activeTexture(gl.TEXTURE0)
    grain=noiseTexture(gl,seed)
    gl.activeTexture(gl.TEXTURE2)
    depth=shadowMap(gl,resolution)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
    for(const [i,width,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,2,32]]){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,width,gl.FLOAT,false,40,offset)
    }
    gl.bindVertexArray(null)
  }catch(error){dispose();throw error}
  function setScene({vertices,indices},layers=[]){
    if(disposed)throw Error('Environment disposed')
    if(!(vertices instanceof Float32Array)||vertices.length%10||!(indices instanceof Uint32Array)||indices.length%3)
      throw RangeError('Invalid mesh')
    const w=layers[0]?.width??1,h=layers[0]?.height??1
    if(!w||!h||layers.some(l=>l.width!==w||l.height!==h)||
      layers.length>gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)||Math.max(w,h)>gl.getParameter(gl.MAX_TEXTURE_SIZE))
      throw RangeError('Invalid atlas')
    for(const i of indices)if(i>=vertices.length/10)throw RangeError('Invalid index')
    for(let i=0;i<vertices.length;i+=10){
      if(vertices[i+8]===7 && !(vertices[i+9]>=0 && vertices[i+9]<layers.length))throw RangeError('Missing foliage')
    }
    bind(1,array,atlas)
    gl.texImage3D(array,0,gl.RGBA8,w,h,layers.length||1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    const premul=gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL)
    try{
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      layers.forEach((layer,i)=>gl.texSubImage3D(array,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,layer))
    }finally{gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,premul)}
    gl.texParameteri(array,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(array,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(array,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(array)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    count=indices.length
    key=''
  }
  const lamps=new Float32Array(32),power=new Float32Array(24)
  function draw({matrix,eye,sun,zenith=[.19,.4,.68],horizon=[.68,.78,.86],
    radiance=[.9,.86,.78],ambient=[.32,.36,.43],fogColor=horizon,
    fog=.004,clouds=.5,stars=0,time=0,wind=.036,emission=0,shafts=0,waterLevel=0,
    lights=[],center=[0,0,0],extent=45,target=null,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight}){
    if(disposed)throw Error('Environment disposed')
    if(!finite(matrix,16)||![eye,zenith,horizon,radiance,ambient,fogColor].every(x=>finite(x,3))||
       ![fog,clouds,stars,time,wind,emission,shafts,waterLevel].every(Number.isFinite)||fog<0||
       !Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||!Array.isArray(lights)||lights.length>8)
      throw RangeError('Invalid environment')
    const shadowMatrix=sunShadowMatrix(sun,center,extent), direction=unit(sun)
    for(let i=0;i<lights.length;i++){
      const {position,color,radius}=lights[i]
      if(!finite(position,3)||!finite(color,3)||!(radius>0&&Number.isFinite(radius)))throw RangeError('Invalid light')
      lamps.set(position,i*4);lamps[i*4+3]=radius;power.set(color,i*3)
    }
    function select({p,loc},m){
      gl.useProgram(p)
      gl.uniformMatrix4fv(loc.matrix,false,m)
      if(loc.leaves)gl.uniform1i(loc.leaves,1)
      if(loc.grain)gl.uniform1i(loc.grain,0)
      if(loc.shadow)gl.uniform1i(loc.shadow,2)
      if(loc.lightSpace)gl.uniformMatrix4fv(loc.lightSpace,false,shadowMatrix)
      if(loc.lightCount){
        gl.uniform1i(loc.lightCount,lights.length)
        gl.uniform4fv(loc.lamps,lamps);gl.uniform3fv(loc.power,power)
      }
      const shadow=p===cast.p
      const scalars={fog,clouds,stars,time,wind:shadow?0:wind,emission,shafts,waterLevel,texel:1/depth.size}
      for(const name in scalars)if(loc[name])gl.uniform1f(loc[name],scalars[name])
      const vectors={eye,sun:direction,zenith,horizon,radiance,ambient,fogColor}
      for(const name in vectors)if(loc[name])gl.uniform3fv(loc[name],vectors[name])
    }
    bind(0,gl.TEXTURE_2D,grain);bind(1,array,atlas);bind(2,gl.TEXTURE_2D,depth.texture)
    gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS)
    gl.bindVertexArray(vao)
    const next=shadowMatrix.join(',')
    if(next!==key){
      select(cast,shadowMatrix)
      depth.draw(()=>gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0))
      key=next
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    gl.viewport(0,0,width,height)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    select(sky,matrix)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    select(scene,matrix)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    gl.bindVertexArray(null)
  }
  return {setScene,draw,dispose}
}
