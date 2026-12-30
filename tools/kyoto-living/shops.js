// Additional portable fittings for selected actual shops, in local frontage metres.
// Preserve all original pieces and reuse the R19 wood, iron, paper, glaze and cloth atlas.
const extraShopCounters=typeof paramsK!=='undefined'&&paramsK.has('craftRows')
function storeCraft(make,w){
 const {rail,post,beam,turn,round,sheet,sample}=w
 const paper=30,black=0,iron=6
 const shelf=(x,y,z,width,depth)=>rail(x-width/2,x+width/2,y,z,depth,.042,1,.005)
 const cord=(a,b,r=.008)=>round(a,b,r,7,6)
 function cupboard(x,y,z){
  for(const i of [-1,1]){
   post(x+i*1.152,y,z,z+1.984,.078,.58,black)
   post(x+i*.388,y,z+.32,z+1.898,.05,.53,black)
  }
  for(const h of [.115,.32,.844,1.346,1.86,1.945])shelf(x,y,z+h,2.41,.569)
  for(let j=0;j<8;j++)rail(x-1.14,x+1.14,y+.253,z+.228+j*.216,.037,.209,0)
  for(const i of [-1,0,1]){
   const u=x+i*.758
   rail(u-.36,u+.36,y-.246,z+.214,.067,.16,2)
   rail(u-.095,u+.095,y-.293,z+.213,.03,.016,iron)
  }
 }
 function bundle(x,y,z,variant){
  for(let j=0;j<(variant%2?3:5);j++){
   const h=z+.031+j*.055,l=.243+.021*sin(variant+j)
   rail(x-l,x+l,y,h,.316,.048,paper)
   rail(x-l-.004,x+l+.004,y,h+.024,.33,.009,variant%3?13:0,.001)
   for(const a of [-.15,.15])cord([x+a,y-.164,h-.023],[x+a,y-.16,h+.029],.005)
  }
 }
 for(let n=0;n<4;n++)make('r21case'+n,[1.36,.51,2.15],()=>{
  cupboard(0,0,0)
  for(let j=0;j<3;j++)for(const i of [-1,0,1]){
   const x=i*.757,h=[.344,.866,1.37][j],v=(i+2)*7+5*j
   if(n===3){
    for(let l=0;l<3;l++)for(let b=-1;b<=1;b++){
     const u=x+b*.231,z=h+.073+l*.154
     rail(u-.111,u+.111,-.043,z,.413,.142,1+(v+l)%2)
     rail(u-.052,u+.052,-.256,z+.026,.009,.045,paper,.001)
     turn(u,-.27,z-.018,[[0,.019],[.016,.016],[.016,0]],iron,8)
    }
   }else if(n===1){
    for(let s=0;s<3;s++){
     const u=x+(s-1)*.204,a=sample(29,((s+v*3)%9+.5)/9)
     round([u,-.216,h+.103],[u,.18,h+.103],.1,a,18)
     round([u,-.226,h+.103],[u,-.213,h+.103],.032,7,10)
     round([u,-.084,h+.103],[u,-.062,h+.103],.104,paper,18,.104,false)
    }
    for(const s of [-1,1])round([x+s*.11,-.187,h+.28],[x+s*.11,.2,h+.28],.105,sample(29,(s+2)*.21),18)
   }else if(n===2||v%3===0)bundle(x,-.03,h,v)
   else if(v%3===1)for(const s of [-1,1])w.jar(x+s*.163,-.021,h,.38+.045*s)
   else w.cask(x,.014,h,.213,.32)
  }
 })
 const desks=['rice','silk','books','herbs','inn','greens','smith','stable','fan']
 if(extraShopCounters)desks.push('rice-side')
 for(const name of desks){
  make('r21desk-'+name,[.52,.81,1.41],()=>{
   for(const x of [-.322,.322])for(const y of [-.555,.555]){
    post(x,y,0,.814,.085,.085,0)
    rail(-.32,.32,y,.199,.037,.062,1)
   }
   for(const x of [-.319,.319])beam([x,-.61,.606],[x,.61,.606],.064,.232,1,.005)
   for(let j=0;j<4;j++)shelf(0,-.51+j*.34,.778,.81,.338)
   for(const y of [-.597,.597]){
    rail(-.39,.39,y,.636,.052,.231,1)
    for(const x of [-.157,.157]){
     rail(x-.146,x+.146,y*1.049,.628,.023,.166,2)
     rail(x-.042,x+.042,y*1.082,.639,.025,.012,iron)
    }
   }
   if(name==='rice'||name==='rice-side'){
    // The proprietor stands on the opposite side in templates 8 and 56.
    const dir=name==='rice'?1:-1
    w.cask(dir*.113,-.317,.808,.247,.337)
    turn(dir*.113,-.317,1.12,[[0,.225],[.072,.138],[.086,0]],paper,24)
    for(const y of [-.474,-.179])turn(-dir*.259,y,.802,[[0,.098],[.115,.111],[.115,.092],[.09,.092],[.09,0]],2,10)
   }else if(name==='silk'){
    for(let i=0;i<5;i++){
     const y=i<3?-.546+i*.211:-.44+(i-3)*.211,h=i<3?.906:1.089
     round([-.318,y,h],[.318,y,h],.104,sample(29,(i+.33)/6),18)
     round([-.325,y,h],[.325,y,h],.036,1,10)
     round([.127,y,h],[.154,y,h],.106,paper,18,.106,false)
    }
   }else if(name==='greens'){
    for(const x of [-.195,.195]){
     turn(x,-.299,.81,[[0,.135],[.098,.183],[.101,.171],[.02,.12],[.02,0]],2,16)
     for(let j=0;j<7;j++)turn(x+(j?.106*cos(j*PI/3):0),-.299+(j?.106*sin(j*PI/3):0),.84,[[0,.047],[.071,.056],[.113,.041],[.138,.008]],x<0?sample(29,.37):paper,8)
    }
   }else if(name==='smith'){
    rail(-.25,.25,-.23,.888,.42,.149,iron)
    // Recess the cap under a separate iron blank. Preserve the tested
    // contact plane at 1.0165, including the thickness of the blank.
    rail(-.2,.2,-.23,.975,.33,.031,iron)
    rail(-.13,.205,-.23,1.0035,.071,.026,iron,.004)
    for(const sign of [-1,1]){
     const jaw=[.109+sign*.023,-.267,1.007]
     const pivot=[.197,-.357,1.042+sign*.006]
     round(jaw,pivot,.009,iron,7)
     round(pivot,[.339-sign*.021,-.525,1.081],.011,iron,7)
    }
    post(.197,-.357,1.028,1.062,.024,.024,iron)
    for(let i=0;i<4;i++)round([-.26,-.628+i*.048,.824],[.26,-.597+i*.048,.824],.021,iron,7)
   }else{
    if(name==='herbs'||name==='inn')for(const x of [-.17,.175])w.jar(x,-.289,.806,.331+.15*x)
    else if(name==='stable')w.cask(0,-.23,.801,.267,.361)
    else bundle(0,-.23,.806,0)
    shelf(0,0,.199,.579,.438)
    bundle(0,0,.221,1)
    if(name==='fan')for(let j=0;j<8;j++)round([0,-.298,1.126],[-.35+j*.1,-.562,1.126],.012,2,6)
   }
  })
 }
 make('r21lamp',[.34,.34,1.28],()=>{
  cord([0,0,1.21],[0,0,.51])
  for(let j=0;j<6;j++){
   const t=PI*j/3,q=t+PI/3
   const p=(a,z)=>[cos(a)*.172,sin(a)*.172,z]
   const a=p(t,.043),b=p(q,.043),c=p(q,.505),d=p(t,.505)
   sheet(a,b,c,d,paper,.18,.462)
   sheet(b,a,d,c,paper,.18,.462)
   round(a,d,.01,0,6)
   for(const z of [.04,.093,.465,.5])beam(p(t,z),p(q,z),.017,.02,0,.003)
  }
  for(const z of [.023,.508])turn(0,0,z,[[0,.19],[.021,.19],[.021,0]],0,6)
 })
 make('r21scroll',[.54,.19,1.77],()=>{
  const p=(x,z)=>[x,-.03-.034*sin(z*3),z]
  for(let i=0;i<20;i++){
   const z=.036+i*.072
   for(const [a,b,m] of [[-.402,.402,sample(29,.4)],[-.33,.33,paper]]){
    if(m===paper&&(i<3||i>16))continue
    const f=(a,z)=>{const v=p(a,z);if(m===paper)v[1]-=.009;return v}
    sheet(f(a,z),f(b,z),f(b,z+.072),f(a,z+.072),m,b-a,.072,0,i*.072)
   }
  }
  for(const z of [.032,1.474])round(p(-.46,z),p(.46,z),.021,0,9)
  for(const s of [-1,1])cord(p(.29*s,1.474),[0,0,1.635])
  // Ink pine branches, drawn with tapered strokes over the paper.
  for(let j=0;j<16;j++){
   const z=.32+j*.05,u=.064*sin(5*z)
   const ink=(x,h)=>{const v=p(x,h);v[1]-=.022;return v}
   round(ink(u,z),ink(.064*sin(5*z+.25),z+.05),.014-.0006*j,0,6)
   if(j%2){
    const t=j%4===1?1:-1,k=u+t*(.21-.006*j)
    round(ink(u,z),ink(k,z+.063),.008,0,5)
    for(let m=0;m<9;m++)round(ink(k,z+.061),ink(k+.062*sin(m*4),z+.094+.038*cos(m*4)),.008,0,4)
   }
  }
 })
}
function fitStore(n,type,set,x,y,a,s,base,put){
 const mark=({'米铺':0,'座':2,'大商家':2,'绢铺':1,'纸扇铺':2,'药铺':3,'旅宿':0,'马店':0,'铁匠铺':0})[n]??(!n&&type===7&&abs(y-471.06)<.12&&abs(x-266.73)<.12?0:null)
 // Existing 28 fronts have a garment rail and a screen through the
 // countertop. Type 60's rotated stock bin occupies the opposite edge.
 // Keep all three untouched. An extra counter needs 19 cm door clearance.
 const extra=mark==null&&extraShopCounters&&[1,8,56].includes(set)&&s<.96&&
  (n==='太秦米铺'?'rice':!n&&({0:'rice',1:'silk',4:'silk',7:'greens'})[type])
 if(mark==null&&!extra)return
 const t=a*PI/180,c=cos(t),v=sin(t),floor=base+.49*s-.045
 const furniture=(id,u,q,angle,f,w,d,h=0)=>{
  const X=x+s*(c*u-v*q),Y=y+s*(v*u+c*q)
  put(id,X,Y,angle-a,s*f,floor+h*s)
  if(w)blockKy(X,Y,a-angle,w*s*f,d*s*f)
 }
 if(extra){
  // On 0.84-scale type 1 façades the existing number 130 fitting leaves
  // no aisle at -1.96. Move only this new desk towards the proprietor.
  const station=({1:-1.79,8:1.26,56:1.12})[set],dir=set===1?-1:1
  const model=extra==='rice'&&dir>0?'rice-side':extra
  const id='K'+Math.round((x-211+4000)*100)+'-'+Math.round((260-y+3000)*100)
  const jobs=(shopSites.workbenches??=new Map())
  jobs.set(id,{station,kind:extra,dir,model})
  furniture('r21desk-'+model,station,2.13,180,1,.82,1.33)
  return
 }
 const right=set===28
 const line=right?-1.13:set===60?-1.78:set===1?-.86:.05
 const bay=right?2.37:2.29
 furniture('r21case'+mark,line,-3.888,0,1,2.385,.58)
 furniture('r21case'+(mark===3?3:mark===1?1:0),bay,-3.82,0,.94,2.385,.58)
 furniture('r21scroll',-3.248,-4.318,0,1,0,0,.515)
 const stock=({'米铺':'rice','绢铺':'clothRack','座':'scales','大商家':'books','纸扇铺':'books','药铺':'pottery','旅宿':'bench','铁匠铺':'forge'})[n]||(!n?'greens':'bench')
 const [w,d]=({rice:[2.31,1.01],clothRack:[2.98,1],bench:[3.26,.9],forge:[3.14,2.04]})[stock]||[2.24,.83]
 const size=n==='米铺'?.78:n==='铁匠铺'?.71:.85
 const desk=({'米铺':'rice','座':'books','大商家':'books','绢铺':'silk','纸扇铺':'fan','药铺':'herbs','旅宿':'inn','马店':'stable','铁匠铺':'smith'})[n]||'greens'
 const station=({1:-1.96,28:-.58,60:-.56,8:1.26,56:1.12})[set]
 // Face the uncluttered half (+local Y) towards the street at b.at(station,2.47).
 furniture('r21desk-'+desk,station,2.13,180,1,.82,1.33)
 furniture(stock,3.69,n==='米铺'?1.06:1.52,-90,size,w,d)
 // Leave the passage to the side counter and the longitudinal sleeping bay clear.
 if(set!==28)furniture(n==='米铺'?'measure':mark===1?'clothRack':mark===3?'pottery':'books',-3.86,1.14,90,.84,2.28,.84)
 const u=set===28?-2.86:set===60?-2.72:1.47
 furniture('r21lamp',u,1.35,0,1,0,0,2.041)
 // A smaller lamp over the rear sleeping bay stays lit after closing.
 const back=set===28?-2.04:line+.62,q=-1.83
 furniture('r21lamp',back,q,0,.94,0,0,2.085)
 return [s*(c*u-v*1.35)+x-211,260-y-s*(v*u+c*1.35),floor+2.305*s,
  s*(c*back-v*q)+x-211,260-y-s*(v*back+c*q),floor+2.34*s]
}
