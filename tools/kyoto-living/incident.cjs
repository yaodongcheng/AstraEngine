// Reuse Kyoto's tested volume and sprite drawing code. The residents are
// owned by marketLife, never create the old anonymous team.
const assert=require('node:assert/strict')
module.exports=function inject(read,source,change,before){
 const city=read('burn.js')
 const piece=(start,end)=>{
  const i=city.indexOf(start),j=city.indexOf(end,i+1)
  assert(i>=0&&j>i,start)
  return city.slice(i,j)
 }
 const frag=read('embers.frag').replace('// FIELD',()=>read('volume.glsl')).replace('if(a.y==3.){',`
 if(a.y<=-2.){
  float t=f(vec2(centre.x*.97+centre.y*.28+.08*p.x-clockF*.72,centre.z*.48+p.y*.187));
  float edge=abs(p.y+.29*(t-.5));
  float alpha=(1.-smoothstep(.68,.99,edge))*(1.-smoothstep(.39,1.,abs(p.x)))*a.z;
  vec3 tint=mix(vec3(.22,.32,.35),vec3(.75,.71,.61),smoothstep(-.86,.96,p.y));
  float spark=smoothstep(.5,.92,t)*(.23+.6*edge);
  c=vec4((tint*(.65+.46*t)+spark)*alpha,alpha);return;
 }
 if(a.y==3.){`)
 assert(frag.includes('if(a.y<=-2.)'))
 const native=piece(' const field=flameField',' let fx=')
 const vert=read('embers.vert').replace('point=centre+rightAxis*p.x*pos.w+up*p.y*props.x;',`
  if(props.y==-3.){
   float tilt=floor(props.w/8.)/512.-1.5707963,angle=mod(props.w,8.)-3.14159265;
   vec3 path=vec3(cos(tilt)*cos(angle),cos(tilt)*sin(angle),sin(tilt));
   vec2 screen=vec2(dot(path,rightAxis),dot(path,upAxis));
   vec2 n=dot(screen,screen)>.00001?normalize(vec2(-screen.y,screen.x)):vec2(0.,1.);
   point=centre+path*p.x*pos.w+(n.x*rightAxis+n.y*upAxis)*p.y*props.x;
  }else point=centre+rightAxis*p.x*pos.w+up*p.y*props.x;`)
 assert(vert.includes('if(props.y==-3.)'))
 const shader='const plume=program('+JSON.stringify(vert)+','+JSON.stringify(frag)+')'
 const draw=piece(' function draw(matrix',' function seek(')
 const api=(file,keys)=>'(()=>{'+source('../../src/'+file+'.js')+'\nreturn {'+keys+'}})()'
 const pre=`const firePhysics={...${api('fire','createFireWorld,fireAppearance')},...${api('elements','createSurface,createReactions')},...modules['/astra/navigation.js']}
 ${read('curl.js')}
 function lanternPass(){
  ${shader}
  ${native.replace('12288*8','512*8')}
  const sprites=[]
  let time=0
  ${piece(' function emit(', ' // Keep origins')}
  ${draw}
  return {sprites,emit,draw,setTime(t){time=t}}
 }`
 change('uniform vec3 skyTint,hydro;','uniform vec3 skyTint,hydro;uniform vec4 localEmber;uniform vec4 hotSteel;')
 before(' pixel=vec4(rgb,1.);',` if(hotSteel.w>0.){
  vec3 q=world-hotSteel.xyz;
  if(dot(q,q)<.19){
   float shine=smoothstep(.026,.027,abs(q.y));
   float glow=(1.-shine)*step(-.022,q.z)*step(q.z,.001)*step(q.x,.069)*step(-.198,q.x);
   float heat=hotSteel.w*(1.-smoothstep(.022,.184,abs(q.x)));
   rgb+=vec3(1.,.217,.026)*hotSteel.w*.19*(1.-smoothstep(.001,.13,dot(q,q)));
   rgb+=vec3(1.54,.38*heat,.043)*heat*glow;
  }
 }`)
 before('  gl.uniformMatrix4fv(u.vp,false,mat);gl.uniform1i(u.soil,0);gl.uniform1f(u.time,time)','  if(u.hotSteel)gl.uniform4fv(u.hotSteel,life.hotSteel)')
 before(' pixel=vec4(rgb,1.);',` if(localEmber.w>0.){
   vec3 diff=localEmber.xyz-world;
   float flux=localEmber.w*max(0.,1.-dot(diff,diff)/110.)*12./(dot(diff,diff)+2.8);
   rgb+=vec3(1.,.29,.044)*(.08+max(vec3(0.),rgb))*flux;
 }`)
 before('  gl.uniformMatrix4fv(u.vp,false,mat);gl.uniform1i(u.soil,0);gl.uniform1f(u.time,time)','  if(u.localEmber)gl.uniform4fv(u.localEmber,life.ember)')
 before('   waves(dt*.001,weather.rain*+(state.water>.001),wake)','   life.incident.tick(elapsed)')
 return pre+'\n'+source('pail.js')+'\n'+source('smith.js')+'\n'+source('incident.js')
}
