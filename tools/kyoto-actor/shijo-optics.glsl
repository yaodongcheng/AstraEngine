// A single corneal reflection layer over a refracted iris. The mesh UV
// centre is the pupil. Depth is expressed in units of the eye atlas.
vec2 delta=uv-.5;
float radius=length(delta);
float irisMask=1.-smoothstep(.218,.262,radius);
vec3 axis=normalize(propColor);
vec3 horizontal=normalize(frame[0]+vec3(1.e-6));
vec3 vertical=normalize(frame[1]+vec3(1.e-6));
vec3 inside=refract(-v,n,1./1.376);
vec2 offset=vec2(dot(inside,horizontal),dot(inside,vertical))*.044;
vec2 coord=delta+offset*irisMask;
float r=length(coord);
float pupil=1.-smoothstep(.066,.095,r);
float ring=smoothstep(.174,.228,r)*(1.-smoothstep(.225,.257,r));
float aperture=1.-smoothstep(.25,.985,iris.x);
float lid=smoothstep(-.17,.17,delta.y-.068*iris.x);
float angle=atan(coord.y,coord.x);
float radial=sin(angle*39.+r*25.)*sin(angle*13.-r*41.);
vec3 surface=texture(albedo,.5+coord).rgb;
vec3 irisPigment=pow(surface,vec3(2.15))*vec3(.245,.348,.351);
irisPigment*=1.-.61*ring-.59*pupil+.125*radial;
vec3 eyeWhite=pow(surface,vec3(2.2))*vec3(.48,.46,.43);
vec3 skyI=mix(vec3(.11,.14,.20),vec3(.74,.82,.95),weather.x)*(.45+.55*openSky);
vec3 bodyI=mix(eyeWhite,irisPigment,irisMask);
float lightIn=max(0.,dot(axis,sun));
color=bodyI*(amb+skyI*.28+direct*(.11*lightIn+.13*lit))*(.33+.61*lid)*(.32+.68*aperture);
color+=vec3(.025,.009,.003)*skyI*irisMask*lid*lid*(1.-pupil)*(1.-ring)*aperture;
vec3 cornea=normalize(mix(n,axis,.115*irisMask));
vec3 refl=reflect(-v,cornea);
float windowSky=smoothstep(.24,.67,refl.z);
vec3 across=normalize(cross(vec3(0.,0.,1.),v));
vec3 apertureDir=normalize(v+across*.29+vec3(0.,0.,.28)+.10*sun);
float catchSky=pow(max(0.,dot(refl,apertureDir)),118.);
float source=pow(max(0.,dot(refl,sun)),260.);
float fres=.022+.29*pow(1.-max(0.,dot(v,cornea)),5.);
color+=(skyI*(fres*(.21+.66*windowSky)+1.74*catchSky)+direct*source*.41)*
       aperture*smoothstep(-.22,-.10,delta.y)*(.18+.82*irisMask);
