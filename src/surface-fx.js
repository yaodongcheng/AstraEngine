// WebGL 2, linear RGB, world-space metres, Z up. No scene assets or material IDs.
// The caller supplies the reflected scene, noise, coverage and the ground under the film.
export const surfaceFilmGLSL=`
float astraFacetKey(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
vec2 astraIcePlates(vec2 p){
  vec2 base=floor(p),local=fract(p);
  float a=9.,b=9.,facet=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 offset=vec2(i,j),id=base+offset;
    vec2 jitter=vec2(astraFacetKey(id+37.),astraFacetKey(id+81.));
    vec2 d=offset+.12+.76*jitter-local;
    float r=dot(d,d);
    if(r<a){b=a;a=r;facet=astraFacetKey(id+22.);}
    else b=min(b,r);
  }
  return vec2(sqrt(b)-sqrt(a),facet);
}
vec3 astraFilm(highp sampler2D noiseMap, highp sampler2D mirrorMap, vec2 uv,
  vec2 p, vec3 eye, vec3 base, vec4 coat, vec2 disturbance, float seconds){
  vec3 grain=textureLod(noiseMap,p*.276,0.).rgb;
  vec2 warp=textureLod(noiseMap,p*.071,0.).gb-.5;
  float cloud=textureLod(noiseMap,p*.095,0.).r;
  vec4 fill=smoothstep(vec4(.28),vec4(.53),coat+dot(grain.gb-.5,vec2(.28,.34)));
  vec4 lip=1.-smoothstep(vec4(.01),vec4(.19),abs(coat-.41));
  float t=seconds;
  vec3 c=base;
  if(coat.r+coat.g>.04){
    vec2 wind=vec2(.044,.021)*t;
    vec2 slope=textureLod(noiseMap,p*vec2(.09,.22)+wind,0.).gb-.5;
    slope+=textureLod(noiseMap,p*vec2(.053,.16)-wind*.61,0.).bg-.5;
    slope=.085*slope+disturbance+warp*.06;
    vec3 n=normalize(vec3(slope,1.));
    float f=.0204+.9796*pow(1.-clamp(dot(n,eye),0.,1.),5.);
    vec3 refl=textureLod(mirrorMap,clamp(uv+slope*.18,.002,.998),0.).rgb;
    vec3 sky=vec3(.028,.11,.19)*(1.+slope.y*7.);
    float glint=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.14,.84,.54)))),141.);
    vec3 ray=refract(-eye,n,1./1.333);
    vec3 transmittance=exp(-vec3(3.9,2.8,1.8)*.069/max(.22,-ray.z));
    vec3 water=base*transmittance*(1.-f)*.8+(.096+1.48*f)*(refl+sky)+vec3(.69,.9,1.)*
      (.09*glint+.038*lip.g+max(0.,-slope.y)*.46);
    c=mix(c,water,fill.g);
    float thickness=cloud*8.+grain.r*2.+slope.x*3.;
    vec3 rainbow=.5+.5*cos(thickness*3.+vec3(0.,2.,4.));
    vec3 oil=base*vec3(.24,.14,.08)+vec3(.05,.018,.006)*(.6+grain.g)
      +rainbow*vec3(.031,.023,.027)+refl*(.19+f)+vec3(.45,.22,.06)*(.32*lip.r+glint*.13);
    c=mix(c,oil,fill.r);
  }
  if(coat.b>.035){
    vec2 bent=p+warp*.078+(grain.gb-.5)*.036;
    vec2 plate=astraIcePlates(bent*1.57);
    float seam=exp(-12.*plate.x);
    float crack=1.-smoothstep(.004,.026+.032*grain.b,plate.x);
    float hair=exp(-70.*astraIcePlates(bent*4.37+2.7).x)*smoothstep(.4,.62,grain.g);
    float frost=clamp(.16+.51*cloud+.27*seam+.83*(1.-coat.b)+.36*(grain.b-.5),0.,1.);
    vec2 tilt=vec2(plate.y,fract(9.3*plate.y))-.5;
    vec3 env=textureLod(mirrorMap,clamp(uv+tilt*.024+warp*.01,.002,.998),0.).rgb;
    vec3 ice=mix(vec3(.006,.052,.111),vec3(.46,.71,.87),frost*frost)*(.48+.61*plate.y);
    ice+=vec3(.52,.86,1.)*(.42*crack+.083*seam+.21*hair+.47*smoothstep(.71,.89,grain.b));
    c=mix(c,base*.19+ice+env*.14,fill.b);
  }
  if(coat.a>.03){
    vec2 flow=textureLod(noiseMap,p*.19+warp*.13+vec2(t*.011,0.),0.).rg;
    vec2 bin=floor(p*3.4);
    float age=fract(t*.48+astraFacetKey(bin+5.));
    vec2 d=fract(p*3.4)-.2-.6*vec2(astraFacetKey(bin),astraFacetKey(bin+23.));
    float radius=.02+.102*age;
    float bubble=smoothstep(.1,.44,age)*(1.-smoothstep(.90,1.,age))*step(.66,astraFacetKey(bin+9.));
    float ring=bubble*exp(-65.*abs(length(d)-radius));
    vec3 env=textureLod(mirrorMap,clamp(uv+flow*.012+warp*.009,.002,.998),0.).rgb;
    vec3 venom=mix(vec3(.01,.019,.001),vec3(.32,.41,.013),smoothstep(.38,.72,flow.x+flow.y*.15));
    c=mix(c,base*vec3(.85,.83,.15)+venom*(.17+.83*grain.g)+env*.096
      +vec3(.82,.98,.29)*(.09*lip.a+ring*(.14+.9*smoothstep(-.07,.08,d.y))),fill.a);
  }
  return c;
}
`

// Field RG = burning fuel, vapour. endPoint is the opaque hit, eyeDir points towards the camera.
// Front-to-back integration stops at the visible surface and returns premultiplied radiance.
export const surfaceVolumeGLSL=`
vec4 astraPlume(highp sampler2D fieldMap, highp sampler3D turbulence,
  vec4 bounds,vec3 endPoint,vec3 eyeDir,float t,float jitter,int steps){
  vec4 sum=vec4(0.);
  float span=max(0.,2.1-max(endPoint.z,0.));
  if(span==0.||steps<=0||eyeDir.z<=0.)return sum;
  steps=min(steps,48);
  float dz=span/float(steps),ds=dz/max(.05,eyeDir.z);
  for(int i=0;i<48;i++){
    if(i>=steps||sum.a>.994)break;
    vec3 p=endPoint+eyeDir*(float(steps-i)-jitter)*ds;
    vec2 foot=p.xy-vec2(.086,.022)*p.z*p.z;
    vec2 uv=(foot-bounds.xy)/bounds.zw;
    vec2 m=textureLod(fieldMap,uv,0.).rg;
    if(max(m.r,m.g)<.05||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
    vec3 adv=p-vec3(.19,0.,1.65)*t;
    vec3 warp=adv*vec3(.053,.053,.031);
    vec2 curl=vec2(textureLod(turbulence,warp,0.).r,textureLod(turbulence,warp+.43,0.).r)-.5;
    vec3 q=adv*vec3(.146,.146,.058);
    q.xy+=curl*.047;
    float eddy=textureLod(turbulence,q,0.).r;
    float roll=.581*eddy+.282*textureLod(turbulence,q*2.14+eddy*.023,0.).r+
      .137*textureLod(turbulence,q*4.63,0.).r;
    float pool=textureLod(turbulence,vec3(foot*.034+curl*.004,t*.009),0.).r;
    float rise=.10+1.46*smoothstep(.28,.92,pool);
    float level=(.24+.87*pool)*(1.-min(1.,p.z/rise))-.94*(1.-m.r)+1.35*(roll-.5);
    float flame=smoothstep(.39,.76,level)*m.r;
    float soot=.27*smoothstep(.15,.49,level)*(1.-flame)*m.r;
    float mist=m.g*smoothstep(.18,.86,roll+curl.y*.21)*(1.-smoothstep(.4,2.1,p.z));
    float ext=4.4*flame+soot+2.3*mist;
    vec3 heat=mix(vec3(1.3,.053,.002),vec3(5.9,1.15,.014),smoothstep(.4,.94,level));
    heat+=vec3(3.6,4.7,1.)*smoothstep(.85,1.32,level);
    vec3 emission=heat*4.4*flame+vec3(.062,.048,.042)*soot+vec3(.58,.73,.83)*2.3*mist;
    float a=(1.-exp(-ds*ext))*(1.-sum.a);
    sum+=vec4(emission/max(.0001,ext),1.)*a;
  }
  return sum;
}
`
