// CPU test of the visible N stream against the round shaft and sliding
// collar. Cloth, canopy and the body are independently checked by wardrobe.
const {groups,h,rig}=require('./motion-bed.cjs'),{wrist}=require('./motion-ledger.cjs')
const {wardrobe}=require('./wardrobe.js'),{stats}=require('./motion-stride.cjs')
const {min,max,abs,hypot,round}=Math
const ward=wardrobe(h,true,true,true,true,true)
rig.enableParasols();rig.bindTools(ward.parts)
const ground=()=>0
const hands=groups.filter(p=>p.group==='handL'||p.group==='handR')
const trace=(m,k,x,y,z)=>[0,1,2].map(i=>m[k+12+i]+x*m[k+i]+y*m[k+4+i]+z*m[k+8+i])
const dist=(x,y)=>1000*hypot(...x.map((u,i)=>u-y[i]))
const mm=x=>round(x*1e6)/1e3
function fingers(m,open,checkLeft){
 const g=16*h.index.ik_hand_root
 const values={handL:[],handR:[]}
 for(const {group,v,start,end,stride} of hands){
  const left=group==='handL'
  if(left&&!checkLeft)continue
  const offset=left?.095+.368*(round(4095*open)/4095):0
  const radius=left?.015:.010
  let gap=Infinity
  for(let i=start;i<end;i+=stride){
   const x=v[i],y=v[i+1],z=v[i+2],k=v[i+9]*16,l=v[i+10]*16,w=v[i+11]
   const val=(q,j)=>m[q+12+j]+x*m[q+j]+y*m[q+4+j]+z*m[q+8+j]
   const world=j=>(1-w)*val(k,j)+w*val(l,j)-m[g+12+j]
   const X=world(0),Y=world(1),Z=world(2),axis=j=>m[g+j]*X+m[g+j+1]*Y+m[g+j+2]*Z
   const d=hypot(axis(0)-.264,axis(8)-.739)-radius
   const cap=left?abs(axis(4)-.069-offset)-.031:0
   gap=min(gap,cap<=0?d:hypot(max(0,d),cap))
  }
  values[group].push(mm(gap))
 }
 return values
}
function measure(id=60300,age=33,city=false,spec={}){
 const a={id,lod:0,age,sex:'女',role:'参拜客',x:0,y:0,z:0,angle:0,width:.91,height:.958,phase:0,speed:0,strength:0,...spec}
 if(!city)a.motion='撑伞'
 const data={},radial={L:[],R:[]}
 let prior
 const add=(k,x)=>(data[k]??=[]).push(x)
 for(let i=0;i<=480;i++){
  const t=i/60,p=a.parasol=rig.parasolDemo(t)
  if(city){
   a.lastTick=t
   a.speed=max(0,min(1.09,(t-2.5)*3.65,(5.71-t)*5))
   a.strength=min(1,a.speed/1.02);a.x+=a.speed/60;a.phase+=a.speed/(1.235*a.width*max(.45,a.strength)*60)
   rig.contacts(a,ground)
  }
  a.suit=ward.dress(a);a.handTool=a.suit.tool
  if(a.handTool!=='parasol')throw Error('missing parasol')
  const m=rig.sample(a,t),g=16*h.index.ik_hand_root,pts=[]
  for(const side of ['l','r']){
   const left=side==='l',k=16*h.index['hand_'+side]
   const hand=trace(m,k,left?-.2335:.2365,.053,left?.7155:.722)
   const object=trace(m,g,.264,.069+(left?.095+.368*round(p.open*4095)/4095:0),.739)
   if(!left||p.open>0&&p.open<1)add('gap'+side,dist(hand,object))
   add('wrist'+side,wrist(m,side));pts.push(hand)
  }
  if(prior)for(const k of [0,1])add(k?'stepR':'stepL',dist(pts[k],prior[k]))
  prior=pts
  if(i%6===0){
   const res=fingers(m,p.open,p.open>0&&p.open<1)
   if(res.handL.length)radial.L.push(res.handL)
   radial.R.push(res.handR)
  }
 }
 const range=a=>[min(...a),max(...a)]
 return {id,age,city,data:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,stats(v)])),
  fingers:Object.fromEntries(Object.entries(radial).map(([k,v])=>[k,v[0].map((_,j)=>range(v.map(row=>row[j])))]))}
}
module.exports={measure,fingers}
if(require.main===module){
 require('node:os').setPriority(0,19)
 const file=require('node:path').resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r36/京之町.html')
 const L=require('./district-map.cjs')(file,true,{craftRows:true,sliding:true,rites:true,yoke:true}).create()
 const rows=[measure()]
 for(const id of [60104,60300,60500,60608,60704,60800,62208]){
  const {age,role,temper,sex,width,height,hat,rank,journey}=L.byId.get('R'+id)
  rows.push(measure(id,age,true,{role,temper,sex,width,height,hat,rank,journey}))
 }
 if(process.argv.includes('--json'))console.log(JSON.stringify(rows,null,2))
 else for(const r of rows)console.log(r.id,r.age,r.city,Object.entries(r.data).map(([k,v])=>k+'='+v.max).join(' '),JSON.stringify(r.fingers))
}
