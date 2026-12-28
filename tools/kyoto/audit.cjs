const fs=require('node:fs'),path=require('node:path')
const local=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements')
const input=require(path.join(local,'../kiyosu-pack/prepare.cjs'))
const city=require(path.join(local,'layout.json')),plan=JSON.parse(input.parts[4]).plan
const read=n=>fs.readFileSync(path.join(local,n),'utf8')
const files=['world.js','place.js'].map(read)
const api=require('./fire-test.cjs')
const run=new Function('city','plan','api',`
const {abs,PI,max,min,hypot,sin,cos}=Math,clamp=(n,a=0,b=1)=>min(b,max(a,n)),sceneLife={hold:x=>x}
${files[0]}
${read('banks.js')}
${read('country.js')}
${read('courts.js')}
${read('gallery.js')}
${read('ridge.js')}
${read('otowa.js')}
const land=paintCity()
${files[1]}
const {xs,ys}=kyGrid(),samples=new Map()
function tile(a,x){
 let l=0,r=a.length-1
 while(l+1<r){let m=(l+r)>>1;if(x<a[m])r=m;else l=m}
 return l
}
function height(x,y){
 let i=tile(xs,x),j=tile(ys,y),u=(x-xs[i])/(xs[i+1]-xs[i]),v=(y-ys[j])/(ys[j+1]-ys[j])
 function h(i,j){
 let key=i+xs.length*j
 if(!samples.has(key))samples.set(key,Math.fround(surface(xs[i]+211,260-ys[j])[0]))
 return samples.get(key)
 }
 return u+v<=1?h(i,j)*(1-u-v)+h(i+1,j)*u+h(i,j+1)*v:h(i+1,j+1)*(u+v-1)+h(i,j+1)*(1-u)+h(i+1,j)*(1-v)
}
const p=placeKyoto({height},plan)
// Inspect placed members, independently of the player floor. An open air gap
// under a detached bay used to be invisible to the route-only tests.
for(let [k,x,y] of p)if(k==='walkway'&&otowaCore(x+211,260-y))throw Error('flat walkway without slope supports')
const members=k=>p.filter(e=>e[0]===k).map(([,x,y,a,z])=>[x+211,260-y,a,z])
const near=(x,y)=>e=>hypot(x-e[0],y-e[1])<.001
const posts=members('galPost'),legs=members('galLeg'),bases=members('galBase')
const decks=members('galBay'),roofs=members('galCanopy'),steps=members('galStep')
for(let [a,b,n,v] of galleryRuns){
 for(let i=0;i<n;i+=2){
 const u=3*i+3,x=v?a:a+u,y=v?b+u:b
 if(!decks.some(e=>near(x,y)(e)&&e[2]===(v?-90:0)))throw Error('missing or displaced span '+[x,y])
 }
}
if(posts.length!==52||bases.length!==52||decks.length!==12||roofs.length!==12||steps.length!==6)throw Error('missing gallery member')
let supports=0,lowest=Infinity
for(const [x,y,a,z] of posts){
 const socket=bases.find(near(x,y))
 if(!socket)throw Error('missing plinth '+[x,y])
 let level=z
 for(const piece of legs.filter(near(x,y)).sort((a,b)=>b[3]-a[3])){
 if(abs(level-piece[3])>.001)throw Error('timber discontinuity '+[x,y])
 level-=.25
 }
 if(abs(level-socket[3])>.001)throw Error('post hanging '+[x,y])
 for(let i of [-.24,0,.24])for(let j of [-.24,0,.24]){
 const soil=height(x+i-211,260-y-j)
 if(soil<level-.41)throw Error('floating plinth '+[x,y,soil,level])
 }
 supports++
}
for(const [x,y,a,z] of members('otLinkPier'))if(height(x-211,260-y)<z-.32)throw Error('main path pier '+[x,y])
for(const [x,y,a,z] of decks){
 if(!roofs.some(e=>near(x,y)(e)&&a===e[2]&&z===e[3]))throw Error('roof missing')
 for(let i=-30;i<=30;i++)for(let j=-14;j<=14;j++){
 const u=x+(a?j:i)*.1,v=y+(a?i:j)*.1
 lowest=min(lowest,z+.286-height(u-211,260-v))
 }
}
if(lowest<.15)throw Error('buried gallery '+lowest)
for(let [x,y,dx,dy] of galleryStairs){
 if(!steps.some(e=>near(x,y)(e)&&abs(cos(e[2]*PI/180)-dx)<.001&&abs(sin(e[2]*PI/180)+dy)<.001))throw Error('step direction')
 for(let i=-5;i<=12;i++)for(let j of [-.33,0,.33]){
 const u=x+dx*i*.1-dy*j,v=y+dy*i*.1+dx*j
 if(!clearKy(u,v)||abs(max(height(u-211,260-v),otowaFoot(u,v))-22.4+.4*clamp(i*.1/1.14))>.01)throw Error('gallery threshold '+[u,v])
 }
}
for(let [x,y] of [[1317.3,685.6],[1317.3,673.8],[1316.04,679],[1362.9,653.575]])if(clearKy(x,y))throw Error('open cliff edge')
console.log('Gallery', {supports,spans:decks.length,steps:steps.length,lowest})
for(let otowaLoop of [...galleryWays,garden,city.paths.at(-1)[1]])for(let i=1;i<otowaLoop.length;i++){
 let [x,y]=otowaLoop[i-1],[u,v]=otowaLoop[i],n=Math.ceil(hypot(u-x,v-y)*10),slope=0,prev,where
 for(let t=0;t<=n;t++){
 let a=x+(u-x)*t/n,b=y+(v-y)*t/n,z=max(height(a-211,260-b),otowaFoot(a,b))
 if(t&&abs(z-prev)>slope){slope=abs(z-prev);where=[a,b,z].map(w=>w.toFixed(1))}
 prev=z
 }
 if(slope>.05)throw Error('otowa step '+slope+' '+where)
}
// Sample the triangulated bed separately. max(bed, walkway) alone hides a coplanar floor.
let closest=Infinity,conflicts=0,checks=0
for(let i=0;i<=124;i++)for(let j=0;j<=240;j++){
 const u=1381+i/10,v=709+j/10,h=height(u-211,260-v),z=outlook[2]
 closest=min(closest,z-h)
 if(z-h<.30)conflicts++
 checks++
}
console.log('Oku timber bed', {checks,conflicts,closest})
if(conflicts)throw Error('terrain too close to floor')
for(let y of [708,734])for(let x=1387.1;x<1392.1;x+=.1){
 const sign=y===708?1:-1
 let prev
 for(let j=-10;j<=20;j++){
 let v=y+sign*j/10,g=height(x-211,260-v),h=max(otowaFoot(x,v),g)
 // The rail at x=1387 ends with a 0.19 m player-radius clearance.
 if((x>=1387.2&&!clearKy(x,v))||prev!=null&&abs(h-prev)>.05)throw Error('sill discontinuity '+[x,v,h,prev])
 if(j>0&&j<=10&&g>24.2-.025*j)throw Error('sill buried '+[x,v,g])
 prev=h
 }
}
const [ox,oy,oz]=outlook
if(otowaLoop[outlookIndex][0]!==ox||otowaLoop[outlookIndex][1]!==oy)throw Error("overlook stop")
if(abs(otowaFoot(ox,oy)-oz)>.01||clearKy(1381.21,oy)||!clearKy(1343,685)||!clearKy(ox,oy))throw Error('two stages')
for(let y=711;y<732;y+=.1)for(let x=1382;x<1391;x+=.2){
 if(!clearKy(x,y)||abs(max(height(x-211,260-y),otowaFoot(x,y))-oz)>.01)throw Error("gallery "+[x,y])
}
// Verify the entire public porch and both handrail approaches independently of tour steering.
for(let [x,y,z,open] of [[1343,685,23.31,true],[1343,690.5,23.31,true],[1343,697,23.31,true],
 [1384,711,24.2,true],[1384,732,24.2,true],[1390,728,24.2,true],[1381.21,730,24.2,false],
 [1343,683,23.31,false],[1331,684,23.31,false],[1353,692.78,23.31,false]]){
 if(clearKy(x,y)!==open||abs(max(height(x-211,260-y),otowaFoot(x,y))-z)>.012)throw Error('porch '+[x,y,z])
}
if(abs(ox-1387)>5.6||abs(oy-721)>11.5||abs(oz-23.31)>2)throw Error('detached overlook')
for(let [name,route] of city.paths.slice(-5)){
 console.log(name,route.length-1,'segments',route.slice(1).reduce((n,[x,y],j)=>n+hypot(x-route[j][0],y-route[j][1]),0).toFixed(2),'m')
}
let clearance=23.31-height(1343-211,260-698.8)
console.log("Otowa stage to ground",clearance)
if(clearance<12||clearance>14||clearKy(1343,698.8)||clearKy(1330,678))throw Error('stage')
let zs=[]
for(let y=-90;y<=10;y+=5)for(let x=-190;x<=-90;x+=5)zs.push(surface(x,y)[0])
console.log("West meadow 100m min/max",min(...zs),max(...zs))
let fail=0,points=0
if(!(max(...zs)-min(...zs)>1&&max(...zs)-min(...zs)<3))throw Error("west meadow relief")
let slope=0,blocked=0
for(let q of farmPaths)for(let j=1;j<q.length;j++){
 let [x,y]=q[j-1],[u,v]=q[j],n=Math.ceil(hypot(x-u,y-v)*2),prev=height(x-211,260-y)
 for(let t=1;t<=n;t++){
 let a=x+t*(u-x)/n,b=y+t*(v-y)/n,z=height(a-211,260-b)
 slope=max(slope,abs(z-prev)*n/hypot(x-u,y-v));prev=z
 if(!clearKy(a,b))blocked++
 }
}
console.log({slope,blocked})
if(blocked)fail++
for(let [n,path] of city.paths){
 let bad=[],hit=false
 for(let i=1;i<path.length;i++){
 let [x,y]=path[i-1],[u,v]=path[i],l=Math.ceil(hypot(u-x,v-y)/.1)
 for(let j=0;j<=l;j++){
 let a=x+(u-x)*j/l,b=y+(v-y)*j/l
 let err=!clearKy(a,b);points++
 if(err&&!hit)bad.push([+a.toFixed(1),+b.toFixed(1),waters[pixelKy(a,b)]?'water':'wall'])
 hit=err
 }
 }
 if(bad.length){console.log(n,JSON.stringify(bad.slice(0,8)));fail++}
}
function check(value,...why){if(!value){if(fail<12)console.log('court error',...why);fail++}}
function trace(path){
 for(let i=1;i<path.length;i++){
 const [x,y]=path[i-1],[u,v]=path[i],n=Math.ceil(hypot(u-x,v-y)*20)
 for(let j=0;j<=n;j++)check(clearKy(x+(u-x)*j/n,y+(v-y)*j/n),'route',x,y,u,v,j,n)
 }
}
trace([[366,239],...forecourt,[366,185]])
trace([[200,398],...templeWay])
trace(cloisterWay)
trace([[385,183.7],[385,200]])
check(!clearKy(366,217)&&clearKy(356,217),'inner portal')
check(!clearKy(216.5,348)&&!clearKy(209,388.5)&&!clearKy(384,205),'water')
for(let g of precincts){
 const {left:l,right:r,north:n,x,y}=g
 check(clearKy(x,y+1.34),'gate should start open',g.title)
 g.locked=true
 for(let u=l;u<=r;u+=.05){
 check(!clearKy(u,n),'north',u,n)
 check(!clearKy(u,abs(u-x)<2.22?y+1.34:y),'south',u,y)
 }
 for(let v=n;v<=y;v+=.05)check(!clearKy(l,v)&&!clearKy(r,v),'flank',v)
 // Flood from one side of the gate across the entire enclosure at quarter-metre pitch.
 const W=4*(r-l+10),H=4*(y-n+10)
 function reachable(){
 const seen=new Uint8Array(W*H),q=[4*(x-l+5)+4*(y-n+8)*W]
 for(let k=0;k<q.length;k++){
 let i=q[k],a=i%W,b=Math.floor(i/W)
 if(a===4*(x-l+5)&&b===4*(y-n+2))return true
 for(let m of [i-1,i+1,i-W,i+W]){
 if(m<0||m>=W*H||seen[m]||abs(m%W-a)>1)continue
 seen[m]=1
 if(clearKy(l-5+m%W/4,n-5+Math.floor(m/W)/4))q.push(m)
 }
 }
 return false
 }
 let sealed=!reachable()
 g.locked=false
 let entered=reachable()
 console.log(g.title,{sealed,entered})
 check(sealed&&entered,g.title)
}
// Probe actual actor roots against the same collision field used for walking.
${fs.readFileSync(path.join(__dirname,'incident.js'),'utf8')}
const scene=incident(city,api)
for(const id of [scene.defaultId,scene.nearest({x:202,y:407}).id,scene.nearest({x:107,y:406}).id]){
 scene.reset(id)
 let overlap=0,cases=0,blocked=0,peak=0
 for(let f=0;f<=98*60;f++){
 const t=f/60
 scene.update(t)
 const roots=scene.actors(t)
 for(const a of roots){
 if(!clearKy(a.x,a.y))blocked++
 for(const b of roots)if(b.id<a.id&&hypot(b.x-a.x,b.y-a.y)<.53)overlap++
 cases++
 }
 if(f%60===0)peak=max(peak,scene.report().burning)
 }
 const r=scene.report(),on=scene.hot().length
 console.log({id,peak,cases,overlap,blocked,buckets:r.buckets,on,first:scene.logs[0]})
 check(!overlap&&!blocked&&!r.dropped&&cases>0,'bucket routes')
 check(r.buckets>0&&peak>0,'automatic response')
 scene.update(98,Infinity)
 const off=scene.hot().length
 console.log({off})
 check(off>=on,'water spread comparison')
 scene.update(98,0)
 check(JSON.stringify(r)===JSON.stringify(scene.report()),'repeatable')
}
console.log({fail,points,placements:p.length,trees:p.filter(x=>String(x[0]).startsWith('sho_')&&!String(x[0]).includes('grass')).length})
return fail`)
if(run(city,plan,api))process.exitCode=1
