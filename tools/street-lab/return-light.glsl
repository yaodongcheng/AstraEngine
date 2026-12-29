 // Diffuse light returned from the street or threshold. Sample a low
 // frequency patch near the stance. A sunlit patch can light a shaded face.
 vec3 base=(soleSamples[1].xyz+soleSamples[4].xyz)*.5;
 vec3 patchPos=vec3(mix(base.xy,P.xy,.44)+geo.xy*.32,base.z+.055);
 float groundSun=0.;
 for(int j=0;j<6;j++){
   float theta=float(j)*2.4;
   vec2 d=vec2(cos(theta),sin(theta))*(.04+.053*float(j));
   groundSun+=visible(patchPos+vec3(d,0.),.72)*max(0.,sun.z)/6.;
 }
 vec2 st=mat2(.43,-.11,.11,.43)*patchPos.xy;
 vec3 soil=textureLod(roadLayer,vec3(st,0.),7.).rgb;
 vec3 block=textureLod(roadLayer,vec3(st,2.),7.).rgb;
 vec3 floorColor=mix(soil,block,deck);
 vec3 returned=clamp(floorColor,vec3(.11),vec3(.61))*vec3(.43,.35,.27);
 float down=.5-.5*geo.z;
 indirect+=returned*(.23+.77*down)*(.81+.19*access)*
    (direct*groundSun*.51+vec3(.43,.51,.68)*dome*climate.x);
 // The visible portion of the sky can reflect in lacquer. No constant rim.
 vec3 reflected=reflect(-V,normalS);
 float lobe=smoothstep(-.08,.68,reflected.z);
 float skyLight=lobe*(.65*openSky+.35*access)*climate.x;
 float occlusion=1.;
 for(int j=0;j<6;j++){
   vec4 foot=soleSamples[j];
   vec3 off=(P-foot.xyz)*vec3(7.,7.,14.);
   occlusion=min(occlusion,1.-.42*foot.w*exp(-dot(off,off)));
 }
 indirect*=occlusion;
 albedo*=.61+.39*occlusion;
 vec3 envSpec=vec3(.40,.55,.73)*skyLight*(.007+.036*plate)*(.28+.72*fr);
 // Broad reflection in rough fabric and dark plates follows incident light.
 envSpec+=indirect*(.009+.022*plate+.004*rain)*(.65+.35*down);
