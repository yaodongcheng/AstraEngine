// Art direction for the six fitted looks. These are finish choices, not
// historical fibre identifications. 1 = hemp, 2 = cotton, 3 = silk, 4 = leather.
export function shijoFabric({part,slot,model}){
 if(part===5||part===15)return 4
 if(part===6)return model===5?3:2
 if(part===11||part===13&&slot===2)return 3
 if(part===9||part===10)return 1
 if(part!==13)return 0
 return [2,2,1,1,2,3][model]
}

// Fit only the front of the npc311 cap. Leave its separate hair and the
// rear edge in their original bind position. All passes share this buffer.
export function fitShijoCap(mesh,vertices){
 if(mesh?.donor!=='npc311_00'||mesh.part!==6)return false
 for(let i=0;i<vertices.length;i+=12){
  const t=Math.min(1,Math.max(0,(vertices[i+1]-.015)/.08))
  vertices[i+1]+=.009*t*t*(3-2*t)
  const nx=vertices[i+3],ny=vertices[i+4]/(1+.009*6*t*(1-t)/.08),nz=vertices[i+5]
  const length=Math.hypot(nx,ny,nz)||1
  vertices[i+3]=nx/length;vertices[i+4]=ny/length;vertices[i+5]=nz/length
 }
 return true
}

export function shijoMaterialInputs(){
 return `
 in vec4 restSurface;
 in float accessLight;
 uniform sampler2D detailNormal;
 uniform bool useNormal;
 uniform int fabricType;
 uniform int streetMask;
 uniform float waterDepth;
 // Derive the tangent frame after skinning. Degenerate UVs contribute nothing.
 mat3 surfaceFrame(vec3 normal,vec3 point,vec2 st){
  vec3 a=dFdx(point),b=dFdy(point);
  vec2 u=dFdx(st),v=dFdy(st);
  vec3 p=cross(b,normal),q=cross(normal,a);
  vec3 t=p*u.x+q*v.x,s=p*u.y+q*v.y;
  float gain=inversesqrt(max(1.e-16,max(dot(t,t),dot(s,s))));
  return mat3(t*gain,s*gain,normal);
 }
 float fibreNoise(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
 }
 float yarn(vec2 p){
  vec2 x=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(fibreNoise(x),fibreNoise(x+vec2(1,0)),f.x),
             mix(fibreNoise(x+vec2(0,1)),fibreNoise(x+vec2(1,1)),f.x),f.y)-.5;
 }
 `
}

export function shijoLighting(){
 return `
  vec3 geometric=n;
  vec3 rest=restSurface.xyz;
  float distanceM=length(eye-P);
  bool skinSurface=part==1||part==3||part==14;
  bool hairSurface=part==0;
  bool metal=part==12&&abs(restSurface.w-34.)<.25;
  bool silk=fabricType==3;
  bool cloth=fabricType>=1&&fabricType<=3;
  float ao=clamp(accessLight,0.,1.);
  float lum=dot(c,vec3(.24,.65,.11));
  mat3 frame=surfaceFrame(n,P,uv);
  vec2 st=uv*(cloth?vec2(842.,937.):vec2(377.,427.));
  float footprint=max(length(dFdx(st)),length(dFdy(st)));
  float fine=1.-smoothstep(.3,.85,footprint);
  float medium=1.-smoothstep(1.,4.,footprint);
  vec2 slope=vec2(0.);
  if(useNormal)slope=(texture(detailNormal,uv).rg*2.-1.)*(skinSurface?.62:.84);
  if(cloth){
   // Filter warp and weft independently of the larger, worn patches.
   float hemp=float(fabricType==1);
   float grain=medium*(yarn(st*vec2(.11,.73))+.53*yarn(st*vec2(.87,.13)));
   vec2 strands=sin(st*6.2831853+grain*2.)*fine;
   float fleck=grain*.082+(strands.x+strands.y)*.014;
   float worn=yarn(st*.034)*.052*(1.-smoothstep(6.,18.,footprint));
   float hem=1.-smoothstep(.09,.38,rest.z+.048*yarn(st*.027));
   float wear=mix(.75,1.2,hemp)*(silk?.5:1.);
   c=mix(c,vec3(lum),silk?.10:.19);
   c*=vec3(.954,.948,.932)*(1.+(fleck+worn)*wear);
   c*=1.-.085*smoothstep(.48,.86,lum);
   c=mix(c,vec3(.32,.24,.17),hem*.17*wear);
   // Original robes have no weave map. The fitted outfit already samples one.
   if(part==13||part==6){
    rough=silk?.49:mix(.78,.88,hemp);
    slope+=wear*(strands*.033+grain*vec2(.064,-.038));
   }
   gloss=silk?.037:.013;
   if(streetMask==6){
    // A darker folded binding follows the rising front edge in bind space.
    float edge=1.593-.038*pow(clamp((.07-rest.y)/.17,0.,1.),1.65);
    float band=1.-smoothstep(.006,.009,rest.z-edge);
    c*=1.-.39*band;
    rough=.85;gloss=.004;
   }
  }else if(skinSurface){
   // Fine skin detail stays in texture space while the lips and lids move.
   float pore=fine*yarn(st*1.61);
   slope+=vec2(pore,yarn(st*1.54+19.)*fine)*.054;
   c=mix(c,vec3(lum),.09)*vec3(.988,.982,.975);
   rough=clamp(.66-.105*lum+.09*pore,.48,.73);
   gloss=part==1?.024:.014;
  }else if(hairSurface){
   rough=.56;
   c*=.97+.11*yarn(st*vec2(1.,.04))*medium;
  }else if(fabricType==4){
   rough=.64;gloss=.032;
   c*=.89+.10*yarn(st*.23);
  }else if(part==12){
   rough=metal?.39:.85;
   gloss=metal?.24:.018;
   float grain=yarn(vec2(rest.x+rest.y,rest.z)*vec2(23.,133.));
   c*=.89+grain*.14;
  }
  n=normalize(n+frame*vec3(slope,0.));
  vec4 p=vec4(P+geometric*.006,1.);
  vec3 d=(detail*p).xyz*.5+.5,f=(light*p).xyz*.5+.5,b=(shade*p).xyz*.5+.5;
  float sh=texture(detailTex,d-vec3(0,0,.00017));
  sh=mix(sh,texture(lightTex,f-vec3(0,0,.00009)),smoothstep(.42,.49,max(abs(d.x-.5),abs(d.y-.5))));
  if(max(abs(b.x-.5),abs(b.y-.5))<.49)sh*=texture(body,b-vec3(0,0,.00042));
  // Same roof footprint, sky/ground colours and fog as the r47 street host.
  vec3 skyPos=(roof*vec4(P+vec3(0,0,.20),1.)).xyz*.5+.5;
  float openSky=0.;
  for(int j=0;j<8;j++){
   float a=float(j)*2.4;
   vec2 delta=vec2(cos(a),sin(a))*(.08+.17*float(j))/220.;
   openSky+=texture(roofTex,skyPos+vec3(delta,-.00019*float(j)))*.125;
  }
  vec3 amb=mix(vec3(.204,.161,.113),vec3(.49,.675,.89),.52+.48*n.z);
  amb*=(.81+.19*smoothstep(0.,1.5,P.z))*mix(.235,.84,openSky);
  amb*=mix(vec3(.063,.107,.21),vec3(.84+.16*weather.y),weather.x);
  amb*=mix(skinSurface?.59:.38,1.,ao);
  vec3 direct=mix(vec3(2.51,1.12,.49),vec3(3.24,2.62,1.86),smoothstep(.22,.56,sun.z))*sh*mix(.02,weather.y,weather.x);
  float wet=clamp(weather.w*.88*openSky+min(1.,waterDepth*.16)*(1.-smoothstep(.04,.25,rest.z))*.51,0.,1.);
  rough=mix(rough,.26,wet*.57);
  vec3 albedo=pow(max(c,vec3(.008)),vec3(2.18))*(1.-wet*(cloth?.27:.12));
  float facing=dot(n,sun),lit=max(facing,0.),rim=1.-clamp(dot(n,v),0.,1.);
  vec3 H=normalize(v+sun);
  vec3 diffuse=vec3(lit);
  if(skinSurface){
   // A warm, broad terminator rather than a uniform fill on shaded faces.
   vec3 wrap=vec3(.205,.163,.141);
   diffuse=max(vec3(0.),(facing+wrap)/(1.+wrap))*.68;
   diffuse+=vec3(.038,.021,.012)*pow(rim,3.)*max(0.,-facing);
   // Blurred skylight and reflected soil light on the side away from the sun.
   float fill=(1.-lit*sh)*mix(.53,1.,ao);
   amb+=vec3(.105,.093,.078)*fill*(.52+.48*openSky)*weather.x;
   amb+=amb*vec3(.16,.115,.085)*fill;
  }
  vec3 color=albedo*(amb+direct*diffuse*mix(.7,1.,ao));
  float lobe=pow(max(dot(n,H),0.),min(250.,2./pow(rough,4.)));
  float fresnel=pow(rim,5.);
  vec3 specular=vec3(gloss);
  if(metal)specular=mix(specular,albedo,.55);
  if(hairSurface){
   // The hair cards run along V. A shifted strand highlight also works
   // on a rotating head, unlike a fixed painted band across the forehead.
   vec3 strand=normalize(frame[1]+n*.095);
   float h=dot(strand,H);
   lobe=pow(max(0.,1.-h*h),33.);
   specular=vec3(.035,.030,.026)*(.45+.55*ao);
   float band=pow(max(0.,1.-strand.z*strand.z),5.);
   color+=amb*(.023+.019*rim+.038*band)*(.56+.44*ao);
  }
  color+=direct*lit*lobe*specular*ao;
  color+=vec3(.30,.44,.62)*(.025+.36*fresnel)*(.18+.82*openSky)*pow(1.-rough,2.)*(.24+.76*max(0.,n.z))*ao*weather.x;
  if(cloth)color+=amb*(.012+.095*rim*rim)*(silk?.67:1.)*(1.-wet*.56);
  if(part==2)color*=.34+.44*oralLight;
  if(part==7){
   float glint=pow(max(0.,dot(reflect(-v,n),normalize(v+vec3(-.33,.26,.61)))),170.);
   color+=amb*(.038+1.5*glint);
  }
  float mu=max(0.,dot(-v,sun));
  float fog=1.-exp(-distanceM*weather.z*(.65+.5*mu)*(.62+.49*smoothstep(3.,32.,distanceM)));
  vec3 air=vec3(.55,.674,.78)+vec3(.87,.59,.33)*pow(mu,7.);
  float shafts=0.;
  if(mu>.24&&distanceM>1.5){
   for(int j=0;j<6;j++){
    vec3 pos=eye-v*(min(distanceM,45.)*(float(j)+.48)/6.);
    shafts+=texture(lightTex,(light*vec4(pos,1.)).xyz*.5+.5);
   }
  }
  color=mix(color*mix(.63,1.,weather.x),mix(sky,air,weather.y*weather.x),mix(fog*.30,.91,smoothstep(310.,920.,distanceM)))+shafts*vec3(.021,.017,.012)*pow(mu,4.)*(1.-exp(-distanceM*.044))*weather.z/.004;
  color*=vec3(.99,1.013,1.015);
 `
}
