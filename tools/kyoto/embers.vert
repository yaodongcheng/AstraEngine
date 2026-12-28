precision highp float;
uniform mat4 M;
uniform vec3 rightAxis,upAxis;
layout(location=0)in vec4 pos;
layout(location=1)in vec4 props;
out vec2 p;
out float above;
flat out vec4 a;
out vec3 point;
flat out vec3 extent,centre,face;
void main(){
 // A single sorted stream. Each volume emits six faces, each small spark one quad.
 int corner[6]=int[6](0,1,2,2,1,3);
 int j=corner[gl_VertexID%6];
 p=vec2(float(j&1),float(j>>1))*2.-1.;
 a=props;
 centre=pos.xyz;extent=vec3(pos.w,pos.w,props.x);face=vec3(0.);
 if(props.y>=5.){
  int f=gl_VertexID/6;
  int k=f/2;
  face[k]=(f%2==0)?1.:-1.;
  vec3 q=face;
  q[(k+1)%3]=p.x;q[(k+2)%3]=p.y;
  if(props.y==6.)extent.y*=.34;
  if(props.y==8.)extent.y*=.52;
  point=centre+q*extent;
 }else{
  if(gl_VertexID>=6)p=vec2(1.);
  vec3 up=props.y==4.?normalize(mix(vec3(0,0,1),upAxis,.32)):upAxis;
  point=centre+rightAxis*p.x*pos.w+up*p.y*props.x;
 }
 above=point.z;
 gl_Position=M*vec4(point,1.);
}
