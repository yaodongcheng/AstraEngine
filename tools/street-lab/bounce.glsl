// Directional irradiance gathered from the six room patches.
// The same uniform block is used by the actor and both street passes.
uniform vec3 radiance[66];
vec3 diffuseRoom(int i,vec3 normal,vec2 right,vec2 axis,float x,float depth,float z){
 int b=6*i;
 vec3 local=vec3(dot(normal.xy,right),-dot(normal.xy,axis),normal.z);
 vec3 weights=.17+.73*abs(local);
 float s=dot(weights,vec3(1.));
 float front=1.-smoothstep(.45,5.52,depth);
 vec3 floorLight=mix(radiance[b+1],radiance[b],front);
 vec3 below=mix(floorLight,radiance[b+5],.5+.5*local.z);
 vec3 sideLight=mix(radiance[b+2]*(1.-.064*x),radiance[b+3]*(1.+.064*x),.5+.5*local.x);
 vec3 rear=mix(floorLight*.61,radiance[b+4],.5+.5*local.y);
 return (weights.z*below+weights.x*sideLight+weights.y*rear)/s;
}
