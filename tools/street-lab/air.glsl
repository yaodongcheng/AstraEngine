 // Integrate lit and shaded air separately. Keep the near field clear.
 float span=min(64.,dist);
 float lightPath=0.;
 if(dist>1.){
  int steps=mirror?5:14;
  for(int j=0;j<14;j++){
   if(j>=steps)break;
   float t=(float(j)+.5)/float(steps);
   vec3 p=eye-V*(span*t);
   vec3 q=(light*vec4(p,1.)).xyz*.5+.5;
   float vis=texture(lightTex,q);
   lightPath+=vis*exp(-.055*max(0.,p.z-2.))/float(steps);
  }
 }
 float extinction=1.-exp(-haze*dist*(.12+.82*smoothstep(4.,54.,dist)));
 vec3 atmosphere=mix(skyTint,vec3(.43,.59,.82),.82*climate.x);
 float scatter=(1.-exp(-span*haze))*lightPath*climate.y*climate.x;
 color=mix(color*mix(.63,1.,climate.x),atmosphere,extinction*.41);
 color+=scatter*vec3(1.,.85,.66)*(.068+.56*pow(mu,9.));
