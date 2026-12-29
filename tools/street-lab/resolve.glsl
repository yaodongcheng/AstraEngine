// Clamp motion history in the current neighbourhood. Reproject static
// geometry with the actual previous projection, including its sample offset.
 vec3 now=c*(1.-.31*dot(p,p));
 float lum=max(.001,dot(now,vec3(.2126,.7152,.0722)));
 now*=1.+adapt*(1.-smoothstep(.25,.91,lum));
 if(history>0.){
   result=vec4(mix(now,texture(previous,uv).rgb,history),1.);
 }else{
   vec4 proj=prevVP*inverse(currVP)*vec4(uv*2.-1.,texture(depth,uv).x*2.-1.,1.);
   vec2 at=proj.xy/max(.00001,proj.w)*.5+.5;
   float vel=length((at-uv)/stepUV);
   float blend=historyValid*.54*(1.-smoothstep(7.,36.,vel));
   if(proj.w<.01||z>92.||any(greaterThan(abs(at-.5),vec2(.496))))blend=0.;
   vec3 old=texture(previous,clamp(at,.001,.999)).rgb;
   vec3 lower=min(now,mn-.012),upper=max(now,mx+.012);
   float change=length(old-now);
   blend*=1.-smoothstep(.14,.40,change);
   result=vec4(mix(now,clamp(old,lower,upper),blend),1.);
 }
