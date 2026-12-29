   // Retain the original colour swatch under resist-printed detail in metres.
   vec2 fabric=vec2(track,world.z);
   float maskNear=1.-smoothstep(.011,.045,length(fwidth(fabric)));
   float age=texture(craft,vec3(fabric*.52,1.)).g;
   if(slot==208||slot==209){
     bool green=slot==209;
     vec3 groundDye=green?vec3(.094,.282,.227):vec3(.42,.21,.13);
     float dyeMask=smoothstep(.22,.74,dot(cloth,vec3(.25,.62,.13)));
     vec2 t=fabric*vec2(4.8,4.6);
     t.x+=.043*sin(t.y*2.);
     vec2 q=fract(t)-.5;
     float stamp=green?rippleDye(t*1.84):blossom(q*2.23);
     float dust=.4+.53*age;
     cloth=mix(cloth,groundDye,.53-.23*dyeMask);
     cloth=mix(cloth,vec3(.902,.776,.54),stamp*dust*(.27+.35*dyeMask)*maskNear);
   }
   if(slot==212){
     vec2 q=vec2(track,world.z)*vec2(7.,9.);
     cloth*=.89+.13*age+.071*rippleDye(q);
   }
   N=mapped(N,vec3(g.ba-.5,1.),.12*maskNear);
   rough=.80+.09*age;
   return pow(max(vec3(.013),cloth*(.98+.38*(g.r-.5)+slub)),vec3(2.18));
