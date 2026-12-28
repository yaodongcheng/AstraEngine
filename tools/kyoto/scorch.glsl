// Persistent scorches stay on plank and plinth surfaces, even after quenching.
 if(facade.w>0.&&world.z<3.9){
 vec2 st=vec2(world.x,world.z+world.y*.24);
 float grain=textureLod(wallNoise,st*vec2(.47,.095),0.).r;
 float soot=textureLod(wallNoise,st*vec2(.124,.049),0.).g;
 float split=textureLod(wallNoise,st*vec2(1.22,.243),0.).g;
 float side=1.-smoothstep(.4,1.26,abs(abs(facade.y)-4.32));
 side*=1.-smoothstep(3.83,4.64,abs(facade.x));
 float scar=side*smoothstep(.155,.275,world.z)*(1.-smoothstep(3.19,3.84,world.z))*smoothstep(.08,.64,grain*.51+soot-.172*world.z)*smoothstep(.0,.13,facade.w);
 float pulse=textureLod(wallNoise,st*.29-vec2(.0,.34)*wallTime,0.).g;
 float coals=smoothstep(.56,.77,split*.56+grain*.44+.135*(pulse-.5));
 rgb*=1.-.58*scar;
 rgb+=facade.z*scar*(.52+pulse)*vec3(1.,.195,.027)*(.81*coals+.126)*(1.-smoothstep(.03,1.94,world.z));
 }
// Light caught by planks, the posts, balusters, and underside of the front gable.
 vec3 local=world-burnSites[0].xyz;
 if(abs(local.x)<14.&&abs(local.y)<13.&&world.z<7.2&&burnSites[0].w>0.){
 float nearEdge=1.-smoothstep(.44,5.,abs(abs(local.y)-7.26));
 float heat=textureLod(wallNoise,vec2(world.x*.084+world.y*.031,world.z*.071+world.y*.048-wallTime*.094),0.).g;
 float band=1.-smoothstep(10.42,13.9,abs(local.x));
 float flare=band*nearEdge*burnSites[0].w*(.052+heat*heat*.31)*(.51+.49*smoothstep(.12,.9,world.z));
 vec3 sootTint=vec3(.69,.21,.035)*flare;
 rgb+=sootTint*(.24+sqrt(max(rgb,vec3(0.))))*(1.-smoothstep(4.27,7.12,world.z));
 }
