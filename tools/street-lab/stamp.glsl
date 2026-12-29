// Print timestamps and xy are the actual controller samples. The surface
// moves a few millimetres for rendering only. Never alter root motion.
uniform vec4 prints[16];
uniform float clock13;
float settle(vec2 p,float soft){
 float bite=0.,lip=0.;
 for(int i=0;i<16;i++){
   vec4 f=prints[i];
   vec2 d=p-f.xy;
   if(f.w<=0.||dot(d,d)>.041)continue;
   float age=clock13+1.-f.w;
   vec2 dir=vec2(cos(f.z),sin(f.z));
   vec2 q=vec2(dot(dir,d),dot(vec2(-dir.y,dir.x),d));
   float dist=length(q/vec2(.138,.059));
   float pressure=smoothstep(.0,.085,age)*(1.-smoothstep(5.,25.,age));
   bite=max(bite,(1.-smoothstep(.46,1.22,dist))*pressure);
   lip=max(lip,(1.-smoothstep(.035,.44,abs(dist-1.32)))*pressure);
 }
 return (.0039*lip-.0095*bite)*soft;
}
