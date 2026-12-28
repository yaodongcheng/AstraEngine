rgb=mix(rgb,skyTint*vec3(.98,.9,.92),smoothstep(139.,460.,dist));
{
 float irradiance=0.,charred=0.,damp=0.;
 for(int j=0;j<13;j++){
 vec4 e=burnSites[j];
 vec3 delta=e.xyz-world;
 float d=dot(delta,delta);
 float l=max(0.,1.-d/(j==0?1250.:650.));
 float face=.37+.63*max(0.,dot(N,delta)*inversesqrt(d+.04));
 irradiance+=e.w*l*l*face*103./(d+19.);
 float footprint=1.-smoothstep(.53,1.16,length(delta.xy)/(j==0?15.:7.2));
 charred=max(charred,footprint*burnMark[j].x);
 damp=max(damp,footprint*burnMark[j].y);
 }
 rgb*=1.-(.37*charred+.23*damp)*(1.-smoothstep(95.,320.,dist));
 vec3 response=vec3(.05)+sqrt(max(rgb,vec3(0.)))+.49*albedo;
 if(kind==6)response+=vec3(.13,.1,.068);
 rgb+=response*vec3(1.,.256,.049)*irradiance/(1.+.47*irradiance);
 rgb+=vec3(.54,.081,.007)*charred*min(1.,irradiance)*smoothstep(.59,.85,texture(noiseMap,world.xy*.35+world.z*.17).r);
 }
