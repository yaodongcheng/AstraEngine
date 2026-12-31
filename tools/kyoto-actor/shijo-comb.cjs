// Hair guide families, in the same bind-space millimetres as shijo-locks.
// Each column follows one lock from the part, over the temple, toward the tie.
module.exports=function comb({curve,grid,rand}){
 const pi=Math.PI
 for(const side of [1,-1]){
  const long=side===1
  const guides=[
   long?[[-22,104,1597],[-13,115,1592],[9,121,1580],[33,116,1565],[55,105,1555],[68,85,1543],[75,58,1540],[78,22,1532]]:
    [[22,104,1597],[30,109,1594],[44,108,1582],[56,104,1570],[65,97,1558],[73,84,1554],[75,58,1548],[79,31,1542]],
   [[-22*side,111,1614],[long?-5:35,122,1601],[long?20:51,125,1589],[long?48:65,115,1573],[70,99,1559],[80,78,1549],[82,55,1540],[78,27,1535]],
   [[-21*side,114,1634],[long?6:42,124,1621],[long?40:64,121,1601],[long?69:80,104,1580],[86,82,1554],[93,59,1527],[93,34,1492],[85,16,1461]],
   [[-21*side,91,1659],[long?14:49,107,1648],[long?56:74,102,1624],[82,83,1595],[96,62,1564],[103,39,1533],[102,9,1495],[86,-25,1459]],
   [[-19*side,54,1680],[long?25:51,70,1670],[66,68,1645],[91,53,1612],[102,33,1571],[108,11,1523],[96,-37,1476],[59,-71,1440]],
   [[-15*side,5,1689],[long?33:50,21,1680],[73,22,1648],[96,12,1613],[105,-8,1564],[99,-43,1519],[77,-74,1475],[31,-98,1431]],
   [[-10*side,-38,1672],[32,-34,1669],[68,-39,1648],[87,-52,1611],[90,-65,1571],[81,-82,1527],[58,-97,1476],[14,-104,1428]],
   [[-5*side,-69,1641],[21,-78,1641],[43,-89,1621],[56,-96,1590],[62,-101,1554],[52,-108,1508],[29,-109,1460],[4,-104,1423]]
  ]
  const count=long?34:29
  // The underlay is continuous at the part. Overlay bands lift off it
  // with different radii and slightly different comb directions.
  for(let k=-1;k<count*2;k++){
   const base=k===-1,fine=k>=count
   const mid=base?.5:((k%count)+.23+rand()*.54)/count
   const width=base?1:(fine?.16+rand()*.48:1.25+rand()*.69)/count
   const lift=base?-1:fine?3+rand()*3:rand()*3
   const twist=(rand()-.5)*.083,phase=rand()*6.28
   const length=base?1:.76+.24*rand()
   const controls=Array.from({length:8},(_,j)=>guides.map(path=>path[j]))
   grid(base?42:fine?2:4,32,(u,t)=>{
    const f=t*length,bow=Math.max(0,Math.sin(pi*f))
    const s=mid+(u-.5)*width*(base?1:1-.985*Math.pow(t,3))+(base?0:twist*bow*Math.sin(f*4+phase))
    const p=curve(controls.map(c=>{
     if(s>=0&&s<=1)return curve(c,s)
     const edge=s<0?0:7,inside=edge===0?1:6
     return c[edge].map((a,i)=>a+Math.abs(s-edge/7)*3.5*(a-c[inside][i]))
    }),f)
    const raise=lift+Math.sin(pi*u)*(base?0:1.1)+1.45*Math.sin(s*31+f*5)+.73*Math.sin(s*62+f*6)
    const bulge=raise*bow
    p[0]=side*(p[0]+bulge*Math.min(1,1.55*f))
    p[1]+=bulge*(1-1.8*s)
    p[2]+=bulge*(1-f)*Math.sin(s*pi)
    // Break the straight part. A few roots start across the seam and
    // turn into the leading wave before meeting the heavier locks.
    const root=Math.exp(-f*16)*Math.sin(pi*s)
    p[0]+=root*(5*Math.sin(s*9)+.63*Math.sin(s*38)-side*(base?.7:1.2+Math.sin(phase)))
    p[2]+=root*(base?0:.85)*Math.sin(phase)
    // Seat the part lower than the adjacent rolls, with a shallow lift
    // on either side, so the comb-over casts its own soft root shade.
    const valley=(Math.exp(-f*22)*-5+2.7*Math.sin(18*f)*Math.exp(-6*f))*Math.sin(pi*s)
    p[2]+=valley
    p[1]+=valley*.58
    const tuck=Math.max(0,Math.min(1,(f-.54)/.4))*Math.max(0,1-s*2.1)
    p[0]-=side*11*tuck
    p[1]-=16*tuck
    p[2]+=23*tuck
    const wave=Math.sin(s*13+f*7)*Math.exp(-s*2.65)*bow
    p[2]+=wave*(long?3:4)
    p[1]+=wave*3
    return p
   },base?0:(fine?2:1)+.95*rand())
  }
  // Wisps that curl toward the cheek and recede behind the ear.
  for(let k=0;k<26;k++){
   const thin=k>5,behind=k>16
   const width=thin?.3+1.02*rand():2.5+rand()*2.8
   const d=rand(),x=61+14*d,y=92-17*d
   const fall=(long?1:-10)+rand()*36
   const p=behind?[[76,49,1598],[91,54,1559],[96,44,1528],[97,32,1491],[90,18,1461],[80,6,1465-fall],[76,-3,1430-fall]]:
    [[56,86,1608],[x,100-d*10,1574],[x+3,y+6,1544],[x+2,y,1512],[x-2,y-3,1480],[x-9,y+1,1468-fall],[x-3,y+8,1430-fall]]
   const sway=rand()*7-3
   grid(thin?1:3,26,(u,t)=>{
    const q=curve(p,t),off=width*(u-.5)*(1-.98*Math.pow(Math.max(0,t),1.35))
    q[0]=side*(q[0]+off+Math.sin(t*6)*sway+(behind?d*9:0))
    q[1]-=(.45+.5*Math.sin(k*7+t*4))*off+Math.sin(t*4)*sway+(behind?d*21:0)+6*t
    return q
   },(thin?2:1)+rand()*.94)
  }
  // Fine crossing strands over the crest. These have separate roots
  // and terminate inside a neighbouring lock, away from the hairline.
  for(let k=0;k<40;k++){
   const s=.13+.59*rand(),start=.017+rand()*.044,w=.0012+rand()*.0049
   const end=.28+.32*rand(),lift=2+rand()*5
   const drift=.085*(rand()-.5)
   const controls=Array.from({length:8},(_,j)=>guides.map(g=>g[j]))
   grid(1,24,(u,t)=>{
    const a=s+drift*t+(u-.5)*w*Math.sin(.12+2.9*t)
    const f=Math.max(0,t*end-start)
    const p=curve(controls.map(c=>curve(c,a)),f)
    const h=lift*Math.sin(t*pi)-3.2*Math.pow(1-t,5)-3*t*t*t
    p[0]=side*(p[0]+Math.min(0,t*end-start)*130+h*f)+Math.exp(-f*16)*Math.sin(pi*a)*5*Math.sin(a*9)
    p[1]+=h*(1-1.6*a)
    p[2]+=h*Math.sin(pi*a)+t*(1-t)*7
    return p
   },2+rand()*.96)
  }
  // The narrower fringe follows the brow in groups of different lengths.
  for(let k=0;k<(long?27:13);k++){
   const mid=rand(),drop=mid*6,reach=.68+rand()*.32
   const width=(k%4===0?2.8:.92)*(.43+rand()*.63)
   const c=long?[[-22,105,1604],[-18,119,1597],[-4,124,1588-drop*.47],[17,123,1575-drop],
    [36,117,1563-drop],[56,104,1551-drop*.64],[67,88,1532]]:
    [[22,106,1603],[31,114,1593],[44,113,1586-drop*.43],[55,108,1574-drop],
    [65,98,1561-drop*.86],[71,88,1549-drop],[76,69,1522]]
   grid(2,24,(u,t)=>{
    const p=curve(c,t*reach)
    p[0]*=side
    p[1]+=2*Math.sin(5*t+mid)
    p[2]+=width*(u-.5)*(1-.95*t*t)
    return p
   },2+rand()*.96)
  }
 }
}
