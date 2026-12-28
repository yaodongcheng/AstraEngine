in vec3 point;
flat in vec3 extent,centre,face;
uniform vec3 fireEye;
uniform highp sampler3D curl;
uniform highp sampler2D opaqueZ;
uniform vec2 fragScale;
uniform mat4 M;
// March the visible chord from the viewer through a fixed, world-space plume.
// Width, height, and UV scale do not pulse. Transported density changes the contour.
vec4 radiance(){
 vec3 ray=point-fireEye;
 if(dot(ray,face)<=0.)discard;
 float farD=length(ray);
 ray/=farD;
 vec3 inv=1./(ray+vec3(1e-8));
 vec3 slab=(centre-fireEye)*inv-extent*abs(inv);
 float nearD=max(.085,max(slab.x,max(slab.y,slab.z)));
 float slope=dot(vec3(M[0].w,M[1].w,M[2].w),ray);
 if(fragScale.x>0.){
  float z=textureLod(opaqueZ,gl_FragCoord.xy*fragScale,0.).r;
  farD=min(farD,.08/(1.-z*(1.-.08/1250.))/slope);
 }
 if(farD<=nearD)discard;
 bool beam=a.y==6.,roof=a.y==7.,sill=a.y==8.;
 float seed=fract(a.w*.61803);
 float speed=(roof?2.63:beam?1.23:sill?.93:2.05)*(.83+.36*seed);
 float scale=roof?.232:beam?.54:sill?.68:.393;
 float t=clockF*speed;
 float detail=1.-smoothstep(14.,52.,nearD);
 int n=int(mix(4.,13.,detail)+.5);
 float stepD=(farD-nearD)/float(n);
 float tau=min(1.5,stepD*4.1/max(.21,extent.y));
 vec4 acc=vec4(0.);
 float depth=farD,core=0.,tongue=0.;
 vec3 offset=vec3(seed,0.,seed*.37);
 for(int i=0;i<13;i++){
  if(i>=n||acc.a>.998)break;
  float dist=nearD+(float(i)+.5)*stepD;
  vec3 pos=fireEye+ray*dist;
  vec3 q=(pos-centre)/extent;
  float h=q.z*.5+.5;
  // Keep the lower flow slow and anchored, accelerate above the flame root.
  float rise=pos.z+extent.z*(.71*h-.74*h*h);
  vec3 uv=vec3(pos.xy,(rise-t)*.64)*scale+offset;
  if(beam)uv.x-=.18*t;
  vec4 eddy=textureLod(curl,uv*.59,0.)-.5;
  vec3 flow=uv+eddy.xyz*vec3(.136,.101,.087)-vec3(t*.025,0.,t*.042);
  vec4 noise=textureLod(curl,flow,0.)-.5;
  vec4 lace=textureLod(curl,flow*2.67+noise.xyz*.158+vec3(0.,0.,t*.112),0.)-.5;
  vec2 drift=eddy.xy*(.41+h*1.93)+noise.rg*(.36+.53*h);
  drift.x-=(roof?.53:.2)*h*h;
  vec2 axis=q.xy+drift;
  float d=length(axis);
  float base=.558-.59*h+(.075*noise.a+.067*eddy.b);
  float cut=0.;
  if(beam||sill){
   // Fire runs along the lintel and breaks into short jets.
   d=length(vec2(axis.y*.79,axis.x*.36));
   cut=.27+.2*noise.b+.25*eddy.x;
   base=(beam?.345:.429)-.55*h+eddy.w*.7+.106*sin(pos.x*8.+seed*59.);
  }else if(roof){
   d=length(axis*vec2(.81,.94));
   base=.67-.83*h;
  }
  float fold=noise.b*.81+lace.g*.49+eddy.z*.62;
  float detailNoise=textureLod(curl,flow*5.1+lace.rga*.203+vec3(0.,0.,t*.24),0.).r-.5;
  fold+=detailNoise*.22;
  float field=base-d+fold-.28*(1.-min(1.,a.z))*h;
  float border=1.-smoothstep(.68,1.,max(abs(q.x),abs(q.y)));
  float shape=border*smoothstep(.008+cut*.37,.107+cut,h)*(1.-smoothstep(.69,.991,h));
  float alpha=smoothstep(-.051,.093,field)*shape;
  float hot=max(0.,field+.17*lace.a-.036*h);
  core=max(core,hot*shape);
  tongue=max(tongue,alpha);
  if(alpha<.004)continue;
  float temp=smoothstep(-.03,.44,field+.095*lace.a-.073*h);
  vec3 col=mix(vec3(.79,.042,.003),vec3(1.22,.264,.009),smoothstep(.015,.49,temp));
  col=mix(col,vec3(1.51,1.16,.42),temp*temp);
  float weight=(1.-acc.a)*(1.-exp(-tau*alpha*.77));
  acc+=vec4(col,1.)*weight;
  if(acc.a>.034)depth=min(depth,dist);
 }
 if(acc.a<.004)discard;
 gl_FragDepth=clamp((1.-.08/(slope*depth))/(1.-.08/1250.),0.,1.);
 float heat=smoothstep(.022,.588,core);
 vec3 color=mix(vec3(.85,.069,.004),vec3(1.31,.427,.038),smoothstep(.018,.49,heat));
 color=mix(color,vec3(1.51,1.25,.56),heat*heat);
 vec3 lit=acc.rgb*.36+color*(.71*tongue);
 return vec4(lit*a.z,max(tongue,acc.a)*a.z*.77);
}
