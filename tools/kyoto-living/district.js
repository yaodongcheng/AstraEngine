// R21. Lots are emitted by placeKyoto, after skipped buildings and actual frontage selection.
// All paths and handovers use world metres. The authored road/well plan uses city coordinates.
export function marketLife(lots,nav,free,ground,stamp,water,world={}){
 const {PI,abs,hypot,sin,cos,min,max,atan2,floor,ceil}=Math
 const point=([u,v])=>[u-211,260-v],clamp=(a,l,h)=>min(h,max(l,a))
 const goods=['米铺','绢铺','座','市札','染布','荒物','濑户物','青物']
 const tasks={'米铺':['核斗','点米袋','记账'],'座':['验货','翻检账册','点数'],'大商家':['称量','核账','检查包裹'],'绢铺':['展开绢布','理布','验色'],'纸扇铺':['检扇骨','理纸','收扇'],'药铺':['研药','分拣','包药'],'旅宿':['拭台','整被','登记'],'马店':['理鞍','备料','查缰绳'],'染布':['理布','翻面','验色'],'濑户物':['擦拭','检查器口','点数'],'青物':['分拣','理菜','称量'],'铁匠铺':['检查成品','锻打','淬火'],'茶屋':['拭台','沏茶','招待']}
 const featured=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物']
 const names=['宗兵卫','新九郎','善右卫门','阿绢','弥七','宗久','阿松','阿菊']
 const colors=[[.155,.255,.321],[.395,.209,.145],[.307,.32,.21],[.399,.274,.345],[.563,.421,.214],[.245,.321,.332],[.433,.417,.33],[.195,.182,.26],[.49,.235,.211],[.19,.292,.219],[.254,.18,.146],[.31,.321,.407]]
 const signs=lots.filter(l=>!l.n&&l.type===3)
 const shops=lots.filter(l=>!['医师宅','民家 · 井院'].includes(l.n)&&(l.n||l.type!==3&&goods[l.type])).map((l,i)=>{
  const {x,y,c,v,s}=l
  const at=(u,t)=>[x+s*(c*u-v*t),y-s*(v*u+c*t)]
  const type=l.n||goods[l.type],id='K'+Math.round((x+4000)*100)+'-'+Math.round((y+3000)*100)
  const [entry,dx,dy]=({1:[-.76,-.86,2.12],8:[.05,.1,2.55],28:[-1.5,-1.78,2.24],56:[.13,.04,2.4],60:[-1.76,-1.78,2.24]})[l.set]
  const stations=[at(dx,dy),at(l.set===28?-2.52:dx,l.set===28?1.82:1.48),at(dx,dy-.4)]
  // Turn before the proprietor's station. Each template was swept against all three desk positions.
  const approach=({1:3.81,8:3.73,28:4.05,56:3.71,60:3.96})[l.set]
  const checkout=({1:[.44,2.22],8:[-1,2.46],28:[-2.91,2.42],56:[-1.05,2.48],60:[-2.78,2.15]})[l.set]
  const inn=type==='旅宿'||type.endsWith('脚店')
  return {...l,id,i,type,special:-1,production:lots.workbenches?.get(id),source:l.n?'具名铺面':'招牌及陈列',at,entry,home:at(l.set===28?-2.65:dx,-2.85),stations,desk:stations[0],
   door:at(entry,4.6),front:at(entry,7.95),turnIn:at(entry,approach),counter:at(...checkout),open:inn?5:6+i%3,close:inn?23:17+i%3}
 })
 // Seven named shops have actual door links along 458. Do not move the stable from 394.
 const street=shops.filter(l=>abs(l.y+198)<17&&l.x> -143&&l.x<489&&abs(l.c)>.99).sort((a,b)=>a.x-b.x)
 const eight=featured.map(n=>street.find(b=>b.n===n)||street.find(b=>b.type===n)).filter(Boolean)
 eight.forEach((b,i)=>b.special=i)
 const horse=shops.find(b=>b.n==='马店')
 const bridge=world.bridges?.find(([,a,b])=>a[1]===458&&b[1]===458)?.slice(1).map(point)
 const corridor=(world.roads||[]).find(([,p])=>p[0][1]===394&&p[1][1]===394)
 const side=shops.filter(b=>corridor&&abs(b.y+134)<17&&abs(b.c)>.99&&b.x<0&&b.x> -185).sort((a,b)=>a.x-b.x)
 const focal=street.filter(b=>b.x> -58&&b.x<90),core=focal.length?focal:street.length?street:shops
 // Width variations matter at the entrance. Keep the central passage and display racks clear.
 const eaves={1:[-1.77,-2.88,3.57,-.42],8:[-1.74,-.63,1.05,-2.83],28:[-.28,.89,-2.69,3.65],56:[3.58,.42],60:[3.62,-1.28]}
 for(const b of shops)b.cover=eaves[b.set].map(u=>[b.at(u,b.set===8?6.08:5.52),b.at(u,8.96)])
 const wells=(world.wells||[]).map(point).map((well,i)=>{
  // Only use the exact links in the current map. A well without an accessible approach cannot supply a bucket.
  const door=world.alleys?.find(([p])=>hypot(p[0]-211-well[0],260-p[1]-well[1])<.04)
  if(!door)return null
  const road=point(door[1]),d=hypot(road[0]-well[0],road[1]-well[1])
  if(!(d>2))return null
  const source=well.map((v,j)=>v+1.14*(road[j]-v)/d)
  return {well,road,source,i}
 }).filter(Boolean)
 const roads=[]
 for(const [width,points] of world.roads||[])for(let i=1;i<points.length;i++){
  const [x,y]=point(points[i-1]),[X,Y]=point(points[i]),length=hypot(X-x,Y-y)
  if(length>0)roads.push({x,y,length,width,dx:(X-x)/length,dy:(Y-y)/length})
 }
 // Intersect the authored street centrelines in the flat city. The extra cells
 // between adjacent intersections are real road links. Adjacent parallel alleys
 // never connect merely because the compressed coordinate axis made them close.
 function roadNetwork(){
  const links=(world.shopdoors||[]).map(([a,b])=>[point(a),point(b)])
  for(const s of shops)if(s.n){
   const door=s.at(0,5.8)
   const match=links.find(([p])=>hypot(door[0]-p[0],door[1]-p[1])<2.9)
   if(match)s.road=match[1]
  }
  const segments=roads.filter(r=>(!r.dx||!r.dy)&&r.x>=-225&&r.x<=840&&r.y>=-460&&r.y<=260)
  if(!segments.length||!links.length)return null
  const vertices=segments.flatMap(r=>[[r.x,r.y],[r.x+r.dx*r.length,r.y+r.dy*r.length]])
  for(const s of shops)if(s.road&&s.road[0]>=-225&&s.road[0]<=840&&s.road[1]>=-460&&s.road[1]<=260)vertices.push(s.road)
  const axis=j=>{
   const points=[...new Set(vertices.map(p=>p[j]))].sort((a,b)=>a-b)
   return points.flatMap((x,k)=>k?[.5*(points[k-1]+x),x]:[x])
  }
  const xs=axis(0),ys=axis(1),W=xs.length,H=ys.length
  const costs=new Float32Array(W*H)
  const pos=k=>[xs[k%W],ys[floor(k/W)]]
  const index=(x,y)=>{
   const a=xs.indexOf(x),b=ys.indexOf(y)
   return a<0||b<0?-1:a+W*b
  }
  for(const r of segments){
   const i=index(r.x,r.y),j=index(r.x+r.dx*r.length,r.y+r.dy*r.length)
   const step=i<j?r.dx?1:W:r.dx?-1:-W
   for(let k=i;k!==j;k+=step*2){
    const next=k+step*2
    if(line(...pos(k),...pos(next))){
     costs[k]=costs[next]=costs[k+step]=.001
    }
   }
  }
  const plan=nav.createGridPlanner(W,H,costs)
  const extra=(a,b)=>abs(xs[a%W]-xs[b%W])+abs(ys[floor(a/W)]-ys[floor(b/W)])
  function path(a,b){
   if(!a?.road||!b?.road)return []
   const result=plan(index(...a.road),index(...b.road),{extra,budget:W*H})
   if(result.status!=='found')return []
   const list=result.path
   return list.filter((k,i)=>!i||i===list.length-1||k-list[i-1]!==list[i+1]-k).map(pos)
  }
  return {path,width:W,height:H,segments:segments.length,connections:costs.filter(x=>x>0).length}
 }
 const network=roadNetwork()
 const tea=shops.find(b=>b.n==='茶屋')
 const routes=[]
 for(const [from,to,label] of [[horse,eight[0],'马店至米铺'],[eight[6],tea,'四条桥至茶屋']]){
  const points=network?.path(from,to)||[]
  if(points.length>1)routes.push({from,to,label,points})
 }
 // Assign buyers and deliveries only where a real frontage and a reachable
 // centreline agree. Back-court shop signs do not open a new road across a wall.
 const districts=[
  ['铁匠铺',8,['工匠','学徒','足轻','武士','采购客','脚夫','行商','送货人']],
  ['茶屋',6,['旅人','行商','町人','僧侣','旅人','采购客']],
  ['脚店',5,['旅人','采购客','行商','脚夫','足轻']],
  ['北山茶亭',5,['旅人','僧侣','参拜客','农民','旅人']],
  ['上京商家',10,['送货人','工匠','采购客','行商','武士','学徒','采购客','町人','脚夫','旅人']],
  ['深草茶屋',5,['僧侣','农民','采购客','旅人','行商']],
  ['稻荷门前铺',10,['参拜客','僧侣','参拜客','町人','采购客','脚夫','参拜客','农民','旅人','行商']],
  ['太秦米铺',8,['送货人','脚夫','农民','采购客','行商','农民','脚夫','町人']],
  ['岚山脚店',6,['旅人','行商','农民','足轻','脚夫','旅人']]
 ]
 const zones=[]
 function roadPoint(r,t,lane){
  return [r.x+t*r.dx-r.dy*lane,r.y+t*r.dy+r.dx*lane]
 }
 function streetPoint(a,s,lane){
  if(a.journey||a.haul)return s.link.center
  if(!a.zone||!s.access)return [s.front[0],a.lane+lane]
  const {r,t}=s.access
  const p=roadPoint(r,t,clamp(lane,-r.width*.32,r.width*.32))
  return free(...p)?p:s.access.center
 }
 function passages(){
  if(!network||world.legacy872)return
  for(const r of roads)r.frontages=[]
  for(const s of shops){
   const [x,y]=s.front
   let best=14
   for(const r of roads){
    if(r.length<18||abs(s.c*r.dx-s.v*r.dy)<.82)continue
    const t=clamp((x-r.x)*r.dx+(y-r.y)*r.dy,0,r.length)
    const X=r.x+t*r.dx,Y=r.y+t*r.dy,d=(x-X)**2+(y-Y)**2
    if(d>best*best||!free(X,Y)||!line(x,y,X,Y))continue
    best=Math.sqrt(d);s.access={r,t,center:[X,Y]}
   }
   if(s.access)s.access.r.frontages.push(s)
  }
  for(const r of roads){
   if(!r.frontages.length||r.y===-198&&!r.dy||r.y===-134&&!r.dy&&r.x===-211)continue
   r.frontages.sort((a,b)=>a.access.t-b.access.t)
   const anchors=[]
   for(const s of r.frontages){
    const idx=districts.findIndex(([type])=>type===s.n)
    if(idx<0)continue
    const [label,population,roles]=districts[idx]
    anchors.push({id:30000+idx*100,s,label,population,roles})
   }
   for(const s of r.frontages){
    if(anchors.some(v=>abs(v.s.access.t-s.access.t)<85))continue
    const cluster=r.frontages.filter(b=>abs(b.access.t-s.access.t)<82)
    if(cluster.length<2)continue
    const roles=r.width>=7?['行商','脚夫','町人','旅人','采购客']:['农民','町人','采购客','工匠','旅人']
    const population=min(6,ceil(cluster.length*.42)+1)
    anchors.push({id:40000+s.i*10,s,label:'街巷 · '+s.type,population,roles})
   }
   for(const z of anchors){
    const {s}=z,t=s.access.t
    z.shops=r.frontages.filter(b=>abs(b.access.t-t)<90&&line(...s.access.center,...b.access.center))
    z.spawns=[]
    for(let i=0;i<z.population;i++)for(let j=0;j<15;j++){
     const u=clamp(t+(i%2===0?1:-1)*(3+i*3.52+j*1.87),1,r.length-1)
     const k=(((i*87+j*29+z.id)%137)/137-.5)*min(r.width*.61,4.6)
     const p=roadPoint(r,u,k)
     if(!free(...p)||!line(...p,...s.access.center)||hypot(p[0]+19,p[1]+198)<11||
        z.spawns.some(v=>hypot(v.p[0]-p[0],v.p[1]-p[1])<1.36))continue
     z.spawns.push({p,id:z.id+i,role:z.roles[i%z.roles.length],home:i%3===0?s:z.shops[i%z.shops.length]})
     break
    }
    if(z.spawns.length)zones.push(z)
   }
  }
 }
 passages()
 const grid=nav.createSpatialGrid(1.6),near=[],actors=[],owners=[],info={},byId=new Map()
 const sim={clock:0,vehicles:[],failures:[],zones,network,routes,wells,signs,shops,street,eight,horse,side,bridge,near,actors,owners,info,mode:'life',fire:null,talk:null}
 // Doors in the second row often face a parallel alley, not their nearest
 // major street. Only admit a connector if each of its legs clears the actual
 // collision query. A narrow approach may have a smaller queue than four.
 function clearSegment(p,q,margin=0){
  const dx=q[0]-p[0],dy=q[1]-p[1],d=hypot(dx,dy),n=max(1,ceil(d/.042))
  const u=-dy*margin/(d||1),v=dx*margin/(d||1)
  for(let i=0;i<=n;i++){
   const x=p[0]+dx*i/n,y=p[1]+dy*i/n
   if(!free(x,y)||margin&&(!free(x-u,y-v)||!free(x+u,y+v)))return false
  }
  return true
 }
 function connector(b){
  const [x,y]=b.front,nearby=[]
  for(const r of roads){
   if(r.length<18)continue
   const t=clamp((x-r.x)*r.dx+(y-r.y)*r.dy,0,r.length)
   const dist=hypot(x-r.x-t*r.dx,y-r.y-t*r.dy)
   if(dist<68)nearby.push({r,dist})
  }
  nearby.sort((a,b)=>a.dist-b.dist)
  const offsets=[0,-2,2,-4,4,-8,8,-12,12,-17,17,-25,25,-36,36,-45,45]
  function scan(p,margin){
   for(const {r} of nearby){
    const along=(p[0]-r.x)*r.dx+(p[1]-r.y)*r.dy
    for(const offset of offsets){
     const t=clamp(along+offset,0,r.length),center=roadPoint(r,t,0)
     if(!free(...center)||!line(...p,...center)||!clearSegment(p,center,margin))continue
     return {r,t,center,turn:p===b.front?null:p,margin}
    }
   }
  }
  for(const margin of [.09,0]){
   const direct=scan(b.front,margin)
   if(direct)return direct
   for(const d of [2,4,7,11])for(let i=0;i<16;i++){
    const p=b.at(b.entry+d*cos(i*PI/8),7.95+d*sin(i*PI/8))
    if(!clearSegment(b.front,p,margin))continue
    const branch=scan(p,margin)
    if(branch)return branch
   }
  }
 }
 function storeAccess(){
  for(const b of shops){
   const queue=b.queuePoints=[]
   const admit=p=>{
    if(queue.some(q=>hypot(p[0]-q[0],p[1]-q[1])<.71)||!clearSegment(b.front,p))return false
    queue.push(p);return true
   }
   for(let j=0;j<4;j++){
    if(admit(b.at(b.entry+(j?.9:0),j?8.78+j*.96:8.55)))continue
    let found=false
    for(const v of [8.85,9.9,11.05,12.15])for(const u of [-1,1,-2.05,2.05,-3.15,3.15]){
     if(!found)found=admit(b.at(b.entry+u,v))
    }
   }
   b.cover=b.cover.filter(([p,q])=>clearSegment(p,q))
   if(!network||world.legacy872)continue
   const r=b.access&&clearSegment(b.front,b.access.center)?b.access:connector(b)
   if(!r)continue
   b.link=r
   b.approach=[r.center,...(r.turn?[r.turn]:[]),b.front,b.door,b.turnIn,b.counter]
  }
 }
 storeAccess()
 sim.approach=b=>b?.approach?.map(p=>[...p])||[]
 const dist=(a,p)=>hypot(a.x-p[0],a.y-p[1])
 const between=(a,b)=>hypot(a.x-b.x,a.y-b.y)
 const showers=sim.showers=!!world.showers
 const deck=(x,y)=>world.deck&&world.deck(x,y)>0
 // Personal umbrellas belong to existing travellers with free hands. The
 // road stage, shop reservation and route stay with the original journey.
 const parasols=sim.parasols=!!world.parasols
 const bearers=new Set(['R60104','R60300','R60500','R60608','R60704','R60800','R62208'])
 const awnings=parasols&&nav.createSpatialGrid(14)
 if(awnings)for(const b of shops)awnings.add(b.x,b.y,b)
 const originalEaves=new Map()
 function clearRainEntrance(b){
  if(originalEaves.has(b)||b.special>=0)return
  originalEaves.set(b,b.cover)
  // Keep each real slot and its index. In particular, type 60 put a
  // stationary pedestrian only 0.40 m from the incoming/outgoing lane.
  // Slide along the same eave, only if the whole approach is still free.
  b.cover=b.cover.slice()
  for(let i=0;i<b.cover.length;i++){
   const [[x,y]]=b.cover[i]
   const lateral=(x-b.x)*b.c-(y-b.y)*b.v-b.entry*b.s
   if(abs(lateral)>=1.03)continue
   for(const dir of [Math.sign(lateral)||1,-Math.sign(lateral)||-1]){
    const u=b.entry+dir*1.21/b.s
    if(abs(u)>3.67)continue
    const p=b.at(u,b.set===8?6.08:5.52),q=b.at(u,8.96)
    if(!clearSegment(p,q,.15)||b.cover.some(([r],j)=>i!==j&&hypot(p[0]-r[0],p[1]-r[1])<1.03))continue
    b.cover[i]=[p,q];break
   }
  }
 }
 const folded=()=>({phase:'folded',open:0,elapsed:0,duration:0,busy:false,stowed:false,back:0,retry:0})
 function openingWidth(q){
  if(q.phase==='folded')return 0
  if(q.phase==='open')return 1
  const t=q.elapsed/q.duration,u=clamp(((q.phase==='opening'?t:1-t)-.25)/.51,0,1)
  return u*u*(3-2*u)
 }
 function umbrellaClear(a,eye,observing,opening){
  const ux=cos(a.angle),uy=sin(a.angle),lead=opening?1.9:1.15
  // Reserve space ahead for the canopy on the right shoulder and look
  // farther ahead before raising it than when keeping one already open.
  const x=a.x+.19*uy,y=a.y-.19*ux
  let clear=true
  awnings.visit(x,y,14,b=>{
   const u=((x-b.x)*b.c-(y-b.y)*b.v)/b.s,v=(-(x-b.x)*b.v-(y-b.y)*b.c)/b.s
   if(abs(u)<5.5+lead&&v> -5.8-lead&&v<6.3+lead)clear=false
  })
  if(!clear||!observing&&dist(a,eye)<(opening?2.35:1.43))return false
  if(!a.off)grid.visit(x,y,4.6,b=>{
   if(b===a||!clear)return
   const dx=b.x-x,dy=b.y-y
   const vx=b.speed?cos(b.angle)*b.speed:0,vy=b.speed?sin(b.angle)*b.speed:0
   const r=(b.id>=100000?1.72:b.parasol&&b.parasol.phase!=='folded'?1.57:1.04)+(opening?.31:0)
   const wx=vx-ux*(opening?0:1.16),wy=vy-uy*(opening?0:1.16)
   const t=clamp(-(dx*wx+dy*wy)/(wx*wx+wy*wy||1),0,opening?1.9:.81)
   if(hypot(dx+t*wx,dy+t*wy)<r)clear=false
  })
  if(!clear)return false
  for(let i=0;i<8;i++){
   const dx=.84*cos(PI*i/4),dy=.84*sin(PI*i/4)
   if(!free(x+dx,y+dy)||!free(x+dx+lead*ux,y+dy+lead*uy))return false
  }
  return true
 }
 // The silk traveller has one sash and a real sleeping place in this
 // shop. This is a reference to a completed sale, never freight or stock.
 const bundleOwners=sim.bundleOwners=[]
 const silks=world.bundle&&shops.find(b=>b.id==='K303224-267116'&&b.set===60&&Number.isFinite(b.floorZ))
 const silkUid='R62208',sashTime=1.45,placeTime=1.5,release=.96
 const silkSpot=silks&&silks.at(.83+.51/silks.s,-3.17)
 // The shop fitting datum sits 57 mm above the boards in this back room.
 const silkBase=silks&&silks.at(.83,-3.17)
 const silkAnchor=silks&&[...silkBase,ground(...silkBase)]
 const silkYaw=silks&&atan2(silks.v,-silks.c)
 function resetBundles(){
  bundleOwners.length=0
  const a=byId.get(silkUid)
  if(!silks||!a?.journey||a.biz!==silks||sim.mode!=='life'||!sim.travel)return
  if(actors.some(m=>m.biz===silks&&hypot(m.home[0]-silkAnchor[0],m.home[1]-silkAnchor[1])<.72))return
  for(const dx of [-.27,0,.27])for(const dy of [-.17,0,.17]){
   if(!free(...silks.at(.83+dy/silks.s,-3.17+dx/silks.s)))return
  }
  if(free(...silkSpot)&&clearSegment(silkSpot,a.home))bundleOwners.push(a)
 }
 function silkRoute(a,go){
  // On a full circuit home, or after rest time begins near home, retrace
  // the normal shop aisle. Do not enter a second queue with a full sash.
  const b=a.biz,indoors=a.inside===b
  if(a.inside&&!indoors||a.destination||a.lodging||a.camp)return false
  const near=dist(a,a.journey.path[0])
  const rest=a.state==='night'||a.state==='rest'
  if(indoors?!rest&&!a.pack:near>=(rest?12:1.96)||!rest&&(!a.homeward||a.stage!==0))return false
  if(a.homeward){a.homeward=false;a.stage=1;info.returnVisits++}
  const rear=indoors&&((b.x-a.x)*b.v+(b.y-a.y)*b.c)<.6*b.s
  const approach=indoors?counterExit(a,b):[b.front,b.door]
  go('回屋存绢',silkSpot,.35,rear?[]:[...approach,...insidePath(b,1.19),b.at(1.19,-2.37)],b)
  return true
 }
 function silkStep(a,dt,panic){
  let p=a.pack
  const atHome=a.inside===silks&&!a.path.length&&dist(a,silkSpot)<.026
  const placing=p?.phase==='store',down=placing&&p.elapsed>=release
  if(panic&&!down&&(placing||p?.phase==='unfasten')){
   // Keep the paid piece in hand when interrupted at the shelf. If the
   // hands are still on the belt, reverse only the completed fraction.
   if(!placing&&p.elapsed<sashTime){
    p.phase='fasten';p.elapsed=sashTime-p.elapsed
   }else a.pack=p=null
  }
  if(!p||p.phase==='worn'){
   if(a.exchange||a.restPhase||a.transaction||a.chatUntil>sim.clock||sim.chat?.person===a||
      a.parasol&&!a.parasol.stowed)return false
   if(atHome&&!panic){
    // Face a single durable, world-space spot before lifting the bundle.
    const d=atan2(sin(silkYaw-a.angle),cos(silkYaw-a.angle))
    a.activity='准备收纳'
    a.turnRate=dt?clamp(d/dt,-3.75,3.75):0
    a.angle+=a.turnRate*dt;a.speed=a.strength=0
    if(abs(d)>.025)return true
    a.angle=silkYaw;a.purchaseItem='细绢'
    a.pack=p={item:'细绢',phase:p?'unfasten':'store',elapsed:0,duration:p?sashTime:placeTime,anchor:silkAnchor.slice(),yaw:silkYaw}
   }else{
    if(p||a.inside||a.arriveShop||a.destination||panic||dist(a,silks.door)<5.1||
       a.path.length&&dist(a,a.journey.path[0])<2)return false
    // Prefer the pause at the real street endpoint after leaving. A
    // weather change can also put the buyer back onto the road mid-leg.
    a.pack=p={item:'细绢',phase:'fasten',elapsed:0,duration:sashTime}
   }
  }
  a.speed=a.strength=a.turnRate=a.greet=a.work=a.handoff=a.look=a.eyeLead=0
  a.speech=-1;a.lantern=false
  a.activity=p.phase==='fasten'?'系绢':p.phase==='unfasten'?'解绢':'收存细绢'
  p.elapsed+=dt
  if(p.phase==='store'&&!down&&p.elapsed>=release){
   a.putAway={item:p.item,shop:silks.id,anchor:silkAnchor.slice(),yaw:silkYaw,count:(a.putAway?.count||0)+1,at:sim.clock,sale:a.bundleSale}
   a.purchaseItem=null
  }
  if(p.elapsed>=p.duration){
   if(p.phase==='fasten'){
    a.purchaseItem=null
    a.pack={item:p.item,phase:'worn',elapsed:sashTime,duration:sashTime}
   }else if(p.phase==='unfasten'){
    p.phase='store';p.elapsed=0;p.duration=placeTime
   }else{a.pack=a.bundleSale=null;a.wait=.12}
  }
  return true
 }
 function parasolStep(a,dt,panic,eye,observing){
  const q=a.parasol,p=a.journey.path
  const journey=a.action==='前往'+a.journey.site||a.action==='冒雨赶路'||a.action==='返店歇脚'
  const available=a.state==='rain'&&!panic&&!a.inside&&!a.destination&&!a.arriveShop&&!a.shelter&&
   !a.purchaseItem&&!a.restPhase&&!a.carry&&!a.exchange&&!a.rite&&!a.riteQueued&&!a.rescue&&!a.lantern&&
   !a.cart&&journey&&sim.chat?.person!==a&&a.chatUntil<=sim.clock
  const closed=q.phase==='folded',unfolding=q.phase==='opening'
  // Close before the last forecourt turn, not on the threshold. Finish
  // lowering even if another pedestrian goes out of range a moment later.
  const end=dist(a,p[a.homeward?0:p.length-1])<(closed?8:5.4)
  // Sling the folded umbrella before the shop queue or prayer ground.
  // Keep both hands free through the entire exchange and the return walk
  // to the road, then take it down where there is room to turn.
  const stow=a.state==='night'||a.state==='rest'||a.destination||a.inside||a.arriveShop||
   a.transaction||a.restPhase||a.purchaseItem||a.exchange||a.carry||a.action==='参拜'||a.rite||a.riteQueued||
   dist(a,p[0])<(q.back?8:5.4)||dist(a,p[p.length-1])<(q.back?8:5.4)
  if(closed&&(stow||q.back)){
   const target=panic||!journey&&!stow?+(q.back>0):+!!stow
   q.busy=q.back!==target&&!panic
   if(q.back!==target&&(!q.busy||a.speed<.035))q.back=clamp(q.back+(target?dt:-dt)/1.2,0,1)
   q.stowed=q.back===1
   return
  }
  const wanted=available&&!end&&q.phase!=='closing'&&q.retry<=sim.clock&&(!closed||a.path.length&&dist(a,a.path[0])>4.5)
  const clear=wanted&&umbrellaClear(a,eye,observing,closed)
  if(wanted&&!clear&&closed)q.retry=sim.clock+.76
  q.busy=false
  if(closed&&!clear||q.phase==='open'&&clear)return
  const urgent=panic||wanted&&!clear||a.state==='alarm'
  q.busy=true
  if(!urgent&&a.speed>.035&&(closed||q.phase==='open'))return
  if(urgent)a.speed=a.strength=0
  if(closed||!clear&&(unfolding||q.phase==='open')){
   const t=closed?0:unfolding?1-q.elapsed/q.duration:0
   q.phase=closed?'opening':'closing'
   q.duration=closed?1.68:urgent?.55:1.32
   q.elapsed=t*q.duration
  }else if(urgent&&q.phase==='closing'&&q.duration>.55){
   q.elapsed*=.55/q.duration;q.duration=.55
  }
  q.elapsed+=dt
  if(q.elapsed>=q.duration){
   if(q.phase==='opening'){q.phase='open';info.parasolOpens++}
   else{q.phase='folded';q.retry=sim.clock+1.86;info.parasolCloses++}
   q.elapsed=q.duration=0
   q.busy=q.phase==='folded'&&!!stow&&!panic
  }
  q.open=openingWidth(q)
 }
 // Three verified type 28 frontages. Shutters are an interaction at the
 // sill, not static navigation obstacles. Keep the underlying aisle valid.
 const shutters=sim.shutters=world.sliding?shops.filter(b=>b.set===28&&['大商家','绢铺','纸扇铺'].includes(b.n)):[]
 // Reserve at most one of the usual six decisions per doorway. On a busy
 // weather/time change, waiting behind 1,700 clock updates strands guests.
 const doorTurns=new Set()
 // The pole is personal equipment, never another stock unit. Only a.cargo
 // and the usual paired exchange can debit or credit a shop.
 const yokes=sim.yokes=!!world.yoke,porters=sim.porters=[]
 function lifted(a){
  return {phase:'carry',elapsed:0,duration:3.1,item:a.cargo||null,loaded:!!a.carry}
 }
 function apron(b,side,row){
  const [x,y]=b.at(b.entry+side/b.s,row)
  return {x,y,angle:atan2(b.v,-b.c),site:b.id,side,row}
 }
 const offsets=[2.2,-2.4,2.65,-2.84,3.03,-3.35,3.65,-3.76,-4.15],apronRows=[7.2,7.57,8.5,8.92]
 function yokeFit(b,p){
  // Pole aligned with the frontage. The wearer's right points toward
  // the wall. Envelope includes the grounded offset and widest baskets.
  const u=(t,r)=>[p.x-b.c*t+b.v*r,p.y+b.v*t+b.c*r]
  for(const r of [-.36,.03,.39,.84])if(!line(...u(-1.49,r),...u(1.23,r)))return false
  const point=[p.x,p.y]
  if(!line(...point,...b.front)||!line(...point,...b.queuePoints[0]))return false
  // The covered waiting spots may straddle the pole even when both
  // endpoints are clear. Clip complete segments against a padded rectangle.
  const crosses=(q,end)=>{
   const dx=q[0]-p.x,dy=q[1]-p.y,X=end[0]-q[0],Y=end[1]-q[1]
   let lo=0,hi=1
   const clip=(origin,d,left,right)=>{
    if(abs(d)<1e-7)return origin>left&&origin<right
    const i=(left-origin)/d,j=(right-origin)/d
    lo=max(lo,min(i,j));hi=min(hi,max(i,j))
    return lo<=hi
   }
   return clip(-dx*b.c+dy*b.v,-X*b.c+Y*b.v,-2.01,1.5)&&clip(dx*b.v+dy*b.c,X*b.v+Y*b.c,-.79,1.35)
  }
  for(const pair of b.cover)if(crosses(...pair))return false
  for(const q of b.queuePoints)if(crosses(q,b.front))return false
  const path=b.approach||[b.front,b.door]
  for(let i=1;i<path.length;i++)if(crosses(path[i-1],path[i]))return false
  return true
 }
 function chooseApron(b){
  for(const row of apronRows)for(const offset of offsets){
   const p=apron(b,offset,row)
   if(!yokeFit(b,p))continue
   // One surveyed place per frontage. A second porter retries later
   // instead of spilling a second rack into the neighbour's aisle.
   if(porters.some(a=>a.yoke?.site&&between(a.yoke,p)<3.15))return
   return p
  }
 }
 if(yokes)sim.yokePlace=chooseApron
 function cancelYoke(a){
  const k=a.yoke
  // An interrupted lowering is still on the shoulder. An interrupted
  // pickup leaves the unloaded rack at its original position.
  if(k.phase==='lower'||k.phase==='carry')a.yoke=lifted(a)
  else{
   k.phase='parked';k.order=false;k.loaded=false;k.elapsed=0;k.goal=null
  }
 }
 function yokeStep(a,dt,eye,observing){
  const k=a.yoke
  if(!k.goal||a.path.length)return false
  if(between(a,k)>.045){
   cancelYoke(a);a.wait=.25;return false
  }
  if(k.phase!==k.goal){
   if(a.speed>.03||cos(k.angle-a.angle)<.9998)return false
   const b=byId.get(k.site).biz
   if(k.goal==='lower'&&!isOpen(b,sim.hourNow)){cancelYoke(a);a.wait=.25;return false}
   // Never drop onto an occupied spot. Queue admission has not started.
   const crowded=(x,y)=>{
    const dx=x-k.x,dy=y-k.y,t=-dx*b.c+dy*b.v,r=dx*b.v+dy*b.c
    return t> -1.72&&t<1.48&&r> -.44&&r<1.04
   }
   if(!observing&&crowded(...eye)||actors.some(o=>o!==a&&abs(o.x-k.x)<2&&abs(o.y-k.y)<2&&crowded(o.x,o.y))){
    k.crowded=(k.crowded||0)+dt
    if(k.goal==='lower'&&k.crowded>3.1){cancelYoke(a);a.action='让路';info.yokeWaits++}
    a.wait=.45;a.activity='等候';return true
   }
   k.phase=k.goal;k.elapsed=0;k.loaded=!!a.carry;k.item=a.cargo||null
   a.x=k.x;a.y=k.y
   k.z=ground(k.x,k.y);a.purchaseItem=null
  }
  a.action=a.activity=k.phase==='lower'?'卸担':'起担'
  a.angle=k.angle;a.turnRate=a.speed=a.strength=a.work=a.greet=a.look=a.eyeLead=0
  a.speech=-1;k.elapsed+=dt
  if(k.elapsed>=k.duration){
   if(k.phase==='lower'){
    k.phase='parked';k.order=true;k.loaded=false;k.elapsed=0;k.goal=null;info.yokeDrops++
   }else{a.yoke=lifted(a);info.yokeLifts++}
   a.wait=.16;a.target=null;a.action='收手'
  }
  return true
 }
 const hours=(b,h)=>h>=b.open&&h<b.close
 // Someone arriving just ahead of morning opening can wait outdoors for
 // three real seconds. If the clock stops, restore normal after-hours entry.
 const dueShortly=(b,h)=>!b.shutter.open&&h<b.open&&b.open-h<=sim.pace*3
 const isOpen=(b,h)=>hours(b,h)&&(!b.shutter||b.shutter.open===1&&!b.shutter.pending&&b.shutter.phase!=='火警让门')
 function resetShutters(){
  for(const b of shutters)b.shutter={open:null,phase:'候时',pending:0,clearAt:0,opening:0,closing:0,safety:0}
 }
 const grip=(b,t)=>[...b.at(-2.005+1.42*t,4.285),b.floorZ+1.16*b.s]
 const sill=(b,t)=>b.at(-1.765+1.42*t,3.825)
 function leaveSill(a){
  if(!a||!a.doorAim&&!a.shutter)return
  a.doorAim=0;a.shutter=null;a.path.length=0;a.wait=.1;a.action=null;a.target=null
 }
 function checkDoors(eye,observing,h,now){
  doorTurns.clear()
  for(const b of shutters){
   const s=b.shutter,a=b.owner
   if(!a)continue
   const open=hours(b,h)
   if(s.open===null)s.open=+open
   const danger=sim.fire&&dist(b,sim.fire)<30
   let safety=false,inside=false
   if(!observing){
    const dx=eye[0]-b.x,dy=eye[1]-b.y
    const u=(dx*b.c-dy*b.v)/b.s,v=(-dx*b.v-dy*b.c)/b.s
    inside=abs(u)<4.5&&v> -4.65&&v<4.29
    safety=inside||s.open>0&&v>=4.25&&v<5.16&&u> -2.65&&u<1.15
   }
   // Abort an unserved shop approach at closing. Existing exchanges are
   // released at their normal ledger boundary in advanceExchanges().
   if(!open&&b.queue.length){
    for(const uid of [...b.queue]){
     const q=byId.get(uid)
     if(q&&!q.exchange)change(q,q.state)
    }
   }
   if(!open||s.open<1||s.pending){
    // Include off-camera residents. A lodger already in the rear room can
    // stay. A guest in the aisle or someone coming home needs a way out.
    for(const m of actors){
     if(!m.rank||abs(m.x-b.x)>8||abs(m.y-b.y)>8)continue
     const u=((m.x-b.x)*b.c-(m.y-b.y)*b.v)/b.s,v=(-(m.x-b.x)*b.v-(m.y-b.y)*b.c)/b.s
     const guest=m.biz!==b&&m.lodging!==b.id&&m.inside===b
     const crossing=u> -2.8&&u<1.2&&v>2.82&&v<6.1&&(m.arriveShop===b||m.inside===b||v<4.9)
     if(!guest&&m.arriveShop===b&&v>5.25&&dueShortly(b,h))continue
     if((crossing||guest)&&(!open||v>3.13&&v<5.1)){
      if(!open&&guest&&!m.path.length&&!m.exchange){
       if(m.action==='避雨')m.wait=0
       if(m.wait<=.15)doorTurns.add(m)
      }
      safety=true;break
     }
    }
   }
   if(danger||safety){
    s.clearAt=now+(danger?2:1.2)
    if(s.open<1){s.open=1;s.safety++}
   }
   const wait=now<s.clearAt
   const next=wait||sim.mode!=='life'?0:a.shutter&&open===a.shutter.opening?a.doorAim:open?s.open<1?1:0:s.open>0?-1:0
   if(next!==s.pending){
    leaveSill(a)
    if(next){a.path.length=0;a.wait=0;a.action=null}
    s.pending=next
   }
   if(s.pending&&!a.doorAim&&!a.path.length&&a.wait<=.15)doorTurns.add(a)
   s.phase=danger?'火警让门':wait&&!open?'留门':a.shutter?a.shutter.opening?'开门':'关门':next?'前往门口':open?'营业':'打烊'
  }
 }
 function doorStep(a,dt){
  const b=a.biz,s=b.shutter
  if(!a.doorAim||a.path.length)return false
  const opening=a.doorAim===1
  if(!a.shutter){
   if(dist(a,sill(b,s.open))>.035){leaveSill(a);return false}
   const diff=atan2(-b.c,-b.v)-a.angle
   if(a.speed>.04||abs(atan2(sin(diff),cos(diff)))>.036)return false
   // A manual clock jump can reverse a partly opened door. Resume at its
   // current grip position, using the inverse of t²(3−2t).
   const progress=opening?s.open:1-s.open
   const elapsed=progress>0?.44+1.76*(.5-sin(Math.asin(1-2*progress)/3)):0
   a.shutter={opening,elapsed,duration:2.64,progress:s.open,handle:grip(b,s.open),travel:1.42*b.s}
   a.action=opening?'开门':'关门'
  }
  const k=a.shutter
  k.elapsed=min(k.duration,k.elapsed+dt)
  const t=clamp((k.elapsed-.44)/1.76,0,1),p=t*t*(3-2*t)
  k.progress=s.open=opening?p:1-p;k.handle=grip(b,s.open)
  const pos=sill(b,s.open)
  a.distance+=dist(a,pos);a.x=pos[0];a.y=pos[1];a.angle=atan2(-b.c,-b.v)
  a.speed=a.strength=a.work=a.greet=a.turnRate=a.look=a.eyeLead=0
  a.activity=a.action;a.speech=-1
  if(!a.off)sampleFloor(a)
  if(k.elapsed>=k.duration){
   if(opening)s.opening++;else s.closing++
   leaveSill(a);s.pending=0
  }
  return true
 }
 const busyHour=(a,h)=>h>=a.start&&h<a.end
 // Goods belong to the shop that received them. A courier's package need
 // not be the shop's regular merchandise; count incoming lots by item, too.
 const products={
  '米铺':'白米','绢铺':'素绢','座':'木札','大商家':'细麻布','纸扇铺':'折扇','药铺':'香囊','旅宿':'草鞋',
  '青物':'青菜','荒物':'竹笼','濑户物':'陶碗','染布':'靛布','马店':'草料','铁匠铺':'铁钉','茶屋':'茶叶',
  '脚店':'草鞋','北山茶亭':'山茶','上京商家':'和纸','深草茶屋':'茶叶','稻荷门前铺':'绘马','太秦米铺':'糙米','岚山脚店':'草履'
 }
 const districtsGoods={'米铺':['白米','粳米','糙米'],'青物':['青菜','芜菁','萝卜'],'绢铺':['素绢','细绢','绢带'],
  '濑户物':['陶碗','茶盏','陶壶'],'染布':['靛布','茜染布','蓝染布'],'荒物':['竹笼','麻绳','木勺'],'座':['木札','货签','木札']}
 const knownItems=new Set([...Object.values(products),...Object.values(districtsGoods).flat(),'布包'])
 const basket={items:[],parcel:null,pending:null,last:null}
 sim.basket=basket
 function catalogue(){
  const links=[1,2,3,4,5,6,4,0]
  for(const s of shops){
   // The reserve is not displayed stock. A desk can only exhibit an item
   // that has physically arrived and has not since left the shop.
   s.receipts=[]
   s.showItem=()=>{
    if(!s.exchangeDesk||!s.stock)return null
    for(let i=s.receipts.length-1;i>=0;i--){
     const item=s.receipts[i]
     if(s.lots[item]>0)return item
    }
    return null
   }
   const region=s.y>250?1:s.y< -550?2:s.x< -200?1:0
   s.item=s.n||s.special>=0?products[s.type]:districtsGoods[s.type]?.[region]||products[s.type]
   if(!s.item)s.item='布包'
   const named=eight[links[s.special]]
   if(named&&named!==s&&named.special===links[s.special])s.partner=named
   else if(s.access){
    const near=s.access.r.frontages.filter(b=>b!==s&&abs(b.access.t-s.access.t)<95&&line(...s.access.center,...b.access.center))
    near.sort((a,b)=>abs(a.access.t-s.access.t)-abs(b.access.t-s.access.t))
    s.partner=near.find(b=>s.type!==b.type)||near[0]
   }
  }
 }
 catalogue()
 const goodsCount=(s,item=s.item)=>item===s.item?s.reserve+(s.lots[item]||0):s.lots[item]||0
 function receive(s,item){
  if(s.stock>=99)return false
  s.lots[item]=(s.lots[item]||0)+1;s.stock++;s.receipts.push(item)
  if(s.exchangeDesk&&s.owner&&s.worksite)s.owner.pendingCheck=item
  return true
 }
 function give(s,item){
  if(s.lots[item]){
   const i=s.receipts.indexOf(item)
   if(i>=0)s.receipts.splice(i,1)
   if(!--s.lots[item])delete s.lots[item]
   s.stock--;return true
  }
  if(item===s.item&&s.reserve>0){s.reserve--;return true}
  return false
 }
 function counterReason(a,h=sim.hourNow){
  if(!a||a.rank||a.biz?.owner!==a||byId.get(a.uid)!==a)return '请找店主本人'
  if(sim.mode!=='life'||!isOpen(a.biz,h)||a.state==='closed'||a.state==='pack')return '今日歇业'
  if(a.displaced||sim.fire&&dist(a,sim.fire)<28)return '火警中，先到安全处'
  if(sim.closest!==a||sim.talk!==a)return '请走近店主，按 X 招呼'
  if(a.state!=='open'||dist(a,a.biz.desk)>2.25)return '请等店主回柜'
  return ''
 }
 function offer(a=sim.talk){
  const s=a?.rank===0?a.biz:null,m=s?.memory,p=basket.parcel,j=basket.pending
  const other=p?byId.get(p.targetUid)?.biz:s?.partner,uid=other?.id||null
  const open=other?.owner&&isOpen(other,sim.hourNow)
  const wait=max(0,(j?.until||0)-sim.clock,(a?.service||0)-sim.clock,(s?.cashierUntil||0)-sim.clock)
  const busy=wait>0||!!j
  const reason=counterReason(a)||(busy?j?'正在交接':'前一位客人还在交接':'')
  const check=why=>({ok:!why,reason:why||''})
  const available=s?goodsCount(s):0
  const buy=check(reason||(!available?'今日售罄':basket.items.reduce((n,x)=>n+x.qty,0)>=12?'随身行囊已满':''))
  const take=check(reason||(p?'已有一件待送':!available?'今日无余货':!other?.owner?'附近暂无委托':
   !open?'收货处已歇业':other.stock>=99?'收货处已满':sim.fire&&dist(other,sim.fire)<28?'收货处附近有火警':''))
  const deliver=check(reason||(!p?'还没有取件':a.uid!==p.targetUid?'请送往'+p.target+'的'+(other?.owner?.name||'店主'):s.stock>=99?'货架已满':''))
  const visits=a?.visits||0,remember=visits>1||!!m?.last,trust=m?.trust||0
  const line=!s?'':p&&p.targetUid===a.uid?'辛苦了，是'+p.from+'送来的'+p.item+'吧？':
   p&&p.fromUid===a.uid?'请把'+p.item+'交给'+p.target+'的'+other?.owner?.name+'。':
   m?.last==='received'?'上回那份'+m.item+'收到了，多谢。':
   m?.last==='done'?'上次托您捎去的'+m.item+'已经送到。':
   m?.last==='buy'?'上回带走的'+m.item+'可还合用？':
   remember?'又见面了。今日也备了'+s.item+'。':
   a.temper==='寡言'?'请看，今日的'+s.item+'。':a.temper==='谨慎'?'先看看'+s.item+'的成色吧。':'客官，请进。来看看'+s.item+'吧。'
  return {ok:!reason,reason,uid:s?.id||null,item:s?.item||'',qty:1,available,target:other?.type||'',targetUid:uid,
    visits,trust,remember,line,busy,wait,buy,take,deliver,seconds:1.18}
 }
 function trade(kind,a=sim.talk){
  const q=offer(a)
  if(!['buy','take','deliver'].includes(kind)||!q[kind].ok)return {ok:false,kind,reason:q.reason||q[kind]?.reason||'未知交接'}
  const item=kind==='deliver'?basket.parcel.item:q.item
  const target=kind==='buy'?'':q.target,targetUid=kind==='buy'?null:q.targetUid
  const job={kind,uid:a.uid,item,qty:1,target,targetUid,start:sim.clock,until:sim.clock+q.seconds,seconds:q.seconds}
  basket.pending=job;a.biz.playerUntil=max(a.biz.playerUntil,job.until+.28)
  return {ok:true,reason:'正在交接',...job}
 }
 function remember(s,last,item){
  const m=s.memory
  m.last=last;m.item=item;m.time=sim.clock;m.trust=min(99,m.trust+1)
  m[last]=min(9999,(m[last]||0)+1)
 }
 function finishTrade(){
  const j=basket.pending
  if(!j)return
  const a=byId.get(j.uid),s=a?.biz,p=basket.parcel
  let fail=counterReason(a)
  if(!fail&&sim.clock<j.until)return
  if(!fail&&j.kind==='take'){
   const target=byId.get(j.targetUid)?.biz
   if(p||!target?.owner||!isOpen(target,sim.hourNow)||target.stock>=99||sim.fire&&dist(target,sim.fire)<28)fail='暂时无法托付'
  }
  if(!fail&&j.kind==='deliver'&&(!p||p.targetUid!==j.uid||p.item!==j.item||s.stock>=99))fail='收货条件已变'
  if(!fail&&j.kind!=='deliver'&&!give(s,j.item))fail='柜上已无余货'
  let reason=fail
  if(!fail){
   if(j.kind==='buy'){
    const row=basket.items.find(r=>r.item===j.item)
    if(row)row.qty++;else basket.items.push({item:j.item,qty:1})
    s.sales++;info.sales++;info.playerBuys++;remember(s,'buy',j.item)
    reason='已收入行囊 · '+j.item
   }else if(j.kind==='take'){
    basket.parcel={item:j.item,qty:1,from:s.type,fromUid:s.id,target:j.target,targetUid:j.targetUid}
    remember(s,'sent',j.item);reason='已取'+j.item+'，请送往'+j.target
   }else{
    receive(s,p.item);remember(s,'received',p.item)
    const from=byId.get(p.fromUid)?.biz
    if(from){
     remember(from,'done',p.item)
     know(from.owner,a,'收货方',p.item);know(a,from.owner,'供货方',p.item)
    }
    info.deliveries++;info.playerDeliveries++;basket.parcel=null
    reason='已交给'+a.name+' · '+j.item
   }
   s.cashierUntil=sim.clock+.42
  }
  basket.last={...j,time:sim.clock,ok:!fail,reason}
  basket.pending=null
 }
 Object.assign(sim,{trade,offer})
 const travelRoles=['脚夫','采购客','行商','旅人','参拜客','农民','町人','僧侣','足轻','武士']
 const roster=['石原市藏','野口弥助','柴田又八','井上阿枫','村上兵吉','大石宗介','田边阿登','西村小平','松本清吉','中井阿花','吉川阿濑','山口善太','藤田辰藏','石川阿梅','本多佐吉','杉山三郎','竹内阿鹤','佐野六兵卫','平井甚助','小川小夜']
 const family=('松本 井上 细川 川口 山口 西村 东山 中井 堀内 杉本 石川 野口 吉田 平井 高桥 小野 三好 藤田 栗原 稻田 '+
  '村上 西田 木下 松井 佐野 米田 中野 清水 林 小川 大谷 山田 池田 石原 川上 大岛 吉川 金井 佐藤 藤原 '+
  '前田 安井 坂口 田村 水谷 近藤 长谷川 中川 石井 田边 小田 黑田 井口 武田 增田 片山 青木 山下 荒木 松田 '+
  '山本 浅井 松尾 森 斋藤 小池 上田 竹内 新井 坂本 内藤 西山 竹田 土井 服部 河合 平田 川村 中山 柴田 '+
  '神谷 三宅 大野 田中 伊藤 宫本 伊东 永井 桥本 高木 中村 角田 森田 石田 中岛 小林 畠山 岸本 酒井 古市').split(' ')
 const male='清吉 茂作 吉兵卫 长次 源太 市藏 八助 太吉 藤太 次郎 平七 作兵卫 弥助 喜六 甚三 松吉 忠次 宗介 弥太郎 吉松 六郎 宗次郎 佐吉 与平 甚八 德藏 平助 勘太郎 善次 仁兵卫 庄吉 赖助'.split(' ')
 const female='阿千 阿菊 阿梅 铃 阿春 阿夏 小夜 阿市 阿雪 阿登 阿光 阿福 阿花 阿鹤 阿松 阿濑 千代 阿竹 阿桐 阿初 阿绫 阿静 阿枫 阿妙 阿篠 阿绢 阿菱 阿莲 阿燕 阿珠 阿萩 阿吉'.split(' ')
 const namesInUse=new Set()
 // Each person keeps at most six recent contacts. A look-up concerns one
 // neighbour already found by the avoidance grid; no city-wide pair scan.
 const acquaintance=(a,uid)=>a.links?.find(v=>v.uid===uid)
 function know(a,o,kind,item){
  if(!a||!o||a===o)return
  const links=a.links??=[]
  const i=links.findIndex(v=>v.uid===o.uid)
  const q=i<0?{uid:o.uid,count:0}:links.splice(i,1)[0]
  q.kind=kind;q.item=item||null;q.count=min(99,q.count+1);q.time=sim.clock
  links.unshift(q)
  if(links.length>6)links.pop()
 }
 function converse(a,b){
  const repeat=acquaintance(a,b.uid)
  know(a,b,'同伴');know(b,a,'同伴')
  if(repeat)info.reunions++
  info.conversations++
 }
 function contacts(a){
  if(!a||byId.get(a.uid)!==a)return []
  return (a.links||[]).map(v=>({...v,name:byId.get(v.uid)?.name}))
 }
 sim.contacts=contacts
 // An invitation belongs to two real people. Its doorstep is off the queue,
 // and stays outside the doorway. Walking, avoiding and replanning use the
 // normal scheduler. Only both actual arrivals advance a conversation.
 const calls=[]
 const invitations=[
  [10017,10065,'家人','家里惦记染布铺的活儿',2,1],
  [10003,10001,'朋友','想和老朋友聊聊两家的染色手艺',28,1],
  [10011,10045,'亲戚','家里惦记荒物铺学徒的近况',54,0],
  [21006,21005,'街坊','想问问街坊今年的收成',13,0],
  [20003,20002,'朋友','约好歇手时聊聊各自的手艺',33,1],
  [30001,30004,'同住','歇工后约了一起去街上走走',9,1],
  [30102,30101,'同住','想听听行商带回的消息',48,0],
  [30201,30202,'同住','约好碰面问行情',64,1],
  [30301,30302,'同住','约好说说参拜的路',23,1],
  [30405,30403,'同住','想听听外地市集的见闻',74,0],
  [30502,30501,'同住','约好碰面聊收成',39,0],
  [30601,30602,'同住','约了一起去走走',18,1],
 ]
 function porch(b,guest,walk){
  if(!b.link)return
  const {r,t}=b.link
  const trunks=world.frontTrees?.filter(([x,y])=>abs(x-b.x)<26&&abs(y-b.y)<26)||[]
  const acrossTrunk=([x,y],[u,v])=>trunks.some(([tx,ty,radius])=>{
   const dx=u-x,dy=v-y,t=clamp(((tx-x)*dx+(ty-y)*dy)/(dx*dx+dy*dy||1),0,1)
   return hypot(tx-x-t*dx,ty-y-t*dy)<radius+.265
  })
  const side=Math.sign((b.front[1]-r.y)*r.dx-(b.front[0]-r.x)*r.dy)||1
  for(const offsetAlong of [2.23,3.57,4.5,5.16])for(const dir of [-1,1]){
   const mid=t+dir*offsetAlong
   const towards=guest.link?.r===r&&abs(guest.link.t-mid)>6?Math.sign(guest.link.t-mid):dir
   const end=mid+towards*min(16,max(9,abs((guest.link?.t??mid)-mid)))
   if(mid<1||mid>r.length-1||walk&&(end<1||end>r.length-1))continue
   const offset=abs((b.front[1]-r.y)*r.dx-(b.front[0]-r.x)*r.dy)-.61
   const places=[0,1].map(i=>roadPoint(r,mid+(i?-1:1)*towards*.69,side*offset))
   const lanes=[0,1].map(i=>side*(i?-.23:1.09))
   const road=places.map((p,i)=>roadPoint(r,mid+(i?-1:1)*towards*.69,lanes[i]))
   const stroll=lanes.map(l=>roadPoint(r,end,l))
   if(acrossTrunk(...places)||places.some((p,i)=>acrossTrunk(road[i],p)||walk&&acrossTrunk(p,stroll[i])))continue
   if(places.some((p,i)=>b.queuePoints.some(q=>hypot(p[0]-q[0],p[1]-q[1])<1.31)||
      !clearSegment(road[i],p,.16)||walk&&!clearSegment(p,stroll[i],.16))||!clearSegment(...places,.16))continue
   const lengths=stroll.map(([x,y],i)=>hypot(x-places[i][0],y-places[i][1]))
   return {places,road,stroll,lengths}
  }
 }
 function invite(){
  for(const [i,j,kind,why,due,walk] of invitations){
   const members=[byId.get('R'+i),byId.get('R'+j)]
   if(members.some(a=>!a||a.bond||a.vehicle||a.trip||a.watchDuty||a.errands||a.errandFirst||a.journey||a.carry))continue
   const [a,b]=members
   if(a.street!==b.street&&a.biz.link?.r!==b.biz.link?.r||kind==='同住'&&a.biz!==b.biz)continue
   const plans=members.map((p,i)=>porch(p.biz,members[1-i].biz,walk))
   if(plans.some(p=>!p))continue
   const call={members,plans,kind,why,walk,due,phase:'',host:0,count:0,last:null,until:0}
   calls.push(call)
   for(const m of members)m.bond=call
  }
 }
 const peer=a=>a.bond.members[a.bond.members[0]===a?1:0]
 function social(a){
  const c=a?.bond
  if(!c&&a?.shift)return shiftAt(a)
  if(!c||byId.get(a.uid)!==a)return null
  const other=peer(a),place=c.members[c.host].biz
  const phase=c.phase==='赴约'&&a.action==='候友'?'等候':c.phase
  const relation=c.kind==='同住'?'我和'+other.name+'同住一处。':other.name+'是我的'+c.kind+'。'
  if(showers&&a.eaveUntil>sim.clock&&a.shelter&&other.shelter===a.shelter)
   return {kind:c.kind,peer:other,place:a.shelter,phase:'交谈',count:c.count,last:c.last,why:'同檐避雨',
    line:relation+'我们在这儿避避雨。',dialogue:['往里站点，檐下还空着。','好，等雨小些再走。']}
  const shop=place.owner.name+'的'+(place.type==='染布'?'染布铺':place.type)
  const status=phase==='赴约'||phase==='等候'?(phase==='等候'?'我在':'约在')+shop+'门前'+(phase==='等候'?'等人。':'碰面。'):
   phase==='同行'?'我们正一起走一段。':phase==='告别'?'我们就要分头走了。':
   c.count?'我们在铺前见过'+c.count+'回了。':c.why+'。'
  const dialogue=phase==='告别'?['就送到这儿吧。','好，回头见。']:phase!=='交谈'?null:
   c.count>1?['上回说的事，还记得吗？','记得，正想跟你细说。']:
   c.kind==='家人'?['家里可都好？','都好，叫你别太操劳。']:
   c.kind==='亲戚'?['在铺里学了不少本事呢。','那就好，家里都惦记你。']:
   c.members[0].id===10003?['上回那匹布，颜色可还好？','已经晾干了，正想和你说。']:
   c.members[0].id===21006?['今年雨水足，菜长得好。','哪天也给我留一捆吧。']:
   c.members[0].id===30001?['师父教我打了把小锄头。','哪日让我也瞧瞧。']:
   c.members[0].id===30502?['今年的豆子结得密。','那入秋该有好收成了。']:
   c.walk?['歇一会儿，一起走走？','好，咱们边走边说。']:['铺里近日可忙？','今天才有空，正好见一面。']
  return {kind:c.kind,peer:other,place,phase,count:c.count,last:c.last,why:c.why,line:relation+status,dialogue}
 }
 sim.social=social
 function meetUnderEaves(){
  // Existing relationships only. A roof has finite, independently claimed
  // standing places. Never move or displace a stranger to seat a friend.
  for(const c of calls){
   const [a,b]=c.members
   if(c.phase||a.rainMet||b.rainMet||!a.shelter||a.shelter!==b.shelter||!a.underCover||!b.underCover||
    a.state!=='rain'||b.state!=='rain'||a.activity!=='避雨'||b.activity!=='避雨'||a.carry||b.carry||
    a.speed>.06||b.speed>.06||sim.chat?.person===a||sim.chat?.person===b||between(a,b)>2.45||
    !line(a.x,a.y,b.x,b.y))continue
   a.rainMet=b.rainMet=true
   a.eaveUntil=b.eaveUntil=a.chatUntil=b.chatUntil=sim.clock+6.8
   a.partner=b.uid;b.partner=a.uid
   converse(a,b);info.eaveTalks++
  }
 }
 function endCall(c,interrupted){
  const done=c.phase!=='赴约'
  c.phase='';c.until=0
  c.due=sim.clock+(done?118+c.members[0].id%43:7+c.members[1].id%17)
  if(interrupted)info.missedCalls++
  for(const a of c.members){
   a.partner=null;a.chatUntil=0;a.speech=-1;a.action=null;a.wait=.15;a.target=null;a.path.length=0
   a.cooldown=sim.clock+15
  }
 }
 function socialTick(h,rain){
  for(const c of calls){
   const now=sim.clock
   if(!c.phase&&now<c.due)continue
   const [a,b]=c.members
   if(!c.phase)c.due=now+.75
   if(rain||sim.fire||sim.mode!=='life'||h<8.6||
      c.members.some(m=>m.state!=='out'||!busyHour(m,h)||h>=12+m.id%6*.1&&h<13+m.id%4*.1||m.restPhase||m.rescue)){
    if(c.phase)endCall(c,true)
    continue
   }
   const rest=12+min(a.id%6,b.id%6)*.1
   const stop=min(a.end,b.end,h<rest?rest:24)
   if(!c.phase){
    if(h>16.65)continue
    if(c.members.some(m=>sim.chat?.person===m||m.chatUntil>now||m.pairUntil>now||m.inside||m.arriveShop||m.leaveEave||
     m.leaveDoor||m.shelter||m.destination||m.transaction||m.carry||m.marketGoal||m.purchaseItem||m.exchange||
     m.path.length&&m.action!==m.role))continue
    c.host=c.count%2
    const site=c.members[c.host].biz
    if(!isOpen(site,h)||c.members.some(m=>{
     const d=dist(m,site.front)
     return d>68||h+(d/(1.04+.091*(m.id%6))+9.5)*sim.pace>=stop
    }))continue
    c.phase='赴约';c.until=now+80
    // Even if the rain lifts or the clock jumps at noon, split departures.
    for(const next of calls)if(!next.phase)next.due=max(next.due,now+2.55)
    info.invitations++
    for(const m of c.members){
     m.path.length=0;m.wait=0;m.action=null;m.nodUntil=0;m.partner=peer(m).uid
    }
    continue
   }
   if(c.phase==='交谈'||c.phase==='告别'){
    if(now<c.until)continue
    if(c.phase==='告别'||!c.walk||h+sim.pace*(dist(a,c.plans[c.host].stroll[0])+5.5)>=stop){endCall(c,false);continue}
    c.phase='同行';c.until=now+35
    for(const m of c.members){m.wait=0;m.action=null}
    continue
   }
   if(now>c.until){endCall(c,true);continue}
   if(c.members.some(m=>sim.chat?.person===m||m.path.length||m.speed>.07))continue
   const met=c.phase==='赴约',plan=c.plans[c.host],p=met?plan.places:plan.stroll
   if(dist(a,p[0])>.25||dist(b,p[1])>.25||between(a,b)>1.84||!line(a.x,a.y,b.x,b.y))continue
   c.phase=met?'交谈':'告别';c.until=now+(met?6.8:3.4)
   a.chatUntil=b.chatUntil=c.until
   if(met){
    c.count++;c.last=now
    info.homeVisits++
    if(c.count>1||acquaintance(a,b.uid))info.reunions++
    info.conversations++
    know(a,b,c.kind);know(b,a,c.kind)
    for(const m of c.members)m.connection=min(99,(m.connection||0)+1)
   }else info.strolls++
  }
 }
 function socialRoute(a,go){
  const c=a.bond,i=c.members[0]===a?0:1,plan=c.plans[c.host]
  const walk=c.phase==='同行'
  const p=(walk?plan.stroll:plan.places)[i]
  if(dist(a,p)<.22){a.action=walk?'等同伴':'候友';a.wait=81;return}
  const via=walk||dist(a,p)<4?[]:[plan.road[i]]
  go(walk?'结伴':i===c.host?'迎客':'探望',p,.01,via)
  if(a.action==='等候')endCall(c,true)
 }
 function actor(id,rank,x,y,biz,role){
  const k=(id*157+43)%977,hero=rank===0?biz.special:-1
  role=role||(rank===0?biz.type+'经营者':rank===1?['送货人','伙计','工匠','学徒'][id%4]:travelRoles[id%10])
  const woman=hero>=0?[3,6,7].includes(hero):!['僧侣','足轻','武士','车夫'].includes(role)&&k%11<4
  const age=hero>=0?[48,27,56,38,24,51,44,32][hero]:role==='学徒'?18+k%10:/送货人|脚夫/.test(role)?20+k%37:20+k%48
  const face=woman?2:age<32?1:age<52?0:3
  let name=hero>=0?names[hero]:roster[id-10000]
  if(!name){
   const given=woman?female:male
   for(let i=0;i<family.length*given.length;i++){
    const n=id*131+797*i+509
    name=family[n%family.length]+given[floor(n/family.length)%given.length]
    if(!namesInUse.has(name)&&!roster.includes(name))break
   }
  }
  namesInUse.add(name)
  const start=rank===0?biz.open:rank===1?5.5+id%4*.35:6+id%8*.52
  const end=rank===0?biz.close:rank===1?18+id%4*.55:16.5+id%8*.58
  const schedule=rank===0?[[start-1,'备货'],[start,'营业'],[end,'收摊'],[end+.5,'休息']]:[[start,role],[12+id%6*.1,'歇脚'],[13+id%4*.1,'出行'],[end,rank===1?'归家':'投宿']]
  const a={id,tool:rank?0:[1,2,2,3,2,1,2,3][hero]||2,uid:rank===0?biz.id:'R'+id,name,sex:woman?'女':'男',
   age,rank,face,role,biz,start,end,schedule,
   bedtime:max(rank?end+.7:end+.68,20.3+k%16*.12),rise:max(3.8,start-(rank?.18:1.12)-k%8*.035),
   stride:1.235*(1+((id*43%37)/36-.5)*.11-(age>54?.05:0)-(role==='脚夫'?.03:0)),
   restWeight:0,restPhase:0,restStyle:null,resting:false,sleep:0,
   temper:['寡言','和气','谨慎'][id%3],home:rank===0?biz.home:biz?.at(biz.set===28?-2.91:1.67,-1.17),relation:rank===0?biz.partner?.id:biz?.id,visits:0,
   x,y,z:0,angle:rank===0?atan2(-biz.c,-biz.v):id%2?0:PI,phase:k/977,task:id%3,color:colors[hero>=0?hero:k%colors.length],
   height:.922+k%13*.009,width:.878+(id*17%18)*.015,hat:rank>0&&id%3===1,cart:false,carry:rank>0&&(role==='送货人'||role==='脚夫'),
   speed:0,strength:0,work:0,look:0,greet:0,greetTime:0,eyeLead:0,speech:-1,handoff:0,activity:'歇脚',path:[],wait:0,seq:k%5,distance:0,street:core,lane:-198}
  if(rank&&biz){
   const bed=biz.beds++%14
   a.bedU=[-3.44,3.13,-2.09,1.85,.54,-.68,-3.45][bed%7]
   a.home=biz.at(a.bedU,bed<6?-1.49:bed===6?-2.34:-3.17)
  }
  if(a.carry)a.cargo=biz.item
  actors.push(a);byId.set(a.uid,a);return a
 }
 let count=78,all=true,frame=0,cursor=0,incident=null
 // The authored tours share the ordinary walkable roads. Only their road and
 // precinct coordinates are used, never the active tour or camera position.
 const journeys=[],departures=[],unlinked=[]
 Object.assign(sim,{journeys,departures,unlinked})
 function pilgrimage(){
  if(!network||world.legacy872||world.legacy1364||!world.paths?.length)return
  const tours=world.paths.slice(0,20).map(([,p])=>p.map(point))
  if(tours.length<20||world.paths[4][0]!=='四条商街至祇园')return
  const way=(i,m,n)=>tours[i].slice(m,n==null?undefined:n+1)
  const distance=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])
  const shrine=[[899,-131],[899,-115],[904,-108]]
  const gion=[...way(4,11),...shrine],kiyo=way(5,17)
  const roles=['参拜客','旅人','町人','僧侣','参拜客','农民','行商','旅人']
  const halls={'祇园社':[905,-81],'清水寺仁王门':[1084,-401],'建仁寺':[733,-239],'六波罗蜜寺':[736,-391],
   '八坂塔':[950,-303],'稻荷社前':[719,-1790],'东福寺':[657,-1236],'东寺':[-263,-1144],'金阁寺':[-969,1398],
   '北野社':[-730,1129],'本能寺':[-14,-82],'广隆寺':[-1661,312],'天龙寺':[-2806,420],'松尾社':[-2415,-400],
   '壬生寺':[-623,-286],'仁和寺':[-1401,1059],'下鸭神社':[733,1419],'御所前':[293,808],'妙觉寺':[78,148],
   '上贺茂神社':[299,2084],'相国寺':[343,1203],'银阁寺':[1511,964]}
  function add(group,origin,n,site,via){
   const b=typeof origin==='string'?shops.find(s=>s.n===origin):
    shops.find(s=>s.link&&!s.link.turn&&distance(s.link.center,origin)<.85)
   if(!b?.link||b.link.turn){unlinked.push({group,origin,site});return}
   const path=[b.link.center],metres=[0]
   for(const p of via){
    const q=path.at(-1),d=distance(q,p)
    if(d<.15)continue
    if(!line(...q,...p)){unlinked.push({group,origin,site,from:q,to:p});return}
    path.push(p);metres.push(metres.at(-1)+d)
   }
   const length=metres.at(-1)
   const j={group,shop:b.id,site,label:b.type+'至'+site,path,metres,length,hall:halls[site]}
   journeys.push(j)
   // Spread the two directions around the round trip. People heading back
   // have already visited the site before the opening time of the scene.
   for(let k=0;k<n;k++){
    const id=60000+group*100+k,v=2*(k+.19+((id*43)%79)/133)/n
    const d=length*min(v,2-v),index=metres.findIndex(t=>t>d)
    const p=path[index-1],q=path[index],u=(d-metres[index-1])/(metres[index]-metres[index-1])
    const angle=atan2(q[1]-p[1],q[0]-p[0])+(v>1?PI:0)
    let x=p[0]+(q[0]-p[0])*u,y=p[1]+(q[1]-p[1])*u
    const lane=.52+(id*7%17)*.039,X=x+lane*sin(angle),Y=y-lane*cos(angle)
    if(line(x,y,X,Y)){x=X;y=Y}
    departures.push({id,b,x,y,angle,journey:j,role:roles[(group*3+k)%roles.length],homeward:v>1,stage:v>1?index-1:index})
   }
  }
  // Four distinct origins around the Shijo, Gojo and Gion crossings.
  add(0,'茶屋',8,'祇园社',[[671,-198],...gion])
  add(1,'旅宿',8,'祇园社',[...way(4,7,10),...gion])
  add(2,'纸扇铺',9,'祇园社',[...way(4,6,10),...gion])
  add(3,'脚店',4,'祇园社',[[671,-352],[671,-293],[671,-198],...gion])
  add(4,'脚店',5,'清水寺仁王门',[...way(5,15,16),...kiyo])
  add(5,[197,-364],10,'清水寺仁王门',[...way(5,9,16),...kiyo])
  add(6,[127,-352],10,'六波罗蜜寺',[...way(5,9,16),[738,-368]])
  add(7,[394,-198],8,'建仁寺',[...way(4,7,10),[671,-293],[736,-293],[736,-279]])
  add(8,[381,-198],10,'八坂塔',[...way(4,7,13),...way(6,2,4),[956,-321]])
  add(9,[407,-268],9,'清水寺仁王门',[[432,-268],[432,-198],...way(4,8,13),...way(6,2)])
  // Additional long-distance pilgrims keep their own beds and return to
  // an actual open-front building. Roadside stops may span multiple nights.
  add(10,'深草茶屋',8,'东福寺',[[549,-1790],[531,-1560],[641,-1560],[657,-1389],[657,-1308]])
  add(11,'稻荷门前铺',4,'稻荷社前',[[643,-1790]])
  add(12,[535,-1606],11,'稻荷山',[[531,-1560],...way(18,4,11)])
  add(13,[672,-804],11,'清水寺仁王门',[[830,-810],...way(11,0,7).reverse()])
  add(14,[547,-938],8,'东福寺',[[547,-956],[514,-1134],[490,-1352],[605,-1389],[657,-1389],[657,-1308]])
  add(15,'上京商家',9,'金阁寺',[...way(12,13,21),...way(12,24)])
  add(16,'北山茶亭',4,'北野社',[...way(12,22,27).reverse()])
  add(17,[-43,716],7,'本能寺',[...way(12,0,13).reverse()])
  add(18,'太秦米铺',10,'广隆寺',[[-1661,174],[-1661,264]])
  add(19,'岚山脚店',5,'天龙寺',way(13,19))
  add(20,'岚山脚店',7,'松尾社',way(14,3,11))
  add(21,[-1003,-343],10,'松尾社',way(14,11,17).reverse())
  add(22,[-969,-340],9,'壬生寺',way(14,18,21))
  add(23,[-1307,910],12,'天龙寺',way(15,9))
  add(24,[-959,931],8,'仁和寺',way(15,6,8))
  add(25,[483,611],11,'下鸭神社',way(17,22,27).reverse())
  add(26,[115,277],9,'御所前',way(16,6,10))
  add(27,[863,391],11,'祇园社',way(17,0,9).reverse().concat(shrine))
  add(28,[211,-134],7,'妙觉寺',[[197,-134],[115,-134],[115,-44],[115,20],[115,100],[79,100],[79,113]])
  add(29,[-130,-134],10,'广隆寺',[[-143,-134],...way(13,5,14),[-1661,264]])
  add(30,[94,1040],13,'上贺茂神社',[...way(16,20,26),...way(16,29)])
  add(31,[483,589],9,'相国寺',way(16,13,17))
  add(32,[860,357],11,'银阁寺',way(17,9,14))
  add(33,[452,602],11,'银阁寺',way(17,14,29).reverse().filter((_,k)=>k<6||k>8))
  add(34,[-58,-966],10,'壬生寺',way(19,13,20).reverse())
  add(35,[547,-920],9,'东寺',way(19,21,25).reverse())
  add(36,[547,-812],11,'东福寺',[[547,-800],[830,-810],...way(11,9,15)])
  add(37,[-1687,173],10,'天龙寺',way(13,15))
  add(38,[-49,-134],5,'妙觉寺',way(1,0,5).reverse())
 }
 pilgrimage()
 // Trading streets use the same surveyed roads as the pilgrim routes.
 // A cut is a real crossing or the transition between two market areas,
 // never a despawn point. Positions on the links are measured from path[0].
 const cargoLines=[],carriers=[],hauliers=new Map()
 const cargoSpecs=[
  [7,'四条桥','四条市','祇园',0,0,1,[21030,22002,22005,60701]],
  [6,'五条桥','五条市','洛东',0,0,1,[30203,42311,42315]],
  [29,'西来道','下京','太秦道',274,298,1,[46261,46311,62907]],
  [17,'上京南口','下京','上京',555,577,-1,[61703]],
  [26,'御所南路','南市','御所前',209,216,1,[43171,43091,43291,43371,62600,62608]],
  [28,'工匠町辻','桥仓','工匠町',95,105,1,[62802]],
  [10,'深草街道','伏见道','深草',89,102,-1,[61000]],
  [24,'仁和寺道','洛北市','仁和寺道',191,207,1,[62406]],
  [37,'太秦西口','太秦','岚山道',274,301,1,[46541,46581,46641,46771,46831,30804,63707]]
 ]
 function onRoad(j,x,y){
  let best=Infinity,t=0,leg=1
  for(let i=1;i<j.path.length;i++){
   const [u,v]=j.path[i-1],p=j.path[i],d=j.metres[i]-j.metres[i-1]
   const dx=(p[0]-u)/d,dy=(p[1]-v)/d,w=clamp((x-u)*dx+(y-v)*dy,0,d)
   const gap=(x-u-w*dx)**2+(y-v-w*dy)**2
   if(gap<best){best=gap;t=j.metres[i-1]+w;leg=i}
  }
  return {t,leg,gap:Math.sqrt(best)}
 }
 function roadMark(j,t,lane=0){
  let i=1
  while(i+1<j.path.length&&j.metres[i]<t)i++
  const [x,y]=j.path[i-1],[u,v]=j.path[i],s=t-j.metres[i-1],d=j.metres[i]-j.metres[i-1]
  return [x+((u-x)*s+(v-y)*lane)/d,y+((v-y)*s-(u-x)*lane)/d]
 }
 function bank(r,t){return t<r.left?r.sign:t>r.right?-r.sign:0}
 function freightNetwork(){
  for(const [group,gate,inner,outer,start,finish,sign,ids] of cargoSpecs){
   const j=journeys.find(v=>v.group===group)
   if(!j)continue
   let left=start,right=finish
   if(gate.endsWith('桥')){
    const deck=world.bridges?.find(([,p,q])=>p&&q&&p[1]===260-j.path[0][1]&&q[1]===p[1])
    if(!deck)continue
    const endpoints=deck.slice(1,3).map(p=>onRoad(j,...point(p)))
    if(endpoints.some(p=>p.gap>.25))continue
    left=min(endpoints[0].t,endpoints[1].t)
    right=max(endpoints[0].t,endpoints[1].t)
   }
   const sites=new Map()
   for(const b of shops){
    if(!b.link||b.link.turn)continue
    // A connector can cross a courtyard to an adjacent row. Only accept
    // direct frontages whose unloading path stays on this road.
    if(hypot(b.link.center[0]-b.front[0],b.link.center[1]-b.front[1])>11.5)continue
    const {t,gap}=onRoad(j,...b.link.center)
    if(gap>.5||t>left-5&&t<right+5)continue
    sites.set(b.id,{b,t})
   }
   if(![...sites.values()].some(v=>v.t<left)||![...sites.values()].some(v=>v.t>right))continue
   const r={j,gate,inner,outer,left,right,sign,sites,ids}
   cargoLines.push(r)
   for(const id of ids)hauliers.set('R'+id,r)
  }
 }
 freightNetwork()
 function assignCarriers(){
  for(const [uid,r] of hauliers){
   const a=byId.get(uid)
   if(!a||a.bond||a.journey&&a.role!=='行商'||a.errandFirst||a.errands||a.trip&&!a.bridge||a.watchDuty||!r.sites.has(a.biz.id))continue
   const p=onRoad(r.j,a.x,a.y)
   if(p.gap>6)continue
   a.roadBook=r
   carriers.push(a)
   a.schedule[0][1]=r.gate+'经商';a.schedule[1][1]='途中歇脚'
   a.schedule[2][1]=r.inner+'与'+r.outer+'送货';a.schedule[3][1]='返店或借宿'
  }
 }
 function freight(a){
  const f=a?.haul,r=a?.roadBook
  if(!f||!r||byId.get(a.uid)!==a)return null
  const from=r.sites.get(f.from)?.b||a.biz,to=r.sites.get(f.to||f.lastShop)?.b||from
  const s=bank(r,f.t),target=bank(r,r.sites.get(to.id).t)
  const zone=s>0?r.inner:s<0?r.outer:r.gate
  const shop=to.owner.name+'开的'+to.type+(['染布','荒物','濑户物','青物'].includes(to.type)?'铺':'')
  const phase=a.state==='alarm'?'避火':a.state==='night'?a.resting?'夜宿':'投宿':a.state==='rest'?'歇脚':
   a.exchange?'交接':a.destination?'候柜':a.inside?'出店':a.underCover?'避雨':a.action==='候发'?'候发':
   !f.to?a.carry?'整货':'候货':!s?'途中':s!==target?target>0?'入市':'离市':a.carry?'送货':'取货'
  const item=a.cargo||a.exchange?.item||(!f.to&&f.lastItem)||to.item
  const line=phase==='候发'?'等到说好的时辰就动身。':phase==='候货'?'还得等铺里有货。':
   phase==='整货'?'这批'+item+'是从'+shop+'取的。容我歇口气。':
   a.exchange?'我正在'+shop+'交接货物。':a.inside?'刚在'+shop+'柜上办完事。':
   a.carry?'我从'+from.type+'来，得把'+item+'送到'+shop+'。':
   (target!==f.bank?'我走'+r.gate+'这条路，':'我在'+zone+'做买卖，')+'去'+shop+'取'+item+'。'
  return {phase,line,from,to,item,entries:f.entries,exits:f.exits,delivered:f.delivered,zone,gate:r.gate}
 }
 sim.freight=freight
 sim.traffic=()=>cargoLines.map(r=>{
  const row={gate:r.gate,inner:r.inner,outer:r.outer,inside:0,outside:0,crossing:0,moving:0,loaded:0,
   atMarket:0,onApproach:0,
   entries:0,exits:0,delivered:0,open:0,available:0,demand:0}
  for(const a of carriers)if(a.roadBook===r){
   const f=a.haul,s=bank(r,f?.t??onRoad(r.j,a.x,a.y).t)
   row[s>0?'inside':s<0?'outside':'crossing']++
   if(!a.inside&&!a.resting&&s)row[s>0?'atMarket':'onApproach']++
   if(a.carry)row.loaded++
   if(a.speed>.1)row.moving++
   if(f){row.entries+=f.entries;row.exits+=f.exits;row.delivered+=f.delivered}
  }
  for(const {b} of r.sites.values())if(b.owner?.open){
   row.open++;row.available+=b.reserve+b.stock
   row.demand+=max(0,5-b.reserve-b.stock)+min(7,b.sales)
  }
  return row
 })
 function advanceGoods(a){
  const f=a.haul,r=a.roadBook
  const {t,gap}=onRoad(r.j,a.x,a.y)
  f.t=t
  const s=bank(r,t)
  if(!s||gap>5)return
  if(f.bank&&s!==f.bank){
   if(s>0){f.entries++;info.marketEntries++}
   else{f.exits++;info.marketExits++}
   if(r.gate.endsWith('桥'))info.crossings++
   f.crossedAt=sim.clock
  }
  f.bank=s
 }
 // A distant merchant may reserve one native unit. It remains on the
 // shelf until handover. Players may still buy it, triggering a new order.
 function booked(b){
  if(!b.holdUid)return null
  const a=byId.get(b.holdUid),f=a?.haul
  if(f?.held===b.id&&f.to===b.id&&f.until>sim.clock&&!a.carry&&goodsCount(b))return a
  b.holdUid=null
  if(f?.held===b.id)f.held=null
  return null
 }
 function unbook(a){
  const f=a.haul
  if(!f?.held)return
  const b=a.roadBook.sites.get(f.held)?.b
  if(b?.holdUid===a.uid)b.holdUid=null
  f.held=null;f.until=0
 }
 const reservedForOther=(a,b)=>b.holdUid&&a.uid!==b.holdUid&&!!booked(b)||!!sim.commissions?.reserved?.(b)
 const supplyFor=(a,b)=>goodsCount(b)-(reservedForOther(a,b)?1:0)
 const shelfFor=(a,b)=>b.stock+b.reserve-(reservedForOther(a,b)?1:0)
 function orderFor(a,h){
  const f=a.haul,r=a.roadBook
  let top=null,best=-Infinity
  const departure=f.from&&r.sites.get(f.from),source=departure?bank(r,departure.t):f.bank
  for(const stop of r.sites.values()){
   const {b,t}=stop
   if(!isOpen(b,h)||!b.owner||sim.fire&&dist(b,sim.fire)<32||
    (a.carry?b.stock>=99||f.from===b.id:!supplyFor(a,b)))continue
   const d=abs(t-f.t),side=bank(r,t)
   const cross=side!==source,peak=h<10||h>=14,preferred=side===(h<12?1:-1)
   const available=supplyFor(a,b)
   const need=max(0,6-available)+min(b.sales,7)+(b.item===a.cargo?5:0)
   const traffic=b.queue.length*3+(b.busyUntil>sim.clock?3:0)+(f.lastShop===b.id?12:0)
   // Morning market stalls seek provisions. Later the outlying dealers
   // collect goods for the return journey. Empty runs favour local stock.
   let score=(a.carry?need:min(9,available))-traffic-d*(h>=16?.085:.02)
   if(a.carry)score+=(cross?peak?13:29:0)+(preferred?peak?20:4:0)
   else score+=(side===f.bank?20:0)+(preferred?0:peak?9:3)-d*.06
   // A local basket brought to the inn at scene start, then a new load
   // from a different supplier. No delivery or pickup is pre-credited.
   if(a.id===21030&&a.carry&&!f.delivered&&b.special===6)score+=100
   if(a.bridge&&!a.exchanges&&a.inbound===(side>0))score+=60
   if(score>best){best=score;top=stop}
  }
  return top
 }
 function goodsLeg(a,target,action,go){
  const r=a.roadBook,j=r.j,f=a.haul
  const dir=target>=f.t?1:-1
  let t=f.t+dir*min(56,abs(target-f.t))
  for(const k of j.metres)if(dir*(k-f.t)>1.5&&dir*(k-t)<0)t=k
  const p=roadMark(j,t),lane=roadMark(j,t,dir*(.61+a.id%4*.23))
  if(line(a.x,a.y,...lane))go(action,lane,0)
  else if(line(a.x,a.y,...p))go(action,p,0)
  else go(action,p,0,[roadMark(j,f.t)])
 }
 function freightRun(a,h,go,stay){
  const r=a.roadBook,j=r.j
  const {t,gap}=onRoad(j,a.x,a.y)
  if(!a.haul){
   // An older save may be finishing its original journey far beyond this
   // market, or be part-way through a purchase. Join at an actual road.
   if(gap>6||a.camp||a.lodging)return false
   const side=bank(r,t)||(a.bridge?(a.inbound?-1:1):a.homeward?r.sign*-1:r.sign)
   a.haul={t,bank:side,from:a.biz.id,to:null,entries:0,exits:0,delivered:0,picked:0,ready:sim.clock+(a.id===21030||a.bridge||!bank(r,t)?0:a.id%9*.79)}
  }
  const f=a.haul,atHome=r.sites.get(a.biz.id)
  f.t=t
  const night=a.state==='night',lunch=a.state==='rest'
  if(a.lodging&&!night){
   const b=byId.get(a.lodging).biz,p=a.rejoin
   a.lodging=a.rejoin=a.camp=null
   go('返回商路',p,.11,line(a.x,a.y,...p)?[]:[b.link.center]);return true
  }
  if(night||lunch){
   if(!a.camp&&gap>4.5){go('回到商路',roadMark(j,t),.08);return true}
   if(!a.camp&&dist(a,a.biz.link.center)<8)return false
   const nearHome=abs(t-atHome.t)<(sim.pace?clamp((23.65-h)/sim.pace-22,18,87):94)
   if(!a.camp&&nearHome&&night){goodsLeg(a,atHome.t,'返店',go);return true}
   if(!a.camp&&(!bank(r,t)||bridgeSpans.some(v=>between(a,v)<v.r))){
    const sign=f.to?(r.sites.get(f.to).t>=t?1:-1):(atHome.t>=t?1:-1)
    const end=clamp(t+sign*11,0,j.length)
    if(abs(end-t)>1){goodsLeg(a,end,'赶路',go);return true}
   }
   if(!a.camp&&night)askForLodging(a)
   if(a.lodging){
    const b=byId.get(a.lodging).biz
    go('借宿',a.camp,30,[b.link.center,b.front,b.door,...insidePath(b,a.guestU)],b);return true
   }
   if(!a.camp){
    for(const offset of [3.3,-3.3,2.71,-2.71,2.08,-2.08,1.52]){
     const p=roadMark(j,t,offset)
     if(!line(a.x,a.y,...p)||!vacant(p))continue
     a.camp=p;reserved.add(...p,a);info.offRoadStops++;break
    }
   }
   if(!a.camp){goodsLeg(a,t+5<j.length?t+5:t-5,'寻找歇脚处',go);return true}
   if(dist(a,a.camp)>.22)go(lunch?'途中歇脚':'野宿',a.camp,30)
   else stay(lunch?'歇脚':'野宿',8)
   return true
  }
  if(a.state==='rain'&&a.shelter){
   const [p,q]=a.shelter.cover[a.slot]
   if(dist(a,p)<.22)stay('避雨',12)
   else go('避雨',p,12,[q])
   return true
  }
  if(sim.clock<f.ready&&bank(r,t)){stay('候发',f.ready-sim.clock);return true}
  let stop=r.sites.get(f.to)
  if(!stop||!isOpen(stop.b,h)||sim.fire&&dist(stop.b,sim.fire)<30||
     (a.carry?stop.b.stock>=99:!supplyFor(a,stop.b))){
   unbook(a)
   stop=orderFor(a,h)
   f.to=stop?.b.id||null
  }
  if(!stop){
   if(!bank(r,t)){
    const outward=f.bank*r.sign>0
    goodsLeg(a,outward?r.right+9:r.left-9,'赶路',go)
   }else stay('候货',4+a.id%11)
   return true
  }
  const b=stop.b
  if(!a.carry&&a.state==='out'&&abs(f.t-stop.t)>65&&goodsCount(b)>=2&&!booked(b)){
   b.holdUid=a.uid;f.held=b.id
   f.until=sim.clock+120+abs(f.t-stop.t)*1.65
  }
  if(dist(a,b.link.center)>2.4){
   const target=bank(r,stop.t),side=bank(r,t)
   const action=a.state==='rain'?'冒雨赶路':!side?r.gate.endsWith('桥')?'过桥':'赶路':
    target!==side?target>0?'入市':'离市':a.carry?'送货':'取货'
   goodsLeg(a,stop.t,action,go);return true
  }
  if(a.state==='rain'){
   const i=b.cover.findIndex((_,n)=>!b.shelter[n])
   if(i>=0){
    a.shelter=b;a.slot=i;b.shelter[i]=a.uid
    const [p,q]=b.cover[i]
    go('避雨',p,12,[q])
   }else stay('等候',3)
   return true
  }
  if(b.queue.length>=b.queuePoints.length){stay('等候',2);return true}
  a.destination=b;a.queued=sim.clock;b.queue.push(a.uid)
  const index=b.queue.length-1
  if(index)info.waits++
  go(a.carry?'送货':'取货',b.queuePoints[index],.25)
  return true
 }
 function goodsCommit(a,b,item){
  const f=a.haul
  if(!f||f.to!==b.id)return
  unbook(a)
  f.lastShop=b.id;f.lastItem=item;f.to=null
  if(a.transaction==='取货'){
   f.picked++;f.from=b.id;info.freightPickup++
  }else if(a.transaction==='送货'){
   f.delivered++;info.freightDelivered++
   f.ready=sim.clock+6+a.id%13+(sim.hourNow>=15?19:0)
  }
 }
 function sendTravellers(){
  const beds=new Map()
  for(const a of actors)if(a.biz){
   if(!beds.has(a.biz))beds.set(a.biz,[])
   beds.get(a.biz).push(a.home)
  }
  for(const {id,b,x,y,angle,journey,role,homeward,stage} of departures){
   const a=actor(id,2,x,y,b,role)
   const occupied=beds.get(b),fits=p=>free(...p)&&occupied.every(q=>hypot(p[0]-q[0],p[1]-q[1])>.59)
   // Preserve earlier bed assignments, including the proprietor's. The
   // fourteenth slot in the old table overlaps the eighth.
   if(!fits(a.home)){
    available:for(const t of [-3.17,-1.49,-2.34])for(const u of [2.57,-2.72,1.17,-1.22,.03,3.56,-3.61]){
     const p=b.at(u,t)
     if(fits(p)){a.home=p;a.bedU=u;break available}
    }
   }
   occupied.push(a.home)
   Object.assign(a,{angle,journey,stage,homeward,siteVisits:0,street:[b],hat:id%4!==0||role==='僧侣'})
   a.schedule[0][1]=journey.site+'参诣';a.schedule[1][1]='途中歇脚'
   a.schedule[2][1]=b.type+'与'+journey.site+'往返';a.schedule[3][1]='投宿或野宿'
  }
 }
 // Keep the same households and daytime jobs. The two watches overlap at
 // the rice store, so a late arrival can see the preceding patrol depart.
 const watches=[]
 sim.watches=watches
 function assignWatches(){
  for(const [ids,late,label,stops] of [
   [[10048,10049],false,'四条西段',[31,29,37,31,32]],
   [[10039,10058],true,'四条西段',[31,40,32,31,37]],
   [[10038,10029],false,'座与青物街',[55,64,62,32]],
   [[21008,21009],true,'绢铺街',[111,119,107]],
   [[21018,21019],false,'药铺街',[263,264,199]],
   [[21028,21029],true,'桥西旅宿',[280,278,258]],
   [[30002,30003],false,'工匠町',[0,-20,0,-21]],
   [[20004],true,'马店街',[24,23,3]],
   [[30204],true,'旧五条桥东',[300,-20,300,-21]],
   [[30404],false,'上京街',[527,524,533]],
   [[30803],true,'岚山渡口',[693,-20,693,-21]]
  ]){
   const group=ids.map(id=>byId.get('R'+id)),r=group[0]?.biz.link?.r
   if(!r||group.some(a=>a?.biz.link?.r!==r||a.carry||a.cart||!['足轻','武士'].includes(a.role)))continue
   const posts=[]
   for(const i of stops){
    const b=shops[i],link=b?.link
    if(i>=0&&(!link||link.r!==r||link.turn||dist(b,link.center)>21))continue
    const t=i>=0?link.t:clamp(group[0].biz.link.t+(i===-20?-19:25),2,r.length-2)
    const p=roadPoint(r,t,0)
    if(!free(...p)||!line(...p,...group[0].biz.link.center))continue
    posts.push({p,t,shop:b?.id,name:b?.type||'路口'})
   }
   if(posts.length<2)continue
   const relay=label==='四条西段'
   const duty={label,late,start:late?relay?22.55:.17:19.15,end:late?5.33:relay?1.55:.47,members:group.map(a=>a.uid),posts,r}
   watches.push(duty)
   for(const [i,a] of group.entries()){
    a.watchDuty=duty;a.watchMate=group[1-i]?.uid;a.watchSide=i?-1:1
    if(relay)a.relief='R'+(late?[10048,10049]:[10039,10058])[i]
    a.postSeq=0;a.postStep=0;a.watchVisits=0;a.watchCalls=0;a.watchShifts=0;a.lantern=false
    a.start=max(a.start,late?10.25:8.6);a.end=late?relay?14.75:16.25:16.12
    a.bedtime=late?relay?17.45:18.6:21.2;a.rise=a.start-.18
    a.schedule=[[a.start,a.role],[12+a.id%6*.1,'歇脚'],[13+a.id%4*.1,'出行'],[a.end,'归家补休'],
     [duty.start,late?'接后更':'值初更'],[duty.end,'交班归家']].sort((i,j)=>i[0]-j[0])
   }
  }
 }
 function onWatch(a,h){
  const d=a.watchDuty
  if(a.relief){
   if(h>=1.55&&h<22.55)a.reliefEnd=null
   if(!d.late&&a.reliefEnd&&sim.clock>=a.reliefEnd)return false
  }
  return d.start<d.end?h>=d.start&&h<d.end:h>=d.start||h<d.end
 }
 const refuges=[]
 function reset(n=null,mode='life',withTravel=true){
  exchanges.clear()
  atHall.clear();info.chants=info.salutes=0
  info.benchJobs=info.acceptanceChecks=info.checkedLots=0
  info.directDeals=info.deskDeals=info.interrupted=0
  actors.length=owners.length=near.length=0;byId.clear();namesInUse.clear();sim.failures.length=sim.vehicles.length=0
  sim.chat=null
  sim.trail=sim.talk=sim.closest=sim.fire=incident=null;refuges.length=0;sim.mode=mode;sim.clock=0;sim.pace=0;sim.hourNow=undefined;frame=cursor=0
  all=n===null;count=all?78:clamp(floor(+n||0),0,4096)
  Object.assign(basket,{items:[],parcel:null,pending:null,last:null})
  for(const b of shops){b.holdUid=null;b.memory={trust:0};b.lots={};b.receipts=[];b.cashierUntil=0;b.stock=0;b.reserve=3+b.i%7;b.sales=0;b.owner=null;b.queue=[];b.busyUntil=0;b.playerUntil=b.passingUntil=0;b.passing=null;b.shelter=[];b.beds=0}
  const list=[...eight,...shops.filter(b=>b.special<0)]
  const total=all?list.length:count>=30?eight.length:0
  for(const b of list.slice(0,total)){
   const a=actor(b.i,0,...b.desk,b);owners.push(a);b.owner=a
  }
  cursor=total
  const mobile=all?70:count-total,residents=min(20,Math.round(mobile*.286))
  for(let i=0;i<mobile;i++){
   const b=!i?eight[0]||core[0]:core[(i*7+2)%core.length],r=i<residents
   let x=-13+(i*31.629)%76,y=-198+((i*53)%97/97-.5)*5
   if(all){x=-52+(i*37.911)%138;y=-198+((i*53)%97/97-.5)*6.4}
   if(hypot(x+19,y+198)<4.8)x-=7.4
   if(!i){x=-14.45;y=-196.18}
   const cart=(i===2||i===21)&&count>=30
   const a=actor(10000+i,r?1:2,x,y,b,cart?'车夫':null)
   if(cart){
    a.vehicle=a.cart=true;a.cartDistance=0;a.parked=null
    a.parkSpot=i===2?[-49,-194.86]:[1.8,-201.38]
    sim.vehicles.push(a);a.hat=i===2;a.carry=false;a.height=1;a.width=i===2?.945:1.107
    a.x=i===2?-11:31;a.y=i===2?-196.56:-199.68;a.angle=i===2?0:PI;a.seq=i===2?1:0
   }
   if(i===1||i===3){
    a.x=-9.3;a.y=i===1?-195.8:-194.73;a.angle=i===1?PI/2:-PI/2
    a.relation=i===1?'R10003':'R10001'
   }
   if(!i&&!all&&mode==='walk'){a.angle=PI;a.path=[[-25,-197.53]]}
  }
  // The high-occupancy matrix repeats close position pairs after resident
  // 161. Resolve overlaps within the original lane and keep the same count.
  if(!all&&count>=100&&!world.legacy872){
   const occupied=nav.createSpatialGrid(.86)
   for(const a of actors)if(a.rank){
    for(let j=0;j<21&&!a.cart;j++){
     const phi=j*2.4+a.id*.34,d=.57*Math.sqrt(j)
     const x=a.x+cos(phi)*d,y=a.y+sin(phi)*d
     if(abs(y+198)>2.85||!free(x,y))continue
     let blocked=false
     occupied.visit(x,y,.66,o=>{if(hypot(o.x-x,o.y-y)<.66)blocked=true})
     if(!blocked){a.x=x;a.y=y;break}
    }
    occupied.add(a.x,a.y,a)
    if(a.cart){
     const p={x:a.x+1.22*cos(a.angle),y:a.y+1.22*sin(a.angle)}
     occupied.add(p.x,p.y,p)
    }
   }
  }
  // These walkers are anchored in their own districts. Camera movement never creates, teleports or destroys them.
  if(all){
   for(let i=0;i<side.length&&i<10;i++){
    const b=side[i],trip=!world.legacy872&&routes.find(r=>r.from===b)
    const a=actor(20000+i,1,b.x,-134+(i%2?.8:-.8),b,trip?'送货人':['工匠','足轻','学徒'][i%3])
    if(trip){a.trip=trip;a.inbound=false;a.stops=0}
    a.street=side;a.lane=-134
   }
   const east=street.filter(b=>b.x>90)
   for(let i=0;east.length&&i<32;i++){
    const b=east[i%east.length],a=actor(21000+i,2,b.x,-198+(i%5-2)*.67,b)
    a.street=east.filter(l=>abs(b.x-l.x)<67)
   }
   if(bridge)for(let i=0;i<6;i++){
    const [p,q]=bridge,f=(i+.35)/6
    const a=actor(22000+i,2,p[0]+f*(q[0]-p[0]),p[1]+(i%2?.8:-.8),street.at(-1),['旅人','参拜客','行商'][i%3])
    a.bridge=true;a.seq=i%2
    const trip=!world.legacy872&&routes.find(r=>r.from===a.biz)
    if(trip){a.trip=trip;a.inbound=i%2===1;a.stops=0}
   }
   for(const zone of zones)for(const {id,p,role,home} of zone.spawns){
    const rank=/工匠|送货人|学徒/.test(role)?1:2
    const a=actor(id,rank,...p,home,role)
    a.street=zone.shops;a.zone=zone
    a.angle=atan2(zone.s.access.r.dy,zone.s.access.r.dx)+(id%2?PI:0)
    a.relation=home.id
   }
  }
  errands.length=0
  if(all&&!world.legacy872)errandGraph()
  if(all&&withTravel&&departures.length){
   // A local shop's first scheduled caller is a resident who actually
   // lodges there. Prefer a carrier with the right consignment.
   for(const b of eight){
    const local=actors.filter(a=>a.rank&&a.biz===b&&!a.cart&&!a.bridge&&!a.trip&&a.street.includes(b))
    const score=a=>dist(a,b.front)+(a.cargo===b.item?0:45)
    const first=local.sort((a,c)=>score(a)-score(c))[0]
    if(first&&b.special>0)first.errandFirst=true
   }
  }
  sim.travel=!!(all&&withTravel&&departures.length)
  watches.length=0
  if(sim.travel){sendTravellers();stopsNearTravel();assignWatches()}
  calls.length=0
  info.invitations=info.homeVisits=info.strolls=info.missedCalls=0
  if(sim.travel&&sim.mode==='life')invite()
  carriers.length=0
  if(sim.travel)assignCarriers()
  resetShifts()
  porters.length=0
  if(yokes&&sim.mode==='life')for(const a of actors)if(a.rank&&a.role==='脚夫'&&a.id%3===0&&a.carry&&a.cargo&&a.cargo!=='竹笼'){
   a.yoke=lifted(a);porters.push(a)
  }
  info.yokeDrops=info.yokeLifts=info.yokeWaits=0
  info.parasolOpens=info.parasolCloses=0
  for(const [b,cover] of originalEaves)b.cover=cover
  originalEaves.clear()
  if(parasols&&sim.mode==='life'&&sim.travel)for(const uid of bearers){
   const a=byId.get(uid)
   if(a?.journey&&!a.hat&&!a.bond&&!a.carry&&!a.roadBook){
    a.parasol=folded();clearRainEntrance(a.biz)
   }
  }
  info.eaveTalks=info.waterTurns=info.rainOrders=info.rainReturns=info.rainReleased=info.bridgeContinuations=0
  resetBundles()
  resetShutters()
  info.marketEntries=info.marketExits=info.freightPickup=info.freightDelivered=0
  info.shiftChanges=info.watchCalls=info.inspections=info.watchStarts=info.watchAlerts=0
  info.pilgrims=sim.travel?departures.length:0
  info.lodgings=info.offRoadStops=info.siteVisits=info.returnVisits=0
  Object.assign(info,{parkings:0,retrieved:0,earlyReturns:0,errandsBack:0,errandVisits:0,reunions:0,nods:0,zones:zones.length,playerBuys:0,playerDeliveries:0,cartPasses:0,crossings:0,planned:0,blocked:0,noRoute:0,replans:0,steps:0,wet:0,arrivals:0,deliveries:0,sales:0,conversations:0,waits:0,evacuated:0,rescues:0,filled:0,rescuers:0,noWater:0,
   cacheHits:0,routeMs:0,avoidMs:0,logic:actors.length,shops:shops.length,owners:owners.length,local:0})
 }

 function line(x,y,X,Y){
  const length=hypot(X-x,Y-y),n=ceil(length/(length<8?.058:.28))
  // An avoidance step may leave the feet millimetres short of a corner.
  // Probe the departure before taking the longer road samples.
  if(length>.08&&(!free(x+(X-x)*.015/length,y+(Y-y)*.015/length)||
    length>8&&!free(x+(X-x)*.094/length,y+(Y-y)*.094/length)))return false
  for(let i=1;i<=n;i++)if(!free(x+(X-x)*i/n,y+(Y-y)*i/n))return false
  return true
 }
 // Exact endpoints matter inside a shop. Never reuse a previous player's rounded start as a collision exemption.
 const cache=new Map()
 // Compare the wet depth integrated along actual walkable lines, in metres
 // squared. deckAt/onDeck represents a raised walking surface; the river
 // beneath it is never a puddle on the road.
 function drierWay(a,x,y,X,Y,d){
  if(d<3||d>32||a.inside||a.arriveShop||a.transaction||a.cart||a.yoke?.goal||a.rescue||
    deck(x,y)||deck(X,Y)||deck((x+X)/2,(y+Y)/2))return
  const cost=(x,y,u,v)=>{
   const length=hypot(u-x,v-y),n=min(24,max(4,ceil(length/.61)))
   let sum=0
   for(let i=0;i<n;i++){
    const t=(i+.5)/n,X=x+(u-x)*t,Y=y+(v-y)*t
    const depth=max(0,water(X,Y)||0)
    if(depth>0&&deck(X,Y))return Infinity
    sum+=depth
   }
   return length*sum/n
  }
  const wet=cost(x,y,X,Y)
  if(!Number.isFinite(wet)||wet<.012)return
  let best=wet*.87,via,after=wet
  for(const k of [-.74,.74,-1.44,1.44,-2.09,2.09]){
   if(abs(k)>d*.31)continue
   const u=(x+X)/2-k*(Y-y)/d,v=(y+Y)/2+k*(X-x)/d
   if(deck(u,v)||!line(x,y,u,v)||!line(u,v,X,Y))continue
   const value=cost(x,y,u,v)+cost(u,v,X,Y)
   const score=value+.004+.007*(hypot(u-x,v-y)+hypot(u-X,v-Y)-d)
   if(score<best){after=value;best=score;via=[u,v]}
  }
  if(via){
   a.detour={time:sim.clock,from:[x,y],via,to:[X,Y],before:wet,after}
   info.waterTurns++
  }
  return via
 }
 function leg(x,y,X,Y,rain,walker){
  const key=x+','+y+'>'+X+','+Y
  if(!rain&&cache.has(key)){info.cacheHits++;return cache.get(key)}
  if(!free(X,Y))return []
  const direct=line(x,y,X,Y),d=hypot(X-x,Y-y)
  let result=[]
  if(direct){
   if(rain&&showers&&walker&&!walker.off&&water){
    const p=drierWay(walker,x,y,X,Y,d)
    if(p)result.push(p)
   }else if(rain&&d>3&&d<25&&water&&(!showers||!deck(x,y)&&!deck(X,Y)&&!deck((x+X)/2,(y+Y)/2))){
    const wet=(u,v)=>max(0,water(u,v)||0)
    let best=0,middle=null
    for(let j=1;j<=6;j++)best+=wet(x+(X-x)*j/7,y+(Y-y)*j/7)
    if(best>.016)for(let k of [-1.2,1.2]){
     const u=(x+X)/2-k*(Y-y)/d,v=(y+Y)/2+k*(X-x)/d
     if(!line(x,y,u,v)||!line(u,v,X,Y))continue
     let cost=.008
     for(let j=1;j<=3;j++)cost+=wet(x+(u-x)*j/4,y+(v-y)*j/4)+wet(X+(u-X)*j/4,Y+(v-Y)*j/4)
     if(cost<best){middle=[u,v];best=cost}
    }
    if(middle)result.push(middle)
   }
   result.push([X,Y])
  }else{
   const step=d>15?.52:.235,pad=ceil(2.7/step),ox=min(x,X)-pad*step,oy=min(y,Y)-pad*step
   const W=2*pad+1+ceil(abs(x-X)/step),H=2*pad+1+ceil(abs(y-Y)/step)
   if(W*H>5200)return []
   const cost=new Float32Array(W*H)
   const pos=k=>[ox+k%W*step,oy+floor(k/W)*step],idx=(u,v)=>Math.round((u-ox)/step)+W*Math.round((v-oy)/step)
   for(let k=0;k<cost.length;k++){
    const u=ox+k%W*step,v=oy+floor(k/W)*step
    if(free(u,v)){
     const depth=rain&&water?water(u,v):0
     cost[k]=1+(depth&&(!showers||!deck(u,v))?clamp(depth*160,0,3):0)
    }
   }
   function nearest(u,v){
    const k=idx(u,v)
    if(cost[k])return k
    for(let o of [-1,1,W,-W,W+1,W-1,-W+1,-W-1])if(cost[k+o]&&line(u,v,...pos(k+o)))return k+o
    return k
   }
   info.planned++
   const q=nav.createGridPlanner(W,H,cost)(nearest(x,y),nearest(X,Y),{bias:1,budget:2200})
   if(q.status!=='found')return []
   const points=q.path.map(pos).concat([[X,Y]])
   let u=x,v=y
   for(let k=0;k<points.length;){
    let j=points.length-1
    while(j>=k&&!line(u,v,...points[j]))j--
    if(j<k)return []
    ;[u,v]=points[j];result.push(points[j]);k=j+1
   }
  }
  if(!rain){if(cache.size>=768)cache.delete(cache.keys().next().value);cache.set(key,result)}
  return result
 }
 function route(a,p,rain=false,via=[]){
  const t=performance.now(),path=[]
  let x=a.x,y=a.y
  for(const [u,v] of [...via,p]){
   if(abs(u-x)+abs(v-y)<(a.action==='取车'?.012:.08))continue
   let part=leg(x,y,u,v,rain,a)
   // A closed stall may release someone beside a post or stall display.
   // Solve the short clearance locally before the long walk down Shijo.
   if(!part.length&&a.rank&&!a.inside&&!a.zone&&!a.trip&&!a.journey&&
     abs(x-u)>14&&abs(v-a.lane)<4&&abs(y-a.lane)>4&&line(x,a.lane,u,v)){
    const out=leg(x,y,x,a.lane,rain)
    if(out.length)part=[...out,[u,v]]
   }
   if(!part.length&&a.zone&&hypot(x-u,y-v)>14){
    const r=a.zone.s.access.r
    const project=(x,y)=>roadPoint(r,clamp((x-r.x)*r.dx+(y-r.y)*r.dy,0,r.length),0)
    const entry=project(x,y),exit=project(u,v)
    if(line(x,y,...entry)&&line(...entry,...exit)&&line(...exit,u,v))part=[entry,exit,[u,v]]
   }
   if(!part.length){path.length=0;break}
   path.push(...part);x=u;y=v
  }
  info.routeMs+=performance.now()-t
  return path
 }
 function dequeue(a){
  releaseHost(a)
  if(a.destination){
   const q=a.destination.queue,i=q.indexOf(a.uid)
   if(i>=0)q.splice(i,1)
   a.destination=null
  }
  a.transaction=null;a.handoff=0
 }
 function change(a,state){
  // Keep a shopping intention, never stock or a place in a queue. Carriers
  // and cross-town travellers retain their own route books instead.
  const returning=showers&&state==='out'&&a.state==='rain'&&a.rainOrder
  if(showers&&a.rank){
   if(a.eaveUntil)a.partner=null
   a.eaveUntil=0;a.detour=null
   if(state==='rain'){
    a.rainMet=false
    if(a.state==='out'&&!a.haul&&!a.roadBook&&!a.yoke&&!a.trip&&!a.journey&&!a.errands&&!a.cart&&!a.inside&&
     !a.transaction&&a.destination&&a.street.includes(a.destination)){
     a.rainOrder=a.destination.id;info.rainOrders++
    }
   }else{
    a.rainOrder=null
    if(a.shelter)info.rainReleased++
   }
  }
  if(a.yoke)cancelYoke(a)
  if(a.rite||a.riteQueued)leaveHall(a)
  if(a.shutter||a.doorAim)leaveSill(a)
  if(a.haul&&state!=='out')unbook(a)
  if(a.bond?.phase)endCall(a.bond,true)
  if(a.shift?.phase&&state!==(a.rank?'out':'open'))endShift(a.shift,state==='alarm'||state==='rescue'?'火警':'改期')
  if(a.assignment)endWork(a)
  if(!a.rank)a.idleCounter=false
  if(a.watchDuty){
   a.watchAlarm=false;a.watchAim=null;a.postStep=0;a.postName=null
   if(state==='patrol'){
    a.postSeq=0;a.watchShifts++;info.watchStarts++
   }
  }
  a.marketGoal=returning||null
  a.rainRetry=!!returning
  if(a.exchange)endExchange(a,true)
  if(a.standingFor){const other=byId.get(a.standingFor);if(other)dequeue(other);a.standingFor=null}
  if((a.journey||a.haul)&&state!=='night'&&!a.lodging)a.camp=null
  rememberRoom(a)
  dequeue(a)
  if(a.shelter){if(dist(a,a.shelter.cover[a.slot][0])<3)a.leaveEave=a.shelter.cover[a.slot][1];a.shelter.shelter[a.slot]=null;a.shelter=null}
  a.mounting=false;a.state=state;a.path.length=0;a.wait=0;a.stuck=0;a.action=null;a.target=null
  a.chatUntil=a.pairUntil=0;a.speech=-1;a.speed=0
 }
 function rememberRoom(a){
  // A clock change or a blocked approach may end inside the entry passage.
  // Keep the actual building until the person has walked back outside.
  const b=a.arriveShop||a.inside
  if(a.rank&&b){
   const u=((a.x-b.x)*b.c-(a.y-b.y)*b.v)/b.s,v=(-(a.x-b.x)*b.v-(a.y-b.y)*b.c)/b.s
   if(abs(u)<4.4&&v>=-4.7&&v<=5.5)a.inside=b
   else if(v>5.5){
    if(v<9.5&&abs(u-b.entry)<3){a.leaveDoor=a.zone&&a.errand==null?streetPoint(a,b,0):b.front;a.exitVia=b.front}
    if(b.passing===a.uid)b.passingUntil=0
    a.inside=null
   }
  }
  a.arriveShop=null
 }
 function insidePath(b,u){
  const p=b.set===28?[b.at(b.entry,2.22),b.at(-2.72,2.2),b.at(-2.72,-.34)]:[b.at(b.entry,-.34)]
  // The rear display on fitted type 28 frontages blocks the right turn
  // across the shop. Traverse the measured aisle between the sleeping rows.
  const turn=b.at(u,-.34)
  if(b.set===28&&!free(...turn))p.push(b.at(-1.44,-.34),b.at(-1.44,-2.24),b.at(u,-2.24))
  else p.push(turn)
  return p
 }
 function escapePlan(a,fx,fy){
  const exit=a.inside||(!a.rank?a.biz:null)
  let [u,v]=exit?exit.front:[a.x,a.y]
  let best=22,road=null,along=0
  for(const r of roads){
   const t=clamp((u-r.x)*r.dx+(v-r.y)*r.dy,0,r.length)
   const d=hypot(r.x+r.dx*t-u,r.y+r.dy*t-v)
   if(d<best){road=r;best=d;along=t}
  }
  const {x,y,dx,dy,width}=road||{x:u,y:v,dx:1,dy:0,width:5}
  const center=(fx-x)*dx+(fy-y)*dy,side=along>=center?1:-1
  let safe
  for(let j=0;j<42;j++){
   const t=center+side*(31+(a.id*3.17+j*4.49)%21)
   const k=((a.id*1.13+j*2.37)%5.8-2.9)*min(1,width/8)
   const X=x+dx*t-dy*k,Y=y+dy*t+dx*k
   if(!free(X,Y)||refuges.some(q=>hypot(X-q[0],Y-q[1])<1.35))continue
   safe=[X,Y];break
  }
  if(!safe)safe=[x+dx*(center+side*34),y+dy*(center+side*34)]
  refuges.push(safe);a.refuge=safe
  return [safe,exit?[exit.door,exit.front]:[]]
 }
 // Continue at the nearest segment after an interruption. The centreline comes
 // from the actual street graph. Side offsets are optional, not free-space overrides.
 function followRoad(a,end){
  const pts=end===a.trip.from?[...a.trip.points].reverse():a.trip.points
  let near=Infinity,start=1,fraction=0
  for(let j=1;j<pts.length;j++){
   const [x,y]=pts[j-1],dx=pts[j][0]-x,dy=pts[j][1]-y
   const u=clamp(((a.x-x)*dx+(a.y-y)*dy)/(dx*dx+dy*dy),0,1)
   const d=hypot(a.x-x-u*dx,a.y-y-u*dy)
   if(d<near){near=d;start=j;fraction=u}
  }
  const path=[]
  for(let j=start;j<pts.length;j++){
   const [x,y]=pts[j-1],dx=pts[j][0]-x,dy=pts[j][1]-y
   const len=hypot(dx,dy),k=(.62+a.id%3*.38)/len
   const at=(u)=>[x+u*dx+dy*k,y+u*dy-dx*k]
   if(j===start&&near>2.4)path.push(at(fraction))
   const p=at(1)
   path.push(free(...p)?p:pts[j])
  }
  return path
 }
 // Follow one verified road edge per decision. Store the next vertex,
 // not a distance along the route: a time change or a player conversation
 // can interrupt a leg, then resume it from the person's actual position.
 const bridgeSpans=(world.bridges||[]).filter(([,p,q])=>p&&q).map(([w,p,q])=>{
  const [x,y]=point(p),[u,v]=point(q)
  return {x:(x+u)/2,y:(y+v)/2,r:hypot(x-u,y-v)/2+w}
 })
 const roadside=nav.createSpatialGrid(42),reserved=nav.createSpatialGrid(1.1)
 function stopsNearTravel(){
  roadside.clear();reserved.clear()
  for(const b of shops){
   if(!b.link||b.link.turn||b.beds>6||hypot(b.front[0]-b.link.center[0],b.front[1]-b.link.center[1])>9)continue
   for(const u of [3.13,-3.44,1.85]){
    const p=b.at(u,-3.17)
    if(free(...p)&&hypot(p[0]-b.home[0],p[1]-b.home[1])>.64)roadside.add(...b.link.center,{b,u,p})
   }
  }
 }
 function vacant(p){
  let ok=true
  reserved.visit(...p,.82,a=>{if(a.camp&&hypot(p[0]-a.camp[0],p[1]-a.camp[1])<.78)ok=false})
  return ok
 }
 function askForLodging(a){
  let choice=null,score=Infinity
  roadside.visit(a.x,a.y,69,g=>{
   const {b,p}=g,q=b.link.center
   const d=dist(a,q),price=d+abs(g.u)*.16
   if(price>=score||d>69||sim.fire&&dist(b,sim.fire)<25||!vacant(p)||!line(a.x,a.y,...q))return
   choice=g;score=price
  })
  if(!choice)return
  const {b,p,u}=choice
  a.lodging=b.id;a.guestU=u;a.camp=p;a.rejoin=[a.x,a.y]
  reserved.add(...p,a);info.lodgings++
 }
 // Only the few visitors who have actually reached a site enter this
 // pool. Partners never come from a scripted roster or a radius off-map.
 const atHall=new Set(),rites=sim.rites=!!world.rites
 const prayerLength=a=>6.8+a.id%13
 const temple=j=>j.hall&&/(寺|寺仁王门)$/.test(j.site)
 function enterHall(a){
  const j=a.journey
  a.siteVisits++;info.siteVisits++;a.homeward=true;a.stage--
  a.action=!j.hall||j.site==='御所前'?'驻足':'参拜'
  a.wait=prayerLength(a);a.target=[a.x,a.y];a.arriveShop=null;a.bucketTime=-1;a.elapsed=0
  if(rites&&a.action==='参拜'&&(a.state==='out'||a.state==='rain')){
   if(a.role==='僧侣'&&temple(j))a.riteQueued='chant'
   else if(j.site==='祇园社')a.riteQueued='bow'
   if(a.riteQueued){a.wait+=2.8;atHall.add(a)}
  }
 }
 function leaveHall(a){
  const k=a.rite,b=k?.peer&&byId.get(k.peer)
  if(b?.rite?.peer===a.uid){
   b.rite=b.riteQueued=null;b.wait=prayerLength(b)+.45;atHall.delete(b)
  }
  if(k)a.wait=k.kind==='bow'?prayerLength(a)+.45:0
  a.rite=a.riteQueued=null;atHall.delete(a)
 }
 function atPrayer(a){
  return a.action==='参拜'&&a.activity==='参拜'&&!a.path.length&&!a.carry&&!a.cart&&!a.exchange&&
   !a.purchaseItem&&!a.lantern&&!a.rescue&&a!==sim.chat?.person&&a.greet<.01
 }
 const faces=(a,x,y)=>cos(atan2(y-a.y,x-a.x)-a.angle)>.999
 function advanceRites(dt){
  for(const a of atHall){
   if(!atPrayer(a)){leaveHall(a);continue}
   const k=a.rite
   if(k){
    const b=k.peer&&byId.get(k.peer)
    if(b&&(!atPrayer(b)||b.rite?.peer!==a.uid)){leaveHall(a);continue}
    if(b&&b.id<a.id)continue
    if(b&&(!faces(a,b.x,b.y)||!faces(b,a.x,a.y)))continue
    k.elapsed+=dt
    if(b)b.rite.elapsed=k.elapsed
    else a.wait=max(.001,k.duration-k.elapsed)
    if(k.elapsed>=k.duration){
     if(b)info.salutes++;else info.chants++
     leaveHall(a)
    }
    continue
   }
   if(a.speed>=.07)continue
   if(a.riteQueued==='chant'){
    // Let the sleeves settle through the first .32 s of the arrival
    // interval before moving the bead loop from the cuff to the palm.
    if(a.wait>prayerLength(a)+2.48||!faces(a,...a.journey.hall))continue
    const duration=max(9,prayerLength(a))
    a.rite={kind:'chant',elapsed:0,duration};a.riteQueued=null;a.wait=duration
    continue
   }
   if(a.wait<=prayerLength(a)){leaveHall(a);continue}
   for(const b of atHall){
    if(b===a||b.riteQueued!=='bow'||b.journey.site!==a.journey.site||b.wait<=prayerLength(b)||
       b.speed>=.07||!atPrayer(b))continue
    const d=between(a,b)
    if(d<1.2||d>2.65||!line(a.x,a.y,b.x,b.y))continue
    a.riteQueued=b.riteQueued=null
    a.rite={kind:'bow',elapsed:0,duration:3,peer:b.uid}
    b.rite={kind:'bow',elapsed:0,duration:3,peer:a.uid}
    break
   }
  }
 }
 function onPilgrimage(a,h,go,stay){
  const b=a.biz,{path,site}=a.journey,last=path.length-1
  const night=a.state==='night',lunch=a.state==='rest'
  const atBase=dist(a,path[0])
  if(a.lodging&&!night){
   const shop=byId.get(a.lodging).biz,rejoin=a.rejoin
   a.lodging=a.camp=a.rejoin=null
   go('返回参道',rejoin,.17,[shop.link.center]);return true
  }
  if((night||lunch)&&atBase<12){
   a.camp=null;a.homeward=false;a.stage=1
   return false
  }
  const limit=sim.pace?clamp((23.85-h)*(1.04+.091*(a.id%6))/sim.pace-29,35,118):118
  const step=a.stage+(a.homeward?0:-1)
  const far=night&&(a.camp||a.journey.metres[step]+dist(a,path[step])>limit)
  if(far&&!a.camp)askForLodging(a)
  if(a.lodging){
   const s=byId.get(a.lodging).biz
   go('借宿',a.camp,30,[s.link.center,s.front,s.door,...insidePath(s,a.guestU)],s);return true
  }
  const bridgeRest=(far||lunch)&&bridgeSpans.some(v=>between(a,v)<v.r)
  if((far||lunch)&&!bridgeRest){
   if(!a.camp){
    const p=path[a.stage],q=path[a.stage+(a.homeward?1:-1)]
    const d=hypot(q[0]-p[0],q[1]-p[1]),ux=(q[0]-p[0])/d,uy=(q[1]-p[1])/d
    const t=clamp((a.x-p[0])*ux+(a.y-p[1])*uy,0,d)
    const x=p[0]+ux*t,y=p[1]+uy*t
    // Multi-day journeys stop beside the road. Do not treat a river
    // crossing as a camp or claim that an outdoor stop is a roof.
    for(const lane of [3.43,-3.43,2.64,-2.64,2.08,-2.08,1.48]){
     const s=[x-uy*lane,y+ux*lane]
     if(!line(a.x,a.y,...s)||!free(s[0]+ux*.35,s[1]+uy*.35)||!free(s[0]-ux*.35,s[1]-uy*.35))continue
     if(!vacant(s))continue
     a.camp=s;reserved.add(...s,a);info.offRoadStops++;break
    }
   }
   if(a.camp){
    if(dist(a,a.camp)>.22)go(lunch?'途中歇脚':'野宿',a.camp,35)
    else stay(lunch?'歇脚':'野宿',35)
    return true
   }
  }
  a.camp=null
  if(night&&atBase<=118&&!a.homeward){a.homeward=true;a.stage--}
  if(dist(a,path[a.stage])<1.96){
   if(a.stage===last){
    if(rites)enterHall(a)
    else{
     a.siteVisits++;info.siteVisits++;a.homeward=true;a.stage--
     stay(!a.journey.hall||site==='御所前'?'驻足':'参拜',prayerLength(a))
    }
    return true
   }
   if(a.stage===0){
    a.homeward=false;a.stage=1;info.returnVisits++
    if(!night&&!lunch&&!a.bundleSale&&b.owner&&isOpen(b,h)&&b.queue.length<b.queuePoints.length&&shelfFor(a,b)>0&&(!sim.fire||dist(b,sim.fire)>32)){
     a.destination=b;a.queued=sim.clock;b.queue.push(a.uid)
     if(b.queue.length>1)info.waits++
     go('补给',b.queuePoints[b.queue.length-1],.31)
    }else stay('歇脚',8+a.id%9)
    return true
   }
   a.stage+=a.homeward?-1:1
  }
  const p=path[a.stage],q=path[a.stage+(a.homeward?1:-1)]
  const d=hypot(q[0]-p[0],q[1]-p[1]),ux=(p[0]-q[0])/d,uy=(p[1]-q[1])/d
  const lane=.52+(a.id*7%17)*.039
  // Spread the last approach across both sides of the forecourt. Use
  // the same line and endpoint checks as on the rest of the journey.
  const side=rites&&a.stage===last&&site==='祇园社'?(a.id%2?-1:1)*(.78+lane*.14):lane
  const dest=[p[0]+side*uy,p[1]-side*ux]
  if(bridgeRest&&dist(a,p)>14){
   const t=clamp((a.x-q[0])*ux+(a.y-q[1])*uy+9,0,d)
   go('过桥',[q[0]+t*ux,q[1]+t*uy],0);return true
  }
  const action=night?'投宿':lunch?'赶路':a.homeward?'返店歇脚':a.state==='rain'?'冒雨赶路':'前往'+site
  if(free(...dest)&&line(a.x,a.y,...dest))go(action,dest,0)
  else{
   const t=clamp((a.x-q[0])*ux+(a.y-q[1])*uy,0,d)
   go(action,p,0,[[q[0]+ux*t,q[1]+uy*t]])
  }
  return true
 }
 function exchangeWatch(a,rain,go,stay){
  const other=byId.get(a.relief)
  if(a.reliefEnd||!other||other.state!=='patrol'||other.watchAlarm)return false
  const site=eight[0],r=site.link.r,t=site.link.t
  const p=roadPoint(r,t+(a.watchDuty.late?.87:-.87),a.watchSide*.89)
  a.postName=site.type;a.watchAim=null
  if(dist(a,p)>.32){go(rain?'雨夜巡查':'巡夜',p,.08);return true}
  a.watchAim=[other.x,other.y]
  if(other.inside||other.path.length||between(a,other)>2.15||sim.chat?.person===other){
   stay('候更',.45);return true
  }
  for(const [v,peer] of [[a,other],[other,a]]){
   v.reliefEnd=sim.clock+2.46;v.watchAim=[peer.x,peer.y]
   v.postStep=v.postSeq=0;v.action='换更';v.wait=2.35
   know(v,peer,'换更')
  }
  info.shiftChanges++;return true
 }
 function watchRound(a,rain,go,stay){
  const d=a.watchDuty,r=d.r,mate=byId.get(a.watchMate)
  const post=d.posts[a.postSeq%d.posts.length],s=byId.get(post.shop)?.biz
  const lane=a.watchSide*(rain?.89:.71)
  const mark=roadPoint(r,clamp(post.t+lane*.68,1,r.length-1),lane)
  const curb=free(...mark)&&line(...post.p,...mark)?mark:post.p
  const parallel=mate?.state==='patrol'&&!mate.watchAlarm
  a.postName=post.name
  if(a.watchAlarm){
   a.watchAim=sim.fire
   stay('查看异状',1.35);return
  }
  if(a.relief&&(sim.hourNow>=22.55||sim.hourNow<1.55)&&exchangeWatch(a,rain,go,stay))return
  if(a.postStep===0){
   if(dist(a,curb)>.35){
    a.watchAim=null
    go(rain?'雨夜巡查':'巡夜',curb,.05)
    return
   }
   a.postStep=1;a.waitForMate=sim.clock
  }
  if(a.postStep===1){
   if(parallel&&mate.postSeq<=a.postSeq&&between(mate,a)>5.6&&sim.clock-a.waitForMate<9){
    a.watchAim=[mate.x,mate.y];stay('候更',.64);return
   }
   const inspect=s&&(!mate||a.watchSide===(a.postSeq%2?-1:1))
   a.watchAim=s?.door||post.p
   a.postStep=2
   if(inspect){
    const p=s.front.map((x,i)=>x*.72+post.p[i]*.28)
    if(free(...p)&&line(...curb,...p)){
     go('查铺',p,rain?1.75:2.62);return
    }
   }
   stay(s?'守望':'巡视路口',2.1);return
  }
  if(a.postStep===2){
   a.postStep=3;a.watchVisits++;info.inspections++;a.waitForMate=sim.clock
   if(!mate||a.watchSide===(a.postSeq%2?-1:1)){
    a.watchCalls++;info.watchCalls++;stay('报更',1.9)
   }else stay('守望',2)
   return
  }
  if(parallel&&mate.postSeq===a.postSeq&&mate.postStep<3&&sim.clock-a.waitForMate<11){
   a.watchAim=[mate.x,mate.y];stay('候更',.5);return
  }
  a.postStep=0;a.postSeq++;a.watchAim=null
  if(dist(a,curb)>1.7)go(rain?'雨夜巡查':'巡夜',curb,.08)
  else stay('转身',.26)
 }
 function schedule(a,h,rain){
  const b=a.biz
  a.seq++
  const go=(action,p,dwell,via=[],shop=null)=>{
   const k=a.yoke,end=a.destination
   if(k?.phase==='carry'&&!k.goal&&end&&end.queuePoints.includes(p)&&!a.transaction){
    // Release the tentative place before the walk and lowering. Rejoin
    // the tail, not the head, once the actual goods are in hand.
    const berth=chooseApron(end)
    dequeue(a)
    if(berth){
     Object.assign(k,berth,{goal:'lower',order:false})
     action='前往卸担处';p=[k.x,k.y];dwell=.16
    }else{
     action='候位';p=[a.x,a.y];via=[];dwell=2;info.yokeWaits++
    }
   }
   a.action=action;a.target=p;a.wait=dwell;a.bucketTime=-1;a.arriveShop=shop;a.elapsed=0
   a.path=route(a,p,rain,via)
   if(!a.path.length&&dist(a,p)>.16){
    if(sim.failures.length===16)sim.failures.shift()
    sim.failures.push({time:sim.clock,uid:a.uid,state:a.state,action,shop:a.inside?.id||a.arriveShop?.id,from:[a.x,a.y],to:p,via})
    a.action='等候';a.wait=1+a.phase%1;a.arriveShop=null;dequeue(a);info.blocked++;info.noRoute++
   }
  }
  const stay=(action,duration)=>go(action,[a.x,a.y],duration)
  if(a.state==='rescue'){
   const w=wells[a.well]
   if(!w){a.rescue=false;info.noWater++;stay('等候',.2);return}
   if(a.bucket){
    go('救火',a.throwAt,.84,[w.road])
   }else go('取水',w.source,1.32,[w.road])
   if(a.action==='等候'){a.rescue=false;info.noWater++}
   return
  }
  if(a.state==='alarm'){
   const [fx,fy]=sim.fire||incident
   if(a.displaced){stay('围观',3);return}
   const [safe,via]=a.refuge?[a.refuge,[]]:escapePlan(a,fx,fy)
   // A previous attempt may still be indoors. A street-scale search
   // from a cupboard corner can skip the only walkable doorway.
   if(!via.length){
    const room=a.inside||!a.rank&&b
    if(room&&dist(a,room.door)<10){
     const ahead=(a.x-room.door[0])*room.v+(a.y-room.door[1])*room.c
     if(ahead>.06)via.push(room.door)
     if(ahead>-.42)via.push(room.front)
    }
   }
   if(dist(a,safe)<1.3){a.displaced=true;stay('围观',2)}else go('避火',safe,2,via)
   return
  }
  if(a.state==='watch'){stay('围观',2);return}
  if(a.displaced){
   a.displaced=false
   if(!a.rank){go('返店',b.desk,.3,[b.front,b.door]);return}
  }
  if(a.clearBench){
   if(a.shift&&a.inside===b&&dist(a,a.shift.meet)>.2){
    go('退到柜边',a.shift.meet,.16,[],b)
    if(a.action==='等候')a.clearBench=false
    return
   }
   a.clearBench=false
  }
  if(a.shift?.phase&&shiftRoute(a,go))return
  if(!a.rank){
   const list=tasks[b.type]||tasks[b.type.endsWith('米铺')?'米铺':/茶亭|茶屋$/.test(b.type)?'茶屋':b.type.endsWith('脚店')?'旅宿':b.type.endsWith('商家')?'大商家':'']||['整理陈列','查看存货','点账']
   const i=a.seq%list.length
   a.task=b.type==='药铺'?2:i
   if(b.shutter?.pending){
    a.doorAim=b.shutter.pending
    go('前往门口',sill(b,b.shutter.open),8)
   if(a.action==='等候')a.doorAim=0
    return
   }
   if(a.state==='closed'){if(dist(a,b.home)<.22)stay('休息',30);else go('休息',b.home,20,b.set===28?[b.at(-2.65,2.06)]:[]);return}
   if(a.state==='pack'){go('收摊',b.stations[2],8);return}
   if(a.state==='prepare'){go('备货',b.stations[1],5);return}
   if(b.worksite&&a.state==='open'){planWork(a,go);return}
   go(list[i],b.stations[i],4+(a.id+a.seq)%6,b.set===28&&(-(a.x-b.x)*b.v-(a.y-b.y)*b.c)<1.42*b.s?[b.at(-2.65,2.06)]:[])
   return
  }
  if(a.bridge&&!a.trip){
   const end=a.seq%2,p=bridge[end]
   go(a.state==='night'?'投宿':'过桥',[p[0]+(end?3:-3),p[1]+(end?.67:-.67)],a.state==='night'?60:1.8);return
  }
  if(a.cart){
   if(a.state==='night'||rain){
    const p=a.parkSpot
    if(dist(a,p)>.16){
     const q=[p[0]+(a.x>p[0]?4.8:-4.8),p[1]]
     go('停靠',p,.38,abs(a.x-p[0])>7?[q]:[]);return
    }
    if(a.speed>.03){stay('停靠',.21);return}
    a.parked={x:a.x,y:a.y,angle:a.angle,width:a.width,distance:a.cartDistance}
    a.cart=false;info.parkings++;stay('放车',.55);return
   }
   go('推车',[(a.seq%2? -43:62),a.width<1?-196.56:-199.68],4);return
  }
  if(a.leaveDoor){
   const p=a.leaveDoor,via=a.exitVia;a.leaveDoor=a.exitVia=null
   if(dist(a,p)>.18){go('离店',p,.08,via&&via!==p?[via]:[]);return}
  }
  if(a.leaveEave){go('离檐',a.leaveEave,.1);a.leaveEave=null;return}
  const k=a.yoke
  if(k?.phase==='parked'&&!a.destination&&!a.inside){
   const s=byId.get(k.site).biz
   if(k.order&&a.state==='out'&&isOpen(s,h)&&(!sim.fire||dist(s,sim.fire)>30)&&
     (a.carry?s.stock<99:shelfFor(a,s)>0)){
    if(s.queue.length>=s.queuePoints.length){stay('候位',.75);return}
    k.order=false;a.destination=s;a.queued=sim.clock
    const i=s.queue.length;s.queue.push(a.uid)
    if(i)info.waits++
    go(a.carry?'送货':a.haul?'取货':'看货',s.queuePoints[i],.24);return
   }
   k.goal='raise';k.order=false
   go('回去取担',[k.x,k.y],.16);return
  }
  if((a.journey||a.haul)&&a.lodging&&a.state==='night'&&a.inside?.id===a.lodging){
   if(dist(a,a.camp)>.25)go('借宿',a.camp,30,insidePath(a.inside,a.guestU))
   else stay('休息',30)
   return
  }
  if(a.roadBook&&sim.mode==='life'&&!a.inside&&!a.destination&&freightRun(a,h,go,stay))return
  if(a.bundleSale&&silkRoute(a,go))return
  if(a.journey&&!a.haul&&!a.inside&&!a.destination&&onPilgrimage(a,h,go,stay))return
  // The next leg of a side-street errand goes through a verified street
  // connection. Reserve queue space only after reaching the shop front.
  if(a.errands&&!a.inside&&!a.destination){
   if(a.errand==null&&a.state==='out'&&sim.clock>=a.due&&!a.carry&&h<a.end-2){
    const i=(a.errandSeq||0)%a.errands.length,j=a.errands[i],end=byId.get(j.shop)?.biz
    const origin=j.path[0]
    const timeEnough=j.metres<180||!sim.pace||h+(j.metres+8)*sim.pace/(1.04+.091*(a.id%6))<min(end.close,a.end)
    if(timeEnough&&end&&isOpen(end,h)&&shelfFor(a,end)>0&&(!sim.fire||dist(end,sim.fire)>32)&&line(a.x,a.y,...origin)){
     a.errand=i;a.returning=false
     go('走访',end.front,.22,j.path);return
    }
    a.due=sim.clock+9;a.errandSeq=i+1
   }
   if(a.errand!=null){
    const task=a.errands[a.errand],end=byId.get(task.shop).biz
    const back=()=>{a.errandSeq=a.errand+1;a.errand=null;a.returning=false;a.due=sim.clock+88+a.id%67}
    if(!a.returning&&a.state==='out'&&dist(a,end.front)<1.8&&isOpen(end,h)&&shelfFor(a,end)>0&&
       end.queue.length<end.queuePoints.length&&(!sim.fire||dist(end,sim.fire)>30)){
     a.destination=end;a.queued=sim.clock;end.queue.push(a.uid)
     if(end.queue.length>1)info.waits++
    }else{
     a.returning=true
     const origin=task.path[0]
     if(dist(a,origin)<.8){back();info.errandsBack++}
     else{
      const at=task.path.findIndex(p=>clearSegment([a.x,a.y],p))
      const via=task.path.slice(1,at<0?undefined:at+1).reverse()
      go('返街',origin,.22,via)
      if(a.action==='等候')back()
      return
     }
    }
   }
  }
  if(a.state==='patrol'&&!a.inside&&!a.destination){watchRound(a,rain,go,stay);return}
  if(a.trip&&!a.haul&&!a.inside&&!a.destination){
   const {from,to}=a.trip
   const end=a.state==='night'||a.state==='rest'?from:a.state==='rain'?dist(a,from.road)<dist(a,to.road)?from:to:a.inbound?from:to
   if(a.state==='rest'&&sim.pace&&dist(a,a.home)>25){stay('途中歇脚',4);return}
   if(dist(a,end.road)>10){
    const points=followRoad(a,end),p=points.pop()
    go(a.state==='night'?a.bridge?'赶回旅宿':'归家':a.bridge?'过桥':a.carry?'送货':'取货',p,.25,points);return
   }
   if(a.state==='rain')a.street=[end]
   if(a.state==='out'){
    if(a.bridge&&!a.carry&&!shelfFor(a,end)){a.inbound=!a.inbound;stay('歇脚',3.8);return}
    if(!end.owner||!isOpen(end,h)||sim.fire&&dist(end,sim.fire)<28||end.queue.length>=end.queuePoints.length){
     stay('等候',4+a.id%6);return
    }
    a.destination=end;a.queued=sim.clock;end.queue.push(a.uid)
    if(end.queue.length>1)info.waits++
    go(a.carry?'送货':a.role==='送货人'?'取货':'看货',end.queuePoints[end.queue.length-1],.6)
    return
   }
  }
  const clearGuest=a.inside?.shutter&&!hours(a.inside,h)&&a.inside!==b&&a.lodging!==a.inside.id
  if(a.state==='rain'&&a.haul&&a.inside&&!clearGuest){stay('避雨',12);return}
  if(a.state==='rain'&&!a.journey&&!a.haul&&!clearGuest){
   if(a.inside){stay('避雨',12);return}
   if(a.parked){go('避雨',a.home,10,[streetPoint(a,b,.36),b.front,b.door,...insidePath(b,a.bedU)],b);return}
   if(!a.shelter){
    let score=Infinity
    const friend=showers&&a.bond&&peer(a)
    const company=friend?.shelter&&friend.state==='rain'&&between(a,friend)<9&&friend.shelter
    for(const shop of a.street===core?street:a.street){
     const d=dist(a,shop.front)
     if(d>score+5&&shop!==company&&shop.id!==a.rainOrder)continue
     for(let i=0;i<shop.cover.length;i++){
      if(shop.shelter[i])continue
      let weight=dist(a,shop.cover[i][1])+i*.56
      if(showers){
       if(shop.id===a.rainOrder)weight-=3
       if(shop===company){
        const p=shop.cover[i][0],q=shop.cover[friend.slot][0],gap=hypot(p[0]-q[0],p[1]-q[1])
        if(gap>.79&&gap<2.1)weight-=6-gap
       }
      }
      if(weight<score){score=weight;a.shelter=shop;a.slot=i}
     }
    }
    if(!a.shelter){stay('等候',3);return}
    a.shelter.shelter[a.slot]=a.uid
   }
   const [roof,approach]=a.shelter.cover[a.slot]
   if(dist(a,roof)<.22){stay('避雨',16);return}
   const via=dist(a,approach)<7?[approach]:[a.zone?streetPoint(a,a.shelter,(a.id%7-3)*.56):[approach[0],a.lane+(a.id%7-3)*.56],approach]
   go('避雨',roof,12,via);return
  }
  if((a.state==='night'||a.state==='rest')&&(!a.inside||a.inside===b)){
   if(dist(a,a.home)<.25){stay('休息',20);return}
   if(a.putAway&&a.inside===b&&dist(a,silkSpot)<.12){
    go('安顿',a.home,20,[],b);return
   }
   const incoming=(b.x-a.x)*b.v+(b.y-a.y)*b.c
   const via=a.inside?[]:incoming<4.9*b.s&&dist(a,b.desk)<5.6?[]:[streetPoint(a,b,(a.id%5-2)*.72),b.front]
   // After closing, somebody beside another shop's side wall must leave
   // that alley before walking the length of the street. A diagonal
   // across the row would cross several buildings and exhaust the grid.
   if(via.length&&!a.zone&&!a.trip&&!a.journey&&abs(a.y-a.lane)>5&&
    !line(a.x,a.y,...via[0])&&line(a.x,a.y,a.x,a.lane)&&line(a.x,a.lane,...via[0]))via.unshift([a.x,a.lane])
   // A resident can finish an errand at their own counter as the shop
   // closes. Retrace its customer aisle before turning into the rear room.
   const exit=a.inside===b?counterExit(a,b):[]
   via.push(...(exit.length?exit:[b.door]),...insidePath(b,a.bedU))
   go(a.state==='rest'?'歇脚':a.rank===1?'归家':'投宿',a.home,20,via,b);return
  }
  if(a.inside){
   const s=a.inside
   if(s.playerUntil>sim.clock||s.passingUntil>sim.clock&&s.passing!==a.uid){stay('等候',.48);return}
   s.passingUntil=sim.clock+9.2;s.passing=a.uid
   const u=((a.x-s.x)*s.c-(a.y-s.y)*s.v)/s.s,v=(-(a.x-s.x)*s.v-(a.y-s.y)*s.c)/s.s
   const via=(s===b||s.id===a.lodging)&&v<.6?insidePath(s,u).reverse():counterExit(a,s)
   via.push(s.door,s.front)
   if(a.errand!=null)a.returning=true
   if(k?.phase==='parked'&&k.site===s.id){
    k.goal='raise'
    go('出门',[k.x,k.y],.16,via)
   }else go('出门',a.errand!=null?s.front:a.trip&&s.road?s.road:streetPoint(a,s,(a.id%5-2)*.65),.2,via)
   return
  }
  if(a.parked&&a.state==='out'){
   const p=a.parked
   if(hypot(a.x-p.x,a.y-p.y)>.025){go('取车',[p.x,p.y],.15);return}
   if(abs(atan2(sin(p.angle-a.angle),cos(p.angle-a.angle)))>.04||a.speed>.03){
    a.mounting=true;stay('扶车',.08);return
   }
   a.mounting=false;a.angle=p.angle;a.cartDistance=p.distance
   a.parked=null;a.cart=true;info.retrieved++;stay('扶车',.52);return
  }
  if(a.destination){
   const shop=a.destination,i=shop.queue.indexOf(a.uid)
   if(i<0||!isOpen(shop,h)||a.queued+62<sim.clock||!a.carry&&!shelfFor(a,shop)){
    dequeue(a)
    // Continue on the next road decision. Falling through to the generic
    // market lane after a timeout points remote visitors at the wrong street.
    if(a.trip||a.journey||a.haul||k?.phase==='parked'){stay('等候',.28);return}
   }
   else if(i>0||shop.busyUntil>sim.clock||shop.playerUntil>sim.clock||shop.passingUntil>sim.clock){go('等候',shop.queuePoints[i],.65);return}
   else{
    a.transaction=a.carry?'送货':a.haul||a.rank===1&&a.role==='送货人'?'取货':'采购'
    const k=shop.exchangeDesk
    go(a.transaction,k?.guest||shop.counter,2.2,[shop.front,shop.turnIn,...(k?.via||[])],shop);return
   }
  }
  if(a.state==='out'&&a.pairUntil>sim.clock&&a.pairGoal){
   go('结伴',a.pairGoal,.24);return
  }
  if(a.bond?.phase){socialRoute(a,go);return}
  // An overdue relief worker should not start a discretionary shopping
  // trip, least of all queue as a customer in the very shop awaiting them.
  // Existing queues, errands, purchases and freight have already taken
  // precedence above. Keep the normal street walk between appointments.
  const dueAtShop=a.shift&&a.shift.worker===a&&a.shift.day!==shiftDay&&h>=a.shift.at&&
   h+sim.pace*(dist(a,b.front)/1.2+26)<min(b.close,a.end)&&isOpen(b,h)&&!a.purchaseItem&&!sim.fire
  // In an advancing day, allow a detour only when the round trip fits
  // before relief. Estimate walking at this person's actual street speed.
  const beforeDuty=a.shift&&a.shift.worker===a&&a.shift.day!==shiftDay&&sim.pace>0&&h<a.shift.at&&
   !a.marketGoal&&!a.carry&&!a.errandFirst&&!sim.fire?(a.shift.at-h)/sim.pace:0
  const roomFor=(p,seconds)=>(dist(a,p)+hypot(p[0]-b.front[0],p[1]-b.front[1]))/(1.04+.091*(a.id%6))+seconds<=beforeDuty
  if(a.state==='out'&&(a.marketGoal||a.carry||a.role==='送货人'||!dueAtShop&&
    (a.seq%3===0||(a.errandFirst||a.zone&&a.id===a.zone.id)&&!a.first))){
   let candidates=a.street.filter(s=>isOpen(s,h)&&s.queue.length<s.queuePoints.length&&(a.carry||shelfFor(a,s)>0)&&s.owner&&(!sim.fire||dist(s,sim.fire)>28))
   if(beforeDuty)candidates=candidates.filter(s=>roomFor(s.front,18+8*s.queue.length))
   if(a.cargo&&!a.zone&&sim.travel){
    const match=candidates.filter(s=>s.item===a.cargo)
    if(match.length)candidates=match
   }
   const intended=a.marketGoal&&candidates.find(s=>s.id===a.marketGoal)
   a.marketGoal=null
   if(candidates.length){
    let job=(a.id===10000||a.errandFirst||a.zone&&a.id===a.zone.id)&&!a.first&&candidates.includes(b)?b:candidates[(a.id*11+a.seq*5)%candidates.length]
    if(a.zone&&a.first){
     let best=-Infinity
     for(const s of candidates){
      const supply=a.carry?7-s.reserve-s.stock:min(9,s.reserve+s.stock)
      const score=supply+min(3,(acquaintance(a,s.id)?.count||0)*.6)+.08*min(s.sales,12)-s.queue.length*3-dist(a,s.front)*.07+(s.i*7+a.seq*17)%13
      if(score>best){best=score;job=s}
     }
    }
    if(intended)job=intended
    // A porter 80 m away is not yet standing at the head of the queue.
    // Admit after reaching the shop's street, then recheck open stock.
    if(sim.travel&&!a.zone&&dist(a,job.front)>14){
     const p=streetPoint(a,job,(a.id%5-2)*.57)
     if(dist(a,p)>6){
      a.marketGoal=job.id
      go(a.carry?'送货':a.role==='送货人'?'取货':'看货',p,.08);return
     }
    }
    if(a.rainRetry&&intended)info.rainReturns++
    a.rainRetry=false;a.first=true;a.destination=job;a.queued=sim.clock;job.queue.push(a.uid)
    const i=job.queue.length-1
    if(i)info.waits++
    go(a.carry?'送货':a.role==='送货人'?'取货':'看货',job.queuePoints[i],.35,[streetPoint(a,job,(a.id%5-2)*.57)])
    return
   }
  }
  const shop=a.street[(a.id*11+a.seq*5)%a.street.length]
  const lane=(a.id%7-3)*.71
  if(a.zone){
   const {r,t}=shop.access
   const u=clamp(t+((a.id*13+a.seq*29)%93-46)*.83,1,r.length-1)
   const p=roadPoint(r,u,clamp(lane,-r.width*.29,r.width*.29))
   if(beforeDuty&&!roomFor(p,3.5)){
    go('上工',streetPoint(a,b,clamp(lane,-1.28,1.28)),min(beforeDuty,3.5))
    return
   }
   go(a.role,free(...p)&&line(...shop.access.center,...p)?p:shop.access.center,1.1+a.id%5)
  }else go(a.state==='pair'?'结伴':a.role,[shop.x,a.lane+lane],.4+a.id%3)
 }
 // The active pairs are small compared with the population. Advance both
 // partners once, independent of their actor order or off-screen cadence.
 const exchanges=new Map()
 sim.exchanges=exchanges
 for(const b of shops){
  if(!(b.lamp||b.production)||![1,8,28,56].includes(b.set))continue
  const u=b.production?.station??({1:-1.96,28:-.58,8:1.26,56:1.12})[b.set],side=b.set===1?-1:1
  const v=2.47,desk=b.at(u,v),host=b.at(u-side*.637/b.s,v),leg=u+side*(b.set===1&&!b.production?.594:.637)/b.s
  const guest=b.at(leg,v)
  const via=b.set===28?[b.at(2.34,3.94),b.at(2.34,2.43)]:[b.at(leg,b.set===1?3.44:3.55)]
  const entry=[b.turnIn,...via,guest]
  if(!Number.isFinite(b.floorZ)||!free(...host)||!entry.every((p,i)=>!i||clearSegment(entry[i-1],p)))continue
  b.exchangeDesk={host,guest,via,yaw:atan2(host[1]-guest[1],host[0]-guest[0]),anchor:[...desk,b.floorZ+.799*b.s]}
  if(b.production&&b.approach)b.approach.splice(-1,1,...via,guest)
 }
 // Work on the fixed pieces of the rotated R21 desk. The work surface and
 // the handover surface are distinct. Model x points against frontage u.
 const fittings={
  '米铺':['rice',-.259,-.179,.917,'核斗','记账','查看米质'],
  '绢铺':['silk',.15,-.229,1.193,'理布','验色','核账'],
  '青物':['greens',.195,-.299,.978,'理菜','分拣','记账'],
  '铁匠铺':['anvil',.12,-.23,1.0165,'锻打','检查成品','锻打','记账'],
  '药铺':['herbs',.175,-.289,.806+.48*(.331+.15*.175),'研药','分拣','研药','核账'],
  '大商家':[null,.14,-.23,1.085,'核账','点数','称量'],
  '纸扇铺':[null,.16,-.31,1.126,'检扇骨','理纸','收扇'],
  '旅宿':[null,.175,-.289,.806+.48*(.331+.15*.175),'拭台','登记','整理柜台'],
  '座':[null,.14,-.23,1.085,'验货','翻检账册','点数'],
  '马店':[null,.13,-.23,1.162,'理鞍','备料','查缰绳']
 }
 for(const b of shops){
  const template=b.production?({rice:'米铺',silk:'绢铺',greens:'青物'})[b.production.kind]:b.type
  if(!(b.lamp||b.production)||!fittings[template]||!Number.isFinite(b.floorZ))continue
  const [kind,fixtureX,y,z,...jobs]=fittings[template]
  const x=b.production?abs(fixtureX)*b.production.dir:fixtureX
  const u=b.production?.station??({1:-1.96,28:-.58,60:-.56,8:1.26,56:1.12})[b.set],dir=b.set===1?1:-1
  const spot=b.at(u+dir*(kind==='anvil'?.59:.665)/b.s,2.13+y)
  const top=[...b.at(u-x,2.13+y),b.floorZ+z*b.s]
  if(!free(...spot)||!clearSegment(spot,b.desk)||b.exchangeDesk&&!clearSegment(spot,b.exchangeDesk.host))continue
  b.worksite={kind,jobs,top,spot,yaw:atan2(top[1]-spot[1],top[0]-spot[0])}
 }
 // Production relief is separate from cash transactions. The proprietor
 // retains the ledger and the queue throughout. Workers first walk to the
 // free side of their own counter and wait for a natural end of a task.
 const shifts=sim.shifts=[],shiftPlans=new Map()
 let shiftDay=0
 function mapShiftSites(){
  // Workers actually resident here in R39, with a matched station. Do not
  // substitute a randomly nearby person or assume kinship from a surname.
  const sites=[
   [30000,'K389400-294363',8.25],[40973,'K412745-291548',8.45],
   [40683,'K407951-274530',8.75],[42173,'K426594-277877',8.05],
   [42143,'K426222-274526',8.6],[42883,'K437851-274406',7.8],
   [42483,'K423395-259325',9.1],[43453,'K447326-356981',7.65],
   [44193,'K395918-359225',8.8],[44453,'K424259-359219',8.3],
   [45003,'K270825-391948',9.2],[47033,'K272945-262564',8.1],
   [47303,'K311712-265248',8.35],[10009,'K394682-278908',8.5]
  ]
  for(const [i,[id,key,at]] of sites.entries()){
   const b=shops.find(s=>s.id===key)
   if(!b?.worksite?.kind||!b.exchangeDesk||!b.link||b.special>=0||b.shutter)continue
   const spot=b.worksite.spot,[x,y]=spot
   const u=((x-b.x)*b.c-(y-b.y)*b.v)/b.s,v=(-(x-b.x)*b.v-(y-b.y)*b.c)/b.s
   const side=b.set===1?1:-1
   const meet=b.at(u+side*1.24/b.s,v+.18)
   const seat=b.at(u+side*.43/b.s,v-1.68/b.s)
   if(!clearSegment(b.door,b.turnIn)||!clearSegment(b.turnIn,meet)||!clearSegment(meet,spot)||
      !clearSegment(spot,seat)||[0,1,2,3].some(k=>!free(seat[0]+.29*cos(k*PI/2),seat[1]+.29*sin(k*PI/2))))continue
   shiftPlans.set('R'+id,{uid:'R'+id,b,at,delay:i*1.57,meet,seat,spot})
  }
 }
 function resetShifts(){
  shifts.length=0;shiftDay=0
  info.shiftStarts=info.shiftTasks=info.shiftReturns=info.shiftMissed=0
  if(!all||!sim.travel||sim.mode!=='life')return
  for(const plan of shiftPlans.values()){
   const {b,uid,at}=plan,o=b.owner,w=byId.get(uid)
   if(!o||!w||w.biz!==b||w.rank!==1||w.bond||w.carry||w.watchDuty||w.errands||w.roadBook||
      w.journey||w.vehicle||w.trip||!['工匠','伙计','学徒'].includes(w.role))continue
   const c={...plan,owner:o,worker:w,phase:'',day:-1,count:0,last:null,missed:0,reason:'',due:plan.delay,until:0,task:null}
   o.shift=w.shift=c;shifts.push(c)
   for(const m of [o,w]){
    m.schedule.push([at,m.rank?'回铺替班':'候人换班'])
    m.schedule.sort((a,b)=>a[0]-b[0])
   }
  }
 }
 const shiftChat=c=>c?.phase==='交班'||c?.phase==='交还'
 const claimed=c=>c?.phase&&c.phase!=='赴班'&&c.phase!=='候班'
 function shiftAt(a){
  const c=a?.shift
  if(!c||byId.get(a.uid)!==a)return null
  const {owner:o,worker:w,b,phase,at,day,count,last,missed,reason,task}=c
  const other=a===o?w:o,done=day===shiftDay
  const jobs={anvil:'这块铁还得再打几下。',rice:'这袋米还没看完。',silk:'这匹布还得理一理。',greens:'这筐菜还没拣完。'}
  const line=a===o?phase==='替班'?w.name+'在替我守着活儿。':
   phase?w.name+'来换手，我才能歇脚。':done?'今天'+w.name+'已经替过我了。':'等'+w.name+'回来换手。':
   phase==='赴班'?'我正赶回'+o.name+'的'+b.type+'，该我替班了。':
   phase==='候班'?'掌柜手上的活儿还没收尾。':phase?'我替'+o.name+'照看一阵。':
   done?'今天替'+o.name+'守过一阵工位了。':reason?'得空还得回去替'+o.name+'一阵。':'我在'+o.name+'的'+b.type+'做活。'
  const dialogue=phase==='交班'?[jobs[b.worksite.kind],'交给我吧，您歇一歇。']:
   phase==='交还'?['辛苦了，换我来吧。','手上这份已经做完了。']:null
  return {kind:'同店',peer:other,place:b,phase,at,count,last,missed,reason,task,done,line,dialogue}
 }
 sim.shiftAt=shiftAt
 function endShift(c,reason){
  const {owner:o,worker:w,b}=c
  const assigned=claimed(c),finished=c.day===shiftDay
  if(!reason)info.shiftReturns++
  else if(!finished){c.missed++;info.shiftMissed++}
  c.phase='';c.until=0;c.reason=reason||''
  c.due=sim.clock+4.8+(w.id%7)*.72
  if(w.assignment)endWork(w)
  rememberRoom(w)
  for(const m of [o,w]){
   if(!assigned&&m===o)continue
   if(m.partner===(m===o?w:o).uid){m.chatUntil=0;m.partner=null;m.speech=-1}
   if(m.standingFor||m.exchange)continue
   m.action=null;m.path.length=0;m.target=null;m.wait=.12;m.work=0;m.cooldown=sim.clock+8
   // Do not leave a remote proprietor visibly resting or the worker
   // hammering for one extra off-screen batch after a weather interruption.
   m.activity=m.restPhase>0?'起身':'歇脚'
   if(reason)m.lastTick=undefined
  }
  // A cancelled relief must not strand a soaked worker at the anvil.
  if(reason==='接待'&&!finished&&w.inside===b){
   // Keep a real arrival at the side of the shop while the owner serves.
   // Only retry after this customer's transaction has released the desk.
   c.phase='赴班';c.task=null;c.until=sim.clock+16
   w.wait=0;w.action='候班'
   if(dist(w,c.spot)<1.06&&!o.standingFor)o.wait=1.6
  }else if(w.inside===b&&dist(w,c.meet)>.23&&dist(w,c.spot)<1.35){
   w.clearBench=true
   if(assigned&&!o.standingFor)o.wait=1.6
  }
 }
 function shiftTalk(c,phase){
  const {owner:o,worker:w}=c
  c.phase=phase;c.until=sim.clock+3.4;c.reason=''
  o.chatUntil=w.chatUntil=c.until
  o.partner=w.uid;w.partner=o.uid
  o.action=w.action=phase
  o.wait=w.wait=6;o.work=w.work=0
  info.conversations++
 }
 function shiftTick(h,rain,prev){
  if(prev>18&&h<6)shiftDay++
  const now=sim.clock
  for(const c of shifts){
   const {owner:o,worker:w,b,phase}=c
   if(!phase&&(c.day===shiftDay||now<c.due||h<c.at))continue
   const guest=b.queue.length?byId.get(b.queue[0]):null
   // A buyer waiting outside while the previous customer leaves is not
   // yet using the desk. An actual approach to the counter recalls the
   // owner before the buyer reaches it, without reserving the whole queue.
   const needed=guest&&(claimed(c)?guest.transaction&&dist(guest,b.exchangeDesk.guest)<(phase==='交还'?.5:2.45):
    guest.transaction||dist(guest,b.front)<3.1&&(c.reason==='接待'||b.busyUntil<=now&&b.passingUntil<=now))
   const serving=o.standingFor||o.exchange||o.service>now||sim.closest===o||sim.talk===o||
    basket.pending?.uid===o.uid||b.playerUntil>now||needed
   const alarm=sim.fire&&(dist(b,sim.fire)<36||dist(w,sim.fire)<36)
   const resting=h>=12+w.id%6*.1&&h<13+w.id%4*.1
   const pause=alarm||w.rescue||w.displaced||o.displaced?'火警':rain?'落雨':
    !isOpen(b,h)||!busyHour(w,h)?'收摊':resting?'午休':serving&&claimed(c)?'接待':null
   if(pause){
    if(phase)endShift(c,pause)
    continue
   }
   if(!phase){
    if(o.restPhase||w.restPhase||w.clearBench||w.inside&&w.inside!==b||w.arriveShop||w.leaveDoor||
       w.destination||w.transaction||w.purchaseItem||w.carry||w.exchange||w.marketGoal||w.shelter||w.leaveEave||
       w.chatUntil>now||sim.chat?.person===w||w.path.length&&w.action!==w.role&&w.action!=='上工'||
       w.state&&w.state!=='out'||o.state&&o.state!=='open')continue
    const d=dist(w,b.front)
    if(d>87||h+(d/1.2+26)*sim.pace>=min(b.close,w.end))continue
    c.phase='赴班';c.until=now+d*1.6+40;c.reason='';c.task=null
    w.path.length=0;w.action=null;w.wait=0;w.nodUntil=0
    info.shiftStarts++
    continue
   }
   if(shiftChat(c)){
    if(now<c.until)continue
    if(phase==='交还'){endShift(c);continue}
    o.partner=w.partner=null;o.chatUntil=w.chatUntil=0
    c.phase='让位';c.until=now+14
    o.wait=0;o.action='让位';w.action='候班';w.wait=24
    continue
   }
   if(now>c.until){endShift(c,'逾时');continue}
   const arrived=(m,p)=>!m.path.length&&m.speed<.045&&dist(m,p)<.1
   if(phase==='赴班'){
    if(w.inside===b&&arrived(w,c.meet)){
     c.phase='候班';c.until=now+74
     w.action='候班';w.wait=79
    }
   }else if(phase==='候班'){
    if(serving||o.pendingCheck||o.assignment&&(o.assignmentTime>=0||o.assignment.checking)||
       !arrived(o,c.spot)||!arrived(w,c.meet))continue
    const jobs=b.worksite.jobs,task=jobs[(o.workSeq||0)%jobs.length]
    if(/核账|记账|检查成品/.test(task))continue
    // Returning from a sale can put the proprietor on the exact spot
    // with a planned but unstarted job. Hand that job to the worker.
    if(o.assignment)endWork(o)
    c.task=task
    shiftTalk(c,'交班')
   }else if(phase==='让位'){
    if(arrived(o,c.seat)){
     c.phase='替班';c.until=now+23;w.wait=0;w.action='接手'
    }
   }else if(phase==='替班'){
    if(!w.assignment&&w.action==='收手'){
     c.phase='回柜';c.until=now+20
     w.wait=0;w.action='退到柜边';o.wait=0;o.action='回柜'
    }
   }else if(phase==='回柜'&&arrived(w,c.meet)&&arrived(o,c.spot))shiftTalk(c,'交还')
  }
 }
 function shiftRoute(a,go){
  const c=a.shift
  if(!c?.phase)return false
  const {owner:o,worker:w,b,phase}=c
  if(a===o&&!claimed(c))return false
  if(phase==='赴班'&&a===w){
   if(w.inside!==b&&(b.passingUntil>sim.clock&&b.passing!==a.uid||b.playerUntil>sim.clock)){a.action='候班';a.wait=.57;return true}
   const via=w.inside===b?[]:[streetPoint(a,b,0),b.front,b.door,b.turnIn]
   go('回铺接班',c.meet,90,via,b)
  }else if(phase==='让位'&&a===o)go('让位',c.seat,32)
  else if(phase==='替班'&&a===w){
   if(c.day===shiftDay){w.wait=.32;return true}
   const duration=8.3+(w.id%4)*.42
   go('接手',c.spot,duration)
   if(a.action!=='等候'){
    a.assignment={task:c.task,kind:b.worksite.kind,duration,checking:false}
    a.assignmentTime=-1;a.work=0
   }
  }else if(phase==='回柜'){
   if(a===w)go('退到柜边',c.meet,22)
   else if(dist(w,c.spot)<.94){a.wait=.26;return true}
   else go('回柜',c.spot,22)
  }else{a.wait=.44;return true}
  if(a.action==='等候')endShift(c,'无路')
  return true
 }
 if(world.shift)mapShiftSites()
 function endWork(a){
  a.inspection=a.station=a.assignment=null
  a.assignmentTime=-1;a.work=0;a.wait=0
 }
 function planWork(a,go){
  const b=a.biz,k=b.exchangeDesk,w=b.worksite
  const checking=k&&a.pendingCheck&&a.pendingCheck===b.showItem()
  if(!checking)a.pendingCheck=null
  const i=(a.workSeq||0)%w.jobs.length
  const task=checking?'验收':w.jobs[i]
  const kind=checking?null:w.kind&&(!/核账|记账|检查成品/.test(task)&&!(w.kind==='herbs'&&task!=='研药'))?w.kind:null
  const duration=checking?4.8:6.8+((a.id*13+(a.workSeq||0)*7)%9)*.3
  const spot=checking?k.host:w.spot
  const via=b.set===28&&(-(a.x-b.x)*b.v-(a.y-b.y)*b.c)<1.42*b.s?[b.at(-2.65,2.06)]:[]
  go(checking?'回柜验收':'就位',spot,duration,via)
  if(a.action==='等候')return
  a.assignment={task,kind,duration,checking:!!checking};a.assignmentTime=-1;a.work=0;a.idleCounter=!!checking
  a.task=i
 }
 function workTick(a,delta,blocked){
  const job=a.assignment,b=a.biz
  if(!job)return
  if(blocked||!b.worksite||job.checking&&(!a.pendingCheck||b.showItem()!==a.pendingCheck)){
   endWork(a);a.path.length=0;a.action='候客';return
  }
  if(a.path.length)return
  const k=b.exchangeDesk,w=b.worksite,spot=job.checking?k.host:w.spot,aim=job.checking?k.anchor:w.top
  if(dist(a,spot)>.085){endWork(a);return}
  const diff=atan2(aim[1]-a.y,aim[0]-a.x)-a.angle
  if(a.speed>.04||abs(atan2(sin(diff),cos(diff)))>.045)return
  if(a.assignmentTime<0){
   a.assignmentTime=0;a.action=job.task
   if(job.checking){
    a.inspection={anchor:k.anchor.slice(),yaw:k.yaw,item:a.pendingCheck,duration:job.duration,elapsed:0}
    info.acceptanceChecks++
   }else if(job.kind){
    a.station={kind:job.kind,item:b.item,top:w.top.slice(),yaw:w.yaw,duration:job.duration,elapsed:0}
    info.benchJobs++
   }
  }else a.assignmentTime+=delta
  const context=a.inspection||a.station
  if(context)context.elapsed=a.assignmentTime
  if(a.assignmentTime>=job.duration){
   if(job.checking){a.pendingCheck=null;info.checkedLots++}
   else if(a.rank&&a.shift?.phase==='替班'){
    // Advance the same job the owner would have performed. This never
    // creates sellable inventory or changes the cash transaction owner.
    const c=a.shift,o=c.owner
    o.workSeq=(o.workSeq||0)+1
    c.day=shiftDay;c.count++;c.last=sim.clock;info.shiftTasks++
    know(o,a,'替班',b.item);know(a,o,'掌柜',b.item)
   }
   else a.workSeq=(a.workSeq||0)+1
   endWork(a);a.action='收手';a.wait=.45+(a.id%5)*.08
  }
 }
 function counterExit(a,s){
  const k=s.exchangeDesk
  return k&&dist(a,k.guest)<.9?[...k.via].reverse().concat([s.turnIn]):dist(a,s.counter)<1?[s.turnIn]:[]
 }
 function releaseHost(a){
  const host=a.destination?.owner
  if(host?.standingFor===a.uid){host.standingFor=null;host.wait=.3}
  a.readyAt=null
 }
 // After selling a bolt in an unfitted shop, follow the departing buyer
 // empty-handed. Otherwise a resumed textile task can immediately show
 // what looks like the very same parcel twice, inches from the buyer.
 function goodbye(host){
  const k=host.farewell,b=host.biz,a=byId.get(k.guest),elapsed=sim.clock-k.start
  const inside=a?.inside===b
  if(host.state!=='open'||host.standingFor||host.exchange||host.doorAim||host.shift?.phase||
     basket.pending?.uid===host.uid||!a||elapsed>32||elapsed>1.25&&!inside){
   host.farewell=null;host.wait=.47
   if(host.action==='收手')host.action='归柜'
   return null
  }
  return a
 }
 function endExchange(a,aborted=false){
  if(!a.exchange)return
  const peer=byId.get(a.exchange.peer)
  const guest=a.rank?a:peer,host=a.rank?peer:a
  exchanges.delete(host.uid)
  if(aborted&&!a.exchange.committed){dequeue(guest);info.interrupted++}
  host.customer=host.deal=host.dealItem=host.transferType=host.transferItem=host.standingFor=null
  host.service=0;host.wait=.31;guest.wait=.25
  if(a.exchange.committed&&!aborted&&!host.biz.worksite&&!host.biz.exchangeDesk&&
     (host.biz.type==='绢铺'||host.biz.type==='染布')&&a.exchange.kind!=='送货'){
   host.farewell={guest:guest.uid,start:sim.clock}
   host.action='收手';host.work=0
  }
  if(host.biz.exchangeDesk)host.idleCounter=true
  for(const v of [guest,host]){
   v.exchange=null;v.handoff=0;v.readyAt=null
   if(v.activity==='交接')v.activity='收手'
  }
 }
 function saleItem(a,b){
  if(a.transaction==='送货')return a.carry&&b.stock<99?a.cargo:null
  if(a.carry)return null
  if((a.transaction==='采购'||a.haul)&&supplyFor(a,b))return b.item
  if(!a.haul&&reservedForOther(a,b)&&!supplyFor(a,b))return Object.keys(b.lots).find(v=>v!==b.item)||null
  if(a.haul)return null
  return b.stock?Object.keys(b.lots)[0]:b.reserve?b.item:null
 }
 function beginExchange(a){
  const b=a.destination,o=b?.owner,k=b?.exchangeDesk
  if(!o||o.exchange||!o.open||o.state!=='open'||b.queue[0]!==a.uid||basket.pending?.uid===b.id||
     sim.fire&&dist(b,sim.fire)<25||!saleItem(a,b)){
   dequeue(a);a.wait=.38;return
  }
  const host=k?.host||b.desk
  if(o.standingFor!==a.uid){
   if(o.assignment)endWork(o)
   const path=route(o,host)
   if(!path.length&&dist(o,host)>.1){dequeue(a);a.wait=.42;return}
   o.farewell=null;o.path=path;o.target=host;o.action='接待';o.standingFor=a.uid;o.wait=10;a.readyAt=sim.clock
  }
  if(sim.clock-a.readyAt>9){dequeue(a);a.wait=.3;return}
  if(o.path.length||o.speed>.04||a.speed>.04||a.greet>.04||o.greet>.04)return
  const anchor=k?.anchor||[(a.x+o.x)*.5,(a.y+o.y)*.5,(b.floorZ??(o.z+a.z)*.5)+.796]
  for(const v of [a,o]){
   const angle=atan2(anchor[1]-v.y,anchor[0]-v.x)-v.angle
   if(abs(atan2(sin(angle),cos(angle)))>.05)return
  }
  if(between(a,o)>1.62||dist(a,anchor)>.86||dist(o,anchor)>.86){dequeue(a);a.wait=.3;return}
  const kind=a.transaction,item=saleItem(a,b),id=o.uid+'_'+a.uid+'_'+(1+(a.exchanges||0))+'_'+frame
  const fields={id,kind,item,anchor,elapsed:0,committed:false,direct:!k,holder:'give',yaw:k?.yaw,display:kind!=='送货'&&item===b.showItem()}
  a.exchange={...fields,giver:kind==='送货',peer:o.uid}
  o.exchange={...fields,giver:kind!=='送货',peer:a.uid}
  o.customer=a.uid;o.service=sim.clock+1.78;o.deal=o.transferType=kind;o.dealItem=o.transferItem=item
  o.standingFor=null;a.readyAt=null;a.elapsed=0;a.wait=2.2
  for(const v of [a,o]){v.activity='交接';v.work=v.speed=v.greet=v.handoff=0;v.purchaseItem=null}
  exchanges.set(o.uid,a)
  if(k)info.deskDeals++;else info.directDeals++
 }
 function advanceExchanges(dt,h,rain){
  for(const [uid,a] of exchanges){
   const o=byId.get(uid),b=o.biz,e=a.exchange
   const lunch=h>=12+a.id%6*.1&&h<13+a.id%4*.1
   // A pilgrim already travelling in the rain may have put the umbrella
   // away and entered the shop to buy supplies. Do not cancel that order
   // on its first frame just because it is still raining outside.
   const sheltered=a.parasol?.stowed&&a.journey&&a.state==='rain'&&a.inside===b&&a.biz===b&&e.kind==='采购'
   if(!isOpen(b,h)||!busyHour(a,h)||lunch||rain&&!sheltered||sim.fire&&dist(b,sim.fire)<25||
      !e.committed&&(b.queue[0]!==a.uid||a.destination!==b||a.transaction!==e.kind||saleItem(a,b)!==e.item)){
    endExchange(a,true);continue
   }
   const t=a.elapsed=e.elapsed+dt
   if(!e.committed&&t>=1.12){
    if(!commit(a)){endExchange(a,true);continue}
    e.committed=true
   }
   if(t>=1.78){endExchange(a);continue}
   for(const v of [a,o]){
    const pair=v.exchange
    pair.elapsed=t;pair.committed=e.committed
    pair.holder=pair.committed?'receive':t<.74||pair.direct?'give':'counter'
    v.handoff=sin(PI*t/1.78);v.activity='交接'
   }
  }
 }
 function commit(a){
  const b=a.destination
  if(!b||!a.transaction||b.queue[0]!==a.uid)return
  if(!b.owner||!b.owner.open||b.owner.state!=='open'||between(a,b.owner)>2.15||sim.talk===b.owner&&!a.elapsed||basket.pending?.uid===b.id||
     a.transaction!=='送货'&&b.stock+b.reserve<1||a.transaction==='送货'&&b.stock===99){
   dequeue(a);a.wait=.55;return
  }
  const givenItem=a.exchange.item
  if(a.transaction==='送货'){
   receive(b,givenItem);a.carry=false;a.cargo=null;info.deliveries++
  }else if(a.transaction==='取货'){
   const item=givenItem
   if(!give(b,item)){dequeue(a);return}
   a.carry=true;a.cargo=item
  }else{
   const item=givenItem
   if(!give(b,item)){dequeue(a);return}
   a.lastItem=a.purchaseItem=item;a.purchaseUntil=sim.clock+8.66;b.sales++;info.sales++
   if(a===bundleOwners[0]&&b===silks&&item==='细绢')a.bundleSale=(a.exchanges||0)+1
  }
  if(a.errand!=null)info.errandVisits++
  if(a.haul)goodsCommit(a,b,givenItem)
  know(a,b.owner,a.transaction==='送货'?'收货方':'掌柜',givenItem)
  know(b.owner,a,a.transaction==='采购'?'顾客':'送货人',givenItem)
  b.busyUntil=sim.clock+7.7
  if(b.owner){b.owner.customer=a.uid;b.owner.deal=b.owner.dealItem=b.owner.transferType=b.owner.transferItem=null}
  a.exchanges=(a.exchanges||0)+1
  dequeue(a)
  return true
 }

 // The rotation cursor can take seconds to reach an indoor resident at
 // low frame rates. Rank at most three immediate route requests within the
 // normal six decisions. A threshold costs ~3 m of escape travel. Each
 // second in the queue recovers 6 m of priority so a new arrival cannot
 // displace a more distant resident indefinitely. Recheck actual paths
 // every tick: stalled evacuees and rescuers can request a second leg.
 const urgentPeople=[],urgentScore=[],exposed=[]
 // Continue foot and cart avoidance within the refuge radius even when
 // the player walks away. This does not add anyone to the render list.
 const inIncident=(a,x,y)=>a.rescue||a.state==='alarm'||abs(a.x-x)<58&&abs(a.y-y)<58
 function indexBody(a){
  grid.add(a.x,a.y,a)
  if(a.cart||a.parked){
   const vehicle=a.parked||a
   const front=a.axle??={id:a.id+100000}
   front.x=vehicle.x+1.22*cos(vehicle.angle);front.y=vehicle.y+1.22*sin(vehicle.angle)
   grid.add(front.x,front.y,front)
  }
 }
 function reserveAlarm(candidates,fx,fy,now){
  for(const a of candidates){
   const dx=a.x-fx,dy=a.y-fy
   if(!a.rescue&&(a.displaced||dx*dx+dy*dy>=24*24&&a.state!=='alarm'&&!(a.alarmedUntil>now)))continue
   const reacting=a.rescue?a.state==='rescue':a.state==='alarm'
   if(reacting&&(a.path.length||a.wait>0||a.exchange||a.restPhase||a.yoke?.goal||a.parasol?.busy))continue
   const b=a.inside||a.arriveShop||!a.rank&&a.biz
   const inside=b&&((b.x-a.x)*b.v+(b.y-a.y)*b.c)<5.1*b.s&&dist(a,b.door)<11
   const waiting=now-(a.alarmQueued??=now)
   info.alarmQueue++;info.alarmWait=max(info.alarmWait,waiting)
   const score=hypot(dx,dy)-(inside?3:0)-waiting*6
   let i=urgentPeople.length
   while(i&&urgentScore[i-1]>score)i--
   if(i>=3)continue
   for(let j=min(urgentPeople.length,2);j>i;j--){
    urgentPeople[j]=urgentPeople[j-1];urgentScore[j]=urgentScore[j-1]
   }
   urgentPeople[i]=a;urgentScore[i]=score
  }
 }
 function dispatch(fx,fy){
  refuges.length=0
  // Preserve untouched actors. Adding six incident fields to all 1,705
  // people in one frame would also change unrelated clothes/idle records.
  for(const a of actors)if(a.rescue||a.refuge||a.alarmQueued!=null||a.alarmedUntil||a.well!=null||a.bucket){
   a.refuge=null;a.rescue=false;a.bucket=false;a.alarmQueued=null;a.alarmedUntil=0;a.well=null
  }
  info.rescuers=0
  if(!Number.isFinite(fx)||!Number.isFinite(fy)){incident=null;return}
  incident=[fx,fy]
  const teams=actors.filter(a=>a.rank&&!a.carry&&!a.cart&&!a.inside&&!a.bridge&&/足轻|武士|工匠|伙计|学徒/.test(a.role)&&dist(a,incident)<35)
  const close=wells.filter(w=>hypot(w.road[0]-fx,w.road[1]-fy)<31&&line(...w.road,...w.source))
    .sort((a,b)=>hypot(a.well[0]-fx,a.well[1]-fy)-hypot(b.well[0]-fx,b.well[1]-fy))
  for(const w of close){
   let pick=null,cost=Infinity
   for(const a of teams)if(!a.rescue&&dist(a,w.road)<cost&&line(a.x,a.y,...w.road)){pick=a;cost=dist(a,w.road)}
   if(!pick)continue
   const k=info.rescuers?1:-1
   const target=[[fx+3.1*k,fy-1.3],[fx+3.2*k,fy+1],[fx,fy+3.3*k],[fx,fy-3.3*k],[fx+1.2*k,fy-4.9],[fx+1.2*k,fy+4.9]]
    .find(p=>line(...w.road,...p))
   if(!target)continue
   pick.rescue=true;pick.well=wells.indexOf(w);pick.throwAt=target;pick.state=null
   if(++info.rescuers>=2)break
  }
  if(!info.rescuers)info.noWater++
 }
 function sampleFloor(a){
  const t=performance.now()
  a.z=ground(a.x,a.y);a.floorX=a.x;a.floorY=a.y
  info.groundMs+=performance.now()-t;info.floors++
 }
 // A cart must start yielding before the axle reaches the player. A narrow
 // head-on stop used to retry the same occupied route until the player moved.
 function cartPass(a,eye,current){
  const target=a.path[0],dir=Math.sign(target[0]-a.x)
  if(!dir||a.cartPassUntil>current)return
  const [x,y]=eye,d=(x-a.x)*dir
  if(d<1.5||d>7||abs(y-a.y)>2.25||(target[0]-x)*dir<4)return
  const side=a.y>=y?1:-1
  let lane=clamp(y+2.56*side,-201.4,-194.6)
  if(abs(lane-y)<2.15)lane=clamp(y-2.56*side,-201.4,-194.6)
  if(abs(lane-y)<2.15)return
  const p=[x-dir*min(d*.43,2.1),lane],q=[x+dir*2.4,lane]
  for(const k of [-.7,.7])if(!line(a.x,a.y+k,p[0],p[1]+k)||!line(p[0],p[1]+k,q[0],q[1]+k)||!line(q[0],q[1]+k,target[0],target[1]+k))return
  a.path.unshift(p,q);a.cartPassUntil=current+9;info.cartPasses++
 }
 // The scene clock can advance 1, 4 or 12 town minutes per second. For a
 // moving clock leave enough travel time to reach lodging, especially from
 // the far bank. A manual time jump is not treated as a giant walking step.
 function returnDue(a,h,pace){
  if((a.journey||a.haul)&&dist(a,a.home)>118)return false
  if(h<a.start||h>=a.end||a.retireHour>h)a.retireHour=null
  if(a.retireHour!=null)return true
  if(!pace||a.inside||h<(a.trip?11.6:14.4)||h>=a.end)return false
  let d=dist(a,a.home)
  if(a.cart)d=dist(a,a.parkSpot)+16
  else if(a.trip)d=abs(a.x-a.home[0])+abs(a.y-a.home[1])
  else if(a.errand!=null){
   const [u,v]=a.errands[a.errand].path[0]
   d=hypot(a.x-u,a.y-v)+hypot(a.home[0]-u,a.home[1]-v)
  }
  const budget=(d/(a.cart?.91:1.04+.091*(a.id%6))+5.4)*pace
  if(h+budget<max(21.3,a.end+1.4))return false
  a.retireHour=h;info.earlyReturns++
  return true
 }
 function tick(dt,eye,h,rain){
  const begin=performance.now(),behavior=sim.mode==='life',walking=behavior||sim.mode==='walk'
  const observing=!!(sim.trail||sim.fitting||sim.observer)
  const current=sim.clock+=dt
  const prev=sim.hourNow
  const dh=prev===undefined?0:h-prev+(prev>23&&h<1?24:0)
  const speed=dt>0?dh/dt:0
  const pace=sim.pace=speed>0&&speed<=.205?speed:0
  sim.hourNow=h;sim.rain=rain;frame++
  if(sim.travel&&frame%1800===0){
   reserved.clear()
   for(const a of actors)if(a.camp)reserved.add(...a.camp,a)
  }
  near.length=0;grid.clear()
  info.contactMs=info.groundMs=info.floors=info.offTicks=info.contacts=info.impacts=0
  info.patrolling=info.lanterns=0
  info.routeMs=info.avoidMs=info.paired=info.waiting=info.fleeing=info.chatting=info.sheltered=info.open=0
  let closest=null,best=3.24,decisions=0,watchDecisions=0
  if(shutters.length)checkDoors(eye,observing,h,current)
  else if(doorTurns.size)doorTurns.clear()
  if(porters.length)for(const a of porters)if(a.yoke?.phase==='parked'&&!a.yoke.goal&&!a.path.length&&a.state==='out'&&
   !a.exchange&&!a.transaction&&a.wait<=.18&&doorTurns.size<4){doorTurns.add(a);break}
  // A worker's arrival matters even off camera. Reserve up to two of the
  // normal six decisions for these short alternating walks, never a new
  // budget proportional to the number of workers or counters.
  if(shifts.length){
   const limit=min(4,doorTurns.size+2)
   for(const c of shifts){
    if(doorTurns.size>=limit)break
    if(!c.phase&&!c.worker.clearBench)continue
    // Let an actual customer at the head of the line proceed first.
    // Otherwise at low frame rates a queued buyer and their host can
    // spend the entire relief window waiting for a scheduling turn.
    if(c.b.queue.length&&c.b.busyUntil<=current&&c.b.passingUntil<=current){
     const guest=byId.get(c.b.queue[0])
     if(guest&&!guest.off&&!guest.path.length&&guest.wait<=.14&&!guest.transaction&&!guest.exchange)doorTurns.add(guest)
    }
    if(shiftChat(c))continue
    for(const m of [c.worker,c.owner])if(doorTurns.size<limit&&(m.rank||c.phase)&&!m.path.length&&
      m.wait<=.14&&!m.exchange&&!m.standingFor&&!m.assignment&&!m.restPhase&&!(m.chatUntil>current))doorTurns.add(m)
   }
  }
  const [fx,fy]=sim.fire||[]
  const alarm=Number.isFinite(fx)&&Number.isFinite(fy)
  exposed.length=urgentPeople.length=urgentScore.length=0
  info.alarmQueue=info.alarmWait=0
  for(const a of actors){
   // Collect the small neighbourhood while updating the existing grid.
   // Off-camera residents still need to leave a burning building.
   if(alarm&&(a.rescue||a.state==='alarm'||a.alarmedUntil>current||
      abs(a.x-fx)<24&&abs(a.y-fy)<24))exposed.push(a)
   const x=a.x-eye[0],y=a.y-eye[1]
   if(a.state==='patrol')info.patrolling++
   if(a.lantern)info.lanterns++
   a.off=x*x+y*y>132**2
   if(!a.rank){
    a.open=isOpen(a.biz,h)
    if(a.open)info.open++
   }
   if(a.off){
    if(alarm&&inIncident(a,fx,fy)){indexBody(a);continue}
    const stride=a.journey?24:12
    if(!a.doorAim&&!a.parasol&&!a.shift?.phase&&frame%stride!==a.id%stride&&a.lastTick!==undefined&&current-a.lastTick<(a.journey?.41:.27)){
     if(a.underCover)info.sheltered++
     if(a.activity==='等候'||a.activity==='让路')info.waiting++
     if(a.activity==='交谈')info.chatting++
     if(a.activity==='结伴')info.paired++
     if(a.state==='alarm'&&!a.displaced)info.fleeing++
    }
    continue
   }
   near.push(a);indexBody(a)
   if(a.parasol&&!a.path.length&&a.wait<=.14&&!a.inside&&!a.destination&&doorTurns.size<4)doorTurns.add(a)
   if(showers&&a.rank&&doorTurns.size<4){
    // Reserve a few of the same six decisions. Otherwise a newly soaked
    // pedestrian can stand still until all 1,705 neighbours have replanned.
    const changed=rain&&a.state==='out'||!rain&&a.state==='rain'
    const ready=!a.path.length&&a.wait<=.14&&!a.inside&&!a.exchange&&!a.transaction
    if(changed&&(a.bond||a.bridge)||ready&&(
     rain&&a.state==='rain'&&!a.shelter&&!a.action||
     !rain&&a.state==='out'&&(a.leaveEave||a.action==='离檐'&&(a.rainRetry||a.pairUntil>current))))doorTurns.add(a)
   }
   if(a.floorX!==a.x||a.floorY!==a.y)sampleFloor(a)
   if(!observing&&!a.rank&&x*x+y*y<64&&a.open){
    const s=a.biz,dx=eye[0]-s.x,dy=eye[1]-s.y,u=(dx*s.c-dy*s.v)/s.s,v=(-dx*s.v-dy*s.c)/s.s
    if(v>0&&v<9.4&&abs(u-s.entry)<1.63)s.playerUntil=current+.8
   }
   // Keep the selected host across a small step back to the work surface.
   // Visibility, opening hours, emergencies and the normal entry radius
   // still govern the choice of any new proprietor.
   const reach=!closest&&a===sim.closest?3.58:best
   if(!observing&&!a.rank&&a.open&&x*x+y*y<reach*reach&&abs(eye[2]-a.z)<2.6&&line(a.x,a.y,...eye)){
    best=min(3.24,hypot(x,y));closest=a
   }
  }
  if(closest&&(closest.displaced||closest.action==='返店'||sim.fire&&dist(closest,sim.fire)<24))closest=null
  if(sim.talk!==closest||!closest?.open){if(sim.talk)sim.talk.replyTime=undefined;sim.talk=null}
  sim.closest=closest
  if(sim.chat&&(closest||sim.talk||sim.fire||observing||!behavior||current>=sim.chat.end||dist(sim.chat.person,eye)>3.55))sim.chat=null
  if(basket.pending)finishTrade()
  advanceExchanges(dt,h,rain)
  const changedFire=incident?.[0]!==fx||incident?.[1]!==fy
  if(behavior&&changedFire)dispatch(fx,fy)
  // New rescue assignments may start outside the 24 m neighbourhood.
  if(behavior&&alarm)reserveAlarm(changedFire?actors:exposed,fx,fy,current)
  info.priority=urgentPeople.length
  if(calls.length)socialTick(h,rain)
  if(shifts.length)shiftTick(h,rain,prev)
  // Simulate distant people at a lower cadence without advancing by teleportation.
  // Keep one back edge for this large loop. Per-iteration bindings cause
  // repeated inner-loop OSR exits on the measured V8 build.
  let i
  for(i=0;i<actors.length;i++){
   const a=actors[(i+cursor)%actors.length],b=a.biz
   const stride=a.journey?24:12
   // The three shutter owners take their final step and grip the door at
   // frame cadence, including the first frame of a switch to follow mode.
   const local=!a.off||alarm&&inIncident(a,fx,fy)
   if(!local&&!a.doorAim&&!a.parasol&&!a.shift?.phase&&!a.rite&&!a.riteQueued&&!a.yoke?.goal&&frame%stride!==a.id%stride&&a.lastTick!==undefined&&current-a.lastTick<(a.journey?.41:.27))continue
   if(a.off)info.offTicks++
   const delta=min(.45,current-(a.lastTick??current-dt));a.lastTick=current
   world.dampen?.(a,delta,rain)
   const range=a.off?Infinity:hypot(a.x-eye[0],a.y-eye[1])
   // The outermost response is a patrol's alert at 61 m.
   const heat=alarm&&abs(a.x-fx)<61&&abs(a.y-fy)<61?hypot(a.x-fx,a.y-fy):Infinity
   if(heat<24)a.alarmedUntil=current+7
   const panic=alarm&&(heat<24||a.alarmedUntil>current||a.displaced||a.state==='alarm')
   const throwing=a.action==='泼水'&&a.bucketTime>=0&&a.bucketTime<.84
   let state=!behavior?'walk':throwing||alarm&&a.rescue?'rescue':panic?'alarm':a.watchDuty&&onWatch(a,h)?'patrol':heat<36&&a.id%7===2&&a.rank?'watch':
    !a.rank?b.shutter?.pending?b.shutter.pending>0?'prepare':'pack':a.open?'open':h>=b.open-1&&h<b.open?'prepare':h>=b.close&&h<b.close+.5?'pack':'closed':
    !busyHour(a,h)||returnDue(a,h,pace)?'night':rain?'rain':h>=12+a.id%6*.1&&h<13+a.id%4*.1?'rest':'out'
   if(showers&&a.rank&&a.state!==state&&a.path.length&&!a.inside&&!a.destination&&!a.shelter&&
     (a.bridge||a.trip||a.haul||a.journey)&&
     (state==='rain'&&a.state==='out'||state==='out'&&a.state==='rain')&&deck(a.x,a.y)){
    // Finish the existing leg over the water instead of stopping on the
    // bridge to re-plan with the whole district at the instant of rain.
    a.state=state;info.bridgeContinuations++
    if(a.parasol&&!a.homeward&&(a.action==='冒雨赶路'||a.action==='前往'+a.journey.site))a.action=rain?'冒雨赶路':'前往'+a.journey.site
   }
   if(a.parasol&&a.path.length&&!a.inside&&!a.destination&&
     (state==='rain'&&a.state==='out'||state==='out'&&a.state==='rain')&&
     (a.action==='冒雨赶路'||a.action==='前往'+a.journey.site||a.action==='返店歇脚')){
    a.state=state
    if(!a.homeward)a.action=rain?'冒雨赶路':'前往'+a.journey.site
   }
   if(a.state!==state){
    const together=showers&&a.state==='rain'&&a.rainMet
    change(a,state)
    if(state==='out'&&a.inside){a.wait=1.1+((a.id*23)%13)*.52;a.action='整装'}
    if(a.id===10001||a.id===10003){
     const mate=byId.get(a.relation)
     if(state==='out'&&mate&&between(a,mate)<2){
      a.chatUntil=together?0:current+5.5;a.pairUntil=current+26
      a.pairGoal=[a.x+20,a.lane+(a.id===10001?1.39:2.54)];if(a.id===10001&&!together)converse(a,mate)
     }
    }
   }
   // Sitting is an arrival event, not a clock preset. The feet finish their
   // last step before the hips descend. An alarm shortens the rise, but never
   // lets a half-seated person travel down the lane.
   if(state==='patrol'&&!a.inside&&!a.arriveShop){
    if(a.relief&&!a.reliefEnd&&!a.watchDuty.late&&(h>=22.55||h<1.55)&&a.postSeq>0){
     a.postSeq=a.postStep=0;a.wait=0;a.path.length=0
    }
    const danger=heat<61
    if(danger!==a.watchAlarm){
     if(danger)info.watchAlerts++
     a.watchAlarm=danger;a.path.length=0;a.wait=0;a.postStep=0;a.watchAim=null
    }
   }
   const privateTime=state==='closed'||state==='night'||state==='rest'
   // If a shop aisle is still occupied, a recent purchase cannot disappear
   // at the counter while its owner is waiting for a turn to go outside.
   if(a.purchaseItem&&!a.bundleSale&&(current>=a.purchaseUntil&&!(a.parasol?.stowed&&a.inside===b)||
      a.transaction||a.carry||a.cart||a.rescue||panic||privateTime))a.purchaseItem=null
   if(a.bundleSale&&silkStep(a,delta,panic))continue
   const relief=!a.rank&&a.shift?.phase==='替班'&&!!a.shift.worker.station&&dist(a,a.shift.seat)<.12
   const settled=relief||privateTime&&!a.cart&&!a.path.length&&a.speed<.08&&dist(a,a.camp||a.home)<.25
   const before=a.restPhase
   if(settled||before>0){
    const ease=settled?1.18+.093*(a.id%5):panic?.38:.86+.061*(a.id%6)
    a.restPhase=clamp(before+(settled?delta:-delta)/ease,0,1)
    a.restWeight=a.restPhase*a.restPhase*(3-2*a.restPhase)
    a.restStyle=a.restPhase>0?(!a.rank||a.id%3?'正坐':'盘坐'):null
    const sleep=settled&&a.restPhase===1&&state!=='rest'&&(h>=a.bedtime||h<a.rise)
    a.sleep=clamp(a.sleep+(sleep?delta/(1.8+a.id%8*.33):-delta*4),0,1)
    if(!a.rank&&!relief)sim.restingRoom?.(a,settled,sleep,panic,delta)
   }
   a.resting=settled
   const seated=settled||a.restPhase>0
   if(a.doorAim&&!seated&&doorStep(a,delta))continue
   if(a.yoke?.goal&&!seated&&yokeStep(a,delta,eye,observing))continue
   const handling=!a.rank&&basket.pending?.uid===a.uid?basket.pending:null
   if(sim.chat?.person===a&&(seated||a.chatUntil>current||state!=='out'&&state!=='rain'&&state!=='patrol'))sim.chat=null
   if(a.parasol)parasolStep(a,delta,panic,eye,observing)
   const leaving=a.farewell&&goodbye(a)
   const speaking=sim.chat?.person===a
   const greet=speaking||behavior&&a===closest&&state==='open'&&!handling&&!(a.service>current)
   const mate=a.chatUntil>current&&byId.get(a.partner||a.relation),served=a.service>current&&byId.get(a.customer)
   if(a.rank&&a.assignment&&a.shift?.phase==='替班')workTick(a,delta,seated||greet||!!a.exchange||state!=='out')
   if(!a.rank){
    if(a.assignment)workTick(a,delta,seated||greet||handling||a.exchange||a.standingFor||state!=='open')
    if(!a.exchange)a.handoff=handling?sin(PI*clamp((current-handling.start)/handling.seconds,0,1)):served&&!greet?max(0,min(1,(a.service-current)*1.6)):0
    a.transferType=handling?({buy:'采购',take:'取货',deliver:'送货'})[handling.kind]:served?a.deal:null
    a.transferItem=handling?handling.item:served?a.dealItem:null
   }
   if(panic){if(!a.rescue&&!a.displaced)info.fleeing++;if(sim.talk===a)sim.talk=null}
   if(!leaving&&!seated&&!a.path.length&&!greet&&!handling&&!mate&&!served&&!a.exchange&&!a.standingFor&&walking){
    if(a.bucketTime>=0){
     a.bucketTime+=delta
     if(a.rescue&&a.action==='取水'&&!a.bucket&&a.bucketTime>=.87&&dist(a,wells[a.well].source)<.3){
      info.filled++;a.bucket=true
     }
     if(a.rescue&&a.action==='泼水'&&a.bucket&&a.bucketTime>=.44&&dist(a,a.throwAt)<.3){
      a.bucket=false;info.rescues++;sim.douse?.(a,...a.fireAt)
     }
    }
    if(a.transaction&&a.inside===a.destination&&!a.elapsed&&sim.talk===a.destination.owner){
     const b=a.destination
     const p=b.queuePoints[1]||b.front
     const path=route(a,p,rain,[...counterExit(a,b),b.door,b.front])
     if(path.length){
      releaseHost(a)
      a.transaction=null;a.action='让客';a.arriveShop=null;a.handoff=0;a.path=path;a.target=p;a.wait=.34
     }
    }
    if(a.transaction&&a.inside===a.destination&&a.destination.playerUntil<=current)beginExchange(a)
    if(!a.transaction&&!a.exchange&&!a.assignment&&!a.rite)a.wait-=delta
    if(doorTurns.size)doorTurns.delete(a)
    const urgent=urgentPeople.length?urgentPeople.indexOf(a):-1
    if(urgent>=0)urgentPeople.splice(urgent,1)
    const cap=urgent>=0?6:(info.patrolling&&!watchDecisions&&state!=='patrol'?5:6)-doorTurns.size-urgentPeople.length
    if(!a.yoke?.goal&&!a.parasol?.busy&&a.wait<=0&&(!throwing||a.rescue)&&decisions<cap&&info.routeMs<1.65){
     if(state==='patrol')watchDecisions++
     if(a.alarmQueued!=null)a.alarmQueued=null
     schedule(a,h,rain);decisions++
    }
   }
   // A corner near a busy crossing may be occupied. Bypass it only with measured clearance.
   if(a.path.length>1&&dist(a,a.path[0])<1.38&&!a.inside&&!a.arriveShop&&a.rank&&
    !(showers&&rain&&a.shelter)&&line(a.x,a.y,...a.path[1]))a.path.shift()
   if(!observing&&a.cart&&a.path.length===1&&range<8)cartPass(a,eye,current)
   const goal=a.path[0]
   const portal=goal&&(a.inside||a.arriveShop)
   const narrow=a.standingFor||a.action==='取车'&&goal&&dist(a,goal)<1.25||a.errand!=null&&a.stuck>.5||portal&&dist(a,portal.desk)<6.25||!a.rank&&dist(a,b.desk)<6
   // A runner can cover 36 cm in a single 8 Hz tick. Consider the next
   // stride before reaching a stationary neighbour, while retaining the
   // tangential part of the step to pass on either side.
   const strideReach=.53+(panic||a.rescue?2.86*delta:0)
   // Do not let two routes converge shoulder to shoulder before a
   // one-person opening. Order moving occupants by distance to the
   // shared street apron, not by identity or the simulation cursor.
   const aisle=panic&&narrow&&a.action==='避火'&&(portal||!a.rank&&b)
   const lead=aisle?dist(a,aisle.front):0
   let queueSpace=Infinity,parallel=false
   let ux=0,uy=0,velocity=0,blocked=false,rx=0,ry=0,clearance=strideReach
   if(goal&&!seated&&!greet&&!handling&&!mate&&!served&&walking&&!a.parasol?.busy){
    const x=goal[0]-a.x,y=goal[1]-a.y,d=hypot(x,y)
    if(d<(a.standingFor||(a.yoke?.goal||a.doorAim||a.assignment||a.transaction||a.shift?.phase||a.action==='回屋存绢')&&a.path.length===1?.012:a.action==='取车'?.019:a.path.length>1&&narrow?.032:
     a.bond?.phase==='同行'&&a.path.length===1?.2:.13)){
     a.path.shift()
     if(!a.path.length){
      info.arrivals++
      // Finishing the last segment requires no path search. Waiting for
      // another route budget here can cost a real meeting off camera.
      if(rites&&a.journey&&!a.haul&&!a.homeward&&a.stage===a.journey.path.length-1&&
       (a.action==='前往'+a.journey.site||a.action==='冒雨赶路')&&dist(a,a.journey.path[a.stage])<1.96)enterHall(a)
      if(a.action==='避火'){info.evacuated++;a.displaced=true}
      if(a.rescue&&a.action==='取水'&&dist(a,wells[a.well].source)<.27)a.bucketTime=0
      if(a.rescue&&a.action==='救火'&&a.bucket&&dist(a,a.throwAt)<.27){
       a.action='泼水';a.bucketTime=0;a.fireAt=[fx,fy]
      }
      if(a.action==='出门'&&a.trip&&!a.haul&&a.inside){
       a.inbound=a.inside===a.trip.to;a.stops++;info.crossings++
       a.wait=2.2+(a.id*2+a.stops*3)%11
      }
      if(a.action==='出门'||a.action==='让客'||a.action==='避火'){if(a.inside?.passing===a.uid)a.inside.passingUntil=0;a.inside=null}
      if(a.arriveShop)a.inside=a.arriveShop
     }
    }else{
     ux=x/d;uy=y/d
     velocity=min(a.rescue?a.bucket?2.1:2.7:panic?2.86:a.rank?1.04+.091*(a.id%6):a.action==='返店'?1.21:.71,d*3+.1,d/max(.0001,delta))
     if(local){
      const t=performance.now()
      const avoid=(x,y,r,id)=>{
       const X=a.x-x,Y=a.y-y,D=hypot(X,Y)||.001
       if(D>=r&&(!narrow||!panic||D>=strideReach))return
       const k=max(0,(r-D)/r),cross=ux*Y-uy*X,dot=ux*X+uy*Y
       if(dot>0)return
       const side=abs(cross)<.05?1:Math.sign(cross),u=ux
       ux+=k*(1.18*X/D-1.53*uy*side);uy+=k*(1.18*Y/D+1.53*u*side)
       if(D<.55&&dot<0){velocity*=.2;blocked=true}
       if(D<clearance&&dot<0){rx=X/D;ry=Y/D;clearance=D}
      }
      grid.visit(a.x,a.y,1.38,o=>{
       if(aisle&&o!==a&&o.action==='避火'&&o.path?.length&&
          (a.x-aisle.door[0])*aisle.v+(a.y-aisle.door[1])*aisle.c>-.35&&
          (o.inside||o.arriveShop||!o.rank&&o.biz)===aisle&&
          abs((a.x-o.x)*aisle.c-(a.y-o.y)*aisle.v)>.19){
        const ahead=dist(o,aisle.front)
        parallel=true
        if(ahead<lead||ahead===lead&&(a.x>o.x||a.x===o.x&&a.y>o.y)){
         const gap=between(o,a)
         if(gap<1.18)queueSpace=min(queueSpace,max(0,gap-.74))
        }
       }
       if(o!==a&&o!==a.axle)avoid(o.x,o.y,o.id>=100000?1.36:a.parasol?.open||o.parasol?.open?1.36:narrow?.615:o.rank===0||!a.rank?.81:1.07,o.id)
      })
      if(queueSpace<Infinity){
       velocity=min(velocity,queueSpace*4)
       if(queueSpace<.16)blocked=true
      }
      if(!observing&&range<1.25)avoid(eye[0],eye[1],1.25,-1)
      if(!observing&&a.cart&&hypot(eye[0]-a.x-1.22*cos(a.angle),eye[1]-a.y-1.22*sin(a.angle))<1.25)velocity=0
      info.avoidMs+=performance.now()-t
     }
     if(a.action==='结伴'&&a.bond?.phase==='同行'){
      const other=peer(a),{places,stroll,lengths}=a.bond.plans[a.bond.host]
      // Let the person facing back along the street turn before following
      // across their starting point. Off-screen ticks have no avoidance grid.
      const i=a.bond.members[1]===a?1:0,j=1-i
      const yielding=i&&dist(other,places[0])<.33&&dist(a,places[1])<1.6
      const ahead=dist(other,stroll[j])*lengths[i]/lengths[j]-dist(a,stroll[i])
      velocity=yielding||other===sim.chat?.person?0:min(velocity,clamp(1.04-.64*ahead,.12,1.33))
     }else if(a.action==='结伴'){
      const friend=byId.get(a.relation)
      if(friend)velocity=min(velocity,clamp(1.15+(friend.x-a.x)*.56,.52,1.42))
     }
     if(a.cart)velocity=min(velocity,.96)
     if(a.rank&&portal?.shutter&&(portal.shutter.pending>0||a.arriveShop===portal&&dueShortly(portal,h))){
      const v=(-(a.x-portal.x)*portal.v-(a.y-portal.y)*portal.c)/portal.s
      if(v>5.1&&v<7.2||v<3.13&&v>2){velocity=0;a.stuck=0}
     }
     if((a.journey||a.haul)&&state==='rain')velocity*=.91
     if(state==='patrol'&&a.watchMate&&!a.inside&&a.postSeq>0){
      const buddy=byId.get(a.watchMate)
      if(buddy?.state==='patrol'&&!buddy.watchAlarm&&buddy.postSeq<=a.postSeq){
       const p=a.watchDuty.posts[a.postSeq%a.watchDuty.posts.length].p
       const ahead=dist(buddy,p)-dist(a,p)
       velocity=min(velocity,(rain?1.02:1.16)*clamp(1-ahead*.14,.38,1.24))
      }
     }
    }
   }
   // Return a familiar passer-by's nod without rotating the walking heading.
   if(!a.off&&!speaking&&!a.bond?.phase&&!a.shift?.phase&&a.links&&state==='out'&&goal&&!a.destination&&!a.inside&&!a.carry&&!a.cart&&
      !(a.nodAfter>current)&&!mate&&frame%23===a.id%23){
    grid.visit(a.x,a.y,2.8,o=>{
     if(!o.rank||o===a||o===sim.chat?.person||o.cart||o.carry||o.state!=='out'||o.inside||o.destination||
        o.pack&&o.pack.phase!=='worn'||o.bond?.phase||o.chatUntil>current||o.nodAfter>current||a.nodAfter>current||!acquaintance(a,o.uid))return
     const x=o.x-a.x,y=o.y-a.y,d=hypot(x,y)
     if(d<1.05||d>2.8||cos(a.angle)*x+sin(a.angle)*y<.1*d||cos(o.angle)*x+sin(o.angle)*y>-.1*d||
        !line(a.x,a.y,o.x,o.y))return
     a.nodTo=o.uid;o.nodTo=a.uid
     a.nodUntil=o.nodUntil=current+.86
     a.nodAfter=o.nodAfter=current+18
     info.nods++
    })
   }
   // Familiar neighbours can interrupt a rest, never a queue, a player visit or an emergency.
   if(!a.off&&!speaking&&state==='out'&&!a.cart&&!a.carry&&!a.inside&&!a.destination&&a.id!==10001&&a.id!==10003&&
      current>8&&!a.bond?.phase&&!a.shift?.phase&&!(rites&&a.action==='参拜')&&!(a.cooldown>current)&&!mate&&!goal&&a.wait>.25&&frame%17===a.id%17){
    grid.visit(a.x,a.y,1.62,o=>{
     if(!o.rank||o===a||o===sim.chat?.person||o.cart||o.carry||o.state!=='out'||o.inside||o.destination||
        o.pack&&o.pack.phase!=='worn'||o.bond?.phase||o.shift?.phase||rites&&o.action==='参拜'||o.chatUntil>current||a.chatUntil>current||o.cooldown>current||o.id===10001||o.id===10003)return
     const d=between(o,a)
     if(d<.82||d>1.62||!line(a.x,a.y,o.x,o.y))return
     if(o.biz!==a.biz&&o.role!==a.role&&abs(o.age-a.age)>8&&!acquaintance(a,o.uid))return
     a.partner=o.uid;o.partner=a.uid
     a.chatUntil=o.chatUntil=current+2.2+a.id%4
     a.cooldown=o.cooldown=current+25+a.id%11
     a.connection=min(99,(a.connection||0)+1);o.connection=min(99,(o.connection||0)+1)
     converse(a,o)
    })
   }
   const nod=state==='out'&&!mate&&!a.inside&&!a.destination&&a.nodUntil>current&&byId.get(a.nodTo)
   a.activity=a.parasol?.busy&&a.parasol.phase==='folded'&&a.parasol.back>0?'整理行装':a.parasol?.phase==='opening'?'开伞':a.parasol?.phase==='closing'?'收伞':seated?!settled?'起身':a.restPhase<1?'坐下':state==='rest'?'歇脚':'休息':
    state==='closed'&&goal?'回后屋':state==='rest'&&goal&&!a.journey?'归店':speaking?'应答':mate?'交谈':nod?'点头':handling||served||a.exchange||a.handoff>.05?'交接':blocked?'让路':a.action||'歇脚'
   if(relief&&a.restPhase===1)a.activity='轮休'
   if(leaving&&!greet)a.activity=current-a.farewell.start<.55?'收手':'送客'
   if(mate&&shiftChat(a.shift))a.activity=a.shift.phase
   if(a.activity==='等候'||blocked)info.waiting++
   a.underCover=(a.activity==='避雨'||a.eaveUntil>current)&&!goal&&!!(a.inside||a.shelter&&dist(a,a.shelter.cover[a.slot][0])<.35)
   if(a.underCover)info.sheltered++
   if(mate)info.chatting++
   if(a.activity==='结伴')info.paired++
   const client=a.standingFor&&!goal&&byId.get(a.standingFor)
   const waiting=a.bond?.phase&&!goal&&!mate&&(a.action==='候友'||a.action==='等同伴')&&peer(a)
   const workplace=mate&&shiftChat(a.shift)?[mate.x,mate.y]:a.rank&&a.assignment&&a.shift&&!goal?b.worksite.top:
    !a.rank&&b.worksite&&!goal&&(state==='open'||state==='prepare'||state==='pack')?
    (a.idleCounter&&b.exchangeDesk?b.exchangeDesk.anchor:b.worksite.top):null
   const pilgrim=a.rite?.peer&&byId.get(a.rite.peer)
   const focus=greet||handling?eye:leaving?[leaving.x,leaving.y]:pilgrim?[pilgrim.x,pilgrim.y]:a.exchange?a.exchange.anchor:client?b.exchangeDesk?.anchor||[client.x,client.y]:
    waiting&&between(a,waiting)<15?[waiting.x,waiting.y]:workplace||(
    a.transaction&&a.inside===a.destination?a.inside.exchangeDesk?.anchor||a.inside.desk:mate?[mate.x,mate.y]:served?[served.x,served.y]:state==='watch'||a.action==='围观'||a.action==='泼水'?sim.fire||a.fireAt:a.activity==='参拜'?a.journey?.hall:state==='patrol'&&!goal?a.watchAim:null)
   const homeFacing=relief?atan2(a.shift.worker.y-a.y,a.shift.worker.x-a.x):a.parasol?.busy?a.angle:a.yoke?.goal&&!goal?a.yoke.angle:a.doorAim&&!goal?atan2(-b.c,-b.v):seated&&b?(a.bedAngle??(atan2(-b.c,-b.v)+.14*((a.id%5)-2))):null
   const facing=a.mounting&&a.parked?a.parked.angle:homeFacing??(focus?atan2(focus[1]-a.y,focus[0]-a.x):velocity||a.cart&&goal&&ux?atan2(uy,ux):!a.rank?atan2(-b.c,-b.v)+.37*sin(a.id+a.seq*2):a.angle)
   const turn=atan2(sin(facing-a.angle),cos(facing-a.angle))
   a.look=clamp(turn,-.65,.65)*.8;a.eyeLead=clamp(turn*.6,-.9,.9)
   if(nod){
    const toward=atan2(nod.y-a.y,nod.x-a.x)-a.angle
    a.eyeLead=clamp(atan2(sin(toward),cos(toward)),-.8,.8)
    a.look=a.eyeLead*.64
   }
   const rate=a.cart?.9:3.75
   a.turnRate=delta>0?clamp(turn/delta,-rate,rate):0
   a.angle+=a.turnRate*delta
   a.speed+=clamp(velocity*max(0,cos(turn))-a.speed,-delta*5,delta*3.65)
   const oldX=a.x,oldY=a.y,travel=min(a.speed*delta,goal?dist(a,goal):.018,queueSpace)
   const step=narrow&&goal?travel/max(.001,dist(a,goal)):0
   let X=step?a.x+(goal[0]-a.x)*step:a.x+cos(a.angle)*travel,Y=step?a.y+(goal[1]-a.y)*step:a.y+sin(a.angle)*travel
   if((!narrow||panic)&&!a.cart&&clearance<strideReach){
    const approach=(a.x-X)*rx+(a.y-Y)*ry,available=max(0,clearance-.53)
    if(approach>available){
     if(narrow){
      // Keep the original collision-checked line through a single door.
      // A lateral sidestep here could put the follower through the jamb.
      const fraction=available/approach
      // A loaded alarm can already have two shoulders touching.
      // Only the front walker may project the step tangentially,
      // with the jamb, the next leg and bystanders checked again.
      const tx=X+approach*rx,ty=Y+approach*ry
      if(parallel&&queueSpace>0&&fraction<.25&&a.stuck>.14&&
         hypot(tx-a.x,ty-a.y)>travel*.45&&line(a.x,a.y,tx,ty)&&line(tx,ty,...goal)&&
         (observing||hypot(eye[0]-tx,eye[1]-ty)>.53)){
       let clear=true
       grid.visit(a.x,a.y,1.38,o=>{
        if(o!==a&&o!==a.axle&&hypot(o.x-tx,o.y-ty)+.00001<min(.53,between(o,a)))clear=false
       })
       if(clear){X=tx;Y=ty}
       else{X=a.x;Y=a.y}
      }else{
       X=a.x+(X-a.x)*fraction;Y=a.y+(Y-a.y)*fraction
      }
      a.activity='让路';blocked=true
     }else{
      X+=(approach-available)*rx;Y+=(approach-available)*ry
     }
    }
   }
   if(travel>0&&free(X,Y)){a.x=X;a.y=Y}
   else if(travel>0&&delta){
    // Slide along the validated leg when body rotation clips the corner of a counter.
    const step=goal?travel/max(.001,dist(a,goal)):0
    const u=step?a.x+(goal[0]-a.x)*step:a.x,v=step?a.y+(goal[1]-a.y)*step:a.y
    if(step&&free(u,v)){a.x=u;a.y=v}
    // Sampling a diagonal can just graze a counter corner. Slide one
    // component of this real step, only if it reopens the next segment.
    else if(panic&&step&&narrow&&clearance>=strideReach&&u!==a.x&&free(u,a.y)&&line(u,a.y,...goal))a.x=u
    else if(panic&&step&&narrow&&clearance>=strideReach&&v!==a.y&&free(a.x,v)&&line(a.x,v,...goal))a.y=v
    else{a.speed=0;blocked=true}
   }
   const length=hypot(a.x-oldX,a.y-oldY)
   if(a.haul&&length)advanceGoods(a)
   a.distance+=length
   if(a.cart&&length){a.cartDistance+=length;if(range<21)sim.track?.(a)}
   const phase=a.phase
   const turningStride=a.cart?1:1-.42*clamp((abs(a.turnRate)-1.12)/2.63,0,1)
   if(sim.walkStride)a.clipStride=walking?sim.walkStride(a):undefined
   a.phase+=sim.mode==='pose'?delta:length/((a.clipStride||a.stride||1.235)*a.width*clamp(a.speed/1.02,.45,1)*turningStride)
   a.strength+=(min(1,sim.mode==='pose'?1:a.speed/1.02)-a.strength)*min(1,delta*10)
   a.greetTime=greet||nod?a.greetTime+delta:0
   a.greet+=((nod?.27*sin(PI*(a.nodUntil-current)/.86):+greet)-a.greet)*min(1,delta*5)
   a.lantern=!!(a.rank&&(!a.parasol||a.parasol.stowed)&&!seated&&!a.inside&&!a.exchange&&!a.purchaseItem&&!a.carry&&!a.cart&&!a.rescue&&!panic&&
    (state==='patrol'||state==='night'&&goal&&(h>=18.8||h<5.65)&&(a.watchDuty||a.journey&&a.id%3===0)))
   const chatTime=mate&&shiftChat(a.shift)?current-a.chatUntil+3.4:mate&&a.bond?.phase?current-a.chatUntil+(a.bond.phase==='交谈'?6.8:3.4):current
   a.speech=speaking?current-sim.chat.since:mate?(chatTime+(a.id>mate.id?1.7:0))%3.4:a.activity==='报更'?1.9-a.wait:sim.talk===a?a.speech<0?0:a.speech+delta:-1
   a.work+=(+(behavior&&!seated&&!greet&&!handling&&!a.standingFor&&!a.exchange&&(state==='open'||state==='pack'||state==='prepare')&&!goal)-a.work)*min(1,delta*4)
   if(a.doorAim||leaving||a.action==='归柜')a.work=0
   if(a.rank&&a.shift?.phase==='替班')a.work=+!!a.station
   if(!a.rank&&b.worksite&&(!a.assignment||a.assignmentTime<0||a.inspection))a.work=0
   if(seated){a.work=a.handoff=a.greet=0;a.speech=-1}
   if(goal&&!seated&&!greet&&!handling&&!mate&&!served&&!a.parasol?.busy){
    const rem=dist(a,goal)
    if(a.checkpoint!==goal||rem+.09<a.best){
     a.checkpoint=goal;a.best=rem;a.stuck=0
    }else if((a.stuck+=delta)>2.4){
     const retry=a.retryGoal!==goal&&info.routeMs<1.2?route(a,goal,rain):[]
     if(retry.length&&retry.length<9){a.retryGoal=retry.at(-1);a.path.splice(0,1,...retry)}
     else{
      if(a.arriveShop)rememberRoom(a)
      a.path.length=0;a.wait=.4;dequeue(a);info.blocked++
     }
     info.replans++;a.stuck=0
    }
   }
   if(!a.off&&length){
    sampleFloor(a)
    if(range<12&&floor(phase*2)!==floor(a.phase*2)){
     const t=performance.now()
     info.steps++;info.contacts++
     if(stamp(a,floor(a.phase*2)%2?1:-1)){info.wet++;info.impacts++}
     info.contactMs+=performance.now()-t
    }
   }
  }
  if(atHall.size)advanceRites(dt)
  if(showers&&rain&&!sim.fire&&calls.length)meetUnderEaves()
  cursor=(cursor+7)%max(1,actors.length)
  info.logic=actors.length;info.local=near.length;info.decisions=decisions;info.cache=cache.size;info.aiMs=performance.now()-begin
 }
 const errands=[]
 function errandGraph(){
  const hubs=new Map(),known=new Set()
  for(const a of actors){
   if(!a.rank||a.cart||a.trip||a.bridge)continue
   for(const s of a.street)known.add(s)
   if(a.carry||a.id<10020||a.id===a.zone?.id)continue
   const start=(a.zone?.s||a.biz)?.access
   if(!start)continue
   if(!hubs.has(start))hubs.set(start,{start,people:[]})
   hubs.get(start).people.push(a)
  }
  function connect(start,end){
   const p=start.center,q=end.center
   if(clearSegment(p,q))return [p,q]
   const a=start.r,b=end.r,det=a.dx*b.dy-a.dy*b.dx
   if(abs(det)<.01)return null
   const u=((q[0]-p[0])*b.dy-(q[1]-p[1])*b.dx)/det
   const z=[p[0]+a.dx*u,p[1]+a.dy*u]
   const t=end.t+(z[0]-q[0])*b.dx+(z[1]-q[1])*b.dy
   if(start.t+u< -1||start.t+u>a.length+1||t< -1||t>b.length+1)return null
   return clearSegment(p,z)&&clearSegment(z,q)?[p,z,q]:null
  }
  for(const b of shops){
   if(known.has(b)||!b.link)continue
   const options=[]
   for(const {start,people} of hubs.values()){
    const d=hypot(start.center[0]-b.link.center[0],start.center[1]-b.link.center[1])
    if(d>480||d>138&&b.partner)continue
    const person=d>138?people.find(a=>a.role==='行商'&&!a.errands):people.reduce((a,c)=>(a.errands?.length||0)<=(c.errands?.length||0)?a:c)
    if(!person)continue
    options.push({d:d+(person.errands?.length||0)*32,person,start})
   }
   options.sort((a,b)=>a.d-b.d)
   for(const {person,start} of options){
    const path=connect(start,b.link)
    if(!path)continue
    if(b.link.turn)path.push(b.link.turn)
    const metres=path.reduce((n,p,i)=>i?n+hypot(p[0]-path[i-1][0],p[1]-path[i-1][1]):n,0)
    const slot={uid:person.uid,shop:b.id,path,metres}
    ;(person.errands??=[]).push(slot)
    person.due=85+person.id%91
    errands.push(slot)
    break
   }
  }
 }
 sim.errands=errands
 const saved='cart cartDistance parked mounting retireHour errandSeq due errand returning resting restWeight restPhase restStyle sleep links nodTo nodUntil nodAfter cargo lastItem deal dealItem cartPassUntil inbound stops x y angle speed work phase strength activity distance state seq wait visits carry greet greetTime path target action first elapsed chatUntil pairGoal pairUntil partner cooldown connection queued transaction customer service exchanges rescue displaced refuge bucket bucketTime fireAt well throwAt leaveDoor exitVia leaveEave slot handoff alarmedUntil task turnRate speech look eyeLead lastTick outfit profile overrides width height sex'.split(' ')
 saved.push('stage','homeward','siteVisits','camp','lodging','guestU','rejoin')
 saved.push('exchange','readyAt','standingFor','purchaseItem','purchaseUntil','transferType','transferItem','marketGoal')
 saved.push('watchAlarm','watchAim','postSeq','postStep','postName','watchVisits','watchCalls','watchShifts','waitForMate','lantern','reliefEnd')
 saved.push('pendingCheck','workSeq','assignment','assignmentTime','idleCounter','station','inspection')
 saved.push('lying','bedding','bedAngle','bedChosen','bedWait','bedRoll')
 saved.push('haul','shutter','doorAim')
 saved.push('rite','riteQueued')
 saved.push('yoke','parasol')
 if(silks)saved.push('bundleSale','pack','putAway')
 saved.push('wetCoat','wetHem','mudHem')
 saved.push('clearBench','farewell','alarmQueued')
 saved.push('rainOrder','rainRetry','rainMet','eaveUntil')
 const counters='lodgings siteVisits returnVisits offRoadStops parkings retrieved earlyReturns errandsBack errandVisits reunions nods playerBuys playerDeliveries cartPasses steps wet arrivals deliveries sales crossings waits conversations blocked noRoute replans planned filled rescues rescuers noWater evacuated'.split(' ')
 counters.push('directDeals','deskDeals','interrupted')
 counters.push('watchCalls','inspections','watchStarts','watchAlerts','shiftChanges')
 counters.push('benchJobs','acceptanceChecks','checkedLots')
 counters.push('invitations','homeVisits','strolls','missedCalls')
 counters.push('marketEntries','marketExits','freightPickup','freightDelivered')
 counters.push('chants','salutes')
 counters.push('yokeDrops','yokeLifts','yokeWaits')
 counters.push('parasolOpens','parasolCloses','eaveTalks','waterTurns','rainReturns','rainOrders','rainReleased','bridgeContinuations')
 counters.push('shiftStarts','shiftTasks','shiftReturns','shiftMissed')
 const copyValue=v=>Array.isArray(v)?v.map(copyValue):v&&typeof v==='object'?v.handle?{...v,handle:v.handle.slice()}:v.anchor?{...v,anchor:v.anchor.slice()}:Array.isArray(v.top)?{...v,top:v.top.slice()}:{...v}:v
 function snapshot(){
  return {version:3,count:all?null:count,travel:sim.travel,mode:sim.mode,h:sim.hourNow,rain:sim.rain,fire:sim.fire&&[...sim.fire],clock:sim.clock,frame,cursor,
   craftRows:lots.workbenches?.size||0,yoke:yokes,parasols,parasolSchema:parasols?1:undefined,bundleSchema:silks?1:undefined,
   shutters:shutters.map(b=>({id:b.id,...b.shutter})),
   rotation:shifts.length?{day:shiftDay,rows:shifts.map(({uid,b,phase,count,last,day,missed,reason,due,until,task})=>
    ({uid,shop:b.id,phase,count,last,day,missed,reason,due,until,task}))}:undefined,
   basket:{items:copyValue(basket.items),parcel:copyValue(basket.parcel),last:copyValue(basket.last)},
   calls:calls.map(({members,due,phase,host,count,last,until})=>({ids:members.map(a=>a.uid),due,phase,host,count,last,until})),
   counters:Object.fromEntries(counters.map(k=>[k,info[k]])),incident:incident&&[...incident],
   actors:actors.map(a=>({uid:a.uid,dest:a.destination?.id,inside:a.inside?.id,arrive:a.arriveShop?.id,shelter:a.shelter?.id,
    ...Object.fromEntries(saved.map(k=>[k,copyValue(a[k])]))})),
   shops:shops.map(b=>[b.id,b.stock,b.sales,b.queue.slice(),b.busyUntil,b.shelter.slice(),b.reserve,b.passing,b.passingUntil,b.playerUntil,copyValue(b.lots),copyValue(b.memory),b.cashierUntil,b.receipts.slice()])}
 }
 function expectedIds(n,travel){
  const full=n===null
  const ids=full?shops.map(b=>b.id):n>=30?eight.map(b=>b.id):[]
  const add=(base,n)=>{for(let i=0;i<n;i++)ids.push('R'+(base+i))}
  add(10000,full?70:n-ids.length)
  if(full){
   add(20000,min(10,side.length))
   if(street.some(s=>s.x>90))add(21000,32)
   if(bridge)add(22000,6)
   for(const z of zones)for(const s of z.spawns)ids.push('R'+s.id)
   if(travel)for(const {id} of departures)ids.push('R'+id)
  }
  return new Set(ids)
 }
 function restore(save){
  if((save?.craftRows||0)!==(lots.workbenches?.size||0))throw Error('柜台布置与存档不同，请使用记录时的 craftRows 布局')
  const whole=v=>Number.isSafeInteger(v)&&v>=0
  const xy=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
  if(!save||![1,2,3].includes(save.version)||!Array.isArray(save.shops)||shops.length!==save.shops.length||
    shops.some((b,i)=>b.id!==save.shops[i]?.[0])||save.count!==null&&(!whole(save.count)||save.count>4096)||
    !Number.isFinite(save.clock)||save.clock<0||save.fire&&!xy(save.fire)||save.incident&&!xy(save.incident))throw Error('街区存档与铺面不匹配')
  const shopMap=new Map(shops.map(b=>[b.id,b])),ids=expectedIds(save.count,save.travel)
  const itineraries=new Map(departures.map(({id,journey})=>['R'+id,journey]))
  if(save.bundleSchema!==undefined&&save.bundleSchema!==1)throw Error('存绢记录版本不符')
  if(save.parasols&&save.parasolSchema!==undefined&&save.parasolSchema!==1)throw Error('携伞记录版本不符')
  if(save.parasols&&!parasols)throw Error('请使用相同的 parasols 设置读取携伞记录')
  if(!Array.isArray(save.actors)||save.actors.length!==ids.size)throw Error('居民数量与街区不匹配')
  const duty=new Map()
  if(save.rotation){
   const {day,rows}=save.rotation
   if(!world.shift||save.mode!=='life'||save.count!==null||!save.travel||!whole(day)||!Array.isArray(rows)||rows.length!==shiftPlans.size)
    throw Error('替班记录与商铺不匹配，请核对 shift 和 craftRows 设置')
   for(const c of rows){
    const plan=shiftPlans.get(c?.uid)
    if(!plan||duty.has(c.uid)||c.shop!==plan.b.id||!ids.has(c.uid)||!ids.has(c.shop)||
      !['','赴班','候班','交班','让位','替班','回柜','交还'].includes(c.phase)||
      !['','火警','落雨','收摊','午休','接待','改期','逾时','无路'].includes(c.reason)||
      !whole(c.missed)||!whole(c.count)||!Number.isInteger(c.day)||c.day< -1||c.day>day||
      ![c.due,c.until].every(t=>Number.isFinite(t)&&t>=0)||
      (c.count?c.day<0||!Number.isFinite(c.last)||c.last<0||c.last>save.clock:c.last!==null||c.day!==-1)||
      (claimed(c)||c.task!==null)&&(!plan.b.worksite.jobs.includes(c.task)||/核账|记账|检查成品/.test(c.task)))
     throw Error('替班日程失效')
    duty.set(c.uid,c)
   }
  }
  const index=new Map()
  for(const row of save.actors){
   const cover=duty.get(row.uid)
   if(row.alarmQueued!=null&&(!Number.isFinite(row.alarmQueued)||row.alarmQueued<0||row.alarmQueued>save.clock))
    throw Error('火警等候时间失效')
   if(row.farewell){
    const b=shopMap.get(row.uid),k=row.farewell
    if(!b||b.worksite||b.exchangeDesk||!['绢铺','染布'].includes(b.type)||row.exchange||row.standingFor||
       !ids.has(k.guest)||shopMap.has(k.guest)||!Number.isFinite(k.start)||k.start<0||k.start>save.clock)
     throw Error('送客记录失效')
   }
   if(row.pack||row.putAway||row.bundleSale){
    const k=row.pack,u=row.putAway,sale=row.bundleSale
    if(!silks||row.uid!==silkUid||!itineraries.has(row.uid)||save.mode!=='life'||!save.travel||
       !whole(row.exchanges)||!row.exchanges)throw Error('存绢名册失效，请核对 bundle 设置')
    const placed=k?.phase==='store'&&k.elapsed>=release,hold=k?.phase!=='worn'&&!placed
    const aligned=o=>o.yaw===silkYaw&&Array.isArray(o.anchor)&&o.anchor.length===3&&silkAnchor.every((x,i)=>x===o.anchor[i]||i===2&&save.bundleSchema===undefined&&o.anchor[i]===silks.floorZ)
    const sales=save.shops.find(r=>r[0]===silks.id)[2]
    if(k&&!sale||sale&&(sale!==row.exchanges||row.lastItem!=='细绢'||row.carry||row.transaction||row.dest||
        hold&&row.purchaseItem!=='细绢'||!hold&&row.purchaseItem||hold&&row.parasol&&!row.parasol.stowed)||
       k&&(k.item!=='细绢'||!['fasten','worn','unfasten','store'].includes(k.phase)||row.exchange||
        k.duration!==(k.phase==='store'?placeTime:sashTime)||!Number.isFinite(k.elapsed)||k.elapsed<0||
        (k.phase==='worn'?k.elapsed!==sashTime:k.elapsed>=k.duration)||
        (k.phase==='store'||k.phase==='unfasten')&&
        (!aligned(k)||row.inside!==silks.id||dist(row,silkSpot)>.027||row.angle!==silkYaw||row.path.length))||
       placed&&u?.sale!==sale||u&&(!aligned(u)||u.item!=='细绢'||u.shop!==silks.id||!whole(u.count)||!u.count||
        !whole(u.sale)||u.sale<u.count||u.sale>row.exchanges||!Number.isFinite(u.at)||u.at<0||u.at>save.clock||
        sale&&!placed&&u.sale>=sale)||(u?.count||0)+ +(!!sale&&!placed)>sales)
     throw Error('存绢位置或交割记录失效')
   }
   if(row.clearBench&&(!cover||cover.phase))throw Error('替班退让记录失效')
   if(row.parasol||save.parasols&&bearers.has(row.uid)&&save.mode==='life'&&save.travel){
    // R37 stored a hidden folded umbrella but had no back strap yet.
    const old=row.parasol
    const q=old&&save.parasolSchema===undefined&&old.back===undefined?{...old,back:+old.stowed}:old
    if(!save.parasols||!q||!bearers.has(row.uid)||!itineraries.has(row.uid)||save.mode!=='life'||!save.travel||
     !['folded','opening','open','closing'].includes(q.phase)||typeof q.busy!=='boolean'||typeof q.stowed!=='boolean'||
     !Number.isFinite(q.back)||q.back<0||q.back>1||q.stowed!==(q.back===1)||q.back&&q.phase!=='folded'||
     ![q.elapsed,q.duration,q.open,q.retry].every(Number.isFinite)||q.elapsed<0||q.retry<0||q.open!==openingWidth(q)||
     (q.duration?(!q.busy||q.elapsed>=q.duration):q.elapsed!==0)||
     (q.phase==='opening'?q.duration!==1.68:q.phase==='closing'?![.55,1.32].includes(q.duration):q.duration!==0)||
     q.phase!=='folded'&&(q.stowed||row.carry||row.exchange||row.inside||row.rite||row.restPhase))
     throw Error('携伞行程失效')
   }
   if(row.rainOrder&&(row.state!=='rain'||!shopMap.has(row.rainOrder)||row.dest)||
    row.eaveUntil>save.clock&&(!row.shelter||row.state!=='rain'||!ids.has(row.partner)||row.chatUntil!==row.eaveUntil))
    throw Error('雨中行程失效')
   if((row.doorAim||row.shutter)&&(!shopMap.get(row.uid)?.shutter||![1,-1].includes(row.doorAim)||
    row.assignment||row.exchange||row.station||row.inspection))throw Error('推拉门角色失效')
   if(row.assignment||row.inspection||row.station){
    const relief=cover?.phase==='替班',b=shopMap.get(relief?cover.shop:row.uid),job=row.assignment,work=row.station||row.inspection
    if(!b?.worksite||row.exchange||row.standingFor||row.inspection&&row.station||row.state!==(relief?'out':'open')||!job||
       relief&&(job.checking||row.inspection||job.task!==cover.task||job.kind!==b.worksite.kind||row.inside!==b.id)||
       !Number.isFinite(row.assignmentTime)||row.assignmentTime< -1||!(job.duration>0&&job.duration<12)||row.assignmentTime>=job.duration||
       (job.checking?(!b.exchangeDesk||!knownItems.has(row.pendingCheck)):(!b.worksite.jobs.includes(job.task)||job.kind&&job.kind!==b.worksite.kind))||
       work&&(work.elapsed!==row.assignmentTime||work.duration!==job.duration||
        (row.inspection?(!job.checking||work.item!==row.pendingCheck):work.kind!==job.kind)))
     throw Error('营业工位记录失效')
   }
   if(row.postSeq!==undefined&&(!whole(row.postSeq)||!whole(row.postStep)||row.postStep>3||row.watchAim&&!xy(row.watchAim)))throw Error('值夜路线失效')
   const j=itineraries.get(row.uid)
   if(row.haul){
    const r=hauliers.get(row.uid),f=row.haul
    if(!save.travel||!r||!r.sites.has(f.from)||f.to&&!r.sites.has(f.to)||f.lastShop&&!r.sites.has(f.lastShop)||
       !Number.isFinite(f.t)||f.t<0||f.t>r.j.length+.01||![-1,1].includes(f.bank)||!Number.isFinite(f.ready)||
       ![f.entries,f.exits,f.delivered,f.picked].every(whole)||f.lastItem&&!knownItems.has(f.lastItem)||
       f.held&&(f.held!==f.to||row.carry||!Number.isFinite(f.until))||row.dest&&row.dest!==f.to||row.camp&&!xy(row.camp))throw Error('商旅行程失效')
   }
   if(row.lodging&&(!j&&!row.haul||!shopMap.has(row.lodging)||!xy(row.camp)||!xy(row.rejoin)||!Number.isFinite(row.guestU)))throw Error('借宿记录失效')
   if(j&&(!whole(row.stage)||row.stage>j.path.length-1||typeof row.homeward!=='boolean'||!row.homeward&&!row.stage||
      row.homeward&&row.stage===j.path.length-1||!whole(row.siteVisits)||row.camp&&!xy(row.camp)))throw Error('行旅行程失效')
   if(!ids.has(row.uid)||index.has(row.uid)||!Array.isArray(row.path)||!row.path.every(xy)||
      ![row.x,row.y,row.angle,row.phase,row.speed,row.distance].every(Number.isFinite)||
      [row.dest,row.inside,row.arrive,row.shelter].some(id=>id&&!shopMap.has(id))||
      row.parked&&(row.cart||![row.parked.x,row.parked.y,row.parked.angle,row.parked.distance,row.parked.width].every(Number.isFinite))||
      row.links&&(!Array.isArray(row.links)||row.links.length>6||row.links.some(v=>!ids.has(v.uid)||!whole(v.count)))||
      row.rescue&&!wells[row.well]||row.transaction&&!row.dest||row.cargo&&!knownItems.has(row.cargo))throw Error('居民编号或行程失效')
   index.set(row.uid,row)
  }
  for(const c of duty.values()){
   if(!c.phase)continue
   const o=index.get(c.shop),w=index.get(c.uid),plan=shiftPlans.get(c.uid)
   if(w.state!=='out'||w.dest||w.exchange||w.transaction||w.carry||w.purchaseItem||
     c.phase!=='赴班'&&w.inside!==o.uid||claimed(c)&&(o.assignment||o.station||o.exchange||o.standingFor||o.state!=='open')||
     shiftChat(c)&&(o.partner!==w.uid||w.partner!==o.uid||o.chatUntil!==c.until||w.chatUntil!==c.until||
      dist(w,plan.meet)>.14||dist(o,plan.spot)>.14)||
     w.station&&(dist(w,plan.spot)>.12||dist(o,plan.seat)>.14)||
     (c.phase==='回柜'||c.phase==='交还')&&c.day!==save.rotation.day)
    throw Error('替班双方位置或工作不匹配')
  }
  for(const row of save.actors){
   if(row.purchaseItem&&(!knownItems.has(row.purchaseItem)||!Number.isFinite(row.purchaseUntil))||
      row.standingFor&&(!shopMap.has(row.uid)||index.get(row.standingFor)?.dest!==row.uid||!index.get(row.standingFor)?.transaction))
    throw Error('柜台等候关系失效')
   const e=row.exchange
   if(!e)continue
   const owner=shopMap.has(row.uid),peer=index.get(e.peer),p=peer?.exchange
   const guest=owner?peer:row,host=owner?row:peer
   if(!p||!e.id||e.id!==p.id||e.item!==p.item||e.kind!==p.kind||p.peer!==row.uid||e.elapsed!==p.elapsed||e.display!==p.display||
      e.yaw!==p.yaw||e.yaw!==undefined&&!Number.isFinite(e.yaw)||
      e.committed!==p.committed||e.direct!==p.direct||e.giver!==(owner?e.kind!=='送货':e.kind==='送货')||
      !['送货','取货','采购'].includes(e.kind)||!knownItems.has(e.item)||!Number.isFinite(e.elapsed)||e.elapsed<0||e.elapsed>=1.78||
      e.committed!==(e.elapsed>=1.12)||e.holder!==(e.committed?'receive':e.direct||e.elapsed<.74?'give':'counter')||
      !Array.isArray(e.anchor)||e.anchor.length!==3||!e.anchor.every((x,i)=>Number.isFinite(x)&&x===p.anchor?.[i])||
      !shopMap.has(host.uid)||shopMap.has(guest.uid)||host.customer!==guest.uid||guest.inside!==host.uid||
      (e.committed?guest.transaction||guest.dest:guest.transaction!==e.kind||guest.dest!==host.uid))
    throw Error('双方交接记录失效')
  }
  if(save.version===3){
   const {items,parcel:p}=save.basket||{}
   if(!Array.isArray(items)||items.some(r=>!knownItems.has(r.item)||!whole(r.qty)||r.qty===0)||
      items.reduce((n,r)=>n+r.qty,0)>12||new Set(items.map(r=>r.item)).size!==items.length||
      p&&(p.qty!==1||!ids.has(p.fromUid)||!ids.has(p.targetUid)||!shopMap.has(p.fromUid)||
       shopMap.get(p.fromUid)?.item!==p.item||shopMap.get(p.fromUid)?.partner?.id!==p.targetUid))
    throw Error('行囊或托付记录失效')
  }
  for(const [id,stock,sales,q,busyUntil,shelter,reserve,passing,,,lots,memory,,receipts] of save.shops){
   if(save.version===3&&(!lots||Object.entries(lots).some(([item,n])=>!knownItems.has(item)||!whole(n)||!n)||
      Object.values(lots).reduce((a,b)=>a+b,0)!==stock||!whole(memory?.trust)||memory.trust>99))throw Error('到货明细失效')
   if(!whole(stock)||stock>99||!whole(sales)||!whole(reserve)||!Number.isFinite(busyUntil)||
      !Array.isArray(q)||q.length>4||q.length!==new Set(q).size||q.some(uid=>index.get(uid)?.dest!==id)||
      !Array.isArray(shelter)||shelter.length>shopMap.get(id).cover.length||
      shelter.some((uid,i)=>uid&&(index.get(uid)?.shelter!==id||index.get(uid)?.slot!==i))||
      passing&&!index.has(passing))throw Error('经营账目或等候队列失效')
   if(receipts!==undefined){
    if(!Array.isArray(receipts)||receipts.length!==stock)throw Error('收货清单数量不符')
    const counts={...lots}
    for(const item of receipts)if(!knownItems.has(item)||!counts[item]--)throw Error('收货清单品名不符')
   }
  }
  if(!!save.yoke!==yokes)throw Error('卸担布局与存档不同，请使用相同的 yoke 设置')
  const berths=[]
  for(const row of save.actors){
   const k=row.yoke
   if(yokes&&save.count===(all?null:count)&&save.mode===sim.mode&&!!save.travel===sim.travel&&
     !!k!==!!byId.get(row.uid)?.yoke)throw Error('卸担人选失效')
   if(!k)continue
   const active=k.phase==='lower'||k.phase==='raise',parked=k.phase==='parked'
   if(!yokes||!/^R\d+$/.test(row.uid)||Number(row.uid.slice(1))%3||row.cart||k.duration!==3.1||
    (!active&&!parked&&k.phase!=='carry')||!Number.isFinite(k.elapsed)||k.elapsed<0||k.elapsed>=k.duration||
    k.loaded!==(parked?false:!!row.carry)||k.item&&!knownItems.has(k.item)||
    !parked&&k.item!==(row.cargo||null)||k.order&&!parked||k.goal&&k.goal!==(parked?'raise':active?k.phase:'lower')||
    active&&(k.goal!==k.phase||row.path.length||between(row,k)>.05||row.transaction||row.exchange)||
    (active||parked||k.goal)&&!k.site)throw Error('卸担行程失效')
   if(k.site){
    const b=shopMap.get(k.site)
    if(!b||!offsets.includes(k.side)||!apronRows.includes(k.row)||![k.x,k.y,k.angle].every(Number.isFinite)||
     (active||parked)&&!Number.isFinite(k.z)||row.dest&&row.dest!==b.id||row.inside&&row.inside!==b.id||
     berths.some(p=>between(p,k)<3.15))throw Error('卸担位置失效')
    const p=apron(b,k.side,k.row)
    if(between(p,k)>.001||abs(p.angle-k.angle)>.001||!yokeFit(b,p)||
      (active||parked)&&abs(k.z-ground(p.x,p.y))>.18)throw Error('卸担位置失效')
    berths.push(p)
   }
  }
  if((save.shutters?.length||0)!==shutters.length)throw Error('店门布局与存档不同，请使用相同的 sliding 设置')
  for(const [i,s] of (save.shutters||[]).entries()){
   const b=shutters[i],row=index.get(s.id),k=row?.shutter
   if(s.id!==b.id||s.open!==null&&!(s.open>=0&&s.open<=1)||![-1,0,1].includes(s.pending)||!Number.isFinite(s.clearAt)||
    row?.doorAim&&row.doorAim!==s.pending||
    k&&(k.opening!==(s.pending===1)||k.progress!==s.open||k.duration!==2.64||!(k.elapsed>=0&&k.elapsed<2.64)||
     !Array.isArray(k.handle)||k.handle.length!==3||!k.handle.every(Number.isFinite)||
     grip(b,s.open).some((x,i)=>abs(k.handle[i]-x)>.001)||hypot(row.x-sill(b,s.open)[0],row.y-sill(b,s.open)[1])>.001))
    throw Error('店门进度失效')
  }
  for(const row of save.actors)if(row.rite||row.riteQueued){
   const k=row.rite,kind=k?.kind||row.riteQueued,j=itineraries.get(row.uid),other=index.get(k?.peer)
   if(!j||row.action!=='参拜'||row.path.length||row.carry||row.exchange||!(row.wait>0)||row.riteQueued&&k||
    k&&(!Number.isFinite(k.elapsed)||k.elapsed<0||k.elapsed>=k.duration)||
    (kind==='chant'?(!temple(j)||!departures.some(d=>'R'+d.id===row.uid&&d.role==='僧侣'&&
      (!k||!k.peer&&k.duration===max(9,prayerLength(d))))):
     kind!=='bow'||j.site!=='祇园社'||k&&(other===row||other?.rite?.peer!==row.uid||other.rite.elapsed!==k.elapsed||
      k.duration!==3||between(row,other)>2.66||between(row,other)<1.19)))throw Error('参拜记录失效')
  }
  if(save.calls){
   const seen=new Set()
   if(!Array.isArray(save.calls)||save.calls.length>invitations.length)throw Error('往来名册失效')
   for(const {ids:pair,due,phase,host,count,last,until} of save.calls){
    if(!Array.isArray(pair)||pair.length!==2||!invitations.some(([i,j])=>pair[0]==='R'+i&&pair[1]==='R'+j)||
      !['','赴约','交谈','同行','告别'].includes(phase)||!whole(count)||![0,1].includes(host)||
      !Number.isFinite(due)||!Number.isFinite(until)||(count?!Number.isFinite(last)||last>save.clock:last!==null)||
      pair.some((uid,i)=>!ids.has(uid)||seen.has(uid)||phase&&(index.get(uid).partner!==pair[1-i]||
       index.get(uid).state!=='out'||index.get(uid).dest||index.get(uid).inside||index.get(uid).arrive)))
     throw Error('往来记录失效')
    for(const uid of pair)seen.add(uid)
   }
  }
  reset(save.count,save.mode,!!save.travel)
  if(save.rotation){
   shiftDay=save.rotation.day
   for(const c of shifts){
    const {phase,count,last,day,missed,reason,due,until,task}=duty.get(c.uid)
    Object.assign(c,{phase,count,last,day,missed,reason,due,until,task})
   }
  }
  for(const [i,{id,...door}] of (save.shutters||[]).entries())shutters[i].shutter={...door}
  for(const {ids,due,phase,host,count,last,until} of save.calls||[]){
   const c=byId.get(ids[0])?.bond
   if(c)Object.assign(c,{due,phase,host,count,last,until})
  }
  for(const [id,stock,sales,q,busyUntil,shelter,reserve,passing=null,passingUntil=0,playerUntil=0,lots,memory,cashierUntil=0,receipts] of save.shops){
   const b=shopMap.get(id)
   Object.assign(b,{stock,sales,queue:q.slice(),busyUntil,shelter:shelter.slice(),reserve,passing,passingUntil,playerUntil,
    lots:lots?copyValue(lots):stock?{[b.item]:stock}:{},memory:memory?copyValue(memory):{trust:0},cashierUntil})
   // Older records have per-item counts but no interleaving history.
   b.receipts=receipts?.slice()||Object.entries(b.lots).flatMap(([item,n])=>Array(n).fill(item))
  }
  if(save.version===3){
   const {items,parcel,last}=save.basket
   Object.assign(basket,{items:copyValue(items),parcel:copyValue(parcel),last:copyValue(last)})
  }
  for(const row of save.actors){
   const a=byId.get(row.uid)
   for(const k of saved)if(row[k]!==undefined)a[k]=copyValue(row[k])
   // Normalize exact R44–48 fitting-height records after validation, never mutate the input snapshot.
   if(a===bundleOwners[0]&&save.bundleSchema===undefined){
    if(a.putAway)a.putAway.anchor=silkAnchor.slice()
    if(a.pack?.phase==='store'||a.pack?.phase==='unfasten')a.pack.anchor=silkAnchor.slice()
   }
   if(a===bundleOwners[0]&&!a.bundleSale&&a.purchaseItem==='细绢'&&row.inside===silks.id&&
      a.exchanges>0&&a.lastItem==='细绢'&&!a.putAway)a.bundleSale=a.exchanges
   if(a.parasol&&save.parasolSchema===undefined){
    const q=a.parasol
    q.stowed=q.phase==='folded'&&!!(q.stowed||row.inside||row.arrive||a.transaction||a.restPhase||
     a.exchange||a.purchaseItem||a.lantern||a.rite||a.riteQueued||a.action==='参拜')
    q.back=+q.stowed
   }
   if(a.rite||a.riteQueued){
    if(rites)atHall.add(a)
    else{a.wait=min(a.wait,prayerLength(a));a.rite=a.riteQueued=null}
   }
   if(a.haul?.held&&a.haul.until>save.clock)shopMap.get(a.haul.held).holdUid=a.uid
   a.shelter=shopMap.get(row.shelter);a.destination=shopMap.get(row.dest);a.inside=shopMap.get(row.inside);a.arriveShop=shopMap.get(row.arrive)
   if(a.refuge)refuges.push(a.refuge)
   if(a.camp)reserved.add(...a.camp,a)
   if(a.exchange){
    const desk=(a.rank?a.inside:a.biz)?.exchangeDesk
    if(!a.exchange.direct&&desk)a.exchange.yaw=desk.yaw
    a.exchange.display??=false
    if(a.rank)exchanges.set(a.exchange.peer,a)
   }
   if(a.inspection)Object.assign(a.inspection,{anchor:a.biz.exchangeDesk.anchor.slice(),yaw:a.biz.exchangeDesk.yaw})
   if(a.station)Object.assign(a.station,{top:a.biz.worksite.top.slice(),yaw:a.biz.worksite.yaw})
  }
  if(save.version>=2){
   for(const k of counters)if(whole(save.counters?.[k]))info[k]=save.counters[k]
   frame=whole(save.frame)?save.frame:0;cursor=whole(save.cursor)?save.cursor:0
  }
  sim.clock=save.clock;sim.fire=save.fire&&save.fire.slice();sim.hourNow=save.h;sim.rain=save.rain
  incident=save.version>=2?save.incident&&save.incident.slice():sim.fire&&sim.fire.slice()
  return save.h
 }
 Object.assign(sim,{tick,reset,route,snapshot,restore,byId})
 return sim
}
