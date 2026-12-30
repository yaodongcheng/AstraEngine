// CPU-only, original N glove-free fingers and sleeves vs. conservative
// enclosing spheres around all 24 beads. See wardrobe-rites.cjs for the
// separate checks against tessellated bead surfaces and outer clothing.
const assert=require('node:assert/strict')
const {h,rig,groups}=require('./motion-bed.cjs'),{wrist}=require('./motion-ledger.cjs')
const {min,max,PI,cos,sin,hypot}=Math
const beads=Array.from({length:24},(_,i)=>[.044*sin(i*PI/12),0,.055*(cos(i*PI/12)-1)])
const radius=beads.map((_,i)=>i===0||i===3?.00672:i===12?.0081:i%6===0?.00695:.00612+.00019*cos(i*5))
function range(a={motion:'诵念'},start=0,end=10,hz=30){
 const count=(end-start)*hz,metrics={}
 function meter(id,v,t){
  const r=metrics[id]??=[Infinity,-Infinity,0,0]
  if(v<r[0]){r[0]=v;r[2]=t}
  if(v>r[1]){r[1]=v;r[3]=t}
 }
 let last
 for(let i=0;i<=count;i++){
  const t=start+i/hz,m=rig.sample(a,t),rite=rig.ritePose(a,t),k=16*h.index.ik_hand_gun
  const X=m[k+12]+.37*m[k+4]+1.02*m[k+8],Y=m[k+13]+.37*m[k+5]+1.02*m[k+9],Z=m[k+14]+.37*m[k+6]+1.02*m[k+10],M=beads.map(([x,,z])=>[m[k]*x+m[k+8]*z,m[k+1]*x+m[k+9]*z,m[k+2]*x+m[k+10]*z])
  if(last&&a.motion==='诵念')meter('step',1000*hypot(X-last[0],Y-last[1],Z-last[2]),t)
  last=[X,Y,Z]
  for(const side of ['l','r'])meter('wrist_'+side,wrist(m,side),t)
  let left=-1,right=1
  if(a.motion!=='诵念')continue
  for(const {group,v,start:lo,end:hi,stride} of groups){
   if(!/^hand|^arm/.test(group))continue
   const name=h.names[v[lo+10]],l=group.endsWith('L'),target=l?0:3
   let minimum=1,pin=1,foreign=1
   for(let k=lo;k<hi;k+=stride){
    const p=16*v[k+9],q=16*v[k+10],b=v[k+11],d=1-b
    const x=v[k],y=v[k+1],z=v[k+2]
    const U=d*(m[p]*x+m[p+4]*y+m[p+8]*z+m[p+12])+b*(m[q]*x+m[q+4]*y+m[q+8]*z+m[q+12])
    if(l)left=max(left,U);else right=min(right,U)
    if(Math.abs(U-X)>.14)continue
    const V=d*(m[p+1]*x+m[p+5]*y+m[p+9]*z+m[p+13])+b*(m[q+1]*x+m[q+5]*y+m[q+9]*z+m[q+13])
    if(Math.abs(V-Y)>.14)continue
    const H=d*(m[p+2]*x+m[p+6]*y+m[p+10]*z+m[p+14])+b*(m[q+2]*x+m[q+6]*y+m[q+10]*z+m[q+14])
    if(Math.abs(H-Z)>.15)continue
    for(let b=0;b<24;b++){
     const gap=Math.sqrt((U-X-M[b][0])**2+(V-Y-M[b][1])**2+(H-Z-M[b][2])**2)-radius[b]
     if(b===target)pin=min(pin,gap);else foreign=min(foreign,gap)
     minimum=min(minimum,gap)
    }
   }
   if(minimum<.010)meter('bead_'+name,minimum*1000,t)
   if(foreign<.010)meter('alt_'+name,foreign*1000,t)
   if((l||rite.pinch>=1)&&/thumb|index/.test(name))meter('gap_'+name,pin*1000,t)
  }
  meter('hands',1000*(right-left),t)
 }
 for(const m of Object.values(metrics))for(let i=0;i<4;i++)m[i]=+m[i].toFixed(3)
 return metrics
}

function street(dir='r32',hz=30,embedded=false){
 const path=require('node:path'),file=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21',dir,'京之町.html')
 const W=require('./district-map.cjs')(file,embedded,{rites:true})
 const sim=W.create(),w=require('./wardrobe.js').wardrobe(h,false,true)
 rig.bindTools(w.parts)
 const stats={total:sim.actors.length,monks:0,beads:0,travel:0,poles:0,shrine:0,priest:0}
 for(const a of sim.actors){
  const monk=a.role==='僧侣'
  if(monk){stats.monks++;if(a.journey)stats.travel++;if(w.dress(a).selected.neck==='beads')stats.beads++}
  if(a.journey?.site==='祇园社'){stats.shrine++;if(monk)stats.priest++}
  if(a.role==='脚夫'&&w.dress(a).tool==='pole')stats.poles++
 }
 const targets=['R61902','R60003','R60204'],rows=targets.map(uid=>({actor:{},row:{uid,peak:0,voice:0,eyes:0,frames:0,angle:0,step:0}}))
 sim.observer=true
 for(let i=0;i<42*hz;i++){
  const focus=sim.trail=sim.byId.get(targets[0])
  sim.tick(1/hz,[focus.x-1.6,focus.y,1.56],10.9,false)
  for(const q of rows){
   const {row,actor:a}=q
   Object.assign(a,sim.byId.get(row.uid),{lod:0,poseLOD:0})
   a.suit=w.dress(a);a.handTool=a.suit.tool
   const p=rig.ritePose(a),m=rig.sample(a,sim.clock)
   const b=h.index.hand_l*16,X=-h.bind[b+12],Y=-h.bind[b+13],Z=-h.bind[b+14]
   const hand=[0,1,2].map(j=>X*m[b+j]+Y*m[b+4+j]+Z*m[b+8+j]+m[b+12+j])
   if(q.last&&(a.riteQueued||a.rite||q.previous))row.step=max(row.step,1000*hypot(...hand.map((x,j)=>x-q.last[j])))
   q.last=hand;q.previous=!!(a.riteQueued||a.rite)
   if(!p)continue
   const {kind,elapsed,voice,eyes,bow}=p
   if(!row.frames)Object.assign(row,{site:a.journey.site,role:a.role,kind,peer:a.rite.peer,first:sim.clock})
   assert.equal(kind==='chant',a.handTool==='juzu')
   row.frames++;row.last=sim.clock
   row.peak=max(row.peak,bow);row.voice=max(row.voice,voice);row.eyes=max(row.eyes,eyes)
   const other=sim.byId.get(row.peer)
   if(!elapsed)continue
   const [x,y]=other?[other.x,other.y]:a.journey.hall
   const dot=cos(Math.atan2(y-a.y,x-a.x)-a.angle)
   row.angle=max(row.angle,Math.acos(min(1,max(-1,dot)))*180/PI)
   if(other){
    row.range=hypot(x-a.x,y-a.y)
    assert.equal(other.rite.peer,row.uid)
    assert.equal(other.rite.elapsed,elapsed)
   }
  }
  if(rows.every(q=>q.row.frames&&!q.previous))break
 }
 const live=rows.map(({row})=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(3):v])))
 return {stats,live,district:W.info.simulation,embedded}
}
if(require.main===module){
 if(process.argv.includes('--city')){
  const q=street(process.argv.find(s=>/^r\d+[a-z]*$/.test(s)),30,process.argv.includes('--embedded'))
  console.log(JSON.stringify(q,null,2))
  assert.deepEqual(q.live.map(r=>r.kind),['chant','bow','bow'])
  assert(q.live.every(r=>r.frames&&r.angle<3))
  assert(q.live[0].voice>.7&&q.live[1].peak>q.live[2].peak)
  assert.equal(q.live[1].peer,q.live[2].uid)
  assert.equal(q.live[2].peer,q.live[1].uid)
  assert(q.live.every(r=>r.step<40))
 }else{
  const chant=range({motion:'诵念'},0,10,60),bow=range({motion:'互礼'},0,3,60)
  console.log(JSON.stringify({format:'[min, max, firstMinSeconds, firstMaxSeconds], mm or deg',chant,bow},null,2))
  for(const k of ['index_01_l','thumb_01_l','index_01_r','thumb_01_r']){
   const [low,high]=chant['gap_'+k]
   assert(low>=-.1&&high<=.5,k)
  }
  for(const [k,range] of Object.entries(chant))if(k.startsWith('alt_'))assert(range[0]>=0,k)
  for(const side of ['l','r'])for(const q of [chant,bow])assert(q['wrist_'+side][1]<60)
  assert(chant.hands[0]>5&&chant.step[1]<25)
 }
}
module.exports={range,street}
