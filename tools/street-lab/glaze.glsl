 // Approximate the brightest reflected patch as an area source at the
 // real shop opening. The shelf and the counter use the same world-space ray.
 if(kind==7 && slot/32==30){
   vec3 R=reflect(-V,N);
   float glossMask=1.-smoothstep(.29,.71,rough);
   float patchLight=0.;
   for(int i=0;i<11;i++){
     vec2 d=doors[i].xy-world.xy;
     float depth=dot(d,doors[i].zw),den=dot(R.xy,doors[i].zw);
     if(depth<0.||depth>9.||den<.05||dot(d,d)>93.)continue;
     // A reflection right at the sill sees a distant courtyard as well
     // as the jamb. Soften the edges and limit the angular footprint.
     float distanceToBay=(depth+2.3)/den;
     vec2 shift=R.xy*distanceToBay-d;
     float l=dot(shift,vec2(doors[i].w,-doors[i].z));
     float h=world.z+R.z*distanceToBay-2.28;
     float blur=.24+distanceToBay*rough*.24;
     vec2 q=vec2(l,h)/vec2(.60+blur,1.1+blur);
     float hit=exp(-1.84*dot(q,q));
     patchLight=max(patchLight,hit/(1.+.021*distanceToBay*distanceToBay));
   }
   float edgeGlaze=pow(1.-nv,3.);
   color+=vec3(.86,.88,.87)*climate.x*glossMask*
     (patchLight*(.041+.085*edgeGlaze)+(.013+.024*edgeGlaze)*max(0.,R.z+.32));
   color+=albedo*climate.x*(.03+.08*max(N.z,0.));
 }
 if(kind==7 && slot/32>=28 && slot/32!=30){
   color+=albedo*climate.x*(.028+.057*bay.y)*(.74+.26*geo.z);
 }
