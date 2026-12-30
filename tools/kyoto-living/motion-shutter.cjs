// Local set-28 shop measurement. Keep all legacy shell vertices untouched.
// trace() drives a projected track. street() takes the live district XY
// tracks and door transforms. Both project the floor, without a browser.
const assert=require('node:assert/strict'),path=require('node:path')
const {rig,h,groups,w}=require('./motion-bed.cjs')
const {shojiLeaf}=require('./shutters.js')
const {min,max,hypot,abs,atan2}=Math,mm=x=>Math.round(x*1e6)/1e3
const studies=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies')
function frame(){
 const {parts}=require(path.join(studies,'kiyosu-pack/prepare.cjs'))
 const {items,keys,plan}=JSON.parse(parts[4])
 assert.equal(plan.fronts[28][1][0],'c')
 assert.deepEqual(keys.slice(0,2),['bell','c'])
 let off=0
 function integer(){
  let v=0,k=0,b
  do{b=parts[0][off++];v|=(b&127)<<k;k+=7}while(b>=128)
  return (v>>>1)^-(v&1)
 }
 let pts
 for(const key of ['bell','c']){
  const [n,,,q]=items[key]
  pts=Array.from({length:n},()=>[0,0,0])
  for(let j=0;j<3;j++){
   let value=0
   for(const p of pts)p[j]=(value+=integer())/q*(j===0?-1:1)
  }
 }
 const near=pts.filter(([x,y])=>x>-2.65&&x<1.18&&y>4.27&&y<4.7)
 // The threshold also has a fastening at (-1.609375,4.53125,.328125).
 // Only a post with a matching top is an edge of the clear opening.
 const jamb=near.filter(([x,y,z])=>z>.3&&z<.35&&near.some(p=>p[0]===x&&p[1]===y&&p[2]>3.4)).map(p=>p[0])
 const a=max(...jamb.filter(x=>x<-.7)),b=min(...jamb.filter(x=>x>-.7))
 const trim=near.filter(([x])=>x>a-.075&&x<b+.075)
 const z0=max(...trim.filter(p=>p[2]<1).map(p=>p[2]))
 const z1=min(...trim.filter(p=>p[2]>2.4).map(p=>p[2]))
 const leaf=shojiLeaf(false),vertices=leaf.v
 const grip=[]
 for(let k=0;k<vertices.length;k+=18)if(vertices[k+8]===35)grip.push(vertices.slice(k,k+3))
 const center=[0,1,2].map(j=>grip.reduce((s,p)=>s+p[j],0)/grip.length)
 const diameter=max(...grip.map(p=>p[0]))-min(...grip.map(p=>p[0]))
 assert(hypot(center[0]+2.005,center[1]+4.285,center[2]-1.16)<1e-5)
 assert.deepEqual([a,b,z0,z1,mm(diameter)],[-2.171875,.734375,.484375,3.46875,32])
 return {type:'c',points:pts.length,a,b,z0,z1,center:center.map(mm),diameter:mm(diameter)}
}
function mark(m,name,x,y,z){
 const k=16*h.index[name]
 return [0,1,2].map(j=>m[k+j]*x+m[k+4+j]*y+m[k+8+j]*z+m[k+12+j])
}
const samples=groups.filter(p=>['armR','armL','handR','handL','footL','footR'].includes(p.group))
function trace(b,opening=true,dz=0,hz=60){
 const a={...b.owner,phase:0,speed:0,strength:0,work:0,angle:atan2(-b.c,-b.v),activity:opening?'开门':'关门',
  x:b.x,y:b.y,z:b.floorZ-dz,turnRate:0,greet:0,lod:0,poseLOD:0,handTool:''}
 const {width:w,height:k}=a,s=b.s
 const floor=()=>a.z
 let last,count=0,slide=0,empty=0,worst=0,deep=0,hole=0,plate=1,rod=1,post=1,wristStep=0,feetStep=0,hip=0,miss=0
 const driven={},errors=[]
 const radius=.016*s,delta=min(.003,max(-.0019,radius/w-.014))
 for(let i=0;i<=Math.ceil(2.64*hz);i++){
  const t=min(i/hz,2.64),u=max(0,min(1,(t-.44)/1.76)),d=u*u*(3-2*u),p=opening?d:1-d
  const travel=1.42*s,X=.24*s,Y=.46*s,Z=1.16*s+dz,offset=-p*travel
  const handle=[...b.at(-2.005+p*1.42,4.285),b.floorZ+1.16*s]
  a.shutter={opening,progress:p,travel,handle,elapsed:t,duration:2.64}
  ;[a.x,a.y]=b.at(-1.765+1.42*p,3.825)
  a.lastTick=t
  rig.contacts(a,floor)
  const m=rig.sample(a,t)
  const grip=mark(m,'hand_r',.231-delta,.065,.729),hipZ=mark(m,'pelvis',0,0,.887)[2]*k
  const wrist=mark(m,'hand_r',.275,.055,.808).map((v,i)=>v*(i===2?k:w))
  const feet=['l','r'].map((name,i)=>{
   const f=mark(m,'foot_'+name,i?.103:-.103,.105,0)
   return [f[0]*w+offset,f[1]*w,f[2]*k]
  })
  if(last){
   const moves=feet.map((p,j)=>hypot(...p.map((v,i)=>v-last.feet[j][i])))
   slide=max(slide,min(...moves));feetStep=max(feetStep,max(...moves))
   wristStep=max(wristStep,hypot(...wrist.map((v,i)=>v-last.wrist[i])))
   hip=max(hip,abs(last.hipZ-hipZ))
   if(min(...moves)>.004)empty++
  }
  last={feet,wrist,hipZ}
  const held=t>=.44&&t<=2.2
  if(held){
   const err=hypot(grip[0]*w-X,grip[1]*w-Y,grip[2]*k-Z)
   worst=max(worst,err);count++;if(err>.002)miss++
  }
  let low=1
  for(const {group,v,start,end,stride} of samples){
   const foot=group.startsWith('foot'),hand=group==='handR',finger=h.names[v[start+10]]
   let gap=1
   for(let j=start;j<end;j+=stride){
    const l=v[j+9]*16,r=v[j+10]*16,f=v[j+11],e=1-f
    const x=v[j],y=v[j+1],z=v[j+2]
    const H=k*(e*(m[l+2]*x+m[l+6]*y+m[l+10]*z+m[l+14])+f*(m[r+2]*x+m[r+6]*y+m[r+10]*z+m[r+14]))
    if(foot){low=min(low,H);continue}
    const V=w*(e*(m[l+1]*x+m[l+5]*y+m[l+9]*z+m[l+13])+f*(m[r+1]*x+m[r+5]*y+m[r+9]*z+m[r+13]))
    plate=min(plate,.5585*s-V)
    if(!hand)continue
    const U=w*(e*(m[l]*x+m[l+4]*y+m[l+8]*z+m[l+12])+f*(m[r]*x+m[r+4]*y+m[r+8]*z+m[r+12]))
    // Support brackets and their bases. Use box-axis separation, not
    // Euclidean distance, as a conservative clearance estimate.
    const side=abs(U-X),high=abs(abs(H-Z)-.115*s)
    post=min(post,max(side-.013*s,abs(V-Y-.047*s)-.0495*s,high-.012*s),
     max(side-.037*s,abs(V-Y-.100*s)-.007*s,high-.026*s))
    if(abs(H-Z)>.122*s)continue
    const distance=hypot(U-X,V-Y)-radius
    gap=min(gap,distance)
    if(distance<rod){
     rod=distance
     if(distance<-.004)errors.push([i,finger,mm(distance)])
    }
   }
   if(held&&hand){
    const q=driven[finger]??=[1,-1]
    q[0]=min(q[0],gap);q[1]=max(q[1],gap)
   }
  }
  deep=min(deep,low);hole=max(hole,low)
 }
 const mmRows=Object.fromEntries(Object.entries(driven).map(([k,r])=>[k,r.map(mm)]))
 return {shop:b.type,opening,hz,dz,count,miss,grip:mm(worst),slide:mm(slide),empty,deep:mm(deep),hole:mm(hole),
  plate:mm(plate),post:mm(post),rod:mm(rod),wristStep:mm(wristStep),feetStep:mm(feetStep),hip:mm(hip),mmRows,errors:errors.slice(-2)}
}
function district(dir='r27'){
 const W=require('./district-map.cjs')(path.join(studies,'kyoto-living-r21',dir,'京之町.html'),false,{sliding:true})
 const L=W.create()
 assert.equal(L.shutters.length,3)
 for(const b of L.shutters)for(let i=0;i<=80;i++)assert(W.free(...b.at(-1.765+1.42*i/80,3.825)))
 return L
}
function sites(dir){return district(dir).shutters}
function street(dir,hz=15){
 const L=district(dir),eye=[195,-192,1.61]
 const people=L.shutters.map(b=>({b,actor:{},history:[]}))
 L.observer=true
 for(let i=0;i<36*hz;i++){
  L.tick(1/hz,eye,i<2*hz?5.9:i<22*hz?8.1:19.1,false)
  for(const {b,actor:a,history} of people){
   Object.assign(a,b.owner,{lod:0,poseLOD:0,z:b.floorZ})
   a.suit=w.dress(a)
   a.handTool=rig.closeLedger(a,L.clock,a.suit).tool
   rig.contacts(a,()=>a.z)
   const m=rig.sample(a,L.clock),q=a.shutter
   if(!q)continue
   const {opening,elapsed,progress,handle}=q
   if(history.at(-1)?.opening!==opening)history.push({opening,start:+L.clock.toFixed(3),frames:0,held:0,miss:0,peak:0})
   const o=history.at(-1)
   o.frames++;o.end=+L.clock.toFixed(3)
   assert(abs(b.shutter.open-progress)<1e-5)
   if(elapsed<.44||elapsed>2.20)continue
   const delta=min(.003,max(-.0019,.016*b.s/a.width-.014))
   const grip=mark(m,'hand_r',.231-delta,.065,.729)
   const c=Math.cos(a.angle),d=Math.sin(a.angle)
   const X=a.x+a.width*(grip[0]*d+grip[1]*c),Y=a.y+a.width*(-grip[0]*c+grip[1]*d),Z=a.z+a.height*grip[2]
   const err=hypot(X-handle[0],Y-handle[1],Z-handle[2])
   if(err>.002)o.miss++
   o.peak=max(o.peak,mm(err));o.held++
  }
 }
 return people.map(({b,history})=>({shop:b.type,history}))
}
if(require.main===module){
 const points=frame(),dir=process.argv.find(s=>/^r\d+[a-z]*$/.test(s))
 if(process.argv.includes('--city')){
  const rows=street(dir)
  console.log(JSON.stringify({frame:points,rows},null,2))
  for(const row of rows){
   assert.deepEqual(row.history.map(q=>q.opening),[true,false])
   for(const q of row.history)assert(q.held>=24&&!q.miss)
  }
 }else{
  const rows=[]
  for(const b of sites(dir))for(const opening of [true,false])rows.push(trace(b,opening,process.argv.includes('--delta')?.062:0))
  console.log(JSON.stringify({frame:points,rows},null,2))
  for(const q of rows){
   assert(!q.miss&&!q.empty&&q.deep>=-1&&q.hole<=1&&q.hip<6)
   assert(q.rod>=-2&&q.post>=0&&q.plate>=0)
   assert(Object.values(q.mmRows).every(pair=>pair[1]<=2))
  }
 }
}
module.exports={trace,sites,frame,street}
