   // Travel is defined by the same signed lateral coordinate as the page mesh.
   float run=mix(p.y,p.x,step(street.a,.5));
   float wheel=crossRoad+.21*sin(.44*p.x+.31*p.y)+.119*sin(.79*p.y-.23*p.x)+.04*sin(3.4*p.y-1.7*p.x);
   float gap=abs(abs(wheel)-.733+.085*blend+.045*(height-.5)+.03*grainRoad);
   float traffic=lane*nearSoil*(1.-smoothstep(.83,1.1,abs(tex.y)));
   float clayMix=clamp(.54+.49*blend+.46*mottle+.27*grainRoad+.32*(height-.45),.05,.98);
   float wash=.24*sin(.81*run+1.95*crossRoad)+.13*sin(1.54*run-.81*crossRoad);
   float erosion=smoothstep(.12,.65,clayMix+wash);
   float rutWidth=.095+.028*erosion+.038*mottle;
   float rut=traffic*(1.-smoothstep(.35*rutWidth,1.5*rutWidth,gap))*(.25+.75*erosion);
   float thrown=traffic*(1.-smoothstep(.015,.114,abs(gap-.17)))*erosion;
   float soot=textureLod(strata,vec3(p/16.,4.),0.).r*(1.-smoothstep(3.9,5.9,radius));
   float px=max(length(dFdx(p)),length(dFdy(p)));
   vec2 way=vec2(crossRoad,run);
   vec2 old=oldPrint(way-vec2(.19+.13*sin(.63*run),0),13.,relief,px)
           +oldPrint(vec2(-wheel-1.51-.19*sin(.42*run),-run),8.,relief,px);
   old*=traffic*(1.-smoothstep(.011,.031,px))*(1.-puddle)*(1.15-.36*chipsNear);
   float slice=.011*old.x-.004*old.y+.021*rut-.013*thrown;
   vec2 tx=dFdx(p),ty=dFdy(p);
   float det=tx.x*ty.y-tx.y*ty.x;
   vec2 tilt=(dFdx(slice)*vec2(ty.y,-ty.x)+dFdy(slice)*vec2(-tx.y,tx.x))*sign(det)/max(abs(det),1.e-8);
   float sink=smoothstep(.07,.77,rut+.21*(.47-height)+.09*grainRoad);
   float poolWet=smoothstep(.008,.205,tex.x+.12*(small.y-.45)+.097*grainRoad)
                  *smoothstep(.09,.61,.46+.19*wet+.91*wash+.77*blend-.36*(height-.5));
   puddle=max(puddle*(1.-traffic*.34)*(1.-.81*thrown),sink*poolWet);
   vec3 dryRoad=earth*vec3(1.14,1.099,1.056)*(.61+.54*pores)*(.9+.42*clayMix);
   dryRoad*=mix(vec3(1.09,1.055,1.04),vec3(.67,.7,.74),.45*saturateSoil+.48*brine);
   col=mix(col,dryRoad,traffic*.81);
   col*=max(.26,1.- .394*rut-.48*old.x+.2*old.y+.096*thrown-.72*soot);
   slopes+=clamp(tilt,vec2(-.75),vec2(.75));
   strength*=1.+.13*traffic-.58*rut-.24*old.x;
