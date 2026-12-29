precision highp sampler2DShadow;
uniform sampler2DShadow lightTex,detailTex,roofTex,body;
uniform mat4 light,detail,roof,bodyVP;
uniform vec3 eye,sun,skyTint;
uniform vec4 climate;
uniform float visibility,haze,water;
uniform bool mirror;
uniform int groupID;
uniform vec4 soleSamples[6];
uniform float deck;
uniform highp sampler2DArray roadLayer;
__STREET_LIBRARY__
void main(){
 if(mirror&&P.z<water)discard;
 if(!mirror&&visibility<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=visibility)discard;
 vec4 texel=texture(cloth,uv);
 if((layer==1||layer==2)&&texel.a<.008)discard;
 vec3 world=P,V=eye-P;float dist=length(V);V/=max(dist,.001);
 vec3 geo=normalize(N);if(dot(geo,V)<0.)geo=-geo;
 vec3 normalS=geo;
 vec3 b=(bodyVP*vec4(P+geo*.0015,1.)).xyz*.5+.5;
 float selfLight=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
   selfLight+=texture(body,b+vec3(vec2(i,j)*.00076,-.00016))/9.;
 vec3 albedo=pow(max(texel.rgb,vec3(.001)),vec3(2.18));
 float luma=dot(albedo,vec3(.24,.65,.11));
 float chroma=max(max(texel.r,texel.g),texel.b)-min(min(texel.r,texel.g),texel.b);
 float plate=(groupID==1||groupID==3||groupID==5)?
     (1.-smoothstep(.07,.24,chroma))*(1.-smoothstep(.08,.25,luma)):0.;
 float skin=groupID==7?1.:0.;
 float rough=mix(.84,.49,plate);
 rough=mix(rough,.58,skin);
 if(layer==1||groupID==6)rough=.64;
 if(layer==3)rough=.24;
 // Persistent clothing dampness follows the original controller after entering.
 float rain=climate.w;
 float slope=smoothstep(.18,.96,geo.z);
 vec3 g=local*vec3(179.,194.,223.);
 float grain=.48+.22*sin(g.x+g.y)*sin(g.z-g.y)+.21*sin(g.z*2.76+g.x)*sin(g.y*2.47+g.z);
 float snow=climate.z*slope*smoothstep(.48,1.44,local.y)*(.15+.61*grain)*(1.-skin);
 // The colour-only source contains bright painted highlights. Compress
 // their diffuse reflectance before evaluating the lighting.
 albedo=mix(albedo,vec3(luma),.20-.12*skin);
 albedo*=mix(.90,.68,skin)/(1.+.62*luma);
 vec3 dx=dFdx(P),dy=dFdy(P);
 vec3 tx=cross(dy,geo),ty=cross(geo,dx);
 float det=dot(dx,tx);
 float relief=dot(texel.rgb,vec3(.26,.65,.09));
 vec3 slopeTex=(tx*dFdx(relief)+ty*dFdy(relief))*sign(det)/max(abs(det),1.e-8);
 float bump=mix(.00083,.00022,skin);
 normalS=normalize(geo-clamp(slopeTex*bump,vec3(-.17),vec3(.17)));
 if(layer<2)albedo=mix(albedo,vec3(.84,.89,.96),snow);
 albedo*=1.-rain*(.13+.15*slope);
 rough=mix(rough,.24,.56*rain);
__ILLUMINATION__
