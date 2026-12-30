const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const anim=require('@astra/engine/animation')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {compile}=require('../kyoto-actor/cloth.cjs'),{link}=require('../kyoto-actor/bind.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js'),{wardrobe}=require('./wardrobe.js')
const h=humanoid(),rig=livingRig(anim,h),ward=wardrobe(h)
rig.bindTools(ward.parts)
const folder=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01')
const img=fs.readFileSync(path.join(folder,'workwear.png'))
const {v,i,pieces}=compile(require(path.join(folder,'cut-m.cjs')),img.readUInt32BE(16),img.readUInt32BE(20))
link(v,12,h,pieces)
const body=new Float32Array(v.buffer,v.byteOffset,v.byteLength/4)
const indices=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4)
const palette=new Float32Array(body.length/4)
const mm=x=>Math.round(x*1e6)/1e3
function skin(v,stride,m,xyz){
 let low=Infinity
 for(let k=0,o=0;k<v.length;k+=stride){
  const x=v[k],y=v[k+1],z=v[k+2],a=16*v[k+9],b=16*v[k+10],t=v[k+11]
  for(let j=0;j<3;j++){
   const p=(1-t)*(x*m[a+j]+y*m[a+4+j]+z*m[a+8+j]+m[a+12+j])+t*(x*m[b+j]+y*m[b+4+j]+z*m[b+8+j]+m[b+12+j])
   if(xyz)xyz[o++]=p
   if(j===2)low=Math.min(low,p)
  }
 }
 return low
}

const groups={}
for(const p of pieces){
 let key=['Sole','Waraji','Tabi'].includes(p.name)?'foot':['Wrist','Thumb','Finger'].includes(p.name)?'hand':p.name==='Trousers'?'leg':''
 if(!key)continue
 let sum=0;for(let k=p.base;k<p.base+p.count;k++)sum+=body[12*k];key+=sum>0?'r':'l'
 const set=groups[key]??={indices:[],edges:[],key}
 for(let i=p.first;i<p.first+3*p.triangles;i+=3){
  set.indices.push(indices[i],indices[i+1],indices[i+2])
  for(let j=0;j<3;j++)if(indices[i+j]<indices[i+(j+1)%3])set.edges.push([indices[i+j],indices[i+(j+1)%3]])
 }
}
for(const g of Object.values(groups))g.indices=new Uint32Array(g.indices)
function cross(xyz,a,b){
 const mesh=groups[a].mesh??=createMeshQuery(xyz,groups[a].indices)
 let hits=0
 for(const [i,j] of groups[b].edges){
 const h=mesh.cast(xyz.subarray(3*i,3*i+3),xyz.subarray(3*j,3*j+3))
 if(h&&h.t>.0001&&h.t<.9999)hits++
 }
 return hits
}

function marker(s,name){
 const i=h.index[name]*16,b=h.bind
 return [0,1,2].map(d=>s[i+12+d]-b[i+12]*s[i+d]-b[i+13]*s[i+d+4]-b[i+14]*s[i+d+8])
}
const contactPairs=[['footl','footr'],['footr','legl'],['footl','legr'],['legl','handl'],['legr','handr'],['legl','legr']]
if(process.argv.includes('--lantern')){
 // Conservative envelope in authored space, excluding the bail itself.
 // The rigid socket only rotates about X before actor scale and heading.
 const rows=[]
 rig.compactLOD()
 for(const activity of ['巡夜','查看异状','换更','报更','雨夜巡查','查铺']){
  let best=2,bad=null,high=0,low=2,angle=0,grip=0,count=0
  const sub=(a,b)=>a.map((x,i)=>x-b[i])
  for(const lod of [0,1,2,3])for(let id=1;id<=5;id++){
   const a={uid:'R'+id,id,role:'足轻',activity,age:18+id*9,turnRate:id%2?3.75:-3.75,lod,
    lantern:true,speed:id===1?0:id===2?2.13:1.2,strength:id===1?0:1}
   a.suit=ward.dress(a);a.handTool=a.suit.tool
   assert.equal(a.handTool,'lantern')
   for(let j=0;j<120;j++){
    a.phase=j/60;count++
    const m=rig.sample(a,j/60)
    function at(b,x,y,z){
     const i=h.index[b]*16
     return [0,1,2].map(d=>m[i+12+d]+m[i+d]*x+m[i+d+4]*y+m[i+d+8]*z)
    }
    const center=at('ik_hand_gun',.264,-.216,.739)
    const hand=at('hand_r',.243,.069,.73),bail=at('ik_hand_gun',.264,.069,.739)
    const wrist=marker(m,'hand_r'),u=sub(wrist,marker(m,'lowerarm_r')),v=sub(hand,wrist)
    angle=Math.max(angle,Math.acos(u.reduce((n,x,i)=>n+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v))))
    grip=Math.max(grip,Math.hypot(...sub(hand,bail)))
    high=Math.max(high,center[2]);low=Math.min(low,center[2])
   }
  }
  for(let j=0;j<=48;j++){
   const a={uid:'R48000',id:48000,role:'足轻',activity,speed:1.24,strength:1,phase:j/48,age:50,lantern:true}
   a.suit=ward.dress(a);a.handTool=a.suit.tool
   const p=rig.sample(a,j/48),k=16*h.index.ik_hand_gun
   skin(body,12,p,palette)
   for(let i=0;i<palette.length;i+=3){
    const x=palette[i]-p[k+12]-.264
    if(Math.abs(x)>.35)continue
    const y=palette[i+1]-p[k+13],z=palette[i+2]-p[k+14]
    const Y=y*p[k+5]+z*p[k+6]+.216,Z=y*p[k+9]+z*p[k+10]-.739
    const gap=Math.hypot(Math.max(0,Math.hypot(x,Z)-.113),Math.max(0,Math.abs(Y)-.133))
    if(gap<best){best=gap;bad=[j,pieces.find(p=>p.base<=i/3&&i/3<p.base+p.count).name]}
   }
  }
  rows.push({activity,count,angle,gripMm:grip*1000,lightMm:[mm(low),mm(high)],meshFrames:49,clearanceMm:mm(best),bad})
  assert(best>.016&&grip<.000001&&angle<1)
 }
 console.log(rows)
 return
}
if(process.argv.includes('--paired')){
 // Cross-cast both directions during the time the two pairs of hands
 // actually overlap in a direct handoff. Include the widest residents.
 const hands=[...new Set([...groups.handl.indices,...groups.handr.indices])]
 for(const item of ['白米','素绢','折扇','青菜','铁器']){
  const poses=[new Float32Array(palette.length),new Float32Array(palette.length)]
  let frames=0,hits=0,minimum=1
  for(const width of [.878,1,1.133]){
   const pair=[0,1].map(rank=>({uid:'a'+rank,id:90+rank,rank,x:0,y:rank?.64:-.64,z:0,width,height:1,
    angle:rank?-Math.PI*.5:Math.PI*.5,activity:'交接',
    exchange:{peer:'a'+(1-rank),item,anchor:[0,0,.796],giver:rank===1,direct:true,id:1}}))
   rig.linkActors(new Map(pair.map(a=>[a.uid,a])))
   for(let j=40;j<=68;j++){
    const t=j/50
    for(const a of pair){
     const e=a.exchange
     e.elapsed=t;e.committed=t>=1.12;e.holder=e.committed?'receive':'give'
     a.suit=ward.dress(a);a.handTool=a.suit.tool
     const p=poses[a.rank],scale=(a.rank?-1:1)*a.width
     skin(body,12,rig.sample(a,t),p)
     for(const i of hands){
      p[i*3]*=scale;p[i*3+1]=a.y+scale*p[i*3+1]
     }
    }
    let hi=-Infinity,lo=Infinity
    for(const i of hands){hi=Math.max(hi,poses[0][i*3+1]);lo=Math.min(lo,poses[1][i*3+1])}
    minimum=Math.min(minimum,lo-hi)
    if(lo<=hi)for(const s of [0,1])for(const [A,B] of [['handl','handr'],['handr','handl']]){
     const q=createMeshQuery(poses[s],groups[A].indices),p=poses[1-s]
     for(const [i,j] of groups[B].edges){
      const hit=q.cast(p.subarray(i*3,i*3+3),p.subarray(j*3,j*3+3))
      if(hit&&hit.t>.0001&&hit.t<.9999)hits++
     }
    }
    frames++
   }
  }
  console.log({item,frames,hits,minimumAxialMm:mm(minimum)})
  assert.equal(hits,0)
 }
 return
}
if(process.argv.includes('--fingers')){
 // Signed longitudinal section through each N hand vertex and the nearest
 // outside surface of this load. Gaps through the space between rolls and
 // interior voids are ambiguous. This is not a solid penetration proof.
 for(const item of ['白米','素绢','折扇','青菜','铁器']){
  const mesh=ward.parts.find(p=>p.id===ward.exchange(item).prop)
  const xyz=new Float32Array(mesh.v.length/6)
  const hands=[...new Set([...groups.handl.indices,...groups.handr.indices])]
  let min=1,max=-1,negative=0,rays=0,count=0,worst
  for(const direct of [false,true]){
   const pair=[0,1].map(rank=>({id:rank+90,uid:'a'+rank,rank,x:0,y:rank?.64:-.64,z:0,width:1,height:1,angle:rank?-Math.PI*.5:Math.PI*.5,activity:'交接',
    exchange:{peer:'a'+(1-rank),item,anchor:[0,0,direct?.796:.69],giver:rank===1,direct,id:1}}))
   rig.linkActors(new Map(pair.map(a=>[a.uid,a])))
   for(let j=0;j<=89;j++){
    const t=j/50
    if(!direct&&t>=.74&&t<1.12)continue
    for(const a of pair){
     const e=a.exchange
     e.elapsed=t;e.committed=t>=1.12;e.holder=e.committed?'receive':'give'
     a.suit=ward.dress(a);a.handTool=a.suit.tool
    }
    const a=pair.find(a=>a.suit.prop),m=rig.sample(a,t)
    skin(body,12,m,palette);skin(mesh.v,18,m,xyz)
    const q=createMeshQuery(xyz,mesh.i)
    let low=Infinity
    for(const i of hands){
     const x=palette[3*i],y=palette[3*i+1],z=palette[3*i+2]
     const hit=q.cast([Math.sign(x)*.35,y,z],[0,y,z])
     if(!hit)continue
     const gap=Math.abs(x)-.35*(1-hit.t)
     if(gap<min){min=gap;worst={t,direct,part:pieces.find(p=>p.base<=i&&i<p.base+p.count).name}}
     low=Math.min(low,gap);if(gap<0)negative++;rays++
    }
    max=Math.max(max,low);count++
   }
  }
  console.log({item,count,rays,negative,nearestMm:[mm(min),mm(max)],worst})
 }
 return
}
if(process.argv.includes('--prayer')){
 for(const lod of [0,1,2]){
  const a={uid:'R48000',id:48000,role:'僧侣',action:'参拜',activity:'参拜',journey:{},lod}
  let min=1,max=0,peak=0,prev,intersections=0
  const high=6.8+a.id%13
  for(let f=0;f<=Math.ceil(30*high);f++){
   a.wait=high-f/30
   const p=rig.sample(a,f/30)
   skin(body,12,p,palette)
   for(const g of Object.values(groups))g.mesh=null
   intersections+=cross(palette,'handl','handr')
   const right=marker(p,'hand_r')
   if(prev)peak=Math.max(peak,Math.hypot(...right.map((x,j)=>x-prev[j])))
   prev=right
   if(f>=30&&a.wait>=1){
    let x=1
    for(const i of groups.handr.indices)x=Math.min(x,palette[i*3])
    min=Math.min(min,x);max=Math.max(max,x)
   }
  }
  console.log({lod,frames:Math.ceil(30*high)+1,midlineMm:[mm(min),mm(max)],peakWristStepMm:mm(peak),intersections})
  assert.equal(intersections,0)
  assert(min>=0&&max<.001&&peak<.04)
 }
 return
}
// Separate sweep: keep the original N workwear on every frame so a changed
// dress mask cannot make a regression in the moving arms disappear.
if(process.argv.includes('--arms')){
 const {samples,baseline}=require('./motion-replay.cjs')
 const residents=new Map(samples.filter(a=>!a.handTool&&!a.cart&&a.speed>.9).map(a=>[a.uid,a]))
 const phases=32
 function sweep(rig){
  const events=[]
  for(const {id,role,age,temper} of residents.values())for(let i=0;i<phases;i++){
   const phase=i/phases
   const a={id,role,age,temper,phase,activity:'出行',speed:1.24,strength:1}
   skin(body,12,rig.sample(a,phase),palette)
   for(const g of Object.values(groups))g.mesh=null
   const left=cross(palette,'legl','handl'),right=cross(palette,'legr','handr')
   if(left||right)events.push({id,phase,left,right})
  }
  return events
 }
 const result={residents:residents.size,phases,samples:phases*residents.size,
  r2:sweep(baseline(anim,h)),candidate:sweep(rig)}
 console.log(JSON.stringify(result,null,2))
 assert(residents.size>0)
 assert.equal(result.candidate.length,0)
 return
}
function gaps(){
 return ['l','r'].map(side=>{
  const bvh=groups['leg'+side].mesh
  let gap=Infinity
  for(const i of new Set(groups['hand'+side].indices)){
   if(body[i*12+2]>.82)continue
   const k=i*3,x=palette[k],y=palette[k+1],z=palette[k+2],hit=bvh.cast([x,y,1],[x,y,-1])
   if(hit)gap=Math.min(gap,z-(1-2*hit.t))
  }
  return mm(gap)
 })
}
// 20 Hz through both transitions, 5 Hz for the held pose and breathing.
const times=Array.from({length:101},(_,i)=>i<=40?i/20:i<=60?2+(i-40)/5:6+(i-60)/20)
const results=[]
for(const id of [40,41])for(const motion of ['正坐','盘坐','打盹']){
 const outfit=motion==='打盹'?'ume':'rice',a={id,motion,outfit}
 const parts=ward.dress(a).items.map(name=>ward.parts.find(p=>p.id===name))
 const hits=Object.fromEntries(contactPairs.map(p=>[p.join('-'),{count:0,first:null,last:null,peak:0}]))
 const below={}
 let low=Infinity,hip=0,knees=[],rest=null
 for(const t of times){
  const s=rig.sample(a,t)
  low=Math.min(low,skin(body,12,s,palette))
  for(const p of parts){
   const level=skin(p.v,18,s)
   if(level<-.0002)below[p.id]=Math.min(below[p.id]||0,mm(level))
  }
  for(const g of Object.values(groups))g.mesh=null
  const frame=[]
  for(const [x,y] of contactPairs){
   const count=cross(palette,x,y),stat=hits[x+'-'+y]
   if(count){stat.count++;stat.first??=t;stat.last=t;stat.peak=Math.max(stat.peak,count)}
   frame.push(count)
  }
  if(t===4){
   hip=mm(marker(s,'pelvis')[2])
   knees=['l','r'].map(side=>mm(marker(s,'calf_'+side)[2]))
   rest={edgeHits:frame,handToTrousersMm:gaps()}
  }
 }
 results.push({id,motion,outfit,hipMm:hip,kneeMm:knees,baseMinMm:mm(low),wardrobeBelowMm:below,rest,hits})
}
const summary={samplesPerCase:times.length,times,description:'N L0 workwear. One directed edge per indexed pair, counted against the other skinned group. Hand includes forearm. Seams and contact are included. Wardrobe min independent of hidden body. Not a full self-collision test.',contactPairs,results}
console.log(JSON.stringify(summary,null,2))
for(const r of results){
 assert(r.baseMinMm>=-1)
 assert(r.rest.edgeHits.every(n=>n===0))
 assert(contactPairs.slice(0,5).every(p=>r.hits[p.join('-')].count===0))
 assert(r.kneeMm.every(z=>z>85&&z<192))
 assert(r.rest.handToTrousersMm.every(mm=>mm>=0&&mm<14))
}
