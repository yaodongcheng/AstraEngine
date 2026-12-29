 // Local, orientation-aware ambient shadow at the rear and foot of
 // cabinets. Keep direct sunlight and the existing moving shadows separate.
 if(world.z<2.85 && world.z>.29 && dist<18. && kind!=6 && kind!=2){
   float occl=0.;
   for(int i=0;i<20;i++){
     vec4 place=casePos[i];
     vec3 rel=world-place.xyz;
     if(place.w<=0.||dot(rel.xy,rel.xy)>5.*place.w*place.w)continue;
     rel/=place.w;
     vec4 axis=caseAxis[i];
     float x=dot(rel.xy,axis.xy),y=dot(rel.xy,vec2(-axis.y,axis.x));
     float along=1.-smoothstep(axis.z-.09,axis.z+.17,abs(x));
     float foot=(1.-smoothstep(.18,.55,abs(y)))*(1.-smoothstep(.02,.19,abs(rel.z)));
     float back=(1.-smoothstep(.28,.88,abs(y+.15)))*(1.-smoothstep(axis.w-.06,axis.w+.25,rel.z));
     occl=max(occl,along*max(.55*foot,.43*back));
   }
   indirect*=1.-occl*(1.-smoothstep(11.,18.,dist));
 }
