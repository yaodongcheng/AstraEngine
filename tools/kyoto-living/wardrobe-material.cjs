// Layer over the existing living-scene fragment material. The zero setting
// leaves the caller's source byte-identical. No samplers, uniforms or varyings
// are added. Thread density is in source pixels or in the panel's own UVs.
module.exports=function textile(light,quality=2){
 if(![0,1,2].includes(quality))throw Error('Cloth quality must be 0, 1 or 2')
 if(!quality)return light
 const replace=(from,to)=>{
  if(light.split(from).length!==2)throw Error('Living cloth hook changed: '+from)
  light=light.replace(from,()=>to)
 }
 // Elliptic stitch spacing follows the cut. Both the lapel and its inner
 // line are locked to workwear.png. The second lapel ends at the crossing.
 replace('vec2 threads=uv*vec2(1536.,1024.)*5.2;',`
   vec2 printAt=uv*vec2(1536.,1024.);
   vec2 threads=printAt*vec2(1.36,1.75);
   float upper=1.-smoothstep(234.,258.,printAt.y);
   float welt=printAt.x+.503*printAt.y-444.;
   float depth0=abs(welt-18.);
   float shadowEdge=(1.-smoothstep(0.,5.,depth0))*upper;
   float rollEdge=(1.-smoothstep(0.,6.,abs(welt-12.)))*upper;
   c*=1.-.23*shadowEdge+.116*rollEdge;
   gloss=.006+.007*indigo;`)
 replace('c*=1.04+.083*dot(fade,sin(threads*6.283));',`
   c*=1.034+.049*dot(fade,sin(threads*6.283));`+(quality===2?`
   vec2 seam=vec2(welt-9.,printAt.y*.172+printAt.x*.043);
   float stitchFade=1.-smoothstep(.25,.84,fwidth(seam.y));
   float dash=1.-smoothstep(.16,.37,abs(fract(seam.y)-.5));
   float stitch=upper*dash*(1.-smoothstep(.28,1.06,abs(seam.x)));
   c=mix(c,vec3(.74,.65,.50),.54*stitchFade*stitch);
   if(dyed.z>.5&&plane< -400.){
    vec2 binder=dyed.xy*vec2(4.71,4.1);
    vec2 threadAt=abs(fract(binder)-.5)*2.;
    vec2 repeatSize=vec2(96.,91.)/vec2(1536.,1024.);
    vec3 fibre=textureGrad(fabric,vec2(1070.,76.)/vec2(1536.,1024.)+threadAt*repeatSize,
      dFdx(binder)*repeatSize*2.,dFdy(binder)*repeatSize*2.).rgb;
    float grade=clamp(dot(fibre,vec3(.26,.61,.13))/.225,.57,1.53);
    float closeWeave=1.-smoothstep(3.4,6.,distance(P,eye));
    float shoulder=.22+.29*smoothstep(1.16,1.36,dyed.z);
    c*=1.+(grade-1.)*shoulder*closeWeave;
    float facing=abs(dot(n,v));
    c+=paint.rgb*(.057+.049*(1.-facing))*closeWeave*(1.-smoothstep(.98,1.045,dyed.z));
   }`:''))
 // Stable gradients avoid a misleading low mip at the mirrored weave seams.
 replace('vec2 loom=abs(fract(uv*vec2(4.,2.)+vec2(.03,.17))-.5)*2.;',`
    vec2 loomAt=uv*(part==39?vec2(3.,2.):vec2(1.7,1.1))+vec2(.16,.37);
    vec2 loom=abs(fract(loomAt)-.5)*2.;
    vec2 tile=vec2(118.,119.)/vec2(1536.,1024.);`)
 replace('texture(fabric,(vec2(1054.,76.)+loom*vec2(157.,143.))/vec2(1536.,1024.))',
  'textureGrad(fabric,vec2(1071.,82.)/vec2(1536.,1024.)+loom*tile,dFdx(loomAt)*tile*2.,dFdy(loomAt)*tile*2.)')
 replace('if(part==39)c=dyed*paint.rgb*vec3(2.39,2.63,2.93)*yarn;',`
    if(part==39){
     c=dyed*paint.rgb*vec3(2.34,2.52,2.81)*mix(.96,yarn,.65);
     gloss=.013;
    }`)
 // Alternating rows of paired seigaiha curves. Filtering in print space
 // keeps the tiny lines from turning to noise when a hem recedes on screen.
 if(quality===2)replace('else c*=mix(1.,yarn,.51);',`
    else c*=mix(1.,yarn,.51);
    if(part==39){
     vec2 field=uv*vec2(16.,10.);
     float aa=max(.015,length(fwidth(field))*.46);
     float band=smoothstep(.049,.109,uv.y)*(1.-smoothstep(.28,.347,uv.y));
     if(aa<.31&&band>0.){
      float row=floor(field.y);
      vec2 repeatAt=vec2(fract(field.x+.5*mod(row,2.))-.5,fract(field.y)*.55);
      float radius=length(repeatAt);
      float d=min(abs(radius-.31),abs(radius-.421));
      float arcs=1.-smoothstep(.007,.022+aa,d);
      float opacity=.26*band*(1.-smoothstep(.031,.31,aa))*.032/(.032+aa);
      c=mix(c,vec3(.86,.69,.42),opacity*arcs);
     }
    }`)
 if(quality===2)replace('if(part==36){',`
   if(part==31){
    vec2 straw=uv*vec2(62.,34.);
    vec2 fadeStraw=1.-smoothstep(vec2(.2),vec2(.88),fwidth(straw));
    float laid=cos(6.283*straw.y+.32*sin(6.283*straw.x));
    float crossing=sin(3.142*straw.x)*sin(3.142*straw.y);
    float amount=1.-smoothstep(3.,6.,distance(P,eye));
    c*=1.+amount*(.102*fadeStraw.y*laid+.16*fadeStraw.x*fadeStraw.y*crossing);
   }
   if(part==36){`)
 // Use the deformed surface metric to convert a submillimetre relief into
 // a perturbation of the lighting normal. The reflected pass stays cheap.
 if(quality===2)replace('if(diagnostic>0){',`
  if((part==0||part==39||part==30)&&plane< -400.){
   vec3 dpdx=dFdx(P),dpdy=dFdy(P);
   float height=.00042*dot(c,vec3(.24,.62,.14));
   vec2 dh=vec2(dFdx(height),dFdy(height));
   vec3 xaxis=cross(dpdy,n),yaxis=cross(n,dpdx);
   float det=dot(xaxis,dpdx);
   vec3 slope=(dh.x*xaxis+dh.y*yaxis)*sign(det)/max(abs(det),.00000002);
   float closeView=1.-smoothstep(3.3,6.7,distance(eye,P));
   n=normalize(n-closeView*clamp(slope,vec3(-.13),vec3(.13)));
   float fuzz=1.-clamp(dot(n,v),0.,1.);
   c+=vec3(.034,.029,.024)*fuzz*fuzz*closeView;
  }
  if(diagnostic>0){`)
 return light
}
