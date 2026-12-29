// Printed cotton and glazed storage vessels. All marks are analytic.
float dyeLine(float d,float width,float px){
 return 1.-smoothstep(max(0.,width-px),width+px,abs(d));
}
vec3 dye(int id){
 int v=id%6;
 return v==0?vec3(.65,.46,.25):v==1?vec3(.105,.24,.32):v==2?vec3(.57,.215,.14):
        v==3?vec3(.77,.70,.54):v==4?vec3(.24,.30,.23):vec3(.34,.20,.245);
}
float rippleDye(vec2 st){
 vec2 a=fract(st)-vec2(.5,0.);
 vec2 b=fract(st+vec2(.5,.5))-vec2(.5,0.);
 float radius=b.y<.5&&length(b)<.5?length(b):length(a);
 float px=length(fwidth(st));
 float ring=dyeLine(abs(fract(radius*7.)-.5),.118,px*3.);
 return mix(ring,.22,smoothstep(.04,.22,px));
}
vec3 wares(int m,int id,vec2 st,inout vec3 N,out float rough){
 vec3 ink=vec3(.925,.825,.605);
 vec3 fiber=texture(craft,vec3(st*2.49,1.)).rgb;
 float l=fiber.r-.5;
 vec3 c=dye(id);
 rough=.81;
 if(m==30){
   float v=float(id)/31.;
   c=v<.25?vec3(.37,.235,.155):v<.60?vec3(.165,.285,.25):v<.8?vec3(.22,.144,.094):vec3(.72,.68,.54);
   c*=.91+.15*sin(st.x*6.283*3.)+.26*l;
   float slip=.055+.022*fiber.g+.017*sin(st.x*25.133);
   c=mix(vec3(.46,.292,.207),c,smoothstep(slip,slip+.006,st.y));
   rough=mix(.71,.245+.1*fiber.r,smoothstep(slip,slip+.008,st.y));
 }else if(m==31){
   vec2 p=(st-vec2(.5,.405))*vec2(2.,3.16);
   float r=length(p),px=max(.002,length(fwidth(p)));
   float mark=dyeLine(r-.655,.038,px)+dyeLine(r-.736,.012,px);
   if(id==1){
     // A spindle wrapped with two crossing threads.
     vec2 q=abs(mat2(.707,.707,-.707,.707)*p);
     mark+=dyeLine(q.x-.145,.039,px)*(1.-smoothstep(.409,.413,q.y));
     mark+=dyeLine(q.y-.406,.062,px)*(1.-smoothstep(.266,.273,q.x));
     mark+=dyeLine(q.y,.177,px)*(1.-smoothstep(.203,.22,q.x));
   }else{
     mark+=dyeLine(p.y+.176,.038,px)*(1.-smoothstep(.438,.45,abs(p.x)));
     mark+=dyeLine(p.y-.298,.041,px)*(1.-smoothstep(.176,.183,abs(p.x)));
     mark+=1.-smoothstep(.267,.267+px,length(vec2(p.x*.65,p.y+.061)));
   }
   float edge=min(st.x,1.-st.x);
   float hem=max(dyeLine(edge-.046,.007,px*.5),dyeLine(abs(st.y-.892)-.024,.006,px*.31));
   float band=smoothstep(.72,.735,st.y)*(1.-smoothstep(.844,.862,st.y));
   if(id>2){
     mark=id==3?rippleDye(st*vec2(5.,10.)):blossom((fract(st*vec2(3.,6.))-.5)*2.);
     mark*=.57;
   }
   float res=max(hem,max(mark,band*rippleDye(st*vec2(6.,10.))));
   c=mix(c,ink,clamp(res*(.85+.29*l),0.,1.));
   c*=1.-.20*smoothstep(.83,1.,st.y);
 }else if(m==28){
   float f=rippleDye(st*vec2(6.,4.));
   c=mix(c,ink,f*.38);
   c=mix(c,vec3(.62,.49,.30),dyeLine(abs(st.y-.5)-.279,.018,.007));
 }else{
   float t=length(st-.5);
   c=mix(c,ink,.18+.24*(1.-smoothstep(.015,.087,fwidth(t)))*(.5+.5*cos(t*119.)));
 }
 N=mapped(N,vec3(fiber.gb-.5,1.),m==30?.058:.14);
 return pow(max(c*(1.+.38*l),vec3(.018)),vec3(2.18));
}
