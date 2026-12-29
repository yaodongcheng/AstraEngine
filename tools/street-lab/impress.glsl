// Worn impressions left in soft clay by earlier traffic. World units are metres.
// Older edges erode in the same direction as the fine material. Player traces
// still come from the live 16-sample trail, separately.
float roadHash(float x){return fract(52.982*fract(.06711*x+.471));}
vec2 oldPrint(vec2 q,float salt,float erosion,float pixel){
 float k=floor(q.y/.607);
 float seed=roadHash(k*17.3+salt),side=mod(k,2.)*2.-1.;
 q.y-=(k+.43+.17*seed)*.607;
 q.x-=side*(.082+.074*seed)+.09*(roadHash(k+salt)-.5);
 float angle=(side*.19+.53*(seed-.5));
 vec2 uv=mat2(1.,angle,-angle,1.)*q;
 uv.x+=side*.011*smoothstep(-.08,.06,uv.y);
 vec2 d=vec2(uv.x/(.045+.014*smoothstep(-.04,.08,uv.y)),uv.y/.126);
 float radius=pow(dot(d*d,d*d),.25)+erosion*.33;
 float aa=min(.35,.055+pixel*11.);
 float pad=1.-smoothstep(.74-aa,.98+aa,radius);
 float heel=smoothstep(.005,.037,abs(uv.y+.044));
 float ribs=abs(fract((uv.y+.19*abs(uv.x)) * 47.)-.5);
 float tread=smoothstep(.16,.41,ribs)*(1.-smoothstep(.0025,.013,pixel));
 float intensity=(.45+.55*seed)*smoothstep(.08,.49,roadHash(k*4.1-salt));
 return intensity*vec2(pad*(.59+.41*heel)*(1.-.48*tread),
   1.-smoothstep(.015,.22+aa,abs(radius-1.02)));
}
