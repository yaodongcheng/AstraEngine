// Local irradiance diffusion. Keep the specular pass sharp. The sampled
// patch stays inside the head atlas and excludes lips, lashes and brows.
vec3 total=vec3(0.),weight=vec3(0.);
vec3 sumPig=vec3(0.);
vec3 dx=dFdx(P),dy=dFdy(P);
vec3 nx=dFdx(baseN),ny=dFdy(baseN);
vec2 tx=dFdx(uv),ty=dFdy(uv);
float detailZone=(1.-max(lips,lids))*(1.-brow*orbit)*(1.-neck);
for(int j=0;j<9;j++){
 float a=float(j)*2.39996;
 float mm=.65+float(j)*.53;
 vec2 dir=vec2(cos(a),sin(a));
 float gain=mm*.001/max(.00016,length(dx*dir.x+dy*dir.y));
 vec2 stepUV=(tx*dir.x+ty*dir.y)*gain;
 vec3 samplePig=textureLod(albedo,uv+stepUV,1.).rgb;
 vec3 mask=exp(-vec3(.35,.72,1.24)*mm);
 mask*=1.-smoothstep(.075,.24,length(samplePig-tex.rgb));
 vec3 sampleN=normalize(baseN+(nx*dir.x+ny*dir.y)*min(8.,gain));
 vec3 cosL=vec3(dot(sampleN,sun))+vec3(.16,.078,.045);
 vec3 sampleLight=max(vec3(0.),cosL)/vec3(1.16,1.078,1.045);
 total+=mask*sampleLight;
 sumPig+=mask*samplePig;
 weight+=mask;
}
vec3 diffused=(irradiance+total)/(1.+weight);
vec3 diffusionColor=(sumPig+tex.rgb)/(1.+weight);
float diffuseArea=detailZone*(1.-smoothstep(1.35,3.6,distanceM));
irradiance=mix(irradiance,diffused,.58*diffuseArea);
vec3 skinGain=clamp(diffusionColor/max(tex.rgb,vec3(.08)),.88,1.12);
skinTex*=mix(vec3(1.),skinGain,vec3(.64,.39,.21)*diffuseArea);
float temple=smoothstep(.038,.066,zone.x)*frontFace;
float thinZone=clamp(ear+.31*tip+.11*temple+.095*blush,0.,1.);
vec3 scatter=vec3(.92,.23,.094)*thinZone*pow(max(0.,dot(v,-sun)),2.)*
             smoothstep(.04,.94,-NoL);
through+=scatter*.69;
vec3 warmBounce=vec3(.12,.066,.049)*(.24+.76*fillLobe)*occ;
bounce+=warmBounce*(.37+.63*softSky)*day*(.27+.73*openSky);
bounce+=vec3(.072,.066,.075)*(4.*day*(1.-day))*fillLobe*openSky;
skinTex*=mix(vec3(1.),vec3(1.04,.93,.934),blush*.48+.28*tip+.27*ear);
skinTex*=mix(vec3(1.),vec3(1.04,.86,.837),lips);
alpha=clamp(alpha+.035*blush-.039*tip-.048*lips,.26,.69);
