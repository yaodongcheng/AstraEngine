precision highp float;
in vec2 p;
in float above;
flat in vec4 a;
out vec4 c;
uniform sampler2D chaos;
uniform float clockF;
float f(vec2 v){return texture(chaos,v).r;}
// FIELD
void main(){
 gl_FragDepth=gl_FragCoord.z;
 if(a.y>=5.){c=radiance();return;}
 float r2=dot(p,p);
 if(a.y==3.){
 float l=exp(-r2*5.)*a.z;
 c=vec4(vec3(1.,.31,.035)*l,0.);return;
 }
 if(a.y==2.){
 float l=exp(-r2*4.7)*a.z*max(0.,1.-r2);
 l*=smoothstep(.073,.231,above);
 c=vec4(vec3(1.,.197,.021)*l,0.);return;
 }
 float t=clockF;
 vec2 seed=vec2(a.w,a.w*.43);
 if(a.y==4.){
 float y=.5+.5*p.y;
 float speed=.88+.23*sin(21.*a.w);
 vec2 v=vec2(.132*p.x,.46*y-t*speed*.246)+seed;
 vec2 flow=texture(chaos,v*.75).rg-.5;
 float root=p.x+.13*y+.092*sin(y*8.-t*5.+a.w);
 float x=root+flow.x*(.35+1.36*y)+.19*y*sin(11.*y-t*8.+seed.y);
 float fine=f(v*2.2+flow*.25+vec2(.0,t*.12));
 float trail=f(v+flow*.167);
 float taper=1.-smoothstep(.36,1.,y);
 float heat=.68-abs(x)*1.04-(1.41-.76*min(1.,a.z))*y+1.13*(trail-.49)+.61*(fine-.52);
 float edge=smoothstep(.052,.259,y+.12*(fine-.55))*taper*(1.-smoothstep(.58,.98,abs(p.x)));
 float hot=smoothstep(.04,.55,heat);
 float fall=smoothstep(-.22,.04,heat);
 vec3 col=mix(vec3(1.04,.082,.004),vec3(1.27,.44,.023),hot);
 col+=vec3(.22,.51,.26)*smoothstep(.26,.56,heat);
 float alpha=fall*edge*a.z*smoothstep(.06,.151,above);
 c=vec4(col*alpha,alpha*.68);return;
 }
 {
 vec2 q=p*.17+seed+vec2(-.005,-.013)*t;
 vec2 warp=texture(chaos,q*.94).rg-.5;
 float n=f(q+warp*.17)*.71+.29*f(q*2.51+.14*warp);
 float d=1.-r2+(n-.54)*1.94;
 float l=smoothstep(-.03,.74,d)*a.z*(1.-smoothstep(.5,1.,r2));
 float light=.52*n+.16*p.y-.11*p.x+.56*max(0.,r2-.4);
 vec3 smoke=mix(vec3(.029,.025,.033),vec3(.30,.283,.29),smoothstep(.13,.82,light));
 smoke+=vec3(.64,.144,.027)*a.y*(.51-.47*p.y)*(.45+n);
 if(a.y<0.)smoke=vec3(.61,.60,.58);
 c=vec4(smoke*l,l);
 }
}
