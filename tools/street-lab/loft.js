 // Infill beneath the lifted main roof, above the unchanged lean-to.
 // Provide two frontage patterns over a shared structural frame.
 function storey(open){
   const w=5.26,front=4.64
   for(const y of [-4.59,front]){
     for(let i=0;i<6;i++){
       const x=-w+i*w/3
       sheet([x,y,0],[x,y,2.09],[x+w/3,y,2.09],[x+w/3,y,0],sample(4))
       post(x,y+.035,0,2.14,.136,.18,0)
     }
     post(w,y+.035,0,2.14,.136,.18,0)
     for(const z of [.14,1.95])rail(-5.39,5.39,y+.04,z,.18,.16,0)
   }
   for(const s of [-1,1]){
     const x=s*5.34
     for(let i=0;i<4;i++){
       const y=-4.59+i*2.32
       sheet([x,y,0],[x,y+2.32,0],[x,y+2.32,2.17],[x,y,2.17],sample(4))
       post(x,y,0,2.12,.118,.122,0)
     }
     for(const z of [.12,1.93])beam([x,-4.71,z],[x,4.8,z],.16,.153,0)
     for(let i=0;i<30;i++){
       const y=-4.52+i*.311
       beam([x,y,.42],[x,y+.306,.42],.092,.54,1,.004)
     }
     // Floor joists show under the projecting sill.
     for(let i=1;i<=6;i++){
       const a=s*i*.83
       beam([a,4.49,.39],[a,5.19,.39],.105,.14,0)
       beam([a,4.64,.09],[a,5.04,.34],.072,.086,1)
     }
   }
   for(const z of [.52,1.73])rail(-5.47,5.47,4.86,z,.51,.103,0)
   for(let j=0;j<6;j++){
     const x=(j-2.5)*w/3,slat=open?j===0||j===5:j!==1&&j!==4
     if(slat){
       for(let i=0;i<8;i++){
         const y=4.79+.009*(i%2)
         rail(x-.793,x+.793,y,.655+i*.137,.078,.136,1)
       }
       for(const u of [-.57,.57])post(x+u,4.85,.56,1.68,.069,.055,0)
     }else{
       sheet([x-.793,4.715,.55],[x-.793,4.715,1.69],[x+.793,4.715,1.69],[x+.793,4.715,.55],special(28),1.14,1.586)
       for(let k=-6;k<=6;k++)post(x+k*.12,4.83,.54,1.68,k%3?.04:.069,.085,0)
       for(const z of [.81,1.39])rail(x-.82,x+.82,4.78,z,.073,.047,0)
     }
   }
   if(open){
     rail(-3.64,3.64,5.23,1.07,.107,.096,0)
     rail(-3.64,3.64,5.16,.52,.241,.083,0)
     for(let i=-13;i<=13;i++)post(i*.266,5.21,.56,1.05,.045,.048,1)
     for(const s of [-1,1])panel(2.54*s,5.314,1.03,1.23,.94,s>0?25:26,.1)
   }
 }
 function partition(){
   for(const x of [-1.8,1.8])post(x,0,0,3.11,.124,.147,0)
   rail(-1.86,1.86,0,2.37,.18,.16,0)
   for(let i=0;i<14;i++)post(-1.69+i*.26,0,2.46,3.12,.042,.048,1)
   rail(-1.86,1.86,0,3.1,.15,.13,0)
   for(let i=0;i<14;i++)rail(-1.78,1.78,0,.083+.161*i,.06,.16,i<3?0:1)
   for(let i=-3;i<=3;i++)post(i*.52,.052,0,2.32,.033,.057,0)
   rail(-1.8,1.8,.064,.59,.083,.081,1)
 }
 define('weaverLoft',()=>storey(true))
 define('closedLoft',()=>storey(false))
 define('backRoom',partition)
 define('entryGable',()=>{
   // Ridge runs perpendicular to the street. The back intersects the
   // uninterrupted tiled lean-to. Close the front tympanum under the rafters.
   for(const sign of [-1,1]){
     roof(-1.48,1.09,1.93*sign,1.93,4.14,1.32,-sign,6,false)
     for(const x of [.07,.53,1.02])beam([x,0,5.33],[x,1.91*sign,4.036],.132,.134,0)
     beam([1.138,0,5.34],[1.138,sign*1.94,4.04],.121,.139,1)
     beam([1.063,0,4.11],[1.063,sign*.93,4.72],.109,.115,0)
     for(let j=0;j<8;j++){
       const a=j*.224,b=(j+1)*.224
       sheet([.993,sign*a,3.968],[.993,sign*b,3.968],[.993,sign*b,5.34-.664*b],[.993,sign*a,5.34-.664*a],sample(4))
     }
     for(let j=0;j<5;j++){
       const u=.185*(j+1)*sign
       post(1.044,u,4.16,5.32-.669*Math.abs(u),.05,.037,0)
     }
   }
   beam([1.064,-1.96,4.09],[1.064,1.96,4.09],.193,.164,0)
   post(1.124,0,4.02,5.34,.12,.146,1)
   rail(-1.53,1.23,0,5.53,.273,.18,3)
   round([-1.59,0,5.66],[1.29,0,5.66],.108,3,16)
   round([1.23,0,5.61],[1.34,0,5.61],.172,11,24)
 })
 for(const id of [4,8])attach(id,'entryGable',.08,5.83,0,90)
 for(const id of [2,3,5,7,10,11])attach(id,[3,5,7].includes(id)?'weaverLoft':'closedLoft',0,0,4.84,0)
 // Leave a passage to the back shelves on the opposite side of each shop.
 for(const id of [3,4,7,8])attach(id,'backRoom',[4,7].includes(id)?-3.21:3.21,-1.44,.421875,0)
