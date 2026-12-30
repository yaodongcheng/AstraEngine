// Counter prop self-occlusion study. Cast rays in a pinhole camera's
// projected rectangle, first against the item, then against its wearer.
// No WebGL or fabricated pixels. This excludes walls, furniture and the HUD.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {wardrobe,wardrobeTailor}=require('./wardrobe.js')
const {marketLife}=require('./district.js')
const home=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const file=path.join(home,'p1/京之町.html')
const text=fs.readFileSync(file,'utf8')
const tasks=JSON.parse(text.match(/const tasks=(\{[^\n]+\})/)[1].replaceAll("'",'"'))
const {lots,free,network}=require('./district-fixture.cjs')(file)
const sim=marketLife(lots,require('@astra/engine/navigation'),free,()=>0,()=>false,()=>0,network)
sim.reset()
const human=humanoid(),w=wardrobe(human),rig=livingRig(require('@astra/engine/animation'),human)
rig.bindTools?.(w.parts)
const n=path.join(home,'../kyoto-life-r20/actor-01/n')
const {pieces,reports}=JSON.parse(fs.readFileSync(path.join(n,'inputs.json'),'utf8'))
const page=fs.readFileSync(path.join(n,reports[0].file),'utf8'),mark='const people=await actorRenderer('
const offset=page.indexOf(mark)+mark.length
const unpack=(s,stride)=>columns(gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
const [body,head]=JSON.parse(page.slice(offset,page.indexOf(',anim)',offset))).meshes.map(({v,i,stride})=>({
 v:new Float32Array(unpack(v,stride)),i:new Uint32Array(unpack(i,1)),stride
}))
wardrobeTailor(body.v,pieces)
const cover={Kinchaku:1,PurseCord:1,PurseLoop:1,Knot:2,Obi:4,Trousers:8,Waraji:16,Tabi:32,Sole:32,Kosode:64,Sleeve:128,Skirt:256}
const masks=new Uint16Array(body.i.length)
for(const p of pieces)masks.fill(cover[p.name]||0,p.first,p.first+3*p.triangles)
const variants=new Map(w.parts.map(p=>[p.id,p]))
function skin(p,m){
 const {v,stride=18}=p
 const out=new Float32Array(v.length/stride*3)
 for(let i=0,o=0;i<v.length;i+=stride){
  const x=v[i],y=v[i+1],z=v[i+2],t=v[i+11],a=v[i+9]*16,b=v[i+10]*16
  for(let d=0;d<3;d++){
   const q=a+d,r=b+d
   out[o++]=(x*m[q]+y*m[q+4]+z*m[q+8]+m[q+12])*(1-t)+(x*m[r]+y*m[r+4]+z*m[r+8]+m[r+12])*t
  }
 }
 return out
}
const dt=[.17,.49,.84,1.43,1.91],yaw=[0,-.69,.69],side=26
const rows=[]
function test(actor,t){
 const a={...actor}
 const s=a.suit=w.dress(a)
 a.handTool=s.tool
 const m=rig.sample(a,t)
 const item=variants.get(s.prop),xyz=skin(item,m),surface=createMeshQuery(xyz,item.i)
 const wearer=[createMeshQuery(skin(body,m),body.i,{include:k=>!(masks[k]&s.mask)}),
  createMeshQuery(skin(head,m),head.i,{include:k=>[16,20].includes(head.v[head.i[k]*18+8])})]
 for(const id of s.items)if(id!==s.prop){
  const p=variants.get(id)
  wearer.push(createMeshQuery(skin(p,m),p.i))
 }
 const views=[]
 for(const angle of yaw){
  const sa=Math.sin(angle),ca=Math.cos(angle),eye=[sa*2.4,ca*2.4,1.58]
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity
  for(let i=0;i<xyz.length;i+=3){
   const d=2.4-xyz[i]*sa-xyz[i+1]*ca
   const u=(xyz[i]*ca-xyz[i+1]*sa)/d,v=(xyz[i+2]-eye[2])/d
   left=Math.min(left,u);right=Math.max(right,u)
   bottom=Math.min(bottom,v);top=Math.max(top,v)
  }
  let area=0,clear=0
  for(let i=0;i<side;i++)for(let j=0;j<side;j++){
   const u=left+(right-left)*(i+.5)/side,v=bottom+(top-bottom)*(j+.5)/side
   const end=[eye[0]+4*(ca*u-sa),eye[1]-4*(sa*u+ca),eye[2]+4*v]
   const hit=surface.cast(eye,end)
   if(!hit)continue
   area++
   if(!wearer.some(q=>q.cast(eye,end,hit.t)))clear++
  }
  views.push({angle,projected:area,clear,fraction:clear/Math.max(area,1),clearAreaAtUnitDepth:clear*(right-left)*(top-bottom)/(side*side)})
 }
 rows.push({shop:a.biz.type,task:a.activity,time:t,prop:s.prop,pose:s.tool,views})
}
for(const b of [...sim.eight,sim.horse])for(const activity of tasks[b.type])for(const t of dt){
 test({...b.owner,activity,work:1,greet:0},t)
}
assert.equal(rows.length,27*dt.length)
const summary={}
for(const {prop,views} of rows){
 const s=summary[prop]??={samples:0,min:1,minFront:1,total:0,clear:0}
 for(const v of views){
  s.samples++
  s.min=Math.min(s.min,v.fraction)
  if(!v.angle)s.minFront=Math.min(s.minFront,v.fraction)
  s.total+=v.projected;s.clear+=v.clear
 }
}
for(const s of Object.values(summary))s.exposedFraction=s.clear/s.total
const out={scope:'L0 unit human, normal duty, five phase samples. Eye 2.4 m away at 1.58 m. Projected silhouette sample counts inside item bounds, not captured screen pixels. Wearer includes body with active masks, visible accessories and unmodified head shell. Other people, fixtures, world, hair alpha, expression and camera clipping excluded.',dt,yaw,side,views:rows.length*yaw.length,summary,rows}
if(process.argv.includes('--json'))console.log(JSON.stringify(out,null,2))
else console.table(summary)
