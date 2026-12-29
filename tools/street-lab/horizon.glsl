// Four static visibility fields over the street, in addition to the vertical roof map.
uniform sampler2DShadow side0,side1,side2,side3;
uniform mat4 apertureVP[4];
float daylightAt(sampler2DShadow field,mat4 vp,vec3 pos){
 vec3 q=(vp*vec4(pos,1.)).xyz*.5+.5;
 float edge=smoothstep(.46,.495,max(abs(q.x-.5),abs(q.y-.5)));
 return mix(pcf(field,q-vec3(0.,0.,.00022),.00132),.6,edge);
}
float apertureAt(vec3 pos,vec3 n){
 vec4 weights=max(vec4(n.x,-n.x,n.y,-n.y)*.8+n.z*.6,vec4(0.))+.28;
 vec4 openSide=vec4(daylightAt(side0,apertureVP[0],pos),daylightAt(side1,apertureVP[1],pos),
                    daylightAt(side2,apertureVP[2],pos),daylightAt(side3,apertureVP[3],pos));
 return dot(weights,openSide)/dot(weights,vec4(1.));
}
// Trace the relief in material space with a bounded grazing footprint.
// Explicit gradients keep all samples on the original mip footprint.
vec2 displaced(vec2 st,vec2 ray,float layer,vec2 dx,vec2 dy,float amount,out float height){
 float start=textureGrad(reliefMap,vec3(st,layer),dx,dy).b;
 height=start;
 if(amount<.01)return st;
 vec2 offset=ray*amount;
 vec2 before=st+.40*offset;
 float prior=1.-textureGrad(reliefMap,vec3(before,layer),dx,dy).b;
 for(int i=1;i<=10;i++){
   float t=float(i)*.1;
   vec2 here=st+(.4-t)*offset;
   float delta=1.-t-textureGrad(reliefMap,vec3(here,layer),dx,dy).b;
   if(delta<=0.){
     float f=clamp(prior/max(.00001,prior-delta),0.,1.);
     height=1.-t+.1*(1.-f);
     return mix(before,here,f);
   }
   before=here;prior=delta;
 }
 return st;
}
