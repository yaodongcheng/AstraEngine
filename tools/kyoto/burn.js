function createFire(gl,program,bind,city,astra){
 const sim=incident(city,astra), plume=program(FIRE_VERTEX,FIRE_FRAGMENT)
 const field=flameField(gl,bind)
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),atlas=gl.createTexture(),buf=new Float32Array(12288*8)
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<2;i++){
 gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)
 }
 gl.bindVertexArray(null)
 let seed=1582
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const noise=new Uint8Array(256*256*2),fade=x=>x*x*(3-2*x)
 for(let k=0;k<2;k++){
 let v=new Float32Array(65536)
 for(let n=8;n<=256;n*=2){
 let r=Float32Array.from({length:n*n},rand),at=(x,y)=>r[(x%n)+(y%n)*n]
 for(let i=0;i<v.length;i++){
 let u=(i&255)*n/256,w=(i>>8)*n/256,x=u|0,y=w|0,a=fade(u-x),b=fade(w-y)
 v[i]+=Math.pow(8/n,.77)*(((1-a)*at(x,y)+a*at(x+1,y))*(1-b)+((1-a)*at(x,y+1)+a*at(x+1,y+1))*b-.5)
 }
 }
 for(let i=0;i<v.length;i++)noise[2*i+k]=clamp(.5+.78*v[i])*255
 }
 bind(6,gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);gl.generateMipmap(gl.TEXTURE_2D)
 let fx=astra.createFX({capacity:1800,seed:1582}),sources=new Map()
 const info=new Float32Array(52),mark=new Float32Array(26),sprites=[]
 let time=0,waterAt=0,playing=true,rate=1
 function emit(x,y,z,w,h,type,power,salt){
 if(power>.003)sprites.push([x,y,z,w,h,type,power,salt])
 }
 // Keep origins on the placed shop, independent of the lot used by the event graph.
 // One stable seed per patch. Time changes the flame shape, not the point it grows from.
 const trim=[]
 function prepare({street,x,y,d,w,id,gate,main,scale,base}){
 seed=(1582+id*11939)>>>0
 const shop={s:scale,base},span=street?9.45*scale:w*.94
 const patches=[]
 for(let side of [-1,1]){
 const wall=y+side*(main?7.98:street?(side<0?5.02:5.22)*scale:d*.51)
 const n=street?32:main?38:14
 for(let j=0;j<n;j++){
 const u=(j+.12+.76*rand())/n-.5
 if(gate&&abs(u)<.145)continue
 const px=x+span*u,py=wall+side*(.035+.22*rand()),seed=rand()*91.7
 const z=(shop?.base||.01)+.06+rand()*.081
 const h=.19+.71*rand()**2
 patches.push([px,py,z,h,u,seed,0])
 if(j%3===1)patches.push([px,wall+side*.05,z+(.035+rand()*.27)*scale,h*1.38,u,seed+21,1])
 if(street&&j%3===0&&cos(seed*9)>.02)patches.push([px,wall+side*.165,z+(3.79+.12*rand())*scale,.26+.67*rand(),u,seed+64,2])
 }
 }
 return {patches,span,scale,base:shop?.base||0}
 }
 function fringe(i,m,age,fire){
 for(let [x,y,z,size,u,k,band] of trim[i].patches){
 const spread=clamp((age-.11-abs(u)*2.64-band*.58-.34*cos(k))*2.1)
 if(!spread)continue
 const flick=.54+.29*sin(time*(4.3+.9*sin(k))+k)+.17*sin(time*9.4+k*9.17)
 const bloom=clamp(.54+.61*sin(k*3.74+time*1.92)+.31*flick)
 const wet=m.moisture
 const energy=spread*Math.sqrt(fire)*(.39+.61*bloom)*(1-wet*.53)
 if(energy<.055)continue
 const h=size*1.04
 const w=h*(.19+.093*cos(k))+.025
 emit(x,y,z+.476*h,w,h*.539,4,energy,k)
 if(band)emit(x,y,z+.12*h,.21+size*.28,.19+size*.3,2,.53*energy,0)
 if(band===0){
 emit(x,y,z+.05,.17+size*.42,.13+size*.35,2,.66*energy,0)
 if(cos(k*3.12)>.52){
 const low=.45*size
 emit(x+.12*sin(k),y+(y<sim.sites[i].y?-1:1)*(.26+.16*sin(k)),z+low*.49,low*.34,low*.55,4,energy*.94,k+14)
 }
 const f=(time*(.77+.19*sin(k))+k)%1
 const wisp=(.012+.007*cos(k))*(1-.48*f)
 emit(x+.09*sin(12*f+k)*f+.22*f*f,y-.1*f,z+.014+f*f*(.58+size*1.74),wisp,wisp*(1.26+f*3.4),3,energy*(1-f)*2.8,k)
 }
 }
 }
 let eye=[-14,-82],hot=[]
 const profiles={plume:5,lateral:6,updraft:7,low:8,flicker:4}
 function advance(dt,from=eye){
 eye=from
 if(playing&&time>=98){playing=false}
 if(playing)time=Math.min(98,time+Math.min(dt,.15)*rate)
 const marks=sim.update(time,waterAt)
 sprites.length=0
 info.fill(0);mark.fill(0)
 hot=sim.hot()
 const distance=a=>hypot(a.x-211-eye[0],260-a.y-eye[1])
 const score=a=>distance(a)+(a.power||a.steam?0:90)
 const visible=hot.slice().sort((a,b)=>score(a)-score(b))
 let slot=0
 for(let a of visible){
 const i=a.i,b=sim.sites[i]
 if(b.main||slot<12){
 const j=b.main?0:++slot
 const x=b.x-211,y=260-b.y
 const flick=.92+.046*sin(7*time+i)+.073*cos(4*time+3*i)
 info.set([x,y,b.base+(b.main?6:3),a.power*flick*(b.main?2.55:1.02)],j*4)
 mark.set([min(1,a.damage*1.58),a.moisture],j*2)
 }
 }
 const live=visible.filter(a=>a.power||a.steam||a.end>=0&&time-a.end/10<16)
 const detail=new Set(live.filter(a=>a.power).slice(0,13).map(a=>a.i))
 for(const [i,source] of sources)if(!detail.has(i)){source.stop();sources.delete(i)}
 for(let m of live.slice(0,80)){
 const i=m.i,b=sim.sites[i],{w,d,z,street,main,gate}=b,x=b.x-211,y=260-b.y
 const age=time-m.start/10,stop=m.end>=0?time-m.end/10:-1
 const roofFx=astra.fireAppearance(m,{surface:'roof',delay:b.material==='straw'?.012:.045})
 const wallFx=astra.fireAppearance(m,{surface:b.material==='straw'?'fabric':'wall'})
 const roof=roofFx.intensity,fire=m.power
 const close=detail.has(i)
 if(close&&fire>.13&&!sources.has(i)){
 let emitter=fx.spawn({rate:main?67:24,life:3.45,spread:main?4.8:2.3,speed:[1.4,-.39,5.2],gravity:-.66,size:[.093,.021],start:[1,.55,.11,1],end:[1,.1,0,0]},[x,y,b.base+z*.83],{seed:i*74+528})
 sources.set(i,emitter)
 }else if(fire<=.13&&sources.has(i)){sources.get(i).stop();sources.delete(i)}
 const phase=time*.8+i*21
 if(close&&fire>0){
 trim[i]??=prepare({...b,x,y})
 const first=sprites.length
 fringe(i,m,age,fire)
 // 5 post updraft, 6 lateral lintel, 7 wind-blown roof, 8 floor fire.
 const span=trim[i].span,scale=trim[i].scale
 const count=main?9:5
 for(let j=0;j<count;j++){
 const u=j/(count-1)-.5
 const q=main?x+(j-4)*2.3*1.16:x+span*(u+.027*sin(i*51+j*12.8))
 const k=i*71+j*13.49
 const power=(.35*fire+.65*wallFx.intensity)*clamp(age*.91-abs(u)*1.71)
 const h=main?4.45+1.24*sin(k*.19+1.3):3.07+.74*sin(k*2.76)
 for(let side of [-1,1]){
 if(gate&&abs(u)<.13)continue
 const seed=k+side*.36
 const wall=y+side*(main?6.72:street?5.25*scale:d*.51)
 const base=main?.972:trim[i].base+.07
 const r=(main?1.19:.99)*(.92+.19*cos(seed*2.79))
 const flow=power*(.81+.165*sin(seed*8.04))*(main&&j%4===1?.66:1)
 emit(q,wall,base+h*.5,r,h*.5,profiles[wallFx.profile],flow,seed)
 if(j%2===0||main&&j%4===3){
 const high=h*(.62+.17*sin(k+.5))
 emit(q+.71,wall+side*.17,base+.5*high,r*.72,.5*high,5,flow*.76,seed+6.74)
 }
 if(j<count-1){
 const step=main?2.668:span/(count-1)
 const heat=clamp(age*.68-abs(u)-.24)*power
 const under=main?y+side*8.04:wall+side*.155
 const length=step*(.38+.19*sin(seed*1.23))
 emit(q+step*.42,under,main?.51:base+.34,length,main?.56:.435,8,heat*.83,seed+9.36)
 if((main||street)&&(j%3!==1)){
 const edge=main?4.69:b.base+scale*3.98
 emit(q+step*.46,wall+side*(main?.48:.21),edge+.21,step*.59,.68,6,clamp((age-1.9)*.53)*flow*.83,seed+91.2)
 }
 }
 emit(q,wall,base+h*.32,r*1.9,h*.65,2,flow*.23,0)
 if(main){
 // Short vertical flames at individual feet of the veranda balustrade.
 const py=y+side*8.12
 emit(q+.34,py,1.17,.61,1.13,5,flow*(.59+.28*cos(k*1.51)),seed+29)
 emit(q+.34,py,.36,.68,.84,2,flow*.37,0)
 if(j%3!==1){
 const offset=.54*sin(k*91.3)+.17
 emit(q+offset,py+side*.076,2.46,.325,.573,5,flow*.69,seed+36)
 emit(q+offset,py+side*.094,2.13,.63,.417,2,flow*.64,0)
 }
 for(let b=0;b<9;b++){
 const f=(time*(.51+.093*cos(k+b))+b*.173+abs(k))%1
 const drift=.19*sin(11*f+k+b)+.07*cos(23*f+side)
 emit(q+.24*sin(b*23+k)+drift+.56*f*f,py+side*(.36+.23*sin(b+k)),.27+f*(3.98+1.31*sin(b+seed)),.016,.038+.024*f,3,flow*(1-f)*3.12,b+1)
 }
 }
 }
 if(roof>0){
 const base=b.base+(main?11.61-abs(u)*5.06:street?scale*(7.71-2.65*abs(u)):z*(1-.47*abs(u)))
 const height=h*(1.46+.46*sin(k*4.02))
 emit(q,y+sin(j)*1.2,base+.46*height,h*.69,height*.54,profiles[roofFx.profile],roof*power,k+.169)
 emit(q,y,base+.36*height,h*1.89,h*1.61,2,power*roof*.33,0)
 if(j%2===0)for(let side of [-1,1]){
 const edge=y+side*d*(.358+.037*cos(k))
 emit(q+.43*sin(k),edge,b.base+.7*z+h*.37,h*.45,h*.72,7,power*roof*.82,k+side)
 if(main)emit(q-1.35,edge+side*.58,8.97,1.97,1.33,6,power*roof*.73,k+side+12)
 }
 }
 }
 if(b.t){
 const c=cos(b.t),s=sin(b.t)
 for(let j=first;j<sprites.length;j++){
 const p=sprites[j],u=p[0]-x,v=p[1]-y
 p[0]=x+c*u+s*v;p[1]=y-s*u+c*v
 }}
 }else if(fire>.01){
 emit(x,y,b.base+z+1.25,2.1,3.2,7,fire,i)
 emit(x,y,b.base+z*.6,4,4,2,.47*fire,i)
 }
 // Rising puffs keep their age along the wind path and outlive a quenched surface.
 let elapsed=time-m.wet/10,steam=m.wet>=0&&elapsed<3.6
 for(let j=0;j<(main?3:1);j++)for(let k=0;k<15;k+=close?1:3){
 const f=((time*.079+k/15+i*.28+j*.19)%1),life=f*12.66
 let power=clamp((age-life)*.64)*clamp((1-f)*3.7)*clamp(f*22)
 if(stop>=0)power*=clamp((life+3-stop)/2)
 let size=(main?5.2:2.93)+(main?15:11)*f
 let height=life*(main?4.75:3.45)
 let u=x+(j-(main?1:0))*6.2+f*f*19+sin(phase*.23-f*12)*size*.32
 let v=y-f*f*40+cos(phase*.37-f*9)*size*.36
 emit(u,v,b.base+z*.62+height,size*1.14,size,.001+fire*clamp(1-2.85*f),power*(main?.53:street?.49:.59),j*53+k*.57+i*1.37)
 }
 if(steam&&m.steam>0){
 const a=sim.actors(time).find(a=>a.target===i)
 if(a)b.wetSide=((a.x-b.x)*-sin(b.t)+(a.y-b.y)*cos(b.t))<0?-1:1
 const side=b.wetSide||1
 for(let j=0;j<5;j++)emit(x+(b.gate?3.6:0)+sin(j*77)*1.5-side*sin(b.t)*d*.51,y-side*cos(b.t)*d*.51,b.base+1.3+elapsed*1.5+j*.35,1.4+elapsed,2+elapsed,-1,.58*m.steam,j+i)
 }
 }
 if(playing)fx.update(dt*rate,[.57,-1.24,0])
 const a=fx.instances()
 for(let j=0;j<a.length;j+=8)emit(a[j],a[j+1],a[j+2],a[j+3]*.72,a[j+3]*1.95,3,a[j+7],0)
 }
 function draw(matrix,from,yaw,pitch,reflection=false,opaque=null,sx=0,sy=0){
 const l=plume.loc,rx=-sin(yaw),ry=cos(yaw),z=reflection?-1:1
 let used=0
 for(let s of sprites){
 const dx=s[0]-from[0],dy=s[1]-from[1],dz=s[2]-from[2]
 s[8]=(dx*ry-dy*rx)*cos(pitch)+dz*sin(pitch)*z
 }
 sprites.sort((a,b)=>b[8]-a[8])
 for(let s of sprites){
 if((s[5]===4||s[5]===3&&s[7]!==0)&&s[8]>112)continue
 if(s[8]<.3||s[8]>610||reflection&&s[5]===3)continue
 if(abs(rx*(s[0]-from[0])+ry*(s[1]-from[1]))>1.46*s[8]+s[3])continue
 if(used+8>buf.length)throw Error("fire instance budget")
 for(let k=0;k<8;k++)buf[used++]=s[k]
 }
 if(!used)return
 gl.useProgram(plume.id);gl.uniformMatrix4fv(l.M,false,matrix);gl.uniform3f(l.rightAxis,rx,ry,0)
 gl.uniform3f(l.upAxis,-ry*sin(pitch)*z,rx*sin(pitch)*z,cos(pitch))
 gl.uniform3fv(l.fireEye,from)
 bind(14,gl.TEXTURE_3D,field);gl.uniform1i(l.curl,14)
 // The final pass already bound the visible surface depth at unit 1.
 // Other passes disable clipping and reuse the noise sampler. Unit 15 owns the city's print atlas.
 gl.uniform1i(l.opaqueZ,opaque?1:6);gl.uniform2f(l.fragScale,sx,sy)
 gl.uniform1f(l.clockF,time);bind(6,gl.TEXTURE_2D,atlas);gl.uniform1i(l.chaos,6)
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,used)
 const cull=gl.isEnabled(gl.CULL_FACE)
 gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.drawArraysInstanced(gl.TRIANGLES,0,36,used/8)
 gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.bindVertexArray(null)
 }
 function seek(t){
 time=clamp(t,0,98);fx.dispose();sources.clear();fx=astra.createFX({capacity:1800,seed:1582})
 advance(0)
 for(let i=0;i<Math.min(14,time*4);i++)fx.update(.25,[.57,-1.24,0])
 advance(0)
 }
 return {actors:()=>sim.actors(time),hot:()=>hot,near:p=>hot.some(a=>hypot(a.x-211-p[0],260-a.y-p[1])<140),ignite(id=sim.defaultId){sim.reset(id,waterAt===0);playing=true;seek(1)},nearest:(x,y)=>sim.nearest({x,y}).id,advance,draw,seek,sites:sim.sites,info,mark,report:()=>({...sim.report(),time,playing,waterAt,sprites:sprites.length,particles:fx.count,overflow:fx.dropped}),
 toggle(){playing=!playing},wet(){waterAt=waterAt===0?Infinity:0;seek(time)},reset(){playing=true;seek(0)},
 unlit(u){gl.uniform4fv(u['burnSites[0]'],new Float32Array(52));gl.uniform2fv(u['burnMark[0]'],new Float32Array(26))},
 lights(u){if(u.wallNoise){bind(6,gl.TEXTURE_2D,atlas);gl.uniform1i(u.wallNoise,6);gl.uniform1f(u.wallTime,time)}
 gl.uniform4fv(u['burnSites[0]'],info);gl.uniform2fv(u['burnMark[0]'],mark)}}
}
