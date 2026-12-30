// Optional branch in the shared light pass. No extra maps or geometry.
// Socket highlights move with the eye surface, independently of the pupil.
// Fade specular detail above the pixel sampling limit.
module.exports=function complexion(light){
 function insert(needle,extra){
  if(light.split(needle).length!==2)throw Error('Portrait shader hook drift: '+needle)
  light=light.replace(needle,()=>needle+'\n#ifdef STREET_PORTRAIT\n'+extra+'\n#endif\n')
 }
 insert('float pupil=1.-smoothstep(.396-aa,.396+aa,r);',`   float aperture=mix(.49,.365,weather.x*(.45+.55*weather.y));
   pupil=1.-smoothstep(aperture-aa,aperture+aa,r);
   white*=vec3(1.08,1.12,1.13)*(1.-.09*smoothstep(5.,12.,abs(coord.x)));
   white+=vec3(.025,.016,.019)*smoothstep(-.4,1.,t);`)
 insert('gloss=.081;',`   if(closeup>0.&&plane< -400.){
    float lift=sin(clamp(t,0.,1.)*3.14159);
    float edge=1.-smoothstep(.07,.26,1.-t);
    float flash=smoothstep(.1,.53,lift)*(1.-corners);
    float wet=flash*(1.-blink)*closeup;
    vec2 line=vec2(coord.x+2.08+gaze.x*.42,coord.y-.83+gaze.y*.45);
    float reflection=exp(-dot(line*vec2(.42,1.44),line*vec2(.42,1.44)));
    cornea=(.83*cornea+.128*reflection*wet)*mix(.15,1.,flash);
    moist*=edge*(1.-.64*corners);
    c+=vec3(.046,.022,.008)*wet*(1.-smoothstep(.64,1.,r))*(1.-pupil);
    gloss=.029+.036*wet;
   }`)
 insert('if(part==16||part==3||part==20)c*=lookData.z;',`  if(part==16||part==3||part==20){
   float tone=smoothstep(.91,1.065,lookData.z);
   float indoors=1.-smoothstep(.5,3.5,length(eye-P));
   c*=mix(vec3(1.014,.985,.956),vec3(1.,1.013,1.031),tone);
   if(part==16){
    float softness=dot(c,vec3(.27,.60,.13));
    float rose=1.-smoothstep(.42,1.03,length(facialZone.xy));
    c+=vec3(.014,-.006,.002)*rose*closeup;
    gloss*=.62+.24*smoothstep(.25,.65,softness);
    c=mix(c,vec3(softness),.035*indoors);
   }
  }
  if(part==36||part==10||part==11||part==12||part==13){
   // Broad reflected sky instead of hard resin-like white bands.
   float fringe=1.-clamp(dot(v,n),0.,1.);
   c+=vec3(.034,.031,.029)*fringe*fringe;
   gloss*=.45+.28*weather.w;
  }`)
 insert('if(part==17)color+=amb*vec3(.96,1.,1.09)*(cornea+moist*.051);',`  if(part==16||part==20||part==3){
   // Warm grazing response at the cheek. Keep the same roof and shadow terms.
   float rim=clamp(1.-dot(n,v),0.,1.);
   float scatter=max(0.,dot(n,sun)*.74+.26)-max(0.,dot(n,sun));
   color+=pow(max(c,vec3(.015)),vec3(2.16))*direct*vec3(.27,.128,.083)*max(0.,scatter);
   color+=amb*vec3(.019,.016,.015)*rim*rim;
  }
  if(part==17&&closeup>0.)color+=moist*amb*vec3(.03,.035,.041)*open;`)
 // Differentiate a strand across the surface in world space. This avoids
 // the ring of specular light that follows each low-tessellation lock.
 const comb=(needle,code)=>{
  if(light.split(needle).length!==2)throw Error('Hair shader hook drift: '+needle)
  light=light.replace(needle,()=>needle+'\n#ifdef COMBED_HAIR\n'+code+'\n#endif\n')
 }
 comb('if(part==16||part==3||part==20)c*=lookData.z;',`
  if(part==36&&plane< -400.){
   float nearHair=1.-smoothstep(1.6,4.4,length(P-eye));
   if(nearHair>0.){
    float row=uv.x*6.283185;
    float root=max(0.,templeUV.y);
    float fringe=max(root,-templeUV.y*.83);
    float edge=smoothstep(.007,.057,templeUV.x)*smoothstep(1.524,1.56,facialZone.y);
    float track=row*116.+1.75*sin(17.*row-uv.y*4.)+uv.y*5.;
    float resolve=1.-smoothstep(.89,4.2,fwidth(track));
    float streak=sin(track)+.7*cos(track*1.39+.55*sin(7.*row));
    float tufts=sin(29.*row+2.2*sin(11.*row))*.55+.45*cos(43.*row);
    float fibers=resolve*streak;
    float tips=clamp(fringe+.13*tufts+.16*fibers,0.,1.);
    float feather=smoothstep(.04,.93,tips);
    float soften=nearHair*edge*smoothstep(.0,.19,fringe);
    coverage=mix(coverage,1.-feather*.987,soften);
    // Apply a warm root transition to the shell and to the roots of the
    // overlaying locks. Keep exposed tips lighter than the opaque cap.
    float scalp=(1.-smoothstep(.0,.126,uv.y))*(1.-smoothstep(1.621,1.646,facialZone.y))*edge;
    c*=1.+nearHair*(.081*tufts+.096*fibers);
    c+=nearHair*vec3(.235,.136,.089)*clamp(.56*scalp+edge*feather*.87,0.,1.);
    gloss=mix(gloss,.0016,nearHair);
   }
  }`)
 comb('if(part==17)color+=amb*vec3(.96,1.,1.09)*(cornea+moist*.051);',`
  if(part==36&&plane< -400.){
   float fade=1.-smoothstep(1.6,4.4,length(P-eye));
   if(fade>0.){
    vec3 t=dFdx(P)*dFdy(uv.x)-dFdy(P)*dFdx(uv.x);
    float length2=dot(t,t);
    t*=inversesqrt(max(1.e-21,length2));
    vec3 halfVec=normalize(sun+v);
    float axis=dot(t,halfVec);
    float front=smoothstep(.0,.42,dot(n,sun));
    float coat=exp2(-16.*axis*axis)*front*step(1.e-20,length2);
    float lobe=coat*fade*(.77+.23*sin(uv.x*238.+3.*uv.y));
    color+=direct*vec3(.016,.015,.014)*lobe*(1.+.72*weather.w);
    color+=amb*vec3(.007,.007,.009)*fade*(.55+.45*n.z);
   }
  }`)
 return light
}
