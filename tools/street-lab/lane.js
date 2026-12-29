 // Individual stones embedded along the sloping banks of the four drains.
 // Mark each run with an irregular lip, rather than a continuous hard strip.
 const beforeDrain=idx.length
 function cobble(x,y,z,w,d,h,a){
   const c=cos(a),s=sin(a),m=19*32+Math.floor(5+rand()*23)
   const start=v.length/9
   put(x,y,z+h,0,0,1,.5,.5,m)
   for(let j=0;j<8;j++){
     const t=j*.785398,px=cos(t),py=sin(t)
     const size=.94+rand()*.15
     const u=w*(px===0?0:Math.sign(px)*abs(px)**.67)*size
     const l=d*Math.sign(py)*abs(py)**.67*size
     for(let r=0;r<3;r++){
       const k=[.71,1,.96][r]
       put(x+k*(u*c-l*s),y+k*(u*s+l*c),z+[h*.86,h*.34,-.058][r],
         (px*c-py*s)*(r?.87:.22),(px*s+py*c)*(r?.87:.22),r===0?.93:r===1?.59:.07,
         .5+.5*px,.5+.5*py,m)
     }
     const b=start+1+3*j,e=start+1+3*((j+1)%8)
     idx.push(start,b,e)
     for(let k=0;k<2;k++)idx.push(b+k,b+1+k,e+k,e+k,b+1+k,e+1+k)
   }
 }
 for(const [offset,from,to] of [[-3.2,-50.4,-39.15],[-2.19,-35.55,-27.87],[2.56,-40.6,-27.03],[-2.67,-14.79,-9.01]]){
   for(const direction of [-1,1]){
     let y=from
     while(y<to){
       const d=.092+.153*rand()
       y+=d
       const x=offset+(offset===-3.2?.019*(y+45):0)+direction*(.185+.032*rand())
       const h=bed.height(x,y)
       if(rand()>.16&&h>-.01)cobble(x,y,h,.056+rand()*.042,d,.024+rand()*.033,.19*(rand()-.5))
       y+=d+.013
     }
   }
 }
 stats.drain={triangles:(idx.length-beforeDrain)/3}
