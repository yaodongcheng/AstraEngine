     if(axis.z<1.20){
       float footfall=length(abs(vec2(x,y))-vec2(.93,.36));
       float tight=.69*exp(-footfall*footfall*72.);
       float soft=.41*(1.-smoothstep(.18,.89,abs(y)))*(1.-smoothstep(.88,1.45,abs(x)));
       occl=max(occl,max(tight,soft)*(1.-smoothstep(.02,.17,abs(rel.z))));
       if(abs(rel.z-.65)<.018 && N.z>.78){
         float a=texture(noiseMap,vec2(x*1.73,y*.89)).r;
         float stain=1.-smoothstep(.0,.042,abs(length(vec2(x+.42,y))-.30));
         float rub=smoothstep(.25,.48,y)*smoothstep(.23,.68,a);
         albedo*=1.-.26*stain-.21*(1.-smoothstep(.17,.44,abs(y)))*a+.34*rub;
       }
       continue;
     }
