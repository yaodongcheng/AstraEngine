// Directed silhouette checks. A miss identifies a sampled open direction,
// not necessarily a visible pixel. Deliberately excludes other layers, e.g.
// the original head under a coiffure and the foot inside an ankle wrap.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {gunzipSync}=require('node:zlib')
const {columns}=require('../kyoto-actor/columns.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {livingRig}=require('./motion.js')
const {wardrobe}=require('./wardrobe.js')
const {sin,cos,PI}=Math
const human=humanoid(),rig=livingRig(require('@astra/engine/animation'),human),w=wardrobe(human)
const neutral=rig.sample({id:22,motion:'静立'},0).slice()
const levels=[0,1,2],groups={},reports=[],tags={}
function transformed(m,p,joint){
 const b=16*joint,[x,y,z]=p
 return [0,1,2].map(k=>x*m[b+k]+y*m[b+k+4]+z*m[b+k+8]+m[b+k+12])
}
function deformed(m,v){
 const out=new Float32Array(v.length/6)
 for(let k=0,j=0;k<v.length;k+=18){
  const p=v.subarray(k,k+3),a=transformed(m,p,v[k+9]),b=transformed(m,p,v[k+10]),t=v[k+11]
  for(let l=0;l<3;l++)out[j++]=a[l]+(b[l]-a[l])*t
 }
 return out
}
const trials=[['静立',0],['行走',.24],['行走',.53],['奔跑',.42],['行礼',.96],['记账',.48]]
function headSkin(){
 const folder=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
 const text=fs.readFileSync(path.join(folder,'四条町人.html'),'utf8')
 const tag='const people=await actorRenderer(',offset=text.indexOf(tag)+tag.length
 const h=JSON.parse(text.slice(offset,text.indexOf(',anim)',offset))).meshes[1]
 const unpack=(s,stride)=>columns(gunzipSync(Buffer.from(s,'base64')),stride,true).buffer
 const v=new Float32Array(unpack(h.v,18)),i=new Uint32Array(unpack(h.i,1))
 return createMeshQuery(deformed(neutral,v),i,{include:k=>v[i[k]*18+8]===16})
}
const skull=headSkin()
const active=new Set()
for(const p of w.parts){
 const key=p.slot,slot={[key]:p.id}
 const s=w.dress({outfit:'town',motion:'静立'},{head:'',...(p.id==='obi'?{skirt:'suso'}:{}),...slot})
 assert(s.items.includes(p.id))
 tags[p.id]={slot:key,mask:s.mask,selection:s.items,hideHair:s.hideHair,hideBeard:s.hideBeard}
 const replaces=(s.mask&~3)!==0||s.hideHair
 if(!replaces)continue
 active.add(p.id)
 const g=groups[p.id]={rays:0,misses:0,byProbe:{},byMotion:{},byLevel:[0,0,0],withUnderlayerMisses:0}
 for(const l of levels)for(const [motion,t] of key==='head'?trials.slice(0,1):trials){
  const m=motion==='静立'?neutral:rig.sample({id:22,motion,lod:l},t).slice()
  const part=p.lods[l]
  const query=createMeshQuery(deformed(m,part.v),part.i)
  const underneath=key==='waist'?w.parts.filter(x=>x.slot==='skirt').map(x=>{
   const {v,i}=x.lods[l];return createMeshQuery(deformed(m,v),i)
  }):key==='head'?[skull]:[]
  const counts={}
  function ring(joint,c,ray=0,tag=String(c[2])){
   const a=transformed(m,c,human.index[joint])
   for(let j=0;j<40;j++){
    const q=j*2*PI/40
    const b=transformed(m,[c[0]+sin(q)*.53*cos(ray),c[1]+cos(q)*.53*cos(ray),c[2]+.53*sin(ray)],human.index[joint])
    g.rays++
    if(query.cast(a,b))continue
    if(!underneath.length||underneath.some(v=>!v.cast(a,b)))g.withUnderlayerMisses++
    g.misses++;g.byLevel[l]++
    g.byMotion[motion]=(g.byMotion[motion]||0)+1
    g.byProbe[tag]=(g.byProbe[tag]||0)+1
    counts[tag]=(counts[tag]||0)+1
   }
  }
  if(key==='head'){
   for(let deg of [24,36,50,65,77,86])ring('head',[0,0,1.58],deg*PI/180,'crown'+deg)
  }else if(key==='waist'){
   for(let z of [.984,1,1.041,1.074,1.108])ring('spine_01',[0,0,z])
  }else for(let side of [-1,1]){
   const suffix=side<0?'_l':'_r'
   if(key==='skirt'){
    for(let z of [.3,.42,.49,.6,.8,.9,.985])ring((z<.46?'calf':z<.9?'thigh':'pelvis')+(z<.9?suffix:''),[.103*side,0,z])
   }else if(key==='sleeves'){
    for(let [x,z] of [[.275,.985],[.275,1.047],[.241,1.194],[.218,1.292],[.193,1.34]])ring((z<1.055?'lowerarm':'upperarm')+suffix,[x*side,0,z])
   }else if(key==='feet'){
    for(let y of [-.041,.013,.084,.128,.16])ring((y<.128?'foot':'ball')+suffix,[side*.103,y,.039],0,'toe'+y)
   }
  }
  if(Object.keys(counts).length)reports.push({id:p.id,l,motion,t,counts})
 }
}
assert([...active].length>=10)
const report={description:'Only complete replacement pieces receive silhouette checks. Isolated and layered misses are both kept. For head misses, test original N head-and-neck shell without facial morphs. For obi misses, require both wrapped skirt styles to cover the same rays independently. A miss is diagnostic, not proof of an exposed pixel. Non-replacement accessories are counted by mask only.',groups,tags,reports}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else for(const [id,g] of Object.entries(groups))console.log(id,g.misses+'/'+g.rays,g.byLevel,g.byProbe,g.byMotion,'layered misses:',g.withUnderlayerMisses)
