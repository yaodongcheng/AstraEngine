   // Fine dark sediment is left behind on the outside of a drying puddle.
   float bankWet=trackPair.b*(1.-streamSide);
   float gritFine=(microRock.b-.5)*.52+(silicate.a-.6)*.17+grainRoad*.65;
   float capillary=smoothstep(.08,.68,.43*wet+.36*poolWet+.62*rut+.18*bankWet+.51*blend+gritFine);
   float roadClose=max(traffic,bankWet)*(1.-smoothstep(6.,13.,radius));
   float rimWet=roadClose*capillary*(1.-puddle);
   float siltLine=roadClose*(1.-smoothstep(.022,.15,abs(puddle-.26+.15*gritFine)));
   vec4 gravel=textureGrad(strata,vec3(coarseUV*2.36,2.),turn*dx*4.08,turn*dy*4.08);
   float gritBed=roadClose*smoothstep(.18,.6,.39*bankWet+.21*thrown+.42*blend+.23*mottle+.34*gravel.a+gritFine-.28*rut);
   col=mix(col,gravel.rgb*vec3(.96,.90,.79)*(.63+.47*gravel.a),.44*gritBed);
   col*=vec3(1.)-vec3(.231,.212,.174)*rimWet-.14*siltLine;
   col+=vec3(.077,.052,.023)*thrown*(1.-capillary);
   float gutter=smoothstep(.52,.96,bankWet+.36*grainRoad+.19*blend);
   col=mix(col,col*vec3(.64,.68,.48),gutter*(.54+.46*capillary));
   slopes+=gritBed*vec2(gravel.g-.48,gravel.r-.45)*1.14;
   puddle*=1.-.37*roadClose*smoothstep(.15,.67,.23+.42*grainRoad+.47*(height-.45)+.31*gravel.a);
   saturateSoil=clamp(saturateSoil+.55*rimWet+.35*siltLine,0.,1.);
