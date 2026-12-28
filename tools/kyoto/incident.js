// Physics and navigation use map space. Convert to WebGL coordinates at render time only.
function incident(city,astra){
 const sites=city.fuel,defaultId=sites.findIndex(s=>s.main)
 const wells=city.wells.map(([x,y])=>({x,y}))
 const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
 const nearest=(p,list=sites)=>list.reduce((a,b)=>dist(a,p)<=dist(b,p)?a:b)
 const materials={heavy:{duration:63,output:2.6},wood:{duration:42,growth:3.4,output:.68},
 straw:{duration:22,threshold:.48,growth:1.3},tile:{duration:0},stone:{duration:0}}
 let origin=defaultId,world,team,enabled,changed,buckets,logs
 const ray=(p,q)=>{
 const n=Math.ceil(dist(p,q)*5)
 for(let i=1;i<=n;i++)if(!clearKy(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false
 return true
 }
 // Build a small grid for detours only. Test every smoothed segment against walking collision.
 const paths=new Map()
 function path(a,b){
 if(!clearKy(b.x,b.y))return null
 if(ray(a,b))return [b]
 const key=[a.x,a.y,b.x,b.y].join()
 if(paths.has(key))return paths.get(key)
 if(paths.size>256)paths.clear()
 paths.set(key,null)
 const x=Math.floor(min(a.x,b.x))-9,y=Math.floor(min(a.y,b.y))-9
 const w=Math.ceil(max(a.x,b.x))-x+10,h=Math.ceil(max(a.y,b.y))-y+10
 const pos=i=>({x:x+i%w,y:y+Math.floor(i/w)})
 const cell=p=>Math.round(p.x-x)+w*Math.round(p.y-y)
 const cost=Uint8Array.from({length:w*h},(_,i)=>+clearKy(x+i%w,y+Math.floor(i/w)))
 const r=astra.createGridPlanner(w,h,cost)(cell(a),cell(b),{bias:1,extra:(i,j)=>ray(pos(i),pos(j))?0:Infinity})
 if(!r.path)return null
 const points=r.path.map(pos).concat(b),out=[]
 let start=a
 for(let i=0;i<points.length;){
 let j=points.length-1
 while(j>=i&&!ray(start,points[j]))j--
 if(j<i)return null
 out.push(start=points[j]);i=j+1
 }
 paths.set(key,out);return out
 }
 function route(a,target,type){
 if(type==='well')return path(a,{x:target.x,y:target.y-.91})
 const s=sites[target.i]
 if(dist(a,s)>44)return null
 const options=[]
 for(const side of [1,-1]){
 const offset=side*(s.d*.5+3.73)
 options.push({x:s.x-offset*sin(s.t)+(s.gate?3.6:0),y:s.y+offset*cos(s.t)})
 }
 options.sort((p,q)=>dist(a,p)-dist(a,q))
 for(const p of options){const r=path(a,p);if(r)return r}
 return null
 }
 function residents(){
 const seed=sites[origin],people=[]
 const local=wells.slice().sort((a,b)=>dist(a,seed)-dist(b,seed)).filter(w=>dist(w,seed)<125).slice(0,5)
 for(const well of local){
 let count=0
  const homes=sites.filter(s=>!s.gate&&s.material==='wood'&&dist(s,well)<65)
 homes.sort((a,b)=>dist(a,well)-dist(b,well))
 for(const s of homes){
 const side=s.y<well.y?1:-1
 const p={x:s.x,y:s.y+side*(s.depth*.5+1.6)}
 if(clearKy(p.x,p.y)&&dist(p,well)>3&&people.every(a=>dist(a,p)>2)){people.push(p);count++}
 if(count===4)break
 }
 }
 return people
 }
 function reset(id=origin,help=true){
 if(!sites[id])throw RangeError('building')
 origin=id;enabled=help;changed=new Set();logs=[];buckets=0
 world=astra.createFireWorld({sites,materials,wind:[.31,.68],range:38,transfer:.16,drying:32,
 transmit:(i,j)=>{const a=sites[i],b=sites[j]
 if(abs(a.base-b.base)>9)return 0
 if(a.material==='heavy')return 1
 const gap=hypot(max(0,abs(a.x-b.x)-(a.width+b.width)*.5),max(0,abs(a.y-b.y)-(a.depth+b.depth)*.5))
 return clamp(1-gap/28)
 },
 emit:e=>{
 changed.add(e.i)
 if(e.type==='water'){buckets++;logs.push(e)}
 }},astra)
 team=astra.createFireResponse(world,{people:residents(),wells,route,sight:43,speed:3.85,bucket:.84,
 canHelp:a=>!Array.from(world.burning,i=>world.states[i]).some(s=>dist(a,s)<max(s.w,s.h)+2.3),
 canMove:(a,p,others)=>others.every(b=>a===b||dist(b,p)>.64||dist(b,p)>dist(b,a)),
 escape:(a,[s])=>{
 if(dist(a,s)>15)return null
 const r=Math.atan2(a.y-s.y,a.x-s.x)
 for(const k of [0,1,-1]){const out=path(a,{x:a.x+12*cos(r+k),y:a.y+12*sin(r+k)});if(out)return out}
 return null
 }})
 }
 function update(t,waterAt=0){
 const n=Math.floor(t*10+.0001),help=waterAt===0
 if(world.tick>n||enabled!==help)reset(origin,help)
 while(world.tick<n){
 if(world.tick===9)world.ignite(origin,'scenario')
 world.step()
 if(help){
 for(const a of team.agents){a.px=a.x;a.py=a.y;a.pa=a.angle;a.pt=a.travel}
 team.step()
 }
 world.field.dirty.clear()
 }
 return world.states
 }
 function actors(t){
 if(!enabled)return []
 const r=clamp(t*10-world.tick)
 return team.agents.map(a=>{
 const x=a.px??a.x,y=a.py??a.y,k=a.pa??a.angle,d=a.angle-k
 return {...a,x:x+(a.x-x)*r,y:y+(a.y-y)*r,angle:(a.mode==='aim'||a.mode==='recover')&&sites[a.target]?.gate?Math.atan2(sites[a.target].y-a.y,0):k+Math.atan2(sin(d),cos(d))*r,
 stride:(a.pt??0)+(a.travel-(a.pt??0))*r,moving:hypot(a.x-x,a.y-y)>.001?1:0}
 })
 }
 function hot(){return Array.from(changed,i=>world.states[i])}
 function report(){
 let houses=0,wet=0,roofs=0
 for(const i of changed){
 const s=world.states[i]
 if(s.moisture)wet++
 if(s.power&&sites[i].street)houses++
 if(s.power&&s.damage>.045)roofs++
 }
 return {origin,label:sites[origin].name,buildings:sites.length,wells:wells.length,buckets,ticks:world.tick,burning:world.burning.size,houses,roofs,wet,dropped:world.dropped}
 }
 reset()
 return {sites,update,actors,hot,report,reset,nearest,defaultId,get logs(){return logs},get origin(){return origin}}
}
