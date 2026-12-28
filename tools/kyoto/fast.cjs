// Keep the original city pass while moving outside the incident. In the incident
// region, shade the stored street depth with live fire, then depth test the crowd.
module.exports=(edit,read)=>{
 const response=read('ember-light.glsl').split('\n').slice(1).join('\n')
 .replace('+.49*albedo','+.49*rgb').replace(/ if\(kind==6\).*\n/,'\n')
 .replace('texture(noiseMap,world.xy*.35+world.z*.17).r','(.52+.042*sin(world.z*20.+world.x*9.))')
 .replace('float irradiance=','vec4 facade=vec4(0.);float irradiance=')
 .replace('float d=dot(delta,delta);',`if(j>0&&burnMark[j].x>0.&&abs(delta.x)<4.75&&abs(abs(delta.y)-4.34)<1.31)facade=vec4(delta.xy,e.w,burnMark[j].x);
 float d=dot(delta,delta);`)
 .replace('rgb+=vec3(.54',read('scorch.glsl')+'\\n rgb+=vec3(.54')
 edit('target?.aa?.dispose()\n  if(target)',"if(target)historyKey='';target?.aa?.dispose()\n  if(target)")
 // Draw distant roofs less often in the moving camera's smoke volume.
 edit('if(!visible(fr,c))continue','if(fastFlight&&hypot(c.center[0]-eye[0],c.center[1]-eye[1])>164+c.radius||!visible(fr,c))continue')
 edit('for(const c of clusters)if(visible(mf,c))','if(!fastFlight)for(const c of clusters)if(visible(mf,c))')
 edit('if(!inReach(obj,near))continue;', 'if(!inReach(obj,near)||fastFlight&&near>150&&obj.radius<22)continue;')
 edit('target.aa?.fb||target.fb,w,h,false','!fastFlight&&target.aa?.fb||target.fb,rw,rh,false')
 edit('uniform float history;',`uniform float history,relight;uniform vec2 sceneScale;
 uniform vec4 burnSites[13]; uniform vec2 burnMark[13];
 uniform sampler2D wallNoise;uniform float wallTime;uniform vec3 originF,forwardF,sideF,upF;`)
 edit('texture(depth,st).r','texture(depth,st*sceneScale).r')
 edit('vec3 c=texture(scene,uv).rgb;', 'vec3 c=texture(scene,uv*sceneScale).rgb;')
 for(let dir of ['+vec2(0,one.y)','-vec2(0,one.y)','-vec2(one.x,0)','+vec2(one.x,0)'])edit('texture(scene,uv'+dir+')','texture(scene,(uv'+dir+')*sceneScale)')
 edit('.08/480.','.08/1250.')
 edit(' vec2 p=uv-.5;\n result=vec4',` gl_FragDepth=texture(depth,uv*sceneScale).r;
 if(relight>.5){
 vec3 world=originF+z*(forwardF+(uv.x*2.-1.)*sideF+(uv.y*2.-1.)*upF);
 vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(0.,0.,1e-10)),rgb=c;
 float dist=length(world-originF);
 ${response}
 c=rgb;
 }
 vec2 p=uv-.5;
 result=vec4`)
 edit(' const offsets=[[0,-.1667]'," let saved='',cached=null,prevPose='',lastShot=-1,coarse=false\n const offsets=[[0,-.1667]")
 edit('const hk=[baseline,...eye,pitch,viewYaw,focal,weather.index,Math.floor(state.minutes),weather.stamp,form,w,h,stats.nativeBytes,stats.missing].join()',`const dynamic=!params.has('full')&&burn.near(eye)&&weather.rain===0
   const hk=[baseline,...eye,pitch,viewYaw,focal,weather.index,Math.floor(state.minutes),weather.stamp,form,w,h,stats.nativeBytes,stats.missing,roadOn,solar].join()
   const fastFlight=dynamic&&lastShot===current&&prevPose!==hk&&prevPose!==""&&!params.has("steady")\n   const rw=fastFlight?Math.floor(w*.72):w,rh=fastFlight?Math.floor(h*.72):h\n   prevPose=hk;lastShot=current\n   const reuse=dynamic&&!coarse&&saved===hk&&historyKey===hk&&overheadReady&&!!localKey
   stats.reused=!!reuse
   if(!reuse){`)
 edit('else{\n    const [dx,dy]=offsets','else if(!dynamic){\n    const [dx,dy]=offsets')
 edit('groundUniforms(u);burn.lights(u)','groundUniforms(u);if(!dynamic||reflected)burn.lights(u);else burn.unlit(u)')
 edit('burn.draw(camera.matrix,eye,viewYaw,pitch);target.aa?.resolve(target.fb)',`if(!dynamic){brigade(eye,camera.matrix);burn.draw(camera.matrix,eye,viewYaw,pitch)}
   if(!fastFlight)target.aa?.resolve(target.fb)
   coarse=fastFlight;gl.viewport(0,0,w,h)
   saved=dynamic?hk:''
   cached={list,pixels,tri,calls,missing,active,full,high,nearParts,nearFallback}
   }
   const {list,pixels,tri,calls,missing,active,full,high,nearParts,nearFallback}=cached`)
 edit('gl.useProgram(end.id)',`gl.useProgram(end.id)
   gl.uniform2f(end.loc.sceneScale,rw/w,rh/h);gl.uniform1f(end.loc.relight,+dynamic)
   if(dynamic){
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.ALWAYS)
    burn.lights(end.loc);gl.uniform3fv(end.loc.originF,eye);gl.uniform3fv(end.loc.forwardF,look)
    gl.uniform3fv(end.loc.sideF,camera.right.map(v=>v*18/lens))
    gl.uniform3fv(end.loc.upF,camera.up.map(v=>v*18/lens*h/w))
   }`)
 edit('Math.min(.27,samples/(1+samples))','dynamic?0:Math.min(.27,samples/(1+samples))')
 edit('gl.copyTexSubImage2D(tex2,0,0,0,0,0,w,h)',`if(dynamic){
    gl.depthFunc(gl.LESS);brigade(eye,camera.matrix);burn.draw(camera.matrix,eye,viewYaw,pitch,false,target.depth,rw/w/w,rh/h/h);gl.disable(gl.DEPTH_TEST)
   }else gl.copyTexSubImage2D(tex2,0,0,0,0,0,w,h)`)
 edit('frames=0;lastUpdate=t','stats.fps=Math.round(1000*frames/(t-lastUpdate));frames=0;lastUpdate=t')
}
