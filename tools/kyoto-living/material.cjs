// Retain the N shading model for fabric, projected eyelids, cornea, mouth,
// roof occlusion and daylight. Instance inputs are flat, including in mirrors.
module.exports=light=>{
 const replace=(a,b)=>{if(light.split(a).length!==2)throw Error(a);light=light.replace(a,()=>b)}
 replace('uniform vec2 gaze;',`flat in vec4 eyes,paint,lookData;
 flat in vec3 debugColor;
 in vec3 facialZone,templeUV;
 uniform sampler2D atlas,secondAtlas;
 uniform vec4 ember,oilLamp,nightLamp;
 uniform mat4 streetFire,streetFace,walkLight;
 uniform int diagnostic;
 #define gaze eyes.xy
 #define closeup eyes.z
 #define jaw eyes.w
 #define blink lookData.x`)
 replace('uniform float closeup,jaw;','')
 replace('uniform float blink;','')
 const neck=light.slice(light.indexOf('// Continuous neck shading'),light.indexOf('}else if(part==17){'))
 replace(neck,`// Continue the photographed skin under the jaw before fading to cheek grain.
   vec3 border=lookData.w>3.5?texture(secondAtlas,uv).rgb:texture(atlas,uv).rgb;
   vec3 grain=lookData.w>3.5?texture(secondAtlas,facialZone.xy).rgb:texture(atlas,facialZone.xy).rgb;
   c=mix(grain,border,facialZone.z)*pow(max(dyed,vec3(.01)),vec3(.455));
   gloss=.013;
  `)
 replace('c=texture(fabric,uv).rgb;',`c=texture(fabric,uv).rgb;
   float value=dot(c,vec3(.26,.61,.13));
   float indigo=smoothstep(.0,.04,c.b-c.r+.019)*(1.-smoothstep(.38,.62,value));
   vec3 textile=paint.rgb*clamp(value/.244,.14,2.6);
   c=mix(c,textile,.94*indigo);`)
 replace('}else if(part==1){',`}else if(part>=30){
   float grain=sin(41.*uv.x+sin(23.*uv.y))*sin(113.*uv.y);
   c=dyed*(1.+.054*grain);
   gloss=part==34?.28:part==35?.105:part==32?.038:.012;
   if(part==48){
    float r=uv.x*460.+sin(uv.y*7.3)*1.25+sin(uv.y*23.+uv.x*44.)*.39;
    float res=1.-smoothstep(.68,3.2,fwidth(r));
    float ring=.64*sin(r)+.21*sin(r*2.84)+.15*cos(r*5.42);
    c=dyed*(.98+.069*sin(uv.x*114.+.54*sin(uv.y*2.8))+.125*ring*res);
    gloss=.022;
   }
   if(part==39||part==30){
    vec2 loom=abs(fract(uv*vec2(4.,2.)+vec2(.03,.17))-.5)*2.;
    vec3 cloth=texture(fabric,(vec2(1054.,76.)+loom*vec2(157.,143.))/vec2(1536.,1024.)).rgb;
    float yarn=clamp(dot(cloth,vec3(.26,.61,.13))/.22,.53,1.67);
    if(part==39)c=dyed*paint.rgb*vec3(2.39,2.63,2.93)*yarn;
    else c*=mix(1.,yarn,.51);
    if(part==30&&paint.w<-.5)c*=paint.rgb;
   }
   if(part==36){
    float f=uv.x*194.+sin(uv.y*5.+2.*uv.x)*.67;
    float w=1.-smoothstep(.11,.64,fwidth(f));
    float pigment=dot(dyed,vec3(.27,.62,.11));
    float scatter=smoothstep(.35,.67,pigment);
    vec3 base=mix(vec3(.112,.087,.078),dyed*vec3(.74,.82,.86),.5+.5*scatter);
    c=base*(.98+w*(.26*sin(f*6.283)+.18*cos(f*10.73)));
    gloss=.013+.011*w*cos(f*2.11);
    if(facialZone.z>0.&&plane< -400.){
     float angle=facialZone.x*3820.+facialZone.y*420.;
     float resolved=1.-smoothstep(1.5,5.7,fwidth(angle));
     float curl=sin(angle+1.1*sin(angle*.164))+.53*cos(1.52*angle);
     float tips=clamp(facialZone.z+resolved*curl*.19,0.,1.);
     coverage=1.-smoothstep(.11,1.08,tips)*.86;
     c*=1.+.24*tips+resolved*.12*curl;
     if(templeUV.z>0.){
      float roots=smoothstep(.05,.93,tips);
      coverage=mix(coverage,1.-roots*.98,templeUV.z);
      c+=vec3(.16,.095,.072)*templeUV.z*roots;
     }
    }
   }
  }else if(part==1){`)
 replace('c=texture(face,sampleUV).rgb*', 'c=(part==16?(lookData.w>3.5?texture(secondAtlas,uv).rgb:texture(atlas,uv).rgb):texture(face,sampleUV).rgb)*')
 replace('vec2 pixels=vec2(textureSize(face,0));\n    vec2 eyeUV=uv*pixels;','')
 replace('float lip=length((eyeUV-vec2(322.,451.))/vec2(87.,25.));','float lip=length(facialZone.xy);')
 replace('gloss+=.065*moist+.024*skin*(1.-smoothstep(.26,1.,lip));',`gloss+=skin*(.032*(1.-smoothstep(.34,1.,lip))+.015*facialZone.z);`)
 replace('vec4 p=vec4(P+n*.006,1.);',`if(part==16||part==20){
   vec3 sampleCheek=lookData.w>3.5?texture(secondAtlas,templeUV.xy).rgb:texture(atlas,templeUV.xy).rgb;
   float blend=smoothstep(.08,.92,templeUV.z);
   c=mix(c,sampleCheek*pow(max(dyed,vec3(.01)),vec3(.455))*.985,blend);
  }
  if(part==16&&closeup>0.&&plane< -400.){
   float lum=dot(c,vec3(.23,.67,.1));
   float pore=sin(uv.x*2417.+.75*sin(uv.y*1352.))*cos(uv.y*2375.+sin(uv.x*1729.));
   float resolve=1.-smoothstep(.28,.76,length(fwidth(uv))*388.);
   float height=.00039*lum+.000016*pore*resolve;
   vec3 dx=dFdx(P),dy=dFdy(P),a=cross(dy,n),b=cross(n,dx);
   float det=dot(dx,a);
   vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(abs(det),.000000015);
   n=normalize(n-clamp(slope,vec3(-.125),vec3(.125))*skin);
   gloss*=clamp(.58+lum*.75+.13*pore*resolve,.48,1.25);
  }
  vec4 p=vec4(P+n*.006,1.);`)
 replace('vec4 p=vec4(P+n*.006,1.);',`if(part>=10&&part<=13)c=mix(c,vec3(.65,.592,.52)*(.35+1.5*c),lookData.y);
  if(part==16||part==3||part==20)c*=lookData.z;
  if(diagnostic>0){pixel=vec4(diagnostic==1?c:debugColor,1.);return;}
  vec4 p=vec4(P+n*.006,1.);`)
 replace('if(part==17)color+=',`if(oilLamp.w>0.){
   vec3 dir=oilLamp.xyz-P;
   float r=dot(dir,dir);
   color+=c*vec3(1.,.55,.235)*oilLamp.w*(.09+max(0.,dot(n,normalize(dir))))*4.4*(1.-smoothstep(5.,20.,r))/(r+1.12);
  }
  if(nightLamp.w>0.){
   vec3 dir=nightLamp.xyz-P;
   float r=dot(dir,dir);
   color+=c*vec3(1.,.58,.26)*nightLamp.w*(.22+.72*max(0.,dot(n,normalize(dir))))*4.8*(1.-smoothstep(7.5,19.,r))/(r+1.15);
  }
  if(streetFire[0].w>0.){
   for(int j=0;j<4;j++){
    vec4 l=streetFire[j];
    if(l.w<=0.)break;
    vec3 d=l.xyz-P;
    float r=dot(d,d);
    float spill=smoothstep(-2.3,-.35,-dot(streetFace[j].xy,d.xy));
    color+=c*vec3(1.,.48,.18)*l.w*spill*(.152+.71*max(0.,dot(n,normalize(d))))*6.2*(1.-smoothstep(16.,47.,r))/(r+1.55);
   }
  }
  if(part==42||part==43){
   float center=part==43?1.85:1.;
   color+=vec3(1.55,.89,.35)*center*max(.055,1.-weather.x)*(.119+.95*dyed);
  }else if(walkLight[0].w>0.){
   for(int j=0;j<4;j++){
    vec4 l=walkLight[j];
    if(l.w<=0.)break;
    vec3 d=l.xyz-P;
    float r=dot(d,d);
    color+=c*vec3(1.,.5,.175)*l.w*(.12+.88*max(0.,dot(n,normalize(d))))*2.55*(1.-smoothstep(3.,18.,r))/(1.23+r);
   }
  }
  if(ember.w>0.){
   vec3 dir=ember.xyz-P;
   color+=c*vec3(1.,.25,.052)*ember.w*(.16+max(0.,dot(n,normalize(dir))))*5./(dot(dir,dir)+2.);
  }
  if(part==17)color+=`)
 return light
}
