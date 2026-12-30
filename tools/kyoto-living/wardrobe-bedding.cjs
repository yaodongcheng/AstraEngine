// Compare the same wall-clock samples with the old unrestricted lateral
// skirt lift and a limited fold. Distances here are actor-local metres.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {gunzipSync}=require('node:zlib'),{columns}=require('../kyoto-actor/columns.js')
const {createMeshQuery}=require('@astra/engine/mesh-query')
const {wardrobe,wardrobeTailor,wardrobeDrapeGLSL}=require('./wardrobe.js')
const h=require('../kyoto-actor/humanoid.js').humanoid(),w=wardrobe(h)
const rig=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
rig.bindTools(w.parts);rig.compactLOD()
assert.equal(h.index.root,0)
const folder=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n')
const {pieces}=JSON.parse(fs.readFileSync(path.join(folder,'inputs.json'),'utf8'))
const text=fs.readFileSync(path.join(folder,'四条町人.html'),'utf8')
const marker='const people=await actorRenderer(',offset=text.indexOf(marker)+marker.length
const [body,head]=JSON.parse(text.slice(offset,text.indexOf(',anim)',offset))).meshes
const unpack=(s,n)=>new Float32Array(columns(gunzipSync(Buffer.from(s,'base64')),n,true).buffer)
const cloth=wardrobeTailor(unpack(body.v,12),pieces,2),face=unpack(head.v,18)
const bed=w.parts.find(p=>p.id==='bedding'),part=new Map(w.parts.map(p=>[p.id,p]))
const summary={views:0,presets:0,geometry:[],samples:0,anchored:0,edgeProbes:0,edgeMin:1}
const {abs,min,max,hypot,cos,sin}=Math
function smooth(x,a,b){
 const t=min(1,max(0,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
function placed(id,motion){
 const a={id:32,role:'武士',outfit:id,motion,bedding:!motion,restWeight:1}
 const s=w.dress(a,{weapon:'yari',back:'pack',arms:'kote',tool:'pole',fixture:'anvil'})
 assert(s.bedding&&s.mask&512&&s.selected.fixture==='bedding')
 assert(!s.prop&&!s.tool&&s.hideHair)
 for(const k of ['weapon','back','shoulder','torso','arms','feet','legs','face','neck','tool','sleeves'])assert(!s.selected[k])
 const saved={id:32,role:'武士',outfit:id},before=w.dress(saved)
 saved.bedding=true;w.dress(saved);saved.bedding=false
 assert.deepEqual(before.items,w.dress(saved).items)
}
for(const p of w.presets){
 placed(p.id,'侧卧');placed(p.id)
 summary.presets++
}
for(const blocked of [{exchange:{giver:true,item:'白米',holder:'give'}},{inspection:{item:'白米'}},{station:{kind:'anvil'}}]){
 assert(!w.dress({id:31,bedding:true,...blocked}).bedding)
}
for(const motion of ['静立','观察','正坐','盘坐','打盹'])assert(w.dress({motion},{fixture:'bedding'}).bedding)
for(const [motion,fixture] of [['锻打','anvil'],['坐下','stool'],['起身','stool'],['行走',undefined]]){
 const s=w.dress({motion},{fixture:'bedding'})
 assert.equal(s.selected.fixture,fixture)
 assert(!s.bedding)
}
function testBed({v,i},lod){
 const query=createMeshQuery(v,i,{stride:18}),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(let k=0;k<v.length;k+=18){
  assert.equal(v[k+9],h.index.root)
  assert.equal(v[k+11],0)
  for(let d=0;d<3;d++){lo[d]=min(lo[d],v[k+d]);hi[d]=max(hi[d],v[k+d])}
 }
 const top=(x,y)=>.2*(1-(query.cast([x,y,.2],[x,y,0])?.t??1))
 const height=top(0,.662)
 assert(abs(height-.098)<.001)
 assert(lo[0]>=-.458&&hi[0]<=.458&&lo[1]>=-.903&&hi[1]<=.943&&lo[2]>=0)
 let rays=0,thin=0
 for(let y=-898;y<=939;y+=20)for(let x=-453;x<=453;x+=20){
  const z=top(x*.001,y*.001)
  rays++
  if(z<.010)thin++
 }
 assert.equal(thin,0)
 summary.geometry.push({lod,vertices:v.length/18,triangles:i.length/3,lo,hi,rays,thin,height})
 // 2 mm contact samples over the pillow. Re-query candidate penetrations
 // and nearest contacts at the exact horizontal position below.
 const grid=new Float32Array(201*161)
 for(let y=0;y<=160;y++)for(let x=0;x<=200;x++)grid[y*201+x]=top(.002*x-.2,.502+y*.002)
 return {top,grid}
}
const beds=bed.lods.map(testBed)
const stats={},frames=[]
const pieceNames=new Set(['Kosode','Skirt','Sleeve','Trousers','Tabi','Sole','Wrist','Thumb','Finger','Obi','Collar'])
const load=(id,lod)=>part.get(id).lods[lod].v
const wearable=['kasane','suso','hakama','obi','maru','yui','kushi','queue','short','hige','grey']
const hair=['maru','yui','kushi','queue','short']
const widths=[-.045,0,.089],headSamples={}
for(const lod of [0,1,2])for(const id of ['head',...hair])for(const delta of widths){
 const v=id==='head'?face.slice():load(id,lod).slice()
 for(let k=0;k<v.length;k+=18){
  const x=v[k],y=v[k+1],z=v[k+2]
  v[k]=x*(1+delta)
  if(v[k+8]!==36||y<=.045||z<=1.566)continue
  const weight=smooth(y,.045,.089)*(1-smooth(z,1.625,1.665))
  const lock=sin(288*x+.84*cos(471*x+120*z))+sin(110*x)
  v[k+1]-=weight*(.010+.0017*lock)
  v[k+2]+=weight*(.006+.0024*lock+.004*sin(x*59+(delta>0?7:0)))
 }
 headSamples[[lod,id,delta]]=v
}
function stat(id){
 return stats[id]??={checked:0,matRaw:0,matAfter:0,matMin:Infinity,pillowMin:1,pillowBelow:0,pillowDeep:0,
  preContact:1,preDeep:0,shifted:0,heldShift:0,finalMin:Infinity,widest:0,bottomEdge:0,outside:0}
}
const round=x=>Math.round(x*1e6)*.000001
function test(a,t,label){
 const suit=a.suit=w.dress(a),m=rig.sample(a,t),lod=a.lod
 assert(suit.bedding)
 for(let j=0;j<16;j++)assert(abs(m[j]-(j%5===0?1:0))<1e-6,'Fixture root moved')
 summary.anchored++
 const {grid,top}=beds[lod]
 const current={label,t,lod,min:Infinity,localBounds:[1,-1,1,-1],allBounds:[1,-1,1,-1],worst:{},rawMin:1}
 function inspect(v,stride,start,end,id,delta=0){
  const key=delta?id+'@'+delta:id,s=stat(key)
  let worst=1
  for(let k=start;k<end;k+=stride){
   const part=v[k+8],j=v[k+9]
   if(id==='head'&&![14,15,16].includes(part))continue
   if(part>=33&&part<=35&&j===6)continue
   const x=v[k],y=v[k+1],z=v[k+2],r=j*16,b=v[k+10]*16,mix=v[k+11]
   let X=x*m[r]+y*m[r+4]+z*m[r+8]+m[r+12]
   let Y=x*m[r+1]+y*m[r+5]+z*m[r+9]+m[r+13]
   let Z=x*m[r+2]+y*m[r+6]+z*m[r+10]+m[r+14]
   if(mix){
    X+=mix*(x*m[b]+y*m[b+4]+z*m[b+8]+m[b+12]-X)
    Y+=mix*(x*m[b+1]+y*m[b+5]+z*m[b+9]+m[b+13]-Y)
    Z+=mix*(x*m[b+2]+y*m[b+6]+z*m[b+10]+m[b+14]-Z)
   }
   s.checked++
   current.rawMin=min(current.rawMin,Z)
   s.matMin=min(s.matMin,Z)
   if(Z<.013)s.matRaw++
   if(part>=30&&Z<.033&&z<.95&&(j===1||j>=28&&j<=31||j>=55&&j<=58)){
    if(part===39||part===30&&(j===1||z>.12)){
     const excess=.033-Z,t=min(1,excess/.048),settle=t*t*(3-2*t)
     const dx=x*3.1*excess*settle,dy=(.36-y)*excess*settle
     const step=hypot(dx,dy),factor=1/(1+9*step)
     X+=dx*factor;Y+=dy*factor
     Z=.013+(1-settle)*.02/(1+50*excess)+settle*(.007+.004*cos(36*x+20*z+excess*54))
     s.shifted=max(s.shifted,step);s.heldShift=max(s.heldShift,step*factor)
    }
   }
   if(j!==0)Z=max(.013,Z)
   if(Z<.013)s.matAfter++
   s.finalMin=min(s.finalMin,Z)
   current.min=min(current.min,Z)
   const all=current.allBounds
   all[0]=min(all[0],X);all[1]=max(all[1],X);all[2]=min(all[2],Y);all[3]=max(all[3],Y)
   if(Z>.22)continue
   s.widest=max(s.widest,abs(X));s.bottomEdge=min(s.bottomEdge,Y)
   if(abs(X)>.457||Y<-.902||Y>.942)s.outside++
   const p=current.localBounds
   p[0]=min(p[0],X);p[1]=max(p[1],X);p[2]=min(p[2],Y);p[3]=max(p[3],Y)
   if(abs(X)>.415||abs(Y-.02)>.903){
    summary.edgeProbes++
    summary.edgeMin=min(summary.edgeMin,Z-top(X,Y))
   }
   if(abs(X)>.200||Y<.502||Y>.822)continue
   const rough=Z-grid[Math.round(500*(Y-.502))*201+Math.round(500*(X+.2))]
   if(rough>worst+.004&&rough>.002)continue
   const zTop=top(X,Y)
   s.preContact=min(s.preContact,Z-zTop)
   if(Z-zTop<-.012)s.preDeep++
   if(part===36&&Z<.097){
    const r2=(X/.195)**2+((Y-.662)/.155)**2,push=max(0,.097-.013*r2-Z)
    Z+=push*push/(push+.002)*(1-smooth(r2,.56,.90))
   }
   const d=Z-zTop
   if(d<0)s.pillowBelow++
   if(d<-.012)s.pillowDeep++
   s.pillowMin=min(s.pillowMin,d)
   worst=min(worst,d)
  }
  if(worst<.1)current.worst[key]=min(current.worst[key]??1,round(worst))
 }
 // Union of the visible N panels over all 30 sleeping outfits. Hair and
 // lower garments are sampled separately, never as a single combined suit.
 for(const {name,base,count} of pieces)if(pieceNames.has(name))inspect(cloth,12,base*12,(base+count)*12,name)
 for(const id of ['head',...hair])for(const delta of widths){
  const v=headSamples[[lod,id,delta]]
  inspect(v,18,0,v.length,id,delta)
 }
 for(const id of wearable)if(!hair.includes(id)){
  const v=load(id,lod)
  inspect(v,18,0,v.length,id)
 }
 frames.push(current);summary.samples++
}
for(const lod of [0,1,2]){
 for(let i=0;i<=64;i++)test({id:40,motion:'侧卧',outfit:'ai',lod},i*.25,'workshop')
 for(const restStyle of ['正坐','盘坐'])for(let i=0;i<=10;i++){
  test({id:41,lod,restWeight:1,sleep:1,restStyle,bedding:true,lying:i*.1,outfit:'ume'},i*.28+2,restStyle)
 }
}
summary.checked=Object.values(stats).reduce((n,p)=>n+p.checked,0)
summary.after=Object.values(stats).reduce((n,p)=>n+p.matAfter,0)
summary.pillowDeep=Object.values(stats).reduce((n,p)=>n+p.pillowDeep,0)
summary.preDeep=Object.values(stats).reduce((n,p)=>n+p.preDeep,0)
summary.contact=Object.fromEntries(widths.map(delta=>{
 const get=id=>delta?id+'@'+delta:id
 const phase=frames.filter(f=>f.label==='workshop'&&f.t>=7&&f.t<=9)
 const range=d=>[round(min(...d)),round(max(...d))]
 return [delta,{head:range(phase.map(f=>f.worst[get('head')]??1)),hair:range(phase.flatMap(f=>hair.map(id=>f.worst[get(id)]??1)))}]
}))
summary.bounds=Object.fromEntries(['workshop','正坐','盘坐'].map(label=>{
 const subset=frames.filter(f=>f.label===label)
 const box=(f,k='allBounds')=>[0,1,2,3].map(i=>round((i%2?max:min)(...f.map(v=>v[k][i]))))
 return [label,{full:box(subset),low:box(subset,'localBounds'),end:box(subset.filter(v=>label==='workshop'?v.t>=7&&v.t<=9:v.t>=4.79))}]
}))
const result={scope:'N neutral head shell and ear mesh, hairline motion and three width offsets. No face profiles. Current 16 second poses in local space. Reference is the fully spread bed, not the moving pillow or rolled edges. Mat clearance compares z=.013. Low bounds count vertices under .22. Pillow uses 2mm lookup and exact ray tests for close candidates. Contact stats combine variants. No self-collision, room clearance, GPU or screen validation.',summary,stats,frames,drape:wardrobeDrapeGLSL()}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{console.log(summary);console.table(Object.entries(stats).map(([id,s])=>({id,raw:round(s.matMin),lowest:round(s.finalMin),pillow:round(s.pillowMin),deep:s.pillowDeep,shift:round(s.shifted),held:round(s.heldShift),width:round(s.widest),outside:s.outside})))}
assert.equal(summary.after,0)
assert.equal(summary.pillowDeep,0)
assert(summary.edgeMin>=0)
