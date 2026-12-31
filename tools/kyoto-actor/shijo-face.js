// Per-instance channels share the unused homogeneous row of the affine model.
// Shape units are millimetres in the neutral facial space of this mesh.
function shijoVertex(){
 return `
 int person=int(readRow(3).w);
 if(part==3&&propColor.r>.6){
  const vec3 tones[6]=vec3[6](vec3(.75,.535,.40),vec3(.91,.696,.555),vec3(.69,.477,.36),
    vec3(.82,.604,.473),vec3(.831,.598,.449),vec3(.918,.706,.545));
  propColor*=tones[person]/tones[0];
 }
 if(part==9&&pos.z>1.1){
  float torso=1.-smoothstep(.12,.21,abs(pos.x));
  float waist=smoothstep(1.1,1.22,pos.z)*(1.-smoothstep(1.31,1.40,pos.z));
  q.xy*=1.+torso*waist*(person==2?.08:person%2==1?-.084:0.);
 }
 if(part==1){
  vec3 p=(1000.*pos-vec3(0,0,shape.z))/shape.xyy;
  float x=abs(p.x),z=p.z,side=sign(p.x),region=faceDelta.w;
  float shut=face.x,smile=face.y,openJaw=face.z,ask=face.w;
  float knit=readRow(2).w;
  float lip=shape.w;
  vec3 d=vec3(0.);
  float ahead=smoothstep(36.,72.,p.y);
  float cheek=exp(-dot((vec2(x-38.,z+19.)/vec2(17.,14.)),(vec2(x-38.,z+19.)/vec2(17.,14.))));
  d.yz+=vec2(2.,3.)*cheek*smile;
  float jaw=smoothstep(0.,17.,lip-z);
  if(region==4.||region==5.){
   float spread=abs(texcoord.x);
   d.x+=sign(p.x)*spread*(4.35*smile-1.3*openJaw);
   d.z+=(6.3*smile-2.3*knit)*spread*spread;
   jaw=texcoord.y*(1.-spread*spread);
   if(region==5.){
    float edge=min(.29,openJaw*.46);
    propColor=mix(propColor,vec3(.87,.798,.68),smoothstep(.01,.08,edge-texcoord.y)*(1.-smoothstep(.6,.85,spread)));
   }
  }
  if(region==1.||region==2.){
   d.z-=texcoord.y*max(shut,smile*.21);
   if(region==1.){
    vec2 eyeOffset=texcoord-vec2(4.4*readRow(0).w,3.3*readRow(1).w);
    iris=eyeOffset;
   }
  }
  if(region==3.){
   float inner=1.-smoothstep(12.,50.,x);
   d.z+=ask*(side>0.?9.:3.)*(.65+.35*inner)-knit*(9.*inner-1.)+smile*2.;
   d.x-=side*knit*inner*3.;
  }
  float a=-.105*jaw*openJaw;
  vec2 lever=p.yz-vec2(12.,-30.);
  d.yz+=mat2(cos(a)-1.,sin(a),-sin(a),cos(a)-1.)*lever;
  q+=.001*d*shape.xyy*ahead;
 }
 `
}
function shijoMaterial(){
 return `
 if(part==1||part==3||(part==11&&cut>.5)){
  c=propColor;
  if(part==1&&iris.x<50.){
   float r=length(iris);
   vec3 ring=mix(vec3(.075,.046,.034),vec3(.37,.195,.084),smoothstep(2.8,3.6,r)*(1.-smoothstep(4.,5.6,r)));
   c=mix(ring,c,smoothstep(5.3,5.85,r));
   c+=vec3(.88)*exp(-dot(iris-vec2(1.8,2.1),iris-vec2(1.8,2.1))*1.25);
  }
 }
 `
}
