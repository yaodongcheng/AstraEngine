import {surfaceFilmGLSL,surfaceVolumeGLSL} from '@astra/engine/surface-fx'

const camera=`
uniform vec4 view;
uniform vec2 tilt;
uniform vec4 bounds;
uniform float clock;
vec3 look(){return vec3(0.,-tilt.y,tilt.x);}
vec4 project(vec3 p){
  p.xy-=view.xy;
  return vec4(vec2(p.x,dot(p.yz,tilt))/view.zw+vec2(0.,.064),-dot(p,look())/40.,1.);
}
vec3 world(vec2 st,float depth){
  vec2 a=(st*2.-1.-vec2(0.,.064))*view.zw;
  return vec3(view.xy+a/vec2(1.,tilt.x),0.)+
    look()*((.5-depth)*80.+a.y*tilt.y/tilt.x);
}
vec2 fieldUV(vec2 p){return (p-bounds.xy)/bounds.zw;}
`
export const screen=`
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*uv-1.,0.,1.);
}`
const lighting=`
uniform vec3 lights[6],hero;
uniform vec4 fire[4];
uniform mat4 sunVP;
uniform highp sampler2DShadow shade;
uniform sampler2D grain;
uniform vec3 sun;
vec3 irradiance(vec3 p,vec3 n){
  vec3 v=(sunVP*vec4(p+n*.021,1.)).xyz*.5+.5;
  float light=texture(shade,v);
  vec3 l=vec3(.208,.271,.386)*(.68+.32*n.z)+vec3(.3,.368,.45)*max(0.,dot(n,sun))*light;
  for(int i=0;i<6;i++){
    vec3 d=lights[i]-p;
    float r=dot(d,d);
    l+=vec3(6.4,2.18,.46)*(.12+.88*max(0.,dot(n,normalize(d))))/(.5+r)*max(0.,1.-r*.029);
  }
  for(int i=0;i<4;i++){
    vec3 d=fire[i].xyz-p;
    float r=dot(d,d);
    l+=vec3(1.,.208,.017)*fire[i].w/(.44+r)*max(0.,1.-r*.036);
  }
  return l;
}
vec3 encode(vec3 c){return sqrt(max(c,vec3(0.))/(1.+max(c,vec3(0.))));}
`
export const solidVertex=camera+`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 color;
layout(location=2) in float material;
uniform vec3 offset;
uniform float mirror;
uniform mat4 sunVP;
out vec3 p,tint;
flat out int mat;
void main(){
  tint=color;mat=int(material);
  p=pos+offset;
  gl_Position=mirror==0.?sunVP*vec4(p,1.):project(p*vec3(1.,1.,mirror));
}`
export const solidFragment=camera+lighting+`
in vec3 p,tint;
flat in int mat;
uniform float mirror;
uniform vec3 status;
out vec4 pixel;
void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)))*mirror;
  vec3 grain3=texture(grain,p.xy*.52+p.z*vec2(.24,.43)).rgb;
  vec3 c=tint*(.6+.55*grain3.g+.31*grain3.b)*irradiance(p,n);
  if(mat==9)c=tint*2.;
  if(mat==11)c+=status*(.29+.71*grain3.r);
  if(mat==1)c*=.88+.21*grain3.g;
  pixel=vec4(mirror<0.?min(vec3(1.),c):encode(c),1.);
}`
export const floorFragment=camera+lighting+surfaceFilmGLSL+`
in vec2 uv;
out vec4 pixel;
uniform sampler2D film,activity,reflection;
uniform vec3 impact,footstep;
uniform vec3 aim;
float hash1(vec2 p){return astraFacetKey(p);}
vec3 tile(vec2 p,vec3 grain3,out vec2 incline){
  vec2 q=p*vec2(1.41,2.48);
  q.x+=mod(floor(q.y),2.)*.5;
  vec2 id=floor(q),local=fract(q)-.5;
  float variation=hash1(id);
  vec2 d=(.5-abs(local))*vec2(.708,.403);
  float crack=(grain3.b-.5)*.017;
  float edge=min(d.x,d.y)+crack;
  float lip=smoothstep(.003,.032,edge);
  incline=sign(local)*vec2(d.x<d.y?1.:0.,d.y<=d.x?1.:0.)*(1.-lip)*.54+(grain3.bg-.5)*.31;
  float hue=.62+.43*variation+.44*(grain3.r-.5)+.39*(grain3.g-.5)+.44*(grain3.b-.5);
  vec3 slab=mix(vec3(.135,.168,.189),vec3(.177,.153,.145),.46*hash1(id+9.));
  float seam=smoothstep(.002,.016,edge);
  return hue*slab*(.26+.74*seam);
}
float line(float x,float r){return 1.-smoothstep(r,r+.018,abs(x));}
void main(){
  vec2 p=view.xy+(uv*2.-1.-vec2(0.,.064))*view.zw/vec2(1.,tilt.x);
  gl_FragDepth=.5+.5*project(vec3(p,0.)).z;
  vec3 grains=texture(grain,p*.55).rgb;
  vec3 clouds=texture(grain,p*.087).rgb;
  vec2 bump;
  vec3 base=tile(p+(grains.gb-.5)*.012,grains,bump);
  vec3 n=normalize(vec3(bump,1.));
  vec2 a=p*vec2(1.,1.395);
  float radius=length(a),angle=atan(a.y,a.x+.0001);
  float border=line(radius-10.76,.023)+line(radius-11.14,.02)+
    line(radius-2.2,.015)+line(radius-2.08,.011);
  border+=step(.84,cos(angle*96.))*line(radius-10.95,.066);
  border+=line(radius-(1.25+.67*abs(cos(angle*4.))),.015);
  base+=vec3(.23,.144,.044)*border*clouds.b;
  vec3 l=irradiance(vec3(p,0.),n);
  float ao=1.-.75*exp(-dot(p-hero.xy,p-hero.xy)*4.);
  vec3 c=base*l*.71;
  c+=vec3(.018,.034,.052)*pow(max(0.,dot(n,normalize(look()+sun))),24.)*grains.r;
  vec2 coord=fieldUV(p+(clouds.gb-.5)*.16+(grains.gb-.5)*.081);
  vec4 coat=texture(film,coord);
  vec4 state=texture(activity,coord);
  float dry=1.-smoothstep(9.,13.,radius);
  vec3 wetImage=textureLod(reflection,uv+bump*.048,0.).rgb;
  c+=wetImage*.105*smoothstep(.33,.67,clouds.r);
  if(dot(coat,vec4(1.))>.01){
    vec2 delta=p-impact.xy;
    float r=length(delta);
    float wave=.107*exp(-abs(r-impact.z*2.8)*2.1-1.33*impact.z)*sin(18.*r-impact.z*49.);
    vec2 slope=wave*delta/max(.05,r)+bump*.024;
    vec2 stepOffset=p-footstep.xy;
    float d=length(stepOffset);
    slope+=stepOffset/max(d,.05)*.118*exp(-abs(d-footstep.z*2.)*4.-footstep.z*1.7)*sin(d*22.-footstep.z*42.);
    if(coat.g>.06){
      vec3 through=refract(-look(),normalize(vec3(slope,1.)),1./1.333);
      vec2 offset=.04*(look().xy/tilt.x+through.xy/max(.2,-through.z));
      vec2 below;
      vec3 bottom=tile(p+offset,grains,below);
      c=mix(c,bottom*l*.74,smoothstep(.08,.72,coat.g));
    }
    c=astraFilm(grain,reflection,uv,p,look(),c,coat,slope,clock);
    c*=.76+.37*l;
  }
  if(state.r+state.a>.01){
    float ash=smoothstep(.19,.67,max(state.a,state.r)+(clouds.b-.5)*.34);
    vec3 charred=c*(.13+.38*grains.b);
    float coal=smoothstep(.53,.86,grains.g+.21*sin(7.*clock+clouds.r*42.));
    charred+=vec3(1.29,.205,.014)*state.r*(.069+coal*grains.b);
    c=mix(c,charred,ash);
  }
  c+=vec3(.093,.22,.57)*state.b*(.35+.65*sin(clock*12.+p.x*5.));
  c*=ao*(.41+.59*dry);
  if(aim.z>0.)c+=vec3(.48,.33,.145)*line(length(p-aim.xy)-aim.z,.011);
  pixel=vec4(encode(c),1.);
}`

export const composite=camera+surfaceVolumeGLSL+`
in vec2 uv;
out vec4 pixel;
uniform highp sampler2D beauty,depthMap,activity;
uniform highp sampler3D turbulence;
uniform vec3 hero;
uniform int steps;
uniform float burning;
uniform vec3 lights[6];
vec3 decode(vec3 c){return c*c/max(vec3(.025),1.-c*c);}
void main(){
  vec3 endPoint=world(uv,texture(depthMap,uv).r);
  vec4 plume=vec4(0.);
  vec2 delta=vec2(0.);
  if(steps>0&&abs(endPoint.x)<12.&&abs(endPoint.y)<10.){
    vec2 p=endPoint.xy;
    vec3 coord=vec3(fieldUV(p),0.);
    vec2 hot=textureLod(activity,coord.xy,1.7).rg;
    hot=max(hot,textureLod(activity,fieldUV(p+look().xy/tilt.x),1.7).rg);
    hot=max(hot,textureLod(activity,fieldUV(p+2.*look().xy/tilt.x),1.7).rg);
    if(max(hot.x,hot.y)>.004){
      float jitter=.25+.5*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      plume=astraPlume(activity,turbulence,bounds,endPoint,look(),clock,jitter,steps);
      vec2 wobble=vec2(textureLod(turbulence,vec3(p*.12,clock*.157),0.).r,
        textureLod(turbulence,vec3(p*.22,clock*.164),0.).r)-.5;
      delta=wobble*.014*hot.x;
    }
  }
  vec3 c=decode(texture(beauty,uv+delta).rgb)*(1.-plume.a)+plume.rgb;
  vec2 at=(uv*2.-1.-vec2(0.,.064))*view.zw;
  for(int i=0;i<6;i++){
    vec2 d=at-vec2(lights[i].x-view.x,dot(vec2(lights[i].y-view.y,lights[i].z),tilt));
    c+=vec3(.68,.24,.037)*exp(-length(d)*2.7);
  }
  vec2 q=at-vec2(hero.x-view.x,dot(vec2(hero.y-view.y,1.1),tilt));
  c+=vec3(.095,.44,.75)*exp(-length(q-vec2(.43,.96*tilt.y))*6.);
  if(burning>.5)c+=vec3(1.45,.17,.015)*exp(-length(q)*2.2);
  c*=1.-.43*smoothstep(.28,.71,length(uv-.5));
  vec3 tone=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  pixel=vec4(pow(clamp(tone,0.,1.),vec3(.4545)),1.);
}`
