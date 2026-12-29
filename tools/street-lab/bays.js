 // Local x follows the ridge, +y faces the street. All attachments use
 // the same mesh, depth, collision and camera queries as the donor shop.
 const {sheet,sample,roof}=kit
 const special=n=>7168+31*32+n
 function lattice(interior){
   const w=interior?1.78:1.32,h=interior?2.30:1.58
   for(let s=0;s<2;s++){
     const a=(s-1)*w,b=a+w,y=s*.055
     sheet([a,y,0],[a,y,h],[b,y,h],[b,y,0],special(interior?29:28),h,w)
     for(let i=0;i<=6;i++){
       const t=i===0||i===6?.052:.019
       post(a+w*i/6,y+.019,0,h,t,t,1,.002)
     }
     for(let j=0;j<=8;j++){
       const t=j===0||j===8?.068:.019
       rail(a,b,y+.028,h*j/8,.025,t,1,.002)
     }
     if(interior){
       for(let i=0;i<3;i++)rail(a,b,y+.043,.054+i*.103,.026,.102,0)
       post(b-.075,y+.066,.94,1.08,.033,.019,16,.002)
     }
   }
   for(const x of [-w,0,w])post(x,.036,-.074,h+.08,.084,.16,0)
   for(const z of [-.04,h+.04])rail(-w-.09,w+.09,.036,z,.205,.081,0)
   if(interior){
     for(const x of [-w,0,w])post(x,-.109,-.43,2.57,.098,.265,0)
     for(const z of [-.07,h+.07])rail(-w-.09,w+.09,-.124,z,.318,.084,0)
   }
   if(!interior){
     // Outboard sill and a second, deeper lattice on the street face.
     rail(-w-.11,w+.11,.117,-.095,.371,.047,1)
     for(let i=-8;i<=8;i++)post(i*w/8,.198,-.05,h+.03,.046,.078,0)
     for(const z of [.12,h-.13])rail(-w-.06,w+.06,.17,z,.085,.052,1)
   }
 }
 function vent(){
   // A small tiled ridge monitor straddles the existing roof.
   for(const s of [-1,1]){
     roof(-1.72,1.72,s*1.08,1.08,1.39,.48,-s,4,false)
     rail(-1.69,1.69,s*.97,1.235,.157,.16,0)
     for(let i=0;i<6;i++)rail(-1.4,1.4,s*.64,.46+i*.132,.113,.077,1)
     for(const x of [-1.4,0,1.4])post(x,.64*s,-.43,1.39,.107,.14,0)
     for(let j=0;j<8;j++)beam([s*1.38,-.64,-.29+.2*j],[s*1.38,.64,-.29+.2*j],.067,.202,0)
     for(let j=0;j<4;j++)rail(-1.39,1.39,s*.62,-.29+.2*j,.094,.201,0)
     for(let i=-3;i<=3;i++)beam([i*.52,0,1.68],[i*.52,s*1.07,1.21],.078,.093,1)
   }
   rail(-1.91,1.91,0,1.951,.25,.194,3)
   round([-1.98,0,2.045],[1.98,0,2.045],.101,3,16)
 }
 function shades(dye){
   // Split cotton awning. A bowed span with individual seams and rolled hem.
   const w=3.08
   for(let i=-1;i<=1;i++){
     post(i*w/2,-.29,.19,.77,.074,.091,0)
     round([i*w/2,1.01,-.41],[i*w/2,-.29,.58],.017,7,8)
     beam([i*w/2,-.35,.23],[i*w/2,1.04,-.41],.062,.075,0)
     beam([i*w/2,-.24,.42],[i*w/2,.91,-.39],.042,.045,1)
   }
   for(let i=0;i<6;i++){
     const left=(i/6-.5)*w
     for(let k=0;k<=8;k++)for(let j=0;j<=15;j++){
       const t=k/8,u=Math.min(j/12,1),v=Math.max(0,(j-12)/3)
       const drop=.27+.041*sin(1.9*i)+.021*sin(PI*t)
       const x=left+t*(w/6-.007),y=1.04*u-.29*(1-u)+.029*sin(PI*v)+.019*v*sin(t*7+i)
       const z=.304-u*.65-.117*sin(PI*u)-v*drop-.026*sin(PI*t)
       const n=j<12?[.13*cos(PI*t),.49+.28*cos(PI*u),1]:[-.093*cos(t*7+i),1,.09]
       const a=vert([x,y,z],n,t,j/15,special(dye))
       if(k&&j)face(a-17,a-1,a,a-16)
     }
   }
   round([-1.62,1.04,-.401],[1.62,1.04,-.401],.046,1,14)
   rail(-1.61,1.61,-.29,.26,.083,.115,0)
 }
 function yard(){
   // A shallow return at the edge of a side court. Woven reed, bound to uprights.
   for(const x of [-1.47,0,1.47]){
     turn(x,0,0,[[0,.123],[.14,.116],[.17,.08]],5,10)
     round([x,0,.12],[x,0,1.78],.055,1,12)
     for(const h of [.35,1.28,1.55])for(let j=0;j<3;j++)
       turn(x,0,h+.023*j,[[0,.06],[.01,.068],[.022,.061]],7,10)
   }
   for(let i=0;i<26;i++){
     const x=(i-12.5)*.112
     round([x,-.065,.135],[x+.013*sin(i),-.065,1.56+.06*cos(i)],.039,7,7)
   }
   for(const z of [.35,1.28,1.55])round([-1.59,-.014,z],[1.59,-.014,z],.036,1,9)
 }
 function workbench(pottery){
   const z=.65
   for(const x of [-.93,.93])for(const y of [-.36,.36])post(x,y,0,z,.094,.086,0)
   for(const y of [-.34,0,.34])rail(-1.13,1.13,y,z-.035,.337,.07,1)
   for(const y of [-.36,.36])rail(-1,1,y,.13,.066,.087,1)
   if(pottery){
     // Hand wheel, unfinished cup and a trimming wire with wooden handles.
     turn(-.42,0,z,[[0,.28],[.08,.27],[.08,.086],[.23,.086],[.23,.37],[.28,.37],[.28,0]],0,32)
     turn(-.42,0,z+.28,[[0,.1],[.045,.112],[.14,.157],[.195,.151],[.195,.13],[.062,.102],[.055,0]],30,28)
     for(let j=0;j<4;j++)turn(.27+j%2*.43,-.22+.39*(j>>1),z,[[0,.081],[.04,.1],[.13,.152],[.17,.158],[.17,.141],[.04,.072],[.04,0]],30,21)
     for(const x of [-.97,-.8])round([x,.03,z+.017],[x,.31,z+.017],.018,2,10)
     round([-.97,.05,z+.017],[-.8,.05,z+.017],.005,16,7)
   }else{
     for(let i=0;i<4;i++)roll(.86-.206*i,.08,z+.097,.096,.72,i*4+1)
     for(let j=0;j<6;j++){
       const x=-.95+.159*j
       turn(x,.28,z,[[0,.063],[.03,.063],[.03,.021],[.31,.021],[.31,.063],[.34,.063],[.34,0]],2,16)
       turn(x,.28,z+.04,[[0,.046],[.02,.061],[.245,.061],[.26,.046]],28,20)
     }
     rail(-1.03,-.055,-.32,z+.013,.076,.026,2)
     for(let i=0;i<23;i++)beam([-.99+.04*i,-.354,z+.027],[-.99+.04*i,i%5?-.337:-.298,z+.027],.005,.002,16)
     sheet([-1,-.23,z+.001],[0,-.23,z+.001],[0,.12,z+.001],[-1,.12,z+.001],special(25))
   }
 }
 define('clayVent',vent)
 define('sidePaper',()=>lattice(true))
 define('streetPaper',()=>lattice(false))
 define('teaShade',()=>shades(26))
 define('blueShade',()=>shades(25))
 define('reedWall',yard)
 define('clothTable',()=>workbench(false))
 define('wheelTable',()=>workbench(true))
 for(const id of [1,5,7,8,10])attach(id,'clayVent',id===7?-1.66:id===8?1.6:0,0,7.55,0)
 for(const id of [1,2,3,4,5,7,8,9,10,11]){
   const side=[3,8,10].includes(id)?-1:1
   attach(id,'streetPaper',-side*3.78,4.61,1.58,0)
   if([2,3,4,7,8,10].includes(id))attach(id,'sidePaper',-side*4.94,1.55,.86,-90*side)
   if([3,4,7,8].includes(id)){
     attach(id,id<=4?'clothTable':'wheelTable',-side*3.4,1.35,.421875,-90*side)
   }
 }
 // Keep the rear rail clear of the front lanterns (up to 6.25 m).
 for(const id of [3,4,7,9])attach(id,id===7?'teaShade':'blueShade',id===3?3.48:-3.48,6.72,3.21,0)
 for(const id of [8,10])attach(id,'teaShade',3.46,6.72,3.21,0)
 // Keep a walkable gap. The corner is recessed from the travel lane.
 attach(8,'reedWall',-7.11,4.19,0,0)
 attach(8,'reedWall',-8.58,2.72,0,90)
 attach(7,'reedWall',-7.36,3.72,0,0)
 attach(7,'reedWall',-8.83,2.25,0,90)
