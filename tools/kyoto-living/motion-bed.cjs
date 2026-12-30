// CPU-only contact audit on the unchanged original N actor stream.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {columns}=require('../kyoto-actor/columns.js')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {wardrobe,wardrobeTailor}=require('./wardrobe.js')
const {livingRig}=require('./motion.js'),anim=require('@astra/engine/animation')
const folder=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
const {reports,pieces}=require(path.join(folder,'inputs.json'))
const {min,max,abs,hypot,round}=Math
const mm=x=>round(x*10000)/10
function load(){
 const html=fs.readFileSync(path.join(folder,reports[0].file),'utf8')
 const pattern='const people=await actorRenderer(',i=html.indexOf(pattern)+pattern.length
 assert(i>pattern.length)
 const [body,head]=JSON.parse(html.slice(i,html.indexOf(',anim)',i))).meshes
 const raw=p=>new Float32Array(columns(gunzipSync(Buffer.from(p.v,'base64')),p.stride,true).buffer)
 return {body:wardrobeTailor(raw(body),pieces,2),head:raw(head)}
}
const {body,head}=load()
const h=humanoid(),w=wardrobe(h),rig=livingRig(anim,h)
rig.bindTools(w.parts)
const groups=pieces.map(({name,base,count})=>{
 let x=0
 for(let i=base;i<base+count;i++)x+=body[i*12]
 const limb=/Trousers|Sleeve|Tabi|Sole|Waraji|Wrist|Finger|Thumb/.test(name)
 const group=limb?(/Trousers/.test(name)?'leg':/Sleeve/.test(name)?'arm':/Wrist|Finger|Thumb/.test(name)?'hand':'foot')+(x<0?'L':'R'):name
 return {group,v:body,stride:12,start:base*12,end:(base+count)*12}
})
groups.push({group:'head',v:head,stride:18,start:0,end:head.length})
function point(m,b,x=0,y=0,z=0){
 const k=h.index[b]*16
 x-=h.bind[k+12];y-=h.bind[k+13];z-=h.bind[k+14]
 return [0,1,2].map(j=>m[k+12+j]+m[k+j]*x+m[k+j+4]*y+m[k+j+8]*z)
}
function sample(a,t,extra=[],bed=null){
 const m=rig.sample(a,t),lo=[1,1,1],hi=[-1,-1,-1],floor={},touch={},joints={}
 const pillow={gap:1}
 const rolling=a.motion==='侧卧'?rig.bedDemo(t):a.bedRoll
 const u=rig.bedRoll(rolling),front=.407+.533*u,rear=-.42-.48*u
 const roll=rolling>=0&&rolling<1?{handL:1,handR:1,body:1,rear:1}:null
 for(const {group,v,stride,start,end} of [...groups,...extra]){
  let low=floor[group]??2
  for(let i=start;i<end;i+=stride){
   const k=v[i+9]*16,l=v[i+10]*16,f=v[i+11],e=1-f
   const x=v[i],y=v[i+1],z=v[i+2]
   const X=e*(m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12])+f*(m[l]*x+m[l+4]*y+m[l+8]*z+m[l+12])
   const Y=e*(m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13])+f*(m[l+1]*x+m[l+5]*y+m[l+9]*z+m[l+13])
   const Z=e*(m[k+2]*x+m[k+6]*y+m[k+10]*z+m[k+14])+f*(m[l+2]*x+m[l+6]*y+m[l+10]*z+m[l+14])
   lo[0]=min(lo[0],X);lo[1]=min(lo[1],Y);lo[2]=min(lo[2],Z)
   hi[0]=max(hi[0],X);hi[1]=max(hi[1],Y);hi[2]=max(hi[2],Z)
   if(Z<low){low=Z;touch[group]=[X,Y,Z]}
   if(roll&&Z<.25&&abs(X)<.455){
    const key=group==='handL'||group==='handR'?group:'body'
    roll[key]=min(roll[key],hypot(Y-front,Z-.069)-.060)
    roll.rear=min(roll.rear,hypot(Y-rear,Z-.069)-.060)
   }
   if(bed&&group==='head'&&Z<.117&&abs(X)<.2&&Y>.502&&Y<.822){
    const hit=bed.cast([X,Y,.2],[X,Y,0])
    if(!hit)continue
    const gap=Z-.2*(1-hit.t)
    if(gap<pillow.gap)Object.assign(pillow,{gap,position:[X,Y,Z],part:v[i+8]})
   }
  }
  floor[group]=low
 }
 for(const key of ['pelvis','spine_03','neck_01','head','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r'])joints[key]=point(m,key)
 return {lo,hi,floor,touch,joints,pillow,roll}
}
function actor(id=40,restStyle='正坐'){
 return {id,uid:'test'+id,age:43,restStyle,restWeight:1,sleep:1,activity:'休息',lying:1,lod:0}
}
function inspect(a=actor(),steps=20){
 for(let j=0;j<=steps;j++){
  a.lying=j/steps
  const {lo,hi,floor,touch,joints}=sample(a,j/steps*3)
  const worst=Object.keys(floor).sort((a,b)=>floor[a]-floor[b])[0]
  console.log(j,lo.map(mm).join(','),hi.map(mm).join(','),worst,'head',touch.head.map(mm).join(','),'hip',joints.pelvis.map(mm).join(','))
  if(j===steps){
   console.log('lowest',Object.fromEntries(Object.entries(touch).map(([k,v])=>[k,v.map(mm)])))
   console.log('joints',Object.fromEntries(Object.entries(joints).map(([k,v])=>[k,v.map(mm)])))
  }
 }
}
function audit(){
 const bed=w.parts.find(p=>p.id==='bedding')
 assert(bed)
 const query=bed.lods.map(({v,i})=>createMeshQuery(v,i,{stride:18}))
 rig.compactLOD()
 function run(id,lod,mode){
  // The alarm row deliberately collapses both inputs over the same 0.38 s.
  // It is a stress case, not a claim about the current district clock.
  const demo=mode==='workshop',alarm=mode==='alarm',hz=demo?30:60,last=demo?480:alarm?23:306
  const a={...actor(id),lod,bedding:true,motion:demo?'侧卧':''}
  const low=[1,1,1],high=[-1,-1,-1],restLo=[1,1,1],restHi=[-1,-1,-1]
  let lastJ,peak=0,bone,at,maxGap=-1,deep=1,shallow=-1,onPillow=0,palmGap=1,palmPeak=-1
  let palmFirst,palmDrift=0,braced=0
  let rollingFrames=0,nearest=1,farthest=-1,bodyGap=1,rearGap=1
  const dist=(p,q)=>hypot(...p.map((v,i)=>v-q[i]))
  for(let j=0;j<=last;j++){
   const t=j/hz
   const amount=demo?min(1,max(0,(min(t,16-t)-4.2)/2.55)):alarm?max(0,1-t/.38):min(j,last-j)/153
   if(alarm){
    a.restWeight=a.sleep=amount
    a.activity=j?'避火':'休息'
   }
   a.lying=amount
   const {lo,hi,joints:J,pillow,touch,roll}=sample(a,demo||alarm?t:t+2.25,[],query[lod])
   if(!roll||!rig.bedDemo(t))assert(lo[0]>-.458&&hi[0]<.458&&lo[1]>-.903&&hi[1]<.943)
   if(roll){
    bodyGap=min(bodyGap,roll.body);rearGap=min(rearGap,roll.rear)
    const active=rig.bedDemo(t)
    if(active>=.26&&active<=.74){
     rollingFrames++
     nearest=min(nearest,roll.handL,roll.handR)
     farthest=max(farthest,roll.handL,roll.handR)
    }
   }
   for(const k of [0,1,2]){
    low[k]=min(low[k],lo[k]);high[k]=max(high[k],hi[k])
    if(amount===1){restLo[k]=min(restLo[k],lo[k]);restHi[k]=max(restHi[k],hi[k])}
   }
   if(amount===1){
    assert(pillow.position&&abs(pillow.gap)<.005,'No pillow contact')
    onPillow++
    deep=min(deep,pillow.gap);shallow=max(shallow,pillow.gap)
   }
   if(!alarm&&amount>=.59&&amount<=.68){
    const p=touch.handR
    const gap=p[2]-.2*(1-query[lod].cast([p[0],p[1],.2],[p[0],p[1],0]).t)
    palmGap=min(palmGap,gap);palmPeak=max(palmPeak,gap)
    palmFirst??=J.hand_r
    palmDrift=max(palmDrift,dist(J.hand_r,palmFirst))
    braced++
   }
   if(lastJ)for(const [key,p] of Object.entries(J)){
    const d=dist(p,lastJ[key])
    if(d>peak){peak=d;bone=key;at=j}
   }
   lastJ=J
   maxGap=max(maxGap,lo[2]-.012)
  }
  const row={id,lod,mode,hz,frames:last+1,lo:low.map(mm),hi:high.map(mm),
   settled:[restLo.map(mm),restHi.map(mm)],maxGapAboveNominalMat:mm(maxGap),
   pillow:{frames:onPillow,gap:[mm(deep),mm(shallow)]},
   roll:demo?{frames:rollingFrames,gap:[mm(nearest),mm(farthest)],bodyGap:mm(bodyGap),rearGap:mm(rearGap)}:null,
   brace:braced?{frames:braced,drift:mm(palmDrift),gap:[mm(palmGap),mm(palmPeak)]}:null,
   peak:{bone,at,mm:mm(peak),metresPerSecond:round(peak*hz*100)/100}}
  assert(low[2]>.0119&&maxGap<.009,JSON.stringify(row))
  // Pushing the 60 mm bolster all the way to the edge extends fingertips
  // beyond the woven surface. Check against the reserved room rectangle.
  assert(low[0]>-.55&&high[0]<.55&&low[1]>-1.05&&high[1]<1.05,JSON.stringify(row))
  assert(restLo[0]>-.458&&restHi[0]<.458&&restLo[1]>-.903&&restHi[1]<.943,JSON.stringify(row))
  if(demo)assert(rollingFrames&&nearest>-.001&&farthest<.006&&bodyGap>=0&&rearGap>=0,JSON.stringify(row))
  assert(onPillow&&(!braced||palmDrift<.00001&&palmGap>-.001&&palmPeak<.004),JSON.stringify(row))
  return row
 }
 const rows=[run(40,0,'workshop'),run(41,1,'workshop'),run(40,2,'recline'),run(41,0,'alarm')]
 return {source:'N body and base head before expression/drape; skin palette LOD and mat mesh vary. Millimetres in local frame. Negative gap compresses pillow. Mat top nominally 12 mm.',rows}
}
if(require.main===module){
 if(process.argv.includes('--inspect'))inspect(actor(process.argv.includes('--odd')?41:40,process.argv.includes('--cross')?'盘坐':'正坐'))
 else console.log(JSON.stringify(audit()))
}
module.exports={sample,actor,inspect,groups,h,w,rig,audit}
