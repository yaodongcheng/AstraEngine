// Kyoto has a first-person walker. Use actual horizontal travel and floor
// contacts; do not fake the presence of the R12 skinned actor.
module.exports=({text,change,before,local})=>{
 const lab=f=>local('../street-lab/'+f)
 const span=(a,b)=>{const s=text(),i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<i)throw Error(a);return s.slice(i,j)}
 change('const heights=sceneLife.hold(new Float32Array(n))','const waterWeight=sceneLife.hold(Uint8Array.from({length:n},(_,k)=>Math.round(min(1,v[k*9+6])*255)))\n const heights=sceneLife.hold(new Float32Array(n))')
 const sampler=span(' function height(x,y){','  // Keep positions')
 before('  // Keep positions',sampler.replace('function height(x,y){','function wetAt(x,y){const h=(a,b)=>waterWeight[b*W+a]/255;'))
 change('return {mesh,ni,height,tiles,blocked:', 'return {mesh,ni,height,tiles,wetAt,blocked:')
 before('const views=[\n [\'四条',lab('wake.js').replace('export function','function')+'\n'+local('contact.js')+'\n'+lab('droplets.js'))
 change("  gl.uniform4fv(u['prints[0]'],new Float32Array(64).fill(-98))",`  gl.uniform4fv(u['prints[0]'],stamps);gl.uniform1f(u.clock13,stepTime)
  gl.uniform3f(u.poolOrigin,...wake.origin,+wake.active)`)
 change('   waves(dt*.001,weather.rain*+(state.water>.001))','')
 change('   move(Math.min(.08,dt*.001))',`   move(Math.min(.08,dt*.001))
   contact(Math.min(.08,dt*.001))
   waves(dt*.001,weather.rain*+(state.water>.001),wake)`)
 before('   target.aa?.resolve(target.fb)','   drawSpray(camera.matrix,level,daylight,w)')
 change('gl.RG8,size,size','gl.RGBA8,size,size')
 change(' let initial=true\n return (dt,rain)=>{',` const packed=new Uint8Array(size*size*4).fill(128)
 let revision=-1
 return (dt,rain,field)=>{`)
 change(span('  if(!step(dt,rain)&&!initial)return','  gl.generateMipmap(target)'),`  const rainChanged=step(dt,rain)
  if(!rainChanged&&revision===field.revision)return
  if(rainChanged)for(let j=0;j<size*size;j++){packed[4*j]=slopes[2*j];packed[4*j+1]=slopes[2*j+1]}
  if(revision!==field.revision){field.slopes(packed);revision=field.revision}
  gl.texSubImage2D(target,0,0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,packed)
`)
 before('vec3 trail13(vec2 p){','uniform vec3 poolOrigin;')
 change(' float scuff=0.;vec2 slope=vec2(0.);',` float grooveSize=max(length(dFdx(p)),length(dFdy(p)));
 float scuff=0.;vec2 slope=vec2(0.);`)
 change(span('  if(f.w<0.){','    vec2 dir=vec2(cos(f.z)'), '  if(f.w<0.)continue;\n  {\n')
 change(span('    float edge=min(toe,heel)','\n  }'),lab('heel.glsl'))
 change(' return vec3(slope,scuff);',` vec2 uvPool=(p-poolOrigin.xy)/1.92;
 vec2 ddx=dFdx(uvPool),ddy=dFdy(uvPool);
 float edge=max(abs(uvPool.x-.5),abs(uvPool.y-.5));
 if(poolOrigin.z>.5 && edge<.49)
   slope=(textureGrad(ripples,uvPool,ddx,ddy).ba-128./255.)*.5*(1.-smoothstep(.39,.49,edge));
 return vec3(slope,scuff);`)
 change(')*4.+trail.xy)',')*4.)')
 change('   vec3 reflected=textureLod(reflection,pos,0.).rgb;',`   vec3 waterN=normalize(vec3(trail.xy*(1.-ice),1.));
   float facingW=clamp(dot(waterN,V),0.,1.);
   vec3 bent=2.*(waterN*facingW-vec3(0.,0.,V.z));
   vec4 shift=vp*vec4(bent.xy,-bent.z,0.);
   vec2 delta=(shift.xy-shift.w*clip.xy/clip.w)*(.108*dist/clip.w);
   delta*=inversesqrt(1.+dot(delta,delta)*4500.);
   pos+=delta;
   vec3 reflected=textureLod(reflection,pos,0.).rgb;`)
 change('   rgb=mix(rgb*.92,reflected*vec3(.94,.96,.92),fresnel*puddle);',`   float bend=clamp(V.z,0.,1.)-facingW;
   fresnel=clamp(fresnel+.092*tanh(7.*bend),.028,.93);
   rgb=mix(rgb*.92,reflected*vec3(.94,.96,.92),fresnel*puddle);
   float lobe=.24*bend+.76*dot(waterN.xy,normalize(sun.xy+vec2(.001)));
   rgb=mix(rgb,vec3(.47,.54,.61)*climate.x,.24*tanh(25.*max(0.,lobe-.0015))*puddle);
   rgb*=1.-puddle*.23*tanh(20.*max(0.,-lobe-.0015));`)
}
