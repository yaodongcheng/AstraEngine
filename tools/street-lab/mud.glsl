 const mat2 mudUV=mat2(.43,-.11,.11,.43);
 vec2 dirtUV=mudUV*p;
 vec2 dx=dFdx(dirtUV),dy=dFdy(dirtUV);
 float closeUp=microWeight(),microHeight;
 vec3 toEye=normalize(eye-world);
 float reliefWeight=closeUp*(1.-smoothstep(.0,.14,tex.x))*(1.-smoothstep(.02,.12,climate.z));
 dirtUV=displaced(dirtUV,mudUV*toEye.xy*.042/max(.22,toEye.z),1.,dx,dy,reliefWeight,microHeight);
 vec4 earthC=textureGrad(reliefMap,vec3(dirtUV,0),dx,dy);
 vec4 earthN=textureGrad(reliefMap,vec3(dirtUV,1),dx,dy);
 vec3 earthColor=earthC.rgb;
 vec2 earthNormal=earthN.rg*2.-1.;
 vec2 earthARM=vec2(earthC.a,earthN.a);
 float occluded=0.;
 vec2 lightStep=mudUV*sun.xy*.009;
 for(int i=1;i<=4;i++){
   float q=float(i);
   float sampleH=textureGrad(reliefMap,vec3(dirtUV+lightStep*q,1),dx,dy).b;
   occluded=max(occluded,sampleH-microHeight-.18*q*max(.04,sun.z));
 }
 materialLight=1.-reliefWeight*.72*smoothstep(.015,.18,occluded);
