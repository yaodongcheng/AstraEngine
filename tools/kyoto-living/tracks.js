// Wheel radius .425 m, axle 1.23 m ahead, gauge 1.072 m in tailor().
// Keep authored traces immutable, sharing their existing atlas and UV layout.
export function wheelMarks(sim,bed,ground){
 const tiles=new Map(),cap=96,info=sim.info
 const {floor,hypot,cos,sin,min,max}=Math
 function spot(x,y){
  const X=x*16,Y=y*16
  for(let u=floor(X)-2;u<=X+2;u++)for(let v=floor(Y)-2;v<=Y+2;v++){
   const d=hypot(u-X,v-Y)
   if(d>1.95)continue
   const k=floor(u/64)+floor(v/64)*4096
   let p=tiles.get(k)
   if(!p){
    if(tiles.size===cap)tiles.delete(tiles.keys().next().value)
    p={r:new Uint8Array(4096),time:sim.clock,dirty:true};tiles.set(k,p)
   }
   const i=(u&63)+(v&63)*64,c=Math.round(234*max(0,1-d/1.3))
   if(c>p.r[i]){p.r[i]=c;p.dirty=true}
   p.time=sim.clock
  }
 }
 function track(a){
  if(sim.clock<(a.nextTrack||0))return
  const c=cos(a.angle),s=sin(a.angle),w=a.width
  const x=a.x+1.23*w*c,y=a.y+1.23*w*s
  if(a.trace&&hypot(x-a.trace[0],y-a.trace[1])<.023)return
  a.nextTrack=sim.clock+.023
  if(bed.blocked(x,y)||Math.abs(ground(x,y)-bed.height(x,y))>.022)return
  const prev=a.trace,dist=prev?hypot(x-prev[0],y-prev[1]):0
  const n=dist>.5?1:max(1,Math.ceil(dist/.037))
  for(let j=1;j<=n;j++){
   const t=j/n
   for(const sign of [-1,1]){
    const a1=x+sign*s*.536*w,b1=y-sign*c*.536*w
    if(t===1)spot(a1,b1)
    else spot(a1*t+(prev[0]+sign*prev[3]*.536*w)*(1-t),b1*t+(prev[1]-sign*prev[2]*.536*w)*(1-t))
   }
  }
  a.trace=[x,y,c,s]
  info.wheelTracks=(info.wheelTracks||0)+2*n
  info.axle=[x,y,s*.536*w,-c*.536*w]
  info.trackTiles=tiles.size
 }
 function composite(key,base){
  const p=tiles.get(key)
  if(!p)return base
  const age=sim.clock-p.time
  if(age<0||age>=90){tiles.delete(key);info.trackTiles=tiles.size;return base}
  const gain=Math.min(12,Math.ceil((90-age)*.5))
  if(!p.dirty&&p.gain===gain&&p.base===base)return p.view
  // Ping-pong references invalidate only the affected GPU slots.
  p.index=1-(p.index||0);p.buffers??=[new Uint8Array(16384),new Uint8Array(16384)]
  const view=p.view=p.buffers[p.index]
  if(base)view.set(base);else view.fill(0)
  for(let i=0;i<4096;i++)if(p.r[i]){
   const k=4*i
   view[k]=max(view[k],Math.round(p.r[i]*gain/12))
  }
  p.gain=gain;p.dirty=false;p.base=base
  info.trackUpdates=(info.trackUpdates||0)+1
  return view
 }
 return {track,composite,clear:()=>tiles.clear(),tiles}
}
