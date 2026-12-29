 // Two crossing cartways. Use the same travelled centre as streetBed.
 float axis=-.22+.39*sin(1.2+p.y*.164)+.24*sin(p.y*.308)+.065*sin(p.y*.83);
 vec2 laneXY=vec2(p.x-axis,p.y);
 vec2 crossXY=vec2(p.y+21.24-.43*sin(.46*p.x),-p.x);
 bool along=abs(laneXY.x)<abs(crossXY.x);
 vec2 way=along?laneXY:crossXY;
 float verge=abs(way.x);
 float distWheel=abs(verge-.705-.022*sin(way.y*1.9)+.059*ridge+.064*(lumps.r-.5));
 float width=.094+.071*(small.g-.5)+.043*ridge;
 float path=(1.-smoothstep(width*.27,width*1.48,distWheel))*(.3+.7*smoothstep(.06,.59,wear));
 float lip=1.-smoothstep(.021,.125,abs(distWheel-width*1.57));
 float broad=texture(noiseMap,p*vec2(.057,.094)).g-.5;
 float swell=.58*blend+.68*ridge+.57*broad+.45*mottle;
 float wash=smoothstep(.017,.48,swell+.15*coarse+.065*bank);
 float gravelBand=smoothstep(1.21,2.84,verge+swell*1.48);
 float scour=clamp(.09+.76*gravelBand+.65*wash+.36*ditch+.26*lip-.47*path,0.,1.);
 float pxSize=max(length(dFdx(p)),length(dFdy(p)));
 // Secondary material shares the perspective correction with the soil.
 mat2 aggregateUV=mat2(.36,.23,-.23,.36);
 vec2 deposit=aggregateUV*inverse(mudUV)*dirtUV;
 vec2 gx=aggregateUV*dFdx(p),gy=aggregateUV*dFdy(p);
 vec4 sediment=textureGrad(reliefMap,vec3(deposit,4),gx,gy);
 vec4 stoneMap=textureGrad(reliefMap,vec3(deposit,5),gx,gy);
 float clast=stoneMap.b;
 float crushed=smoothstep(.36,.72,scour+.76*(clast-.51)-.47*(microHeight-.49)
       +.14*(sediment.r-.41)+.10*(grit.g-.5));
 float traffic=1.-smoothstep(.12,.78,abs(way.x-.08)+swell*.53);
 float compaction=clamp((.61*path+.32*wear)*(.88-.77*swell)+.17*film+.36*traffic,0.,1.);
 float saturation=clamp(.25*wet+.37*film+.29*compaction+.55*edge+.27*ditch
     +.65*(.45-microHeight)+.29*ridge-.14*crushed,0.,1.);
 float liquid=smoothstep(.012,.245,tex.x+.24*(.47-microHeight)+.17*(.48-clast)*crushed+
     .12*ridge-.094*relief)*smoothstep(0.,.069,tex.x);
 puddle=mix(liquid,1.,smoothstep(.22,.8,tex.x));
 float margin=(1.-puddle)*smoothstep(.59,.99,saturation+.24*wet);
 // Dry sediment is pale and dusty. Smooth clay darkens first in pockets,
 // with a narrower reflective water film at the receding edge.
 vec3 clay=earthColor*vec3(1.03,1.,1.04)*(.81+.21*earthARM.r);
 vec3 gritColor=sediment.rgb*vec3(.81,.84,.92)*(.50+.54*sediment.a);
 vec3 road=mix(clay,gritColor,crushed);
 road*=clamp(1.+.22*swell+.19*relief+.15*(microHeight-.49),.73,1.21);
 vec3 falloff=mix(vec3(1.02,1.,.995),vec3(.64,.671,.724),saturation);
 road=mix(road,vec3(.299,.232,.187)*(1.+.39*mottle+.64*(earthColor.g-.27)),compaction*.68);
 road*=falloff*(1.-.15*margin);
 float mossBank=clamp(.41*growth+gravelBand*(.12+.43*ridge+.67*broad)+roots*.32,0.,.76);
 road=mix(road,road*vec3(.67,.816,.43),mossBank);
 col=mix(col,road,.92-.41*smoothstep(12.,34.,distance(world,eye)));
 vec2 old=oldPrint(laneXY-vec2(.14+.17*sin(.73*p.y),0.),13.,relief,pxSize)
     +oldPrint(crossXY-vec2(.19+.28*sin(.34*p.x),0.),42.,relief,pxSize)
     +oldPrint(vec2(-laneXY.x-1.38-.22*sin(.44*p.y),-laneXY.y),8.,relief,pxSize);
 old*=clamp(.92-.65*crushed+.62*ridge+.21*swell,0.,1.)*(1.-puddle)*(1.-smoothstep(.012,.044,pxSize));
 col*=1.-.44*old.x+.22*old.y;
 float cut=.009*old.x-.004*old.y;
 vec2 ex=dFdx(p),ey=dFdy(p);
 float area=ex.x*ey.y-ex.y*ey.x;
 vec2 grad=(dFdx(cut)*vec2(ey.y,-ey.x)+dFdy(cut)*vec2(-ex.y,ex.x))*sign(area)/max(abs(area),1.e-8);
 vec2 pebbles=mat2(.842,-.539,.539,.842)*(2.*stoneMap.rg-1.);
 vec2 loam=mat2(.97,.25,-.25,.97)*earthNormal;
 vec2 grain=mix(loam,pebbles,crushed);
 vec2 groove=along?vec2(1,0):vec2(0,1);
 vec2 dragLines=texture(craft,vec3(way*vec2(1.37,.117),7.)).ba-.5;
 vec2 tilt=grain*(.69+.26*lip-.49*compaction)+.119*slope+clamp(grad,vec2(-.57),vec2(.57));
 tilt+=compaction*.52*groove*dragLines.x;
 N=normalize(N+vec3(tilt*(1.-.4*film)*(1.-.64*old.x),0.));
 N=normalize(mix(N,vec3(0,0,1),puddle));
 float dry=.68+.26*mix(earthARM.g,stoneMap.a,crushed);
 rough=mix(clamp(dry-.36*saturation-.16*margin-.17*compaction-.19*old.x+.07*relief,.26,.97),.155,puddle);
 materialLight=mix(materialLight,1.,max(puddle,.38+.54*crushed));
 return pow(max(col,vec3(.02)),vec3(2.16))*(1.-.14*ditch)*(1.-.87*contact);
