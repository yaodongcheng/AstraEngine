 vec3 transmitted=vec3(0.);
 if(kind==7 && (slot/32==15 || slot/32==14)){
   float thin=abs(dot(geo,sun))*(.36+.64*shadow);
   transmitted=albedo*climate.x*(vec3(.063,.084,.061)+vec3(.46,.39,.22)*thin);
 }
 if(kind==7 && slot/32==31 && slot%32>=28){
   // Washi transmits diffuse sky light and a warmer direct component.
   float lamp=slot%32==29?paper.a:.095*climate.x;
   float fibre=.72+.28*texture(craft,vec3(tex*vec2(5.,1.),1.)).r;
   float edge=min(min(tex.x,2.30-tex.x),min(tex.y,1.78-tex.y));
   float frame=.69+.31*smoothstep(.0,.19,edge);
   float low=mix(.63,1.,smoothstep(.74,2.74,world.z));
   transmitted=vec3(.98,.81,.58)*albedo*lamp*fibre*frame*low;
 }
 if(kind==7 && slot/32<=2 && world.z<2.85){
   float grain=texture(noiseMap,world.xy*vec2(.51,2.08)+world.z).r;
   float scrub=bay.y*smoothstep(.14,.69,grain)*smoothstep(.53,.95,N.z);
   albedo*=1.+.29*scrub;
   rough=max(.22,rough-.19*scrub);
   // Rough floorboards carry a broad reflection towards the opening.
   vec3 ray=reflect(-V,N);
   float facingDoor=opening(world+ray*1.43,ray).x;
   transmitted+=vec3(.146,.107,.062)*facingDoor*climate.x*bay.y*
         (.21+.79*max(.0,N.z))*(.44+.56*fr);
 }
