// The R19e player's 256² wet-cell solver covers 1.92 m. Moving this single field
// per bystander overwrites other ripples. Preserve the player's solver and use
// world-space, depth-dependent ring packets for independent distant shoe hits.
module.exports=(change,before)=>{
 before('uniform vec3 poolOrigin;',`
uniform vec3 shoeOrigin;
uniform highp ivec4 shoeCells[64];
uniform vec4 shoeFront[96];
vec2 crowdSurface(vec2 p,float pixelSize){
 if(shoeOrigin.z<.5)return vec2(0.);
 ivec2 q=ivec2(floor((p-shoeOrigin.xy)*.25));
 if(any(lessThan(q,ivec2(0)))||any(greaterThan(q,ivec2(7))))return vec2(0.);
 highp ivec4 refs=shoeCells[q.x+q.y*8];
 vec2 tilt=vec2(0.);
 for(int i=0;i<16;i++){
  highp int id=((refs[i>>2]>>((i&3)*8))&255)-1;
  if(id<0)break;
  vec4 ring=shoeFront[2*id];
  vec2 d=p-ring.xy;
  if(dot(d,d)>ring.w*ring.w)continue;
  vec4 k=shoeFront[2*id+1];
  vec2 axis=k.xy;
  float age=ring.z;
  // Outward pulse from the heel, followed by the smaller toe disturbance.
  vec2 drift=axis*.072;
  vec2 a=d+drift,b=d-drift;
  a-=.17*axis*dot(a,axis);
  b-=.12*axis*dot(b,axis);
  vec2 r=vec2(length(a),length(b));
  float width=.055+.039*age;
  vec2 delta=(r-vec2(.022)-k.z*max(vec2(0.),vec2(age,age-.092)))/width;
  vec2 wave=cos(delta*3.55)*exp(-1.11*delta*delta);
  wave.y*=smoothstep(.068,.135,age)*.76;
  float damp=k.w*(1.-smoothstep(.44,1.42,age))/(1.+6.8*age);
  damp*=1.-smoothstep(.14,1.26,pixelSize/width);
  tilt+=damp*(a*wave.x/max(.012,r.x)+b*wave.y/max(.012,r.y));
 }
 return tilt;
}`)
 before(' if(kind==6 && puddle>.002){',' float crowdPixel=max(length(dFdx(world.xy)),length(dFdy(world.xy)));')
 change('vec3 waterN=normalize(vec3(trail.xy*(1.-ice),1.));',
        'vec3 waterN=normalize(vec3((trail.xy+crowdSurface(world.xy,crowdPixel))*(1.-ice),1.));')
 before('  gl.uniform3f(u.poolOrigin,...wake.origin,+wake.active)','  if(u.shoeOrigin)wake.bindCrowd(u)')
 change('function shed(x,y,angle,speed,side,lifting){','function shed(x,y,angle,speed,side,lifting,crowd=false){')
 change('const t=elapsed+(lifting?0:.043+.36*u)+rand()*.078','const t=(crowd?crowdClock:elapsed)+(lifting?0:.043+.36*u)+rand()*.078')
 before('     beads.push({x:a,y:b,t,vx,vy,vz,flight,size})',`     if(crowd){
       if(droplets.length<768)droplets.push({x:a,y:b,t,vx,vy,vz,flight,size})
       else report.dropOverflow++
       continue
     }`)
 before(' function hit(x,y,angle,speed,level,side){',` const legacy=paramsK.has('legacyWake')
 const cells=new Int32Array(64*4),front=new Float32Array(48*8),occupancy=new Uint8Array(64)
 const droplets=[],rings=[]
 let crowdClock=0,gx=0,gy=0
 const report={mode:legacy?'legacy':'multi',impacts:0,legacy:0,shared:0,packets:0,active:0,drops:0,
   peak:0,overflow:0,dropOverflow:0,cellOverflow:0,cpuMs:0,bufferBytes:cells.byteLength+front.byteLength+occupancy.byteLength}
 function npc(x,y,angle,speed,level,side){
   report.impacts++
   if(legacy){report.legacy++;hit(x,y,angle,speed,level,side);return}
   // Within this threshold the original hit() keeps the existing height field.
   if(life&&Math.max(Math.abs(Math.round(x/cell)-128-x0),Math.abs(Math.round(y/cell)-128-y0))<40){
     report.shared++;hit(x,y,angle,speed,level,side);return
   }
   levelAtHit=level
   shed(x,y,angle,speed,side,false,true)
   if(rings.length===48){rings.shift();report.overflow++}
   const d=depth(x,y,level)
   rings.push({x,y,t:crowdClock,c:Math.cos(angle),s:Math.sin(angle),
    velocity:Math.min(.58,Math.sqrt(9.81*Math.max(.001,d))),amp:.083*Math.min(1.5,.57+.32*speed)*Math.min(1,Math.sqrt(d/.012))})
   report.packets++
 }
 function clearCrowd(){
   rings.length=droplets.length=0
   report.active=report.drops=0
 }
 function crowdStep(dt,eye){
   report.cpuMs=0
   if(legacy||!rings.length&&!droplets.length)return
   const time=performance.now()
   crowdClock+=dt
   gx=Math.floor(eye[0])-16;gy=Math.floor(eye[1])-16
   while(rings.length&&crowdClock-rings[0].t>=1.42)rings.shift()
   for(let i=droplets.length-1;i>=0;i--)if(crowdClock>droplets[i].t+droplets[i].flight)droplets.splice(i,1)
   occupancy.fill(0);cells.fill(0)
   for(let i=rings.length-1;i>=0;i--){
     const r=rings[i],age=crowdClock-r.t,radius=(r.velocity*age+.18+age*.11)*1.27
     front.set([r.x,r.y,age,radius,r.c,r.s,r.velocity,r.amp],i*8)
     const l=Math.max(0,Math.floor((r.x-gx-radius)*.25)),b=Math.max(0,Math.floor((r.y-gy-radius)*.25))
     const h=Math.min(7,Math.floor((r.x-gx+radius)*.25)),t=Math.min(7,Math.floor((r.y-gy+radius)*.25))
     for(let y=b;y<=t;y++)for(let x=l;x<=h;x++){
       const cell=x+8*y,k=occupancy[cell]++
       if(k>=16){report.cellOverflow++;continue}
       cells[cell*4+(k>>2)]|=(i+1)<<((k&3)*8)
     }
   }
   report.active=rings.length;report.drops=droplets.length;report.peak=Math.max(report.peak,rings.length)
   report.cpuMs=performance.now()-time
 }
 function bindCrowd(u){
   gl.uniform3f(u.shoeOrigin,gx,gy,rings.length)
   if(!rings.length)return
   gl.uniform4iv(u['shoeCells[0]']??u.shoeCells,cells)
   gl.uniform4fv(u['shoeFront[0]']??u.shoeFront,front,0,rings.length*8)
 }`)
 before('   return n/4\n }\n return {hit,release,reset,advance,slopes,points',`   for(const b of droplets){
     const t=crowdClock-b.t
     if(t<0||t>b.flight||n>=dst.length)continue
     dst[n++]=b.x+t*b.vx;dst[n++]=b.y+t*b.vy
     dst[n++]=level+t*(b.vz-4.905*t);dst[n++]=b.size
   }`)
 change('return {hit,release,reset,advance,slopes,points','return {npc,bindCrowd,crowdStep,clearCrowd,report,hit,release,reset,advance,slopes,points')
 change('stats.wake={impacts:0,lifts:0,dry:0,bytes:wake.bytes}', 'stats.wake={crowd:wake.report,impacts:0,lifts:0,dry:0,bytes:wake.bytes+wake.report.bufferBytes}')
 change('wake.hit(x,y,a.angle,a.speed,level,side)','wake.npc(x,y,a.angle,a.speed,level,side)')
 before('   if(wake.active)wake.reset()','   wake.clearCrowd()')
 before(' wake.advance(seconds)',' wake.crowdStep(seconds,eye)')
}
