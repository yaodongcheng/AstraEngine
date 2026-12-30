// Fixed R21 desk positions, original N hand vertices and real hammerhead.
// Input ground in district-map is flat, so project each pose to the local
// shop floor. The optional --lower also tests a 65 mm difference at the root.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {compile}=require('../kyoto-actor/cloth.cjs'),{link}=require('../kyoto-actor/bind.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js'),{wardrobe}=require('./wardrobe.js')
const {world}=require('./motion-handoff.cjs')
const {min,max,hypot,abs,sin,cos,PI}=Math
const h=humanoid(),rig=livingRig(anim,h),ward=wardrobe(h)
rig.bindTools(ward.parts)
const studies=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
const folder=path.join(studies,'kyoto-life-r20/actor-01')
const img=fs.readFileSync(path.join(folder,'workwear.png'))
const {v,pieces}=compile(require(path.join(folder,'cut-m.cjs')),img.readUInt32BE(16),img.readUInt32BE(20))
link(v,12,h,pieces)
const body=new Float32Array(v.buffer,v.byteOffset,v.byteLength/4)
const file=process.argv.find(a=>a.endsWith('.html'))||path.join(studies,'kyoto-living-r21/r10/京之町.html')
const reports=process.argv.filter(a=>a.endsWith('.json'))
const W=require('./district-map.cjs')(file),L=W.create()
const mm=x=>Math.round(x*1e6)/1e3,delta=process.argv.includes('--lower')?.065:0
const bench=L.shops.filter(b=>b.worksite?.kind)
const hammer=ward.parts.find(p=>p.id==='hammer').v
const hands=pieces.filter(p=>['Finger','Thumb','Wrist'].includes(p.name))
const tops={}
const surface={}
for(const p of ward.parts){
 if(!['crate','parcel','greens','sack','bolt'].includes(p.id))continue
 const z=p.v.filter((x,k)=>k%18===2)
 tops[p.id]=max(...z)-min(...z)
 const xyz=new Float32Array(p.v.length/6),high=max(...z)
 // The display faces the guest, so both horizontal axes are reversed
 // relative to the proprietor looking across the table.
 for(let k=0;k<p.v.length;k+=18)xyz.set([-p.v[k],.37-p.v[k+1],p.v[k+2]-high],k/6)
 surface[p.id]=createMeshQuery(xyz,p.i)
}
function vertex(m,i,j){
 const a=16*body[i+9]+j,b=16*body[i+10]+j,t=body[i+11]
 const x=body[i],y=body[i+1],z=body[i+2]
 return (1-t)*(m[a]*x+m[a+4]*y+m[a+8]*z+m[a+12])+t*(m[b]*x+m[b+4]*y+m[b+8]*z+m[b+12])
}
function trace(b,inspection=false,recorded,context=null){
 const site=b.worksite,d=b.exchangeDesk
 const spot=inspection?d.host:site.spot
 const heading=inspection?d.yaw+PI:site.yaw
 const a={...b.owner,x:spot[0],y:spot[1],z:b.floorZ-delta,angle:heading,
  speed:0,strength:0,turnRate:0,lod:0,work:+!inspection,activity:inspection?'验收':site.jobs[0],
  ...recorded,station:null,inspection:null,exchange:null}
 const q=inspection?a.inspection={anchor:d.anchor,item:recorded?.item??b.item,yaw:d.yaw,duration:4.8}:
    a.station={top:site.top,kind:site.kind,yaw:site.yaw,duration:6.8}
 if(context)Object.assign(q,context)
 a.suit=ward.dress(a);a.handTool=a.suit.tool
 const kind=inspection?'check':site.kind
 const top=inspection?[q.anchor[0],q.anchor[1],q.anchor[2]+tops[a.suit.inspectionProp]]:q.top
 const sample=surface[a.suit.inspectionProp]
 const plate=kind==='anvil'
 const height=top[2]-a.z,dist=hypot(top[0]-a.x,top[1]-a.y)
 const c=cos(a.angle-heading),s=sin(a.angle-heading)
 const X=sin(heading)*(a.x-top[0])-cos(heading)*(a.y-top[1])
 const Y=cos(heading)*(a.x-top[0])+sin(heading)*(a.y-top[1])
 const count=context?1:plate?181:inspection?145:205
 let low=1,high=-1,wristStep=0,nearest=1,last,surfaceCount=0,lowIron=1,highIron=-1,peakFrame
 let brace=1,press=1
 assert.equal(a.handTool,plate?'hammer':kind==='herbs'?'pestle':'')
 for(let f=0;f<count;f++){
  const t=q.elapsed=context?context.elapsed:plate?f*PI/(30*3.61):f/30
  const m=rig.sample(a,t)
  const tip=world(a,m,'hand_r',.264,.069,.739)
  if(last)wristStep=max(wristStep,hypot(...tip.map((v,i)=>v-last[i]))*(plate?3.61/PI:1))
  last=tip
  let thumb=1,finger=1
  for(const p of hands)for(let j=p.base;j<p.base+p.count;j++){
   const i=j*12,u=vertex(m,i,0)*a.width,v=vertex(m,i,1)*a.width
   const x=X+c*u-s*v,y=Y+s*u+c*v,z=vertex(m,i,2)*a.height-height
   if(sample&&abs(y)<.18){
    if(body[i]<0&&z>-.34&&z<.05){
     const hit=sample.cast([-.42,y,z],[0,y,z])
     if(hit)brace=min(brace,.42*(hit.t-1)-x)
    }else if(body[i]>0&&z<.14){
     const hit=sample.cast([x,y,.26],[x,y,-.41])
     if(hit)press=min(press,z-.26+.67*hit.t)
    }
   }
   const on=plate?abs(x)<.132&&y>-.063&&y<.253:abs(x)<.11&&abs(y)<.111
   if(!on||!plate&&body[i]<0)continue
   if(p.name==='Finger'){
    finger=min(finger,z)
    nearest=min(nearest,hypot(x,y,z))
   }else thumb=min(thumb,z)
  }
  if(min(finger,thumb)<.999){
   if(min(finger,thumb)<low)peakFrame=f
   low=min(low,finger,thumb);high=max(high,min(finger,thumb))
   if(abs(min(finger,thumb))<.01)surfaceCount++
  }
  if(plate){
   let iron=1
   for(let j=0;j<hammer.length;j+=18)if(hammer[j+8]===34){
    const [x,y,z]=world(a,m,'hand_r',hammer[j],hammer[j+1],hammer[j+2])
    iron=min(iron,z-top[2])
   }
   lowIron=min(lowIron,iron);highIron=max(highIron,iron)
  }
 }
 return {shop:b.type,kind,item:q.item,tool:a.handTool,count,distance:mm(dist),height:mm(height),recorded,
  handMinMax:high>=low?[mm(low),mm(high)]:null,peakFrame,nearest:mm(nearest),surfaceCount,
  palmStep30:mm(wristStep),iron:plate?[mm(lowIron),mm(highIron)]:undefined,
  mesh:sample?{sideGap:brace===1?null:mm(brace),topGap:press===1?null:mm(press)}:undefined}
}
const actual=process.argv.includes('--positions')
let samples=[]
if(reports.length){
 for(const report of reports){
  const {items}=JSON.parse(fs.readFileSync(report,'utf8'))
  for(const row of items){
   const q=row.inspection||row.station
   if(!q)continue
   const b=L.shops.find(b=>b.owner?.uid===row.uid)
   assert(b,'shop unavailable '+row.uid)
   const {x,y,z,angle,work,t}=row
   const entry=trace(b,!!row.inspection,{x,y,z,angle,work,t,item:q.item,activity:row.task},q)
   assert.equal(entry.tool,row.tool)
   samples.push(entry)
  }
 }
}else if(actual){
 const eye=[...L.eight[0].at(-1.96,4.05),1.95],poses=new Map()
 L.observer=true
 for(let f=0;f<30*55;f++){
  L.tick(1/30,eye,10.9,false)
  for(const b of L.shops){
   if(!b.worksite)continue
   const a=b.owner,q=a.inspection||a.station
   if(!q)continue
   const key=b.id+'-'+(q.kind||q.item)
   if(!poses.has(key))poses.set(key,[b,!!a.inspection,{x:a.x,y:a.y,angle:a.angle,item:q.item,start:+L.clock.toFixed(3)}])
  }
 }
 for(const p of poses.values())samples.push(trace(...p))
}else samples=bench.map(b=>trace(b)).concat(L.shops.filter(b=>b.exchangeDesk).map(b=>trace(b,true)))
console.log(JSON.stringify({file,reports,scope:reports.length?'CPU replay using station browser xyz, yaw, time and assignment. No interpolation.':
 'CPU sampled upper surface in mm. Interior floor projection, no GPU. '+(actual?
 'First observed district poses over 55s replayed with fixed gestures.':'Assigned stance, no AI.'),delta,samples},null,2))
assert(samples.length)
for(const s of samples){
 if(reports.length)continue
 if(s.mesh)assert(s.mesh.sideGap!=null&&s.mesh.topGap!=null&&s.mesh.sideGap>-.2&&s.mesh.topGap>-.2&&s.mesh.topGap<10,s.shop)
 if(s.iron)assert(abs(s.iron[0])<.01&&s.iron[1]>350&&s.handMinMax[0]>0)
 if(s.kind!=='herbs'&&!s.iron)assert(s.handMinMax[0]>=0&&s.surfaceCount>0)
}
