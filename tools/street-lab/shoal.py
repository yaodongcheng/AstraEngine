"""R12. Preserve R11c dry stamps, replace the point-source water response."""
def water(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='site.js':
        q=local('depression.js')
        lookup=q[:q.index('   return level')].replace('function submerged','function waterDepth').replace('return false','return 0')
        sub(q,q+lookup+'''   return level>=water-.0001&&pit>.06?Math.max(0,level-water+pit/34):0
 }
''')
        sub('mesh,ni,submerged,','mesh,ni,waterDepth,submerged,')
    if name=='weather.js':
        sub('gl.RG8,size,size','gl.RGBA8,size,size')
        sub(' let initial=true\n return (dt,rain)=>{',''' const rgba=new Uint8Array(4*size*size).fill(128)
 let revision=-1
 return (dt,rain,wake)=>{
''')
        sub('  if(!step(dt,rain)&&!initial)return\n  initial=false','''  const changed=step(dt,rain)
  if(!changed&&revision===wake.revision)return
  if(changed)for(let i=0;i<size*size;i++){rgba[4*i]=slopes[2*i];rgba[4*i+1]=slopes[2*i+1]}
  if(revision!==wake.revision){wake.slopes(rgba);revision=wake.revision}''')
        sub('size,size,gl.RG,gl.UNSIGNED_BYTE,slopes','size,size,gl.RGBA,gl.UNSIGNED_BYTE,rgba')
    if name=='street.js':
        sub(' __CONTROL__',local('wake.js').replace('export function','function')+'''
 const wake=shoeWater(bed.waterDepth),planted=[null,null]
 const clearWake=()=>{wake.reset();planted.fill(null)}
 stats.wake={bytes:wake.bytes,impacts:0,lifts:0}
 __CONTROL__''')
        sub(' const clearWake=',local('droplets.js')+'\n const clearWake=')
        sub('   target.aa?.resolve(target.fb)','   drawSpray(camera.matrix,level,daylight,w)\n   target.aa?.resolve(target.fb)')
        sub('   waves(dt*.001,weather.rain*+(state.water>.001))','')
        sub('   move(Math.min(.08,dt*.001))','''   move(Math.min(.08,dt*.001))
   if(wake.active&&(state.water<=.001||state.ice>=.5||state.snow>=4))clearWake()
   wake.advance(dt*.001)
   waves(dt*.001,weather.rain*+(state.water>.001),wake)
   stats.wake.active=wake.active''')
        sub('waves();gl.uniform1i(u.ripples,2);','''waves();gl.uniform1i(u.ripples,2);
    gl.uniform3f(u.poolOrigin,...wake.origin,+wake.active);''')
    if name=='control.js':
        sub('hero.marks.fill(-90);keys.clear()', 'hero.marks.fill(-90);clearWake();keys.clear()')
        sub("()=>hero.marks.fill(-90)", "()=>{hero.marks.fill(-90);clearWake()}")
        sub('  else if(wet)impacts.water++','''  else if(wet){
   impacts.water++;stats.wake.impacts++
   const i=a.feet.indexOf(foot)
   wake.hit(foot.X,foot.Y,a.angle,speed,level,i?1:-1)
   planted[i]=[foot.X,foot.Y,a.angle]
  }''')
        sub(' const h=rig.world[12]', ''' for(let i=0;i<2;i++)if(planted[i]&&a.feet[i].gap>.018){
   if(wake.active){wake.release(...planted[i]);stats.wake.lifts++}
   planted[i]=null
 }
 const h=rig.world[12]''')
    if name=='trail.glsl':
        a=src.index('  if(f.w<0.){')
        b=src.index('    vec2 dir=',a)
        sub(src[a:b],'''  if(f.w<0.)continue;
  {
''')
        sub(' return vec3(slope,scuff);',''' vec2 localUV=(p-poolOrigin.xy)/1.92;
 vec2 gradX=dFdx(localUV),gradY=dFdy(localUV);
 if(poolOrigin.z>.5 && all(lessThan(abs(localUV-.5),vec2(.496)))){
   float margin=max(abs(localUV.x-.5),abs(localUV.y-.5));
   slope=(textureGrad(ripples,localUV,gradX,gradY).ba-128./255.)*.5*(1.-smoothstep(.39,.49,margin));
 }
 return vec3(slope,scuff);''')
        sub('vec3 trail13(vec2 p){','uniform vec3 poolOrigin;\nvec3 trail13(vec2 p){')
    if name=='light.js':
        sub('trail.xy*.21*puddle','trail.xy*puddle*(1.-ice)')
        sub(')*4.+trail.xy)',')*4.)')
        sub('   pos+=trail.xy*vec2(.035,.043)*(1.-ice);','''   vec3 waterNormal=normalize(vec3(trail.xy*(1.-ice),1.));
   float facing=clamp(dot(waterNormal,V),0.,1.);
   vec3 bent=2.*(waterNormal*facing-vec3(0.,0.,V.z));
   vec4 shift=vp*vec4(bent.xy,-bent.z,0.);
   vec2 delta=(shift.xy-shift.w*clip.xy/clip.w)*(.108*dist/clip.w);
   delta=delta*inversesqrt(1.+dot(delta,delta)*4500.);
   pos+=delta;
   w+=abs(delta)*.245;''')
        sub('float fresnel=.145+.72*pow(1.-clamp(V.z,0.,1.),3.3);','''float fresnel=.145+.72*pow(1.-facing,3.3);
   // Preserve the sign of the slope. The opposing face reflects the
   // dark bank while the grazing face catches more of the sky.
   float turn=clamp(V.z,0.,1.)-facing;
   fresnel=clamp(fresnel+.092*tanh(7.*turn),.028,.93);''')
        sub('''   float wake=length(trail.xy)*puddle*(1.-ice);
   rgb+=vec3(.22,.265,.29)*wake*climate.x;''','''   // A tilted surface samples the brighter upper sky on one side,
   // the darker eave on the reverse face. Zero for undisturbed water.
   float catchSky=dot(waterNormal.xy,normalize(sun.xy+vec2(.001)));
   float lobe=.24*turn+.76*catchSky;
   float glint=.24*tanh(25.*max(0.,lobe-.0015));
   rgb=mix(rgb,vec3(.47,.54,.61)*climate.x,glint*puddle);
   rgb*=1.-puddle*.23*tanh(20.*max(0.,-lobe-.0015));''')
    return src
