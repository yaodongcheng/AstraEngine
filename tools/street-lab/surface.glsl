uniform sampler2DArray reliefMap;
uniform vec4 doors[11]; // opening centre + outward normal
uniform float sizes[11];
uniform float surfaceRange;
float microWeight(){
 return 1.-smoothstep(surfaceRange*.44,surfaceRange,distance(eye,world));
}
// Estimate the solid angle of each open bay, attenuated at the jambs.
// Both door position and outward direction follow the house transform.
vec2 opening(vec3 p, vec3 n){
 vec2 response=vec2(0.);
 for(int i=0;i<11;i++){
   vec2 d=doors[i].xy-p.xy;
   float scale=sizes[i];
   if(dot(d,d)>64.*scale*scale)continue;
   vec2 f=doors[i].zw;
   float deep=dot(d,f)/scale, lateral=abs(dot(d,vec2(f.y,-f.x)))/scale;
   float aperture=(1.-smoothstep(1.25,4.7,lateral))*
      smoothstep(-2.,.1,deep)*(1.-smoothstep(4.,7.7,deep))*(1.-smoothstep(2.8,4.,p.z));
   vec3 ray=vec3(d,1.58-p.z);
   float diffuse=max(0.,dot(n,ray)*inversesqrt(dot(ray,ray)+.15));
   response=max(response,vec2(aperture*(.21+.79*diffuse)/(1.+.16*dot(ray,ray)),aperture));
 }
 return response;
}
