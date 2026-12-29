 // Two R12 material fields, with the same metre scale for all districts.
 float radius=distance(eye,world);
 float nearSoil=roadOn*(1.-smoothstep(16.,43.,radius))*(1.-smoothstep(.93,1.84,tex.x));
 if(nearSoil>.001){
   mat2 uvMud=mat2(.43,-.11,.11,.43),uvStone=mat2(.36,.23,-.23,.36);
   vec2 q=uvMud*p+.047*(small.xy-.5);
   vec2 dx=uvMud*dFdx(p),dy=uvMud*dFdy(p);
   float scale=1.01+.45*smoothstep(.7,4.4,1024.*max(length(dx),length(dy)));
   dx*=scale;dy*=scale;
   vec3 ray=normalize(eye-world);
   vec2 off=uvMud*ray.xy*(.034/max(.27,ray.z))*(1.-smoothstep(2.,9.,radius))*(1.-puddle);
   vec2 probe=q+off*.42;
   float depth=.94;
   for(int j=0;j<7;j++){
     float h=textureGrad(strata,vec3(probe,1.),dx,dy).b;
     float stepH=clamp(depth-h,0.,.132);
     probe-=off*stepH;depth-=stepH;
   }
   vec4 loam=textureGrad(strata,vec3(probe,0.),dx,dy);
   vec4 micro=textureGrad(strata,vec3(probe,1.),dx,dy);
   vec2 stone=uvStone*p+.044*(drag.xy-.5)+(probe-q);
   vec2 gx=uvStone*dFdx(p)*scale,gy=uvStone*dFdy(p)*scale;
   vec4 soilStone=textureGrad(strata,vec3(stone,2.),gx,gy);
   vec4 microRock=textureGrad(strata,vec3(stone,3.),gx,gy);
   float sediment=smoothstep(.025,.65,.27*side+.39*rim+.42*blend+.28*mottle+.52*grainRoad+.25*(1.-trail)+.48*(microRock.b-micro.b));
   float chipsNear=smoothstep(.17,.75,sediment+.24*(microRock.b-.5)-.19*wear);
   vec2 slopes=mix(mat2(.97,.25,-.25,.97)*(2.*micro.xy-1.),mat2(.842,-.539,.539,.842)*(2.*microRock.xy-1.),chipsNear);
   vec3 earth=mix(loam.rgb,soilStone.rgb*vec3(.94,.91,.85),chipsNear);
   float pores=mix(loam.a,soilStone.a,chipsNear);
   float height=mix(micro.b,microRock.b,chipsNear);
   float saturateSoil=clamp(.68*wet+.26*rain+.55*puddle+.82*(.48-height)+.25*depress,0.,1.);
   float brine=smoothstep(.72,.99,saturateSoil+.26*(.5-height));
   float soilCover=nearSoil*(1.-.81*fieldMask)*(1.-.44*farm_wild)*(1.-.42*growth);
   vec3 mixDirt=earth*vec3(1.03,1.,.94)*(.78+.41*pores)*(.94+.27*blend+.25*mottle+.27*grainRoad);
   mixDirt*=mix(vec3(1.11,1.09,1.05),vec3(.75,.79,.83),saturateSoil);
   mixDirt*=mix(vec3(1.),vec3(.72,.91,.51),.57*growth);
   float furrow=abs(abs(crossRoad+.124*sin(dot(p,vec2(.66,.43)))+.064*blend)-.733);
   float tram=lane*(1.-smoothstep(.055,.174,furrow))*(.48+.46*scuff);
   mixDirt*=1.-.183*tram;
   float sheen=puddle*(.59+.41*smoothstep(.2,.59,puddle))*(1.-smoothstep(.52,.79,height+.12*grainRoad));
   puddle=mix(puddle,sheen,soilCover);
   col=mix(col,mixDirt,.81*soilCover);
   float strength=.77*(1.-.31*brine)*(1.-.41*tram)*(1.-.3*smoothstep(2.,12.,radius));
   vec3 faceSoil=normalize(vec3(normal.xy+.14*slope+strength*slopes,max(.28,normal.z)));
   N=normalize(mix(N,mix(faceSoil,vec3(0.,0.,1.),puddle),soilCover));
   rough=mix(rough,mix(clamp(.68+.24*micro.a-.29*saturateSoil-.19*brine-.11*tram,.245,.97),.155,puddle),soilCover);
   wet=mix(wet,.48*saturateSoil+.21*brine,soilCover);
 }
