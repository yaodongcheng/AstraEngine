// Colors are authored in display space. The three exposures share world geometry.
export const atmosphere=`
uniform sampler2D grain;
uniform vec3 eye,sun;
uniform float time;
uniform int hour;
vec3 horizon(){
  if(hour==1)return vec3(.96,.55,.38);
  if(hour==2)return vec3(.114,.174,.257);
  return vec3(.52,.694,.85);
}
vec3 shade(vec3 color,vec3 pos){
  vec3 dir=pos-eye;
  float distanceToEye=length(dir);
  vec3 ray=dir/max(.01,distanceToEye);
  float glare=pow(max(0.,dot(ray,sun)),6.);
  vec3 air=horizon();
  float fog=1.-exp(-max(distanceToEye-12.,0.)*.00145);
  if(hour==1){
    color=color*vec3(.49,.405,.45)+vec3(.024,.025,.054);
    air=mix(vec3(.4,.32,.38),air,glare);
    color+=vec3(.42,.146,.045)*glare*(.12+fog*2.);
  }else if(hour==2){
    color=color*vec3(.156,.207,.31)+vec3(.008,.014,.024);
  }else{
    color+=vec3(.06,.05,.026)*glare;
  }
  return mix(color,air,fog);
}
`
export const skyVertex=`
out vec2 screen;
void main(){
  screen=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(screen,1.,1.);
}`
export const skyFragment=atmosphere+`
in vec2 screen;
out vec4 result;
uniform vec3 forward,right,up;
float clouds(vec2 p){
  vec4 n=texture(grain,p);
  vec4 fine=texture(grain,p*3.14);
  return .49*n.r+.26*n.g+.13*n.b+.08*fine.g+.04*fine.b;
}
void main(){
  vec3 ray=normalize(forward+right*screen.x+up*screen.y);
  float h=max(0.,ray.z), cosine=max(0.,dot(ray,sun));
  float glow=pow(cosine,8.), disc=smoothstep(.99968,.99987,cosine);
  vec2 uv=ray.xy/(h+.055)*.193+vec2(.282+.00053*time,.571);
  float f=clouds(uv);
  float edge=clouds(uv+.006*sun.xy);
  float mask=smoothstep(.593,.68,f)*smoothstep(.025,.18,h);
  float light=clamp(.59+(f-edge)*5.+(f-.64)*1.6,0.,1.);
  vec3 sky=mix(horizon(),vec3(.075,.174,.428),1.-exp(-3.7*h));
  sky+=vec3(.44,.53,.59)*pow(cosine,3.)+vec3(.105,.219,.39)*pow(max(0.,dot(ray,normalize(vec3(-.87,.66,.74)))),5.);
  vec3 cloud=mix(vec3(.419,.564,.759),vec3(1.12,1.13,1.16),light);
  if(hour==1){
    sky=mix(vec3(.94,.49,.36),vec3(.19,.29,.54),1.-exp(-3.5*h));
    sky+=vec3(.38,.28,.19)*glow;
    cloud=mix(vec3(.257,.205,.271),vec3(1.,.57,.4),light*.72+glow*.36);
    mask=smoothstep(.443,.64,f)*smoothstep(.019,.135,h);
  }else if(hour==2){
    sky=mix(horizon(),vec3(.015,.036,.103),1.-exp(-3.7*h));
    vec2 cell=ray.xy/(1.+h)*320.;
    float star=texelFetch(grain,ivec2(floor(cell)) & 511,0).a;
    star=step(.994,star)*(1.-smoothstep(.0,.36,length(fract(cell)-.5)));
    sky+=star*.63*smoothstep(.08,.55,h);
    cloud=vec3(.13,.186,.244)*light;
  }
  sky=mix(sky,cloud,mask);
  vec3 sunColor=hour==2?vec3(.64,.76,.94):vec3(1.,.94,.77);
  sky+=disc*sunColor*(1.-.65*mask)+pow(cosine,95.)*sunColor*(hour==2?.13:.48);
  result=vec4(sky,1.);
}`

export const groundVertex=`
layout(location=0) in vec4 vertex;
uniform mat4 matrix;
out vec4 point;
void main(){
  point=vertex;
  gl_Position=matrix*vec4(vertex.xyz,1.);
}`
export const groundFragment=atmosphere+`
in vec4 point;
uniform bool stone;
uniform highp sampler2DShadow shadow;
uniform mat4 lightSpace;
out vec4 result;
void main(){
  vec3 p=point.xyz;
  vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  vec4 broad=texture(grain,p.xy*.047);
  vec4 n=texture(grain,p.xy*.49);
  vec4 fine=texture(grain,p.xy*1.85);
  vec4 grit=texture(grain,p.xy*.107);
  float grainA=texture(grain,p.xy*.37).a-.5;
  float grainB=texture(grain,p.xy*.72).a-.5;
  float rough=grainA*.54+grainB*.73+.35*(n.b-.5)+.6*(fine.b-.5)+.37*(fine.a-.5)+.23*(n.a-.5);
  float diffuse=max(0.,dot(normal,sun));
  vec3 color;
  if(stone){
    vec3 bump=normalize(normal+vec3(grainA,grainB,0.)*.72+vec3(n.bg-.5,0.)*.46);
    float gloss=pow(max(0.,dot(reflect(-sun,bump),normalize(eye-p))),26.);
    vec3 slate=mix(vec3(.164,.155,.156),vec3(.37,.402,.49),n.r);
    slate+=.15*(n.g-.5)+.19*(fine.r-.5)+rough*.47;
    color=slate*point.w*(.63+.52*diffuse)+.4*gloss;
  }else{
    float m=abs(point.w)+.52*(n.r-.5)+.27*(grit.g-.5)+.16*rough;
    float verge=smoothstep(1.23,2.01,m+.38*(broad.g-.5));
    vec3 grass=mix(vec3(.045,.088,.018),vec3(.148,.204,.062),broad.r);
    grass*=.5+.5*grit.g+.29*rough+.44*(broad.g-.45);
    vec3 dirt=mix(vec3(.24,.179,.107),vec3(.575,.441,.279),grit.g);
    dirt+=rough*.42+.17*(n.g-.5)+.24*(fine.r-.5);
    dirt*=.56+.42*smoothstep(.52,1.19,m);
    float pebble=texture(grain,p.xy*.071).a;
    dirt+=.08*smoothstep(.62,.78,pebble)-.05*smoothstep(.5,.62,pebble);
    color=mix(dirt,grass,verge);
    float slope=smoothstep(1.,12.,p.z);
    color=mix(color,vec3(.068,.113,.058)*(.42+1.18*broad.r+.48*(grit.r-.5)),slope);
    color*=.63+.51*diffuse;
  }
  vec3 q=(lightSpace*vec4(p,1.)).xyz*.5+.5;
  if(all(lessThan(abs(q.xy-.5),vec2(.5))) && q.z>0.)
    color*=.62+.38*texture(shadow,q-vec3(0.,0.,.00052));
  result=vec4(shade(color,p),1.);
}`

export const plantVertex=`
layout(location=0) in vec4 root;
layout(location=1) in vec4 plant;
uniform mat4 matrix;
uniform vec3 side,eye;
uniform float time;
out vec3 world;
out vec2 coord;
flat out float layer;
out float gain;
void main(){
  vec2 uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  float h=uv.y;
  float wind=sin(dot(root.xy,vec2(.67,.32))+time*1.8)+.5*sin(root.y*2.1+time*3.+plant.w);
  bool tree=plant.y<6.;
  vec3 axis=tree?side:normalize(side+vec3(0.,plant.w-.5,0.));
  world=root.xyz+vec3(0.,0.,plant.x*h)+axis*root.w*(uv.x-.5);
  world.x+=(tree?.003:.085)*plant.x*wind*h*h;
  if(plant.y>=8.)world.x+=.18*plant.w*h*h;
  coord=vec2(plant.w>(plant.y>=8.?.76:.5)?1.-uv.x:uv.x,1.-h);
  // A perspective-interpolated 8 can round below 8 and select grass shading.
  layer=plant.y;
  gain=plant.z;
  gl_Position=matrix*vec4(world,1.);
}`
export const plantFragment=atmosphere+`
uniform highp sampler2DArray atlas;
in vec3 world;
in vec2 coord;
flat in float layer;
in float gain;
out vec4 result;
void main(){
  bool reed=layer>=8.;
  vec4 texel=texture(atlas,vec3(coord,layer),reed?.65:0.);
  float lum=.65+.49*texture(grain,world.xy*.026).g;
  if(reed){
    if(texel.a<.004)discard;
    vec3 plume=vec3(.93,1.1,1.29)*(.52+.62*smoothstep(.06,.4,.49-coord.y));
    vec3 tint=mix(plume,vec3(1.),smoothstep(.36,.49,coord.y));
    vec3 color=texel.rgb/texel.a*lum*gain*tint;
    result=vec4(shade(color,world)*texel.a,texel.a);
    return;
  }
  float cutoff=layer<6.?.29:.17;
  if(layer>=6.)
    texel.a*=smoothstep(0.,.24,min(coord.x,1.-coord.x));
  if(texel.a<cutoff)discard;
  vec3 color=texel.rgb*lum*gain;
  if(layer<6.)color*=.78+.37*(1.-coord.y);
  result=vec4(shade(color,world),smoothstep(cutoff,.62,texel.a));
}`

// Nine curved ribbons per tuft, anchored to a fixed world-space root.
export const bladeVertex=atmosphere+`
layout(location=0) in vec4 root;
layout(location=1) in vec4 seed;
uniform mat4 matrix;
out vec3 tint;
void main(){
  int index=gl_VertexID%9;
  float t=index==8?1.:(index>=4||index==2?.51:0.);
  float wing=index==0||index==2||index==4||index==6?-1.:1.;
  // Each blade is two base triangles and one tapered tip.
  float i=float(gl_VertexID/9);
  vec3 k=fract(seed.xyz+vec3(.618,.327,.79)*i);
  vec2 dir=vec2(cos(k.x*6.283),sin(k.x*6.283));
  float wind=sin(dot(root.xy,vec2(.67,.32))+time*1.8);
  float h=root.w*(.65+.48*k.y);
  vec2 bend=dir*(.08*k.z+h*t*(.11+.33*k.y)*t)+vec2(.12*wind,.04)*h*t*t;
  vec2 width=vec2(-dir.y,dir.x)*wing*(1.-t)*((.006+.007*k.z)*smoothstep(0.,.19,h)+.003);
  vec3 pos=root.xyz+vec3(bend+width,t*h);
  vec3 leaf=mix(vec3(.19,.285,.052),vec3(.37,.395,.113),seed.w);
  leaf*=.41+.68*k.z;
  tint=shade(mix(vec3(.035,.053,.015),leaf,t*t),pos);
  gl_Position=matrix*vec4(pos,1.);
}`
export const bladeFragment=`
in vec3 tint;
out vec4 result;
void main(){result=vec4(tint,1.);}`
