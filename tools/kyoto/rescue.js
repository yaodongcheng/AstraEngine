// One instanced skin batch. Local x follows the shoulders, +y faces forward.
function makeBrigade(gl,program,burn,ground,ik){
 const shader=program(`
 layout(location=0)in vec4 startR;
 layout(location=1)in vec4 axisR;
 layout(location=2)in vec4 rightA;
 layout(location=3)in vec4 tint;
 uniform mat4 vp;uniform float pulse;uniform vec4 lightsF[13];
 out vec3 rgb;out vec3 uvw;flat out float kind;
 void main(){
 int k=gl_VertexID%12;
 float ang=(float(gl_VertexID/12)+float(k==2||k==4||k==5||k==8||k==11))*6.28318531/16.;
 float t=float(k==1||k==3||k==4||k>=9);
 vec3 z=normalize(axisR.xyz),x=rightA.xyz,y=cross(z,x);
 float radius=mix(startR.w,axisR.w,t);
 vec3 ring=x*cos(ang)+y*sin(ang)*rightA.w;
 vec3 pos=startR.xyz+t*axisR.xyz+ring*radius*float(k!=6&&k!=9);
 vec3 N=k>=6?z*(2.*t-1.):normalize(x*cos(ang)+y*sin(ang)/rightA.w+z*(startR.w-axisR.w)/length(axisR.xyz));
 kind=tint.w;
 if(kind==0.&&radius>.076&&k<6){
 float fold=sin(ang*7.+startR.z*5.)*.006+.003*cos(ang*5.+t);
 pos+=ring*fold;
 }
 float fire=0.;
 for(int j=0;j<13;j++){
 vec2 delta=lightsF[j].xy-pos.xy;
 fire=max(fire,lightsF[j].w*max(0.,1.-dot(delta,delta)/400.));
 }
 fire*=pulse;
 float lit=.48+.42*max(0.,dot(N,vec3(.63,-.51,.58)))+.17*N.z;
 rgb=tint.rgb*lit+vec3(1.,.34,.083)*fire*max(0.,N.y+.27*N.z)*(.19+tint.rgb);
 if(kind==2.)rgb=mix(vec3(.48,.55,.61),vec3(1.,.94,.79),.56+.43*N.z)+.11*N.y;
 if(kind==3.)rgb=tint.rgb;
 uvw=vec3(ang,t*length(axisR.xyz),radius);if(kind==4.)uvw.xy=vec2(cos(ang),sin(ang))*float(k!=6&&k!=9);
 gl_Position=vp*vec4(pos,1.);
 }`,`
 in vec3 rgb;in vec3 uvw;flat in float kind;out vec4 result;
 void main(){
 float grain=sin(uvw.x*32.+sin(uvw.y*41.)*.8);
 float tone=kind==1.?(.91+.075*grain-.27*smoothstep(.92,.99,cos(uvw.x*16.))):kind==0.?(.964+.036*sin(uvw.x*12.+uvw.y*7.)):1.;
 vec2 g=gl_FragCoord.xy;
 float noise=fract(52.982*fract(dot(g,vec2(.06711,.00583))));
 float pleat=sin(uvw.x*12.+uvw.y*5.+.6*sin(uvw.x*5.));
 if(kind==0.)tone*=.94+.105*pleat+.058*sin(uvw.x*21.+uvw.y*8.)+.086*(noise-.5)+.025*sin(uvw.y*246.);
 float a=1.;
 if(kind==2.)a=.27+.36*noise;
 if(kind==4.)a=.5*(1.-smoothstep(.1,1.,length(uvw.xy)));
 result=vec4(kind==4.?vec3(.012):rgb*tone,a);
 }`)
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),data=new Float32Array(16*9600)
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(let k=0;k<4;k++){gl.vertexAttribPointer(k,4,gl.FLOAT,false,64,k*16);gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}
 gl.bindVertexArray(null)
 const ink=[.078,.062,.063],hair=[.089,.078,.075],skin=[.71,.475,.316],cord=[.61,.468,.297],rice=[.86,.8,.66],iron=[.22,.204,.175],cedar=[.63,.397,.211],water=[.61,.82,.87]
 const robes=[[.17,.285,.402],[.5,.215,.136],[.29,.341,.215],[.32,.234,.265],[.61,.414,.208],[.225,.322,.33]]
 const mix=(a,b,u)=>a+(b-a)*u,s=v=>clamp(v)**2*(3-2*clamp(v))
 const pt=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
 let ox,oy,oz,dx,dy,used
 function tube(a,b,r,q,c,h=1,k=0){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],l=hypot(u,v,w)
 if(l<.00001)return
 let nx=1-u*u/(l*l),ny=-v*u/(l*l),nz=-w*u/(l*l),d=hypot(nx,ny,nz)
 if(d<.001){nx=0;ny=1;nz=0;d=1}
 data.set([ox+a[0]*dy+a[1]*dx,oy+a[0]*dx-a[1]*dy,oz+a[2],r,u*dy+v*dx,u*dx-v*dy,w,q,(nx*dy+ny*dx)/d,(nx*dx-ny*dy)/d,nz/d,h,c[0],c[1],c[2],k],used);used+=16
 }
 function band(a,b,r,c,h=1,k=0){tube(a,b,r,r,c,h,k)}
 function actor(a,t){
 const {id:j,x:u,y:v,angle:A,moving,draw,impact}=a,phase=a.stride*3.39
 ox=u-211;oy=260-v;oz=ground(ox,oy);dx=cos(A);dy=sin(A)
 const robe=robes[j%robes.length],trim=j%2?cord:rice,pants=[.162,.173,.185]
 const d=t-draw,cast=a.mode==='aim'||a.mode==='recover'?t-impact:-10
 const drawIn=s(d/.7)-s((d-2.6)/.75),dip=s((d-.76)/.68)-s((d-1.57)/.83)
 const swing=s((cast+1.53)/.71)-s((cast-.04)/.32),tip=s((cast+.96)/.44)-s((cast+.1)/.25)
 const bend=.19*drawIn+.1*dip+.19*swing+.1*moving
 const h=.87-.103*drawIn-.065*swing+moving*.044*cos(phase*2),lean=bend+.018*sin(t*3+j)
 const hips=[0,0,h],chest=[0,lean,h+.448-.45*bend],neck=[0,lean+.012,chest[2]+.056]

 for(let side of [-1,1]){
 const stride=side*sin(phase)*moving,lift=max(0,side*cos(phase))*moving
 const ankle=[side*.106,.352*stride+.077*side*swing,.092+lift*.19]
 const a=[side*.098,0,h],k=ik(a,ankle,[side*.18,.48,.54],.438,.425).joint
 const foot=(y,z)=>[ankle[0],ankle[1]+y,ankle[2]+z]
 tube(a,k,.107,.09,pants);tube(k,pt(k,ankle,.32),.1,.063,pants)
 tube(pt(k,ankle,.31),ankle,.065,.042,ink)
 for(let r of [.34,.42,.81])band(pt(k,ankle,r),pt(k,ankle,r+.045),.069-r*.021,cord)
 band(foot(-.066,-.061),foot(.169,-.061),.052,cord,.36)
 tube(foot(-.048,-.018),foot(.15,-.035),.059,.049,ink,.68)
 for(let b of [-1,1])band(foot(.124,.003),[ankle[0]+b*.047,ankle[1]+.018,ankle[2]-.035],.011,cord)
 }
 band([0,-.07,.018],[0,-.07,.021],.305,[.011,.008,.005],1.73,4)
 const hem=[0,.012,h-.265]
 tube(hem,hips,.241,.172,robe,.84);band(hem,[0,.012,h-.245],.242,ink,.84)
 tube(hips,chest,.175,.205,robe,.667)
 tube(chest,neck,.206,.089,robe,.685)
 for(let side of [-1,1]){
 const a=[side*.076,lean+.081,neck[2]],b=[-side*.105,.153+lean*.28,h+.102]
 const mid=pt(a,b,.51);mid[1]+=.037;band(a,mid,.017,trim);band(mid,b,.017,trim)
 }
 band(hips,pt(hips,chest,.23),.19,ink,.83)
 band(pt(hips,chest,.08),pt(hips,chest,.14),.194,cord,.84)
 for(let b of [-1,1])tube([0,-.15,h+.055],[b*.077,-.202,h-.128+.028*b],.048,.034,trim,.59)
 const head=(x,y,z)=>[x,lean+y+.041+z*bend,neck[2]+z-y*bend]
 band(head(0,0,-.05),head(0,0,.092),.066,skin)
 tube(head(0,.021,.043),head(0,.012,.116),.062,.103,skin,1.06)
 tube(head(0,.012,.116),head(0,.002,.21),.103,.098,skin,1.06)
 tube(head(0,-.041,.079),head(0,-.041,.203),.087,.109,hair,.89)
 tube(head(0,-.01,.183),head(0,-.022,.255),.116,.09,hair,1.1)
 tube(head(0,-.022,.255),head(0,-.046,.277),.09,.045,hair)
 tube(head(0,-.066,.248),head(0,-.119,.314),.032,.05,hair)
 band(head(0,-.006,.164),head(0,-.011,.202),.115,trim,1.117)
 for(let b of [-1,1]){
 band(head(b*.099,.002,.095),head(b*.105,.001,.143),.018,skin)
 band(head(b*.024,.113,.137),head(b*.06,.098,.142),.005,ink)
 band(head(b*.021,.113,.152),head(b*.066,.094,.158),.005,hair)
 tube(head(0,-.138,.182),head(b*.052,-.176-.088*moving,.057+b*.026+.036*sin(t*11+b)),.021,.014,trim,.57)
 }
 tube(head(0,.118,.108),head(0,.115,.151),.016,.006,skin)
 band(head(-.022,.107,.082),head(.022,.107,.082),.004,iron)

 // Roped wooden pail. Clear the coping before moving sideways.
 const carry=.31+.033*cos(phase)*moving,lift=s(d/.32)-s((d-3.05)/.38)
 const bx=carry*(1-drawIn)*(1-swing),by=mix(mix(.11+.079*sin(phase)*moving,.89,drawIn),.36+.42*tip,swing)
 const bz=.543+.052*moving*cos(phase*2)+.37*lift-.71*dip+swing*(.26+.51*tip)
 const theta=1.66*tip+.076*sin(phase)*moving
 const P=(a,b,c)=>[bx+a,by+b*cos(theta)+c*sin(theta),bz-b*sin(theta)+c*cos(theta)]
 tube(P(0,0,0),P(0,0,.282),.139,.175,cedar,1,1)
 for(let z of [.027,.204,.271])band(P(0,0,z),P(0,0,z+.018),.144+z*.127,z>.25?cord:iron)
 band(P(0,0,.282),P(0,0,.286),.153,(a.full||a.mode==='fill'&&d>1.5)&&cast<-.52?water:ink,1,3)
 for(let b of [-1,1])band(P(b*.168,0,.181),P(b*.121,0,.431),.012,cord)
 band(P(-.132,0,.431),P(.132,0,.431),.017,cedar)
 const grip=pt(P(.056,0,.429),[.063,.53,1.21-.175*dip],drawIn)
 if(drawIn>.01){
 const wheel=[0,.89,2.11]
 band(P(0,0,.431),wheel,.011,cord);band(wheel,grip,.012,cord)
 band(grip,[.034,.411,.89-.16*dip],.012,cord)
 }
 for(let side of [-1,1]){
 const shoulder=[side*.19,lean,chest[2]-.009]
 const free=[-.276,.144+.327*sin(phase)*moving,h+.044+.105*moving]
 const hand=side>0?grip:pt(pt(free,[-.045,.48,1.12+.14*sin((Number.isFinite(d)?d:0)*8)],drawIn),P(-.128,0,.09),swing)
 const elbow=ik(shoulder,hand,[side*.59,-.14,h-.02],.32,.31).joint
 tube(shoulder,elbow,.087,.105,robe)
 tube([side*.127,lean,chest[2]-.011],[side*.208,lean,chest[2]-.035],.081,.092,robe)
 tube([side*.206,lean,chest[2]-.033],[side*.257,lean,chest[2]-.047],.092,.056,robe)
 tube(elbow,pt(elbow,hand,.34),.106,.081,robe)
 band(pt(elbow,hand,.3),pt(elbow,hand,.385),.085,trim)
 tube(pt(elbow,hand,.35),hand,.057,.036,skin)
 band(hand,[hand[0],hand[1]+.053,hand[2]-.009],.047,skin)
 }
 // World-space parabolas meet the wall at the same instant as the water reaction.
 if(cast>-.81&&cast<.77){
 const start=[0,.991,1.295],end=[0,3.73,1.21]
 for(let k=0;k<268;k++){
 const seed=sin(k*249.2),side=cos(k*121.83),life=cast+.78-k*.00136
 if(life<0)continue
 function jet(a){
 const p=pt(start,end,a)
 p[0]+=side*a*.53;p[1]+=seed*a*.16;p[2]+=a*(1-a)*(3.3+seed)+seed*a*.51
 return p
 }
 const r=.008+.014*(.5+.5*side)
 if(life<.78)tube(jet(max(0,(life-.033)/.78)),jet(life/.78),r*.6,r,water,1,2)
 else {
 const a=life-.78,p=jet(1)
 const splash=t=>[p[0]+t*side*1.66,p[1]-t*(1+seed),p[2]+t*seed*2-6*t*t]
 if(a<.45&&splash(a)[2]>.09)tube(splash(a),splash(a+.027),.013,r*.72,water,1,2)
 }
 }
 }
 }
 return (eye,matrix)=>{
 const {time,waterAt}=burn.report()
 if(waterAt!==0)return
 used=0
 for(const a of burn.actors())if((a.travel>0||a.mode!=='idle')&&hypot(a.x-211-eye[0],260-a.y-eye[1])<110)actor(a,time)
 if(!used)return
 gl.useProgram(shader.id);gl.uniformMatrix4fv(shader.loc.vp,false,matrix)
 gl.uniform4fv(shader.loc['lightsF[0]'],burn.info)
 gl.uniform1f(shader.loc.pulse,clamp(burn.report().burning*.2)*(.76+.13*sin(time*8)))
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,used)
 const cull=gl.isEnabled(gl.CULL_FACE)
 gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.drawArraysInstanced(gl.TRIANGLES,0,16*12,used/16)
 gl.disable(gl.BLEND);gl.bindVertexArray(null);if(cull)gl.enable(gl.CULL_FACE)
 }
}
