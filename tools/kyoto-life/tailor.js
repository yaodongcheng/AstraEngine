// Body space is metres, Z up, +Y forward. Each swept section has a shared UV seam.
// Keep the fine and distance patterns in the same units and bind pose.
export function tailor(lod=0,kind='person'){
 const {sin,cos,PI,exp,abs,hypot,max,min}=Math
 const V=[],I=[],tau=PI*2,rate=[1,.55,.28][lod],thin=lod===2
 const mix=(a,b,t)=>a+t*(b-a)
 function sheet(n,m,mat,bone,point,loop=true){
  n=max(loop?6:2,Math.round(n*rate))
  const k=V.length/12
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,t=j/m,e=.0002
   const p=point(u,t),a=point(loop?u-e:max(0,u-e),t),b=point(loop?u+e:min(1,u+e),t)
   const c=point(u,max(0,t-e)),d=point(u,min(1,t+e))
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=d[0]-c[0],Y=d[1]-c[1],Z=d[2]-c[2]
   const nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,L=hypot(nx,ny,nz)||1
   V.push(...p.slice(0,3),nx/L,ny/L,nz/L,p[3]??u,p[4]??t,mat,bone,p[5]??bone,p[6]??0)
   if(i&&j){let q=k+j*(n+1)+i;I.push(q-n-2,q-1,q,q-n-2,q,q-n-1)}
  }
 }
 // z, lateral radius, depth, x, y, adjacent joint, weight
 function cut(mat,bone,rows,n=26,pleat=0){
  sheet(n,rows.length-1,mat,bone,(u,t)=>{
   let v=t*(rows.length-1),i=min(rows.length-2,Math.floor(v)),a=rows[i],b=rows[i+1]
   const f=(k,d=0)=>mix(a[k]??d,b[k]??d,v-i),z=f(0),r=tau*u
   const fold=pleat*(.58*sin(9*r+z*5+sin(3*r))+.29*cos(15*r-z*8)+.26*cos(6*r+z*16))
   return [f(3)+(f(1)+fold)*sin(r),f(4)+(f(2)+fold)*cos(r),z,u,z,f(5,bone)===bone?bone:(a[5]??b[5]??bone),f(6)]
  })
 }
 function oval(m,b,x,y,z,w,d,h,n=16){
  const l=thin?4:lod?6:10
  cut(m,b,Array.from({length:l+1},(_,i)=>{const a=(i/l-.5)*3.135;return [z+h*sin(a),w*cos(a),d*cos(a),x,y]}),n)
 }
 function band(mat,bone,x,y,z,r,d,h){cut(mat,bone,[[z,r*.96,d*.96,x,y],[z+h*.15,r,d,x,y],[z+h*.9,r,d,x,y],[z+h,r*.96,d*.96,x,y]],26,.001)}
 if(kind!=='person'){
  function rod(a,b,r,m,link=0,sides=8){
   const delta=b.map((x,i)=>x-a[i])
   const unit=q=>q.map(x=>x/hypot(...q))
   const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X]
   const d=unit(delta),x=unit(cross(d,abs(d[2])<.91?[0,0,1]:[1,0,0])),y=cross(d,x)
   sheet(sides,3,m,link,(u,t)=>{
    const q=min(1,max(0,t*3-1)),h=r*min(1,.001+3*t,.001+3*(1-t))
    return a.map((v,i)=>v+delta[i]*q+h*(x[i]*cos(u*tau)+y[i]*sin(u*tau)))
   })
  }
  function load(x,y,z){
   cut(22,0,[[z,.13,.126,x,y],[z+.032,.18,.176,x,y],[z+.34,.18,.176,x,y],[z+.371,.156,.16,x,y],[z+.372,.001,.001,x,y]],28,.003)
   for(const h of [.066,.28])band(21,0,x,y,z+h,.188,.186,.03)
   rod([x-.15,y,z+.369],[x+.15,y,z+.369],.014,20)
  }
  if(kind==='stock')load(0,0,0)
  else{
   rod([-.63,1.23,.425],[.63,1.23,.425],.055,21)
   for(const s of [-1,1]){
    const x=.536*s
    sheet(48,10,20,1,(u,t)=>{
     const r=.389+.037*cos(t*tau)
     return [x+.04*sin(t*tau),1.23+r*cos(u*tau),.425+r*sin(u*tau)]
    })
    for(let j=0;j<12;j++){
     const r=tau*j/12
     rod([x,1.23,.425],[x,1.23+.386*cos(r),.425+.386*sin(r)],.016,20,1,6)
    }
    rod([s*.211,.29,.901],[s*.325,1.89,.462],.029,20)
    for(const v of [.77,1.77])rod([s*.396,v,.52],[s*.396,v,.98],.027,20)
    for(let h of [.64,.78,.91])rod([s*.395,.68,h],[s*.395,1.86,h],.033,20)
    for(let v of [1.02,1.45])load(s*.183,v,.57)
   }
   for(let j=0;j<9;j++)rod([-.426,.765+j*.124,.52],[.426,.765+j*.124,.52],.071,20,0,4)
  }
  return {v:new Float32Array(V),i:new Uint16Array(I)}
 }
 for(let side of [-1,1]){
  const l=side<0?3:6,a=side<0?9:12,x=side*.103
  // Straw sole, tabi, ankle wraps, gathered trousers.
  cut(7,l+2,[[0,.042,.111,x,.054],[.009,.054,.14,x,.06],[.029,.056,.136,x,.059],[.034,.048,.125,x,.06]],20)
  cut(6,l+2,[[.031,.05,.132,x,.055],[.059,.051,.128,x,.054],[.086,.046,.09,x,.022],[.115,.042,.056,x],[.148,.04,.044,x]],20)
  cut(3,l+1,[[.094,.045,.052,x],[.12,.049,.054,x],[.21,.057,.063,x],[.325,.066,.073,x],[.38,.075,.077,x]],18,.002)
  if(!thin)for(let i=0;i<5;i++)band(4,l+1,x,0,.123+i*.045,.051+i*.004,.057+i*.004,.009)
  cut(2,l,[[.324,.064,.069,x,0,l+1,1],[.349,.094,.083,x,0,l+1,1],[.38,.105,.105,x,-.013,l+1,.86],[.445,.095,.101,x,.011,l+1,.42],[.51,.095,.102,x],[.625,.108,.125,x],[.78,.115,.128,x],[.87,.102,.109,x,0,0,.7],[.94,.08,.09,x,0,0,1]],32,.009)
  const h=side*.275
  cut(0,a,[[.858,.052,.05,h,.034,a+1,1],[.873,.071,.075,h,.029,a+1,1],[.94,.083,.092,h,.018,a+1,1],[1.03,.085,.105,h,-.008,a+1,.84],[1.067,.089,.124,h,-.015,a+1,.46],[1.15,.093,.108,.25*side],[1.26,.092,.111,.232*side],[1.342,.09,.103,.205*side,0,1,.2],[1.395,.074,.087,.18*side,0,1,.6],[1.428,.032,.042,.146*side,0,1,1]],30,.006)
  band(4,a+1,h,.033,.862,.075,.077,.027)
  cut(5,a+1,[[.78,.033,.031,h,.059],[.838,.038,.04,h,.043],[.906,.046,.049,h,.028]],14)
  oval(5,a+2,h,.065,.766,.034,.048,.069)
  oval(5,a+2,h-side*.027,.099,.754,.017,.019,.045,10)
  if(!thin)for(let j=0;j<4;j++)oval(5,a+2,h-side*.009,.033+.021*j,.706+.005*abs(j-1),.015,.011,.044-.004*abs(j-1),8)
  oval(5,2,.082*side,-.002,1.549,.017,.023,.035)
 }
 cut(0,0,[[.604,.211,.14],[.619,.225,.148],[.71,.221,.155],[.846,.203,.146],[.947,.181,.128],[1.014,.175,.126]],48,.01)
 band(4,0,0,0,.603,.226,.15,.018)
 cut(5,1,[[1.34,.077,.082],[1.42,.062,.063],[1.53,.058,.064]],20)
 cut(0,1,[[.962,.172,.122],[1.048,.181,.124],[1.08,.187,.139],[1.107,.18,.13],[1.2,.198,.146],[1.302,.215,.143],[1.378,.212,.114],[1.417,.151,.09],[1.423,.067,.065]],48,.006)
 band(3,0,0,0,.953,.192,.14,.115)
 band(4,0,0,0,.985,.195,.144,.018)
 oval(3,0,.036,-.137,1.015,.087,.046,.052)
 // Two overlapping lapels and a narrow undyed inner collar.
 for(const s of [-1,1])for(const edge of [true,false]){
  sheet(8,13,edge?6:4,1,(u,t)=>{
   if(s<0)t=.61+t*.39
   const q=(u-.5)*(edge?.056:.042),x=s*(mix(-.103,.07,t)+q),z=1.055+t*.37+q*.21
   const y=(.148-.083*Math.pow(t,5))*Math.sqrt(max(.1,1-(x/.212)**2))+.004*(s+1)+(edge?.003:.007)+.004*sin(PI*u)
   return [x,y,z,u,t]
  },false)
 }
 // Knotted cord ends and overlapping front skirt.
 for(const side of [-1,1]){
  sheet(6,8,7,0,(u,t)=>[.045+t*side*.049+.005*sin(tau*u),.147+.027*t+.006*cos(tau*u),1.01-.139*t+.005*sin(t*8)],true)
 }
 sheet(20,8,13,0,(u,t)=>{
  const a=-.95+u*1.71+.17*t,w=.221-.042*t
  return [(w+.005)*sin(a),(.16-.015*t)*cos(a)+.006*sin(18*a+5*t),.62+.35*t+.022*sin(a*3),u,t]
 },false)
 // Face relief, UV projection, skull, swept hair, topknot.
 const profile=[[1.448,.019,.031,.047],[1.46,.045,.054,.036],[1.483,.065,.074,.02],[1.521,.077,.089,.006],[1.562,.084,.099,0],[1.608,.083,.101,-.002],[1.65,.077,.091,-.005],[1.69,.051,.055,-.015],[1.698,.005,.01,-.017]]
 sheet(72,[52,21,10][lod],1,2,(u,t)=>{
  const z=1.448+t*.25,r=tau*u
  let i=0;while(i<profile.length-2&&z>profile[i+1][0])i++
  const a=profile[i],b=profile[i+1],f=k=>mix(a[k],b[k],(z-a[0])/(b[0]-a[0]))
  const x=sin(r)*f(1),g=(w,h,dx,dz)=>exp(-((abs(x)-dx)**2/w**2+(z-dz)**2/h**2))
  let y=cos(r)*f(2)+f(3)
  if(cos(r)>0)y+=.021*g(.014,.017,0,1.535)+.015*g(.011,.039,0,1.557)+.006*g(.017,.013,.033,1.597)-.007*g(.021,.012,.033,1.573)+.008*g(.026,.019,.047,1.55)+.006*g(.026,.012,0,1.502)+.008*g(.019,.013,0,1.471)
  return [x,y,z,.5-x*5.18,(1.64-z)/.19]
 })
 sheet(52,thin?4:11,8,2,(u,t)=>{
  const r=u*tau,h=.5+.5*cos(r),base=1.473+.141*h+.039*h**9+.003*cos(5*r)
  const z=mix(base,1.711,t),k=Math.sqrt(max(.0003,1-((z-1.58)/.132)**2))
  const strand=.0013*sin(31*r+t*7)
  return [(k*.094+strand)*sin(r),(k*.119+strand)*cos(r)-.012,z,u,t]
 })
 oval(8,2,0,-.056,1.711,.035,.057,.036,22)
 band(7,2,0,-.046,1.689,.043,.054,.012)
 // Optional woven traveller's hat and tied parcel, selected per instance.
 cut(9,2,[[1.652,.254,.254],[1.661,.26,.26],[1.695,.182,.182],[1.771,.044,.044],[1.775,.002,.002]],48)
 band(10,2,0,0,1.65,.259,.259,.009)
 cut(11,1,[[.932,.132,.077,0,-.213],[.949,.198,.104,0,-.213],[1.21,.187,.106,0,-.213],[1.261,.132,.075,0,-.213],[1.27,.01,.007,0,-.213]],24,.007)
 band(12,1,0,-.217,1.047,.204,.116,.028)
 // Scale cup, bound ledger or rolled cloth. Grip pivots follow the right wrist.
 cut(14,14,[[.665,.04,.04,.218,.079],[.682,.074,.074,.218,.079],[.755,.09,.09,.218,.079],[.76,.081,.081,.218,.079],[.69,.06,.06,.218,.079],[.684,.001,.001,.218,.079]],20)
 band(15,14,.218,.079,.739,.091,.091,.011)
 cut(16,14,[[.707,.119,.02,.20,.104],[.721,.126,.033,.20,.104],[.822,.126,.033,.20,.104],[.83,.12,.023,.20,.104]],12)
 band(17,14,.20,.104,.757,.129,.036,.015)
 cut(18,14,[[.565,.053,.052,.219,.09],[.574,.056,.058,.219,.09],[.887,.056,.058,.219,.09],[.89,.05,.05,.219,.09]],18)
 band(19,14,.219,.09,.637,.058,.06,.016)
 return {v:new Float32Array(V),i:new Uint16Array(I)}
}
