// Finite paper sources over the two panels modelled in bays.js.
// Room coordinates are relative to the opening. The exterior sky probe
// is beyond the side wall. No GI history or camera-dependent light.
vec4 paperFlux(vec3 p,vec3 n){
 vec4 result=vec4(0.);
 if(p.z>4.2)return result;
 for(int i=0;i<11;i++){
   vec2 axis=doors[i].zw,right=vec2(axis.y,-axis.x);
   vec2 q=(p.xy-doors[i].xy)/sizes[i];
   if(dot(q,q)>120.||i==5)continue;
   float x=dot(q,right),d=-dot(q,axis);
   if(abs(x)>5.5||d>9.1||d< -3.2)continue;
   float side=i==2||i==7||i==9?-1.:1.;
   float area=(1.-smoothstep(4.79,5.36,abs(x)))*(1.-smoothstep(8.03,8.85,d))*
              (1.-smoothstep(3.27,4.11,p.z))*smoothstep(-2.74,-.1,d);
   if(area<=0.)continue;
   vec3 ray=vec3(axis*d+right*(-3.78*side-x),2.37-p.z);
   float beam=max(.0,dot(n,normalize(ray+vec3(.001))));
   float front=(.41+.59*beam)*(.58+.42*max(.0,dot(axis,sun.xy)))/(1.+.175*dot(ray,ray));
   float glow=0.,power=0.;
   if(i==1||i==2||i==3||i==6||i==7||i==9){
     vec3 across=vec3(-side*right,0.);
     vec3 target=vec3(doors[i].xy+(-2.81*axis-4.94*side*right)*sizes[i],2.01);
     vec3 path=target-p;
     float fall=1./(1.+.32*dot(path,path));
     vec3 outside=target+across*.67;
     float direct=visible(outside,.6)*max(0.,dot(across,sun));
     power=(.43+direct*.89*climate.y)*climate.x;
     glow=power*fall*(.26+.74*max(0.,dot(n,path)*inversesqrt(.08+dot(path,path))));
   }
   // Low warm bounce constrained to the deck and the recessed entrance.
   float wood=(.32+.68*max(.0,-n.z))/(1.+.28*max(p.z-.44,.0));
   float gate=1./(1.+.11*d*d+.073*x*x);
   vec3 spill=vec3(.57,.416,.24)*(glow+.49*front*climate.x);
   spill+=vec3(.24,.152,.083)*wood*(gate+.3*glow)*climate.x;
   result=max(result,area*vec4(spill,power));
 }
 return result;
}
