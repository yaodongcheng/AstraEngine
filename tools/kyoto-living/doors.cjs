// Compare the working camera and parcel guide against a specific preserved city.
// Reads its colliders and lifecycle, never writes to the candidate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const load=require('./district-map.cjs')
const {hypot,ceil,max}=Math
async function run(){
 const {counterFollow}=await import('./inside-follow.js'),{walkingBill}=await import('./waybill.js')
 const world=load(process.argv[2],true,{craftRows:process.argv.includes('--craftRows')}),L=world.create()
 const {free}=world,shops=L.shops.filter(s=>s.exchangeDesk)
 function sightline(a,x,y){
  const dx=x-a.x,dy=y-a.y,n=ceil(hypot(dx,dy)/.118)
  for(let j=n;j>0;j--)if(!free(a.x+dx*j/n,a.y+dy*j/n))return false
  return true
 }
 const cameras=[],routes=[]
 for(const b of shops){
  const [x,y]=b.door,[gx,gy]=b.exchangeDesk.guest,[u,v]=b.exchangeDesk.anchor
  const a={x:gx,y:gy,transaction:'接货',destination:b}
  const depth=hypot(b.turnIn[0]-x,b.turnIn[1]-y)
  const dx=(b.turnIn[0]-x)/depth,dy=(b.turnIn[1]-y)/depth
  const eye=[x-2.4*dx,y-2.4*dy,1.61],step=counterFollow()
  let blocked=0,drift=0,focus
  for(let j=0;j<210;j++){
   const [X,Y]=eye
   focus=step(a,eye,1/60,free,sightline,()=>.41)
   blocked+=!sightline({x:X,y:Y},...eye)
   if(j>=180)drift=max(drift,hypot(eye[0]-X,eye[1]-Y))
  }
  const offset=(eye[0]-x)*dx+(eye[1]-y)*dy
  // clearKy projects even knee-high counters as solid. Test the open
  // aisle to the near edge only. Retain full walkability separately.
  const approach=[b.exchangeDesk.host,b.exchangeDesk.guest].map(([X,Y])=>
   sightline({x:X-.62*dx,y:Y-.62*dy},...eye))
  cameras.push({id:b.id,type:b.type,depth,offset,blocked,drift,eye,focus,distance:hypot(eye[0]-u,eye[1]-v),approach,walkToGuest:sightline(a,...eye)})
 }
 for(const b of L.eight){
  const target=b.partner
  assert(target,b.id)
  const route=walkingBill(b,target)
  let distance=0,blocked=0,probes=0
  for(let i=1;i<route.points.length;i++){
   const [x,y]=route.points[i-1],dx=route.points[i][0]-x,dy=route.points[i][1]-y
   const n=ceil(hypot(dx,dy)*10)
   distance+=hypot(dx,dy)
   for(let j=0;j<=n;j++){blocked+=!free(x+dx*j/n,y+dy*j/n);probes++}
  }
  routes.push({id:b.id,type:b.type,to:target.type,distance,probes,blocked})
 }
 console.table(cameras.map(({eye,focus,...r})=>r));console.table(routes)
 const result={world:world.info,working:['waybill.js','inside-follow.js'].map(f=>[f,require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname,f))).digest('hex')]),cameras,routes}
 if(process.argv[3]&&!process.argv[3].startsWith('--'))fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2),{flag:'wx'})
 assert(cameras.length>=9&&routes.length===8)
 assert(routes.every(r=>!r.blocked))
 assert(cameras.every(r=>r.offset>.38&&r.blocked===0&&r.drift<.001&&r.distance>1.12&&r.approach.every(Boolean)))
}
run().catch(e=>{console.error(e);process.exitCode=1})
