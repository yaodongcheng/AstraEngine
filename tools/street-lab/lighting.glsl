vec2 bay=opening(world,N);
 // Indirect light from open sky and the sunlit street. Separate from direct visibility.
 indirect*=mix(vec3(.205,.201,.195),vec3(.80,.80,.81),openSky);
 indirect+=bay.x*(1.-openSky)*vec3(.49,.39,.29)*(.64+.36*max(sun.z,0.));
 indirect+=bay.y*vec3(.043,.027,.015)*(1.-openSky);
 if(kind==2)indirect*=1.41;
