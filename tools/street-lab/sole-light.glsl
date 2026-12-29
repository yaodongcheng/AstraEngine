 // Limit the contact penumbra to surfaces on the same tread.
 if(distance(world.xy,steps.xy)<1.5||distance(world.xy,steps.zw)<1.5){
   float localShade=0.;
   for(int i=0;i<6;i++){
     vec4 s=soleSamples[i];
     vec3 delta=(world-s.xyz)*vec3(11.,11.,24.);
     localShade+=s.w*exp(-dot(delta,delta));
   }
   vec2 ds=vec2(distance(world.xy,steps.xy),distance(world.xy,steps.zw));
   float soft=dot(loadWeight,exp(-24.*ds*ds));
   float across=1.-smoothstep(.025,.19,min(abs(world.z-soleSamples[1].z),abs(world.z-soleSamples[4].z)));
   rgb*=1.-min(.65,.32*localShade+.19*across*soft);
 }
