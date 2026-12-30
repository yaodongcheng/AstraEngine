// Compare identical R49 authored schedules, actors, sole vertices and time stamps.
// node tools/kyoto-living/plant-audit.cjs R10003 30 20 [--debug] [--base]
// node tools/kyoto-living/plant-audit.cjs r49/companions2 [--flat]
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
if(require.main===module)os.setPriority(0,19)
const {archived,stats,visible,project}=require('./motion-stride.cjs')
const {humanoid}=require('../kyoto-actor/humanoid.js')
const {columns}=require('../kyoto-actor/columns.js')
const root=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21')
const {min,max,hypot,sin,cos,abs,sqrt,tan}=Math,round=x=>Math.round(x*1000)/1000
function shoes(version,page='京之町.html'){
 const text=fs.readFileSync(path.join(root,version,page),'utf8')
 const tag='const people=await livingRenderer(',i=text.indexOf(tag)+tag.length,j=text.indexOf(',anim)',i)
 assert(i>tag.length&&j>i)
 const {pieces,meshes}=JSON.parse(text.slice(i,j))
 const {v:packed,stride}=meshes.find(o=>o.stride===12)
 const v=new Float32Array(columns(require('node:zlib').gunzipSync(Buffer.from(packed,'base64')),stride,true).buffer)
 // wardrobeTailor changes textile panels only. The two Sole spans are
 // sampled directly from this page, with the shader's exact bone weights.
 return pieces.filter(p=>p.name==='Sole').map(({base,count})=>{
  const start=stride*base,end=start+stride*count
  return {group:v[start]<0?'footL':'footR',v,stride,start,end}
 })
}
const sole=shoes('r49')
assert.deepEqual(sole.map(o=>o.group).sort(),['footL','footR'])
const count=sole.reduce((n,g)=>n+(g.end-g.start)/g.stride,0)
assert.equal(count,2146)
const h=humanoid()
function city(uid,hz=30,seconds=20,version='r49'){
 const file=path.join(root,version,'京之町.html')
 const model=require('./district-map.cjs')(file,true,{craftRows:true,yoke:true,rites:true,sliding:true,parasols:true,bundle:true,shift:true,showers:true})
 const L=model.create(),a=L.trail=L.byId.get(uid)
 const page=fs.readFileSync(file,'utf8').replaceAll('\r','')
 const start=page.indexOf('function wardrobe('),end=page.indexOf('\n}',start)
 assert(start>0&&end>start&&a)
 const wardrobe=Function('return '+page.slice(start,end+2))()(h,true,true,true,true,true,true)
 const rows=[]
 for(let frame=0;frame<hz*seconds;frame++){
  L.tick(1/hz,[a.x,a.y,1.56],10.9,false)
  for(const p of L.near){
   if(!p.rank||hypot(p.x-a.x,p.y-a.y)>8)continue
   const suit=wardrobe.dress(p)
   const {rank,age,sex,carry,cargo,temper,inside,look,work,greet,speech,restWeight}=p
   const inputs={rank,age,sex,carry,cargo,temper,inside:!!inside,look,work,greet,speech,restWeight,
    suit:{prop:suit.prop,yokeProp:suit.yokeProp,yokeBase:suit.yokeBase}}
   for(const k of ['yoke','parasol','station','inspection','exchange','shutter','pack','rite'])
    inputs[k]=p[k]?{...p[k]}:undefined
   rows.push({uid:p.uid,frame,t:L.clock,x:p.x,y:p.y,z:0,width:p.width,height:p.height,angle:p.angle,
    speed:p.speed,stride:p.stride,rate:p.turnRate||0,phase:p.phase,lastTick:p.lastTick,m:p.strength,
    role:p.role,activity:p.activity,tool:suit.tool,cart:!!p.cart,inputs,focus:a===p,
    contacted:true,visible:true,poseLOD:0})
  }
 }
 const route=require('node:crypto').createHash('sha256')
 for(const f of rows)route.update(JSON.stringify([f.uid,f.frame,f.x,f.y,f.angle,f.phase,f.speed,f.m]))
 return {rows,city:{version,hz,seconds,actors:L.actors.length,sha:model.info.sha256,trajectory:route.digest('hex')}}
}
function source(pathname,hz,seconds,flat=false){
 if(/^R\d+$/.test(pathname))return city(pathname,hz,seconds)
 const report=JSON.parse(fs.readFileSync(pathname.endsWith('.json')?pathname:path.join(root,pathname,'report.json'),'utf8'))
 const rows=report.walk.frames
 const query=new URLSearchParams(report.query)
 const observedPlant=query.has('stride')&&query.has('plant')
 for(const f of rows){f.replaySurface=!flat;f.observedPlant=observedPlant}
 return {rows,query:report.query,errors:report.errors,flat,observedPlant}
}
function factory(candidate,version='r49',cartLab=false){
 const base=(version==='tree'?require('./motion.js').livingRig:archived(version)).toString()
 let src=base.replace('return {n,sample,human,','return {peek:a=>groundSamples.get(a),n,sample,human,')
 const hooked=base.includes('plantEnabled&&cache.transfer)plantStep(')
 let helper,cart
 if(candidate){
  if(!hooked)src=install(src)
  if(!hooked||version==='tree')helper=require('./plant-step.js').plantStep
  else{
   const text=fs.readFileSync(path.join(root,version,'京之町.html'),'utf8').replaceAll('\r','')
   const i=text.indexOf('function plantStep('),j=text.indexOf('\n}',i)
   assert(i>0&&j>i)
   helper=Function('return '+text.slice(i,j+2))()
   if(src.includes('plantCart(')){
    const k=text.indexOf('function plantCart('),l=text.indexOf('\n}',k)
    assert(k>0&&l>k)
    cart=Function('return '+text.slice(k,l+2))()
   }
  }
  if(cartLab&&!src.includes('plantCart(')){
   const target='const center=nominal+width*f.Y,side=(s*.103+f.X)*width'
   assert.equal(src.split(target).length,2)
   src=src.replace(target,'if(strideEnabled&&a.cart)plantCart(a,cache,f,s,nominal,c,d,q,plantStep)\n    '+target)
  }
  if(!cart&&src.includes('plantCart('))cart=require('./plant-cart.js').plantCart
 }
 return (anim,human)=>{
  const rig=Function('plantStep','plantCart','return '+src)(helper,cart)(anim,human)
  rig.enableStride(true,candidate);rig.enableFocus(true)
  return rig
 }
}
function install(src){
 const target='const center=nominal+width*f.Y,side=(s*.103+f.X)*width'
 assert.equal(src.split(target).length,2)
 assert(src.includes('feet.pivot||feet.stop<.42?0:1-bound(m/.21)'))
 return src.replace(target,'if(cache.transfer)plantStep(a,cache,f,s,nominal,c,d,q)\n    '+target)
   .replace('feet.pivot||feet.stop<.42?0:1-bound(m/.21)','feet.pivot||feet.stop<.42||feet.transfer&&feet.reset?0:1-bound(m/.21)')
}
function run(rows,make,debug=false){
 let rig
 const result=[]
 project(rows,(...args)=>rig=make(...args),(f,a,m)=>{
  if(!visible(f)){result.push(null);return}
  const state=rig.peek(a)
  const locks=['left','right'].map(k=>{
   const foot=state?.[k]
   if(!foot)return {}
   const {anchor,swing,lift,push,turn,X,Y}=foot
   return {anchor,swing,lift,push,turn,...debug&&{X,Y,stop:state.stop,pivot:state.pivot,reset:state.reset}}
  })
  const sample={m:m.slice(),locks}
  result.push(sample)
 })
 return result
}
function points(f,pose,buff){
 const {m}=pose,c=cos(f.angle),d=sin(f.angle)
 let j=0
 for(const {group,v,stride,start,end} of sole){
  const side=group==='footR'?1:0
  const level=f.replaySurface?f.floor[side]:0,grade=f.replaySurface?tan(f.slope[side]||0):0
  for(let i=start;i<end;i+=stride,j+=3){
   const k=v[i+9]*16,l=v[i+10]*16,w=v[i+11],q=1-w
   const x=v[i],y=v[i+1],z=v[i+2]
   const X=f.width*(q*(x*m[k]+y*m[k+4]+z*m[k+8]+m[k+12])+w*(x*m[l]+y*m[l+4]+z*m[l+8]+m[l+12]))
   const Y=f.width*(q*(x*m[k+1]+y*m[k+5]+z*m[k+9]+m[k+13])+w*(x*m[l+1]+y*m[l+5]+z*m[l+9]+m[l+13]))
   const Z=q*(x*m[k+2]+y*m[k+6]+z*m[k+10]+m[k+14])+w*(x*m[l+2]+y*m[l+6]+z*m[l+10]+m[l+14])
   buff[j]=(f.x+X*d+Y*c)*1000
   buff[j+1]=(f.y-X*c+Y*d)*1000
   buff[j+2]=1000*f.height*(Z-level-y*grade)
  }
 }
}
function state(f,p){
 const rate=abs(f.rate),accel=(f.speed-p.speed)/(f.t-p.t)
 return rate>1.4?(f.speed<.18?'pivot':'corner'):accel>1.7?'start':accel<-1.7?'stop':f.speed<.08?'still':rate>.2?'arc':'walk'
}
function residual(f,m){
 let err=0
 for(const side of [-1,1]){
  const k=16*h.index[side<0?'foot_l':'foot_r']
  const X=f.width*(m[k+12]+side*.103*m[k]+.105*m[k+4])
  const Y=f.width*(m[k+13]+side*.103*m[k+1]+.105*m[k+5])
  const c=cos(f.angle),d=sin(f.angle),[x,y]=f.feet[side>0?1:0]
  err=max(err,1000*hypot(f.x+d*X+c*Y-x,f.y-c*X+d*Y-y))
 }
 return err
}
function mark(m,b,x,y,z){
 const i=16*h.index[b]
 return [0,1,2].map(j=>m[i+12+j]+x*m[i+j]+y*m[i+4+j]+z*m[i+8+j])
}
function ankle(f,m,s){
 const [x,y,z]=mark(m,s>0?'foot_r':'foot_l',s*.103,0,.095),c=cos(f.angle),d=sin(f.angle)
 return [f.x+f.width*(x*d+y*c),f.y+f.width*(y*d-x*c),f.z+f.height*z]
}
function square3(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2}
function compareBody(f,m,n,palm,grip,handles){
 for(const s of [-1,1]){
  const joint=s<0?'hand_l':'hand_r'
  const a=mark(m,joint,s*.264,.069,.739),b=mark(n,joint,s*.264,.069,.739)
  palm.push(1000*sqrt(square3(a,b)))
  if(f.cart){
   // Use the handle target rather than the thumb edge (.264). Handles
   // scale with actor width, with fixed height in cart space.
   for(const [j,skin] of [[0,m],[1,n]]){
    const [x,y,z]=mark(skin,joint,s*.275,.069,.739)
    handles[j].push(1000*hypot((x-s*.223)*f.width,(y-.302)*f.width,z*f.height-.898))
   }
  }
  const rack=f.tool==='pole'
  if(rack?s<0:!['crate','sack','bolt'].includes(f.tool))continue
  const spot=t=>rack?mark(t,'ik_hand_root',.193,.411,1.352):mark(t,'ik_hand_gun',s*.236,.37,1.02)
  const u=spot(m),v=spot(n)
  // Difference of palm-to-prop vectors, so a common torso translation
  // cannot mask a broken attachment or be mistaken for one.
  grip.push(1000*hypot(...a.map((x,i)=>(x-u[i])-(b[i]-v[i]))))
 }
}
function supportRuns(all){
 const runs=[],last=new Map()
 for(const o of all)if(o.n>=128){
  const key=o.uid+o.side
  let r=last.get(key)
  if(!r||r.frame+1!==o.frame){
   r={base:0,revised:0,duration:0,n:0}
   last.set(key,r);runs.push(r)
  }
  r.frame=o.frame;r.duration+=o.dt;r.n++
  r.base+=o.base;r.revised+=o.revised
 }
 return runs.filter(r=>r.duration>=.20&&r.n>=5)
}
function audit(rows,A,B=A,debug=false,limit=8){
 const last=new Map(),all=[],res=[],lows=[[],[]],missing=[0,0],airborne=[0,0],diff=[0,0]
 const actors=new Map()
 const palm=[],grip=[],handles=[[],[]],velocities=[[],[]],own=[[],[]],newSupport=[],loss=[]
 let va=0,pairs=0,unique=0
 let u=new Float64Array(count*3),v=new Float64Array(count*3)
 const make=()=>new Float64Array(count*3)
 for(let i=0;i<rows.length;i++){
  const f=rows[i],a=A[i],b=B[i]
  if(!a||!b)continue
  va++
  compareBody(f,a.m,b.m,palm,grip,handles)
  const l=last.get(f.uid)??{u:make(),v:make()}
  const p=rows[l.row],dt=p?f.t-p.t:0,valid=p&&p.frame+1===f.frame&&dt>0&&dt<=.075
  const err=f.feet?residual(f,f.observedPlant?b.m:a.m):0
  if(f.feet)res.push(err)
  actors.set(f.uid,(actors.get(f.uid)||0)+1)
  if(valid)pairs++
  points(f,a,u);if(a===b)v.set(u);else points(f,b,v)
  const bottom=[Infinity,Infinity],common=[0,0]
  let j=0
  for(const g of sole){
   const k=g.group==='footR'?1:0
   let n=0,base=0,revised=0,n2=0,after=0,near=0,lo=Infinity,hi=Infinity,deep=0
   if(valid)for(const [r,data] of [[0,A],[1,B]]){
    const s=k?1:-1
    velocities[r].push(sqrt(square3(ankle(f,data[i].m,s),ankle(p,data[l.row].m,s)))/dt)
   }
   for(let z=g.start;z<g.end;z+=g.stride,j+=3){
    lo=min(lo,u[j+2]);hi=min(hi,v[j+2])
    if(!valid)continue
    if(max(v[j+2],l.v[j+2])<=limit){
     n2++;after+=(v[j]-l.v[j])**2+(v[j+1]-l.v[j+1])**2
    }
    if(max(u[j+2],l.u[j+2])>limit)continue
    n++
    base+=(u[j]-l.u[j])**2+(u[j+1]-l.u[j+1])**2
    revised+=(v[j]-l.v[j])**2+(v[j+1]-l.v[j+1])**2
    if(max(u[j+2],l.u[j+2])<=3)deep++
    if(max(v[j+2],l.v[j+2])<=limit)near++
   }
   bottom[0]=min(bottom[0],lo);bottom[1]=min(bottom[1],hi)
   common[0]+=n;common[1]+=n2
   if(n)own[0].push(sqrt(base/n))
   if(n2)own[1].push(sqrt(after/n2))
   if(!n&&n2)newSupport.push(sqrt(after/n2))
   if(n&&!n2)loss.push(sqrt(base/n))
   if(!n)continue
   const q=(f.phase+(k?0:.5))%1
   const mode=state(f,p),lock=a.locks[k],before=A[l.row].locks[k]
   all.push({uid:f.uid,frame:f.frame,side:k?'R':'L',t:round(f.t),dt,base:sqrt(base/n),revised:sqrt(revised/n),cart:!!f.cart,
    n,n2,near,deep,q:round(q),lo,hi,mode,err:max(err,l.err),anchor:!!lock.anchor&&!!before.anchor,
    speed:f.speed,m:f.m,rate:f.rate,tool:f.tool,carry:!!f.inputs?.carry,focus:f.focus,
    ...debug&&{lock,before,after:b.locks[k],activity:f.activity}})
  }
  for(const k of [0,1]){
   lows[k].push(bottom[k])
   if(valid&&!common[k])missing[k]++
   if(bottom[k]>limit)airborne[k]++
  }
  for(const bone of ['hand_l','hand_r','ik_hand_gun','ik_hand_root','pelvis']){
   const k=h.index[bone]*16
   for(let r=k;r<k+16;r++)diff[bone==='pelvis'?1:0]=max(diff[bone==='pelvis'?1:0],abs(a.m[r]-b.m[r]))
  }
  if(!last.has(f.uid))unique++
  last.set(f.uid,{row:i,u,v,err});u=l.u;v=l.v
 }
 const report={}
 function add(name,arr){
  if(!arr.length)return
  const results=['base','revised'].map(key=>{
   const values=arr.map(o=>o[key])
   return {...stats(values),sum:round(values.reduce((p,q)=>p+q,0)),over8:values.filter(x=>x>8).length}
  })
  report[name]=results
 }
 add('all',all)
 for(const key of ['walk','start','stop','corner','pivot','arc','still'])add(key,all.filter(o=>o.mode===key))
 add('focus',all.filter(o=>o.focus))
 add('loaded',all.filter(o=>o.carry))
 add('cart',all.filter(o=>o.cart))
 add('onFoot',all.filter(o=>!o.cart))
 add('anchor',all.filter(o=>o.anchor))
 add('3mm128',all.filter(o=>o.deep>=128))
 add('complete',all.filter(o=>o.near===o.n))
 if(res.length)add('matched',all.filter(o=>o.err<.1))
 add('runSum',supportRuns(all))
 const common=all.filter(o=>o.near).length
 return {rows:rows.length,visible:va,unique,actors:Object.fromEntries(actors),pairs,residual:stats(res),missing,airborne,
  deepest:lows.map(list=>list.length?round(list.reduce((a,b)=>min(a,b))):null),diff,common,report,all,
  own:own.map(stats),newSupport:stats(newSupport),loss:stats(loss),ankleSpeed:velocities.map(stats),
  palmShiftMm:stats(palm),gripChangeMm:stats(grip),cartHandleMm:handles.map(stats)}
}
function print(results,options=[]){
 const {all,report,...info}=results
 if(options.includes('--compact'))return console.log(JSON.stringify({...info,report,worst:all.sort((a,b)=>b.revised-a.revised).slice(0,3)}))
 console.log(info)
 for(const [k,[a,b]] of Object.entries(report))console.log(k,a.n,a.p95,a.p99,a.max,a.sum,a.over8,'=>',b.p95,b.p99,b.max,b.sum,b.over8)
 if(options.includes('--json'))console.log(JSON.stringify(report))
 const worst=all.filter(o=>!options.includes('--matched')||o.err<.1)
 const mode=options.find(k=>k.startsWith('mode='))
 const select=mode?worst.filter(o=>o.mode===mode.slice(5)):worst
 const order=options.includes('--regress')?o=>o.revised-o.base:options.includes('--base')?o=>o.base:o=>o.revised
 for(const row of select.sort((a,b)=>order(b)-order(a)).slice(0,options.includes('--debug')?6:12)){
  const {uid,frame,t,side,mode,n,q,lo,hi,speed,m,rate,tool,err,base,revised}=row
  console.log(uid,frame,t,side,mode,n,q,...[lo,hi,speed,m,rate,base,revised,err].map(round),tool)
  if(options.includes('--debug'))console.log(JSON.stringify([row.before,row.lock,row.after],(k,v)=>typeof v==='number'?round(v):v))
 }
}
module.exports={factory,source,run,audit,print,city,shoes}
if(require.main===module){
 const opts=process.argv.slice(2),debug=opts.includes('--debug')
 const {rows,...meta}=source(opts[0]||'R10003',+opts[1]||30,+opts[2]||20,opts.includes('--flat'))
 if(!opts.includes('--compact'))console.log(meta)
 const version=opts.find(k=>k.startsWith('rig='))?.slice(4)||'r49'
 const input=opts.includes('--cart-only')?rows.filter(o=>o.cart):rows
 const A=run(input,factory(false,version),debug),B=opts.includes('--base')?A:run(input,factory(true,version,opts.includes('--cart-lab')),debug)
 const result=audit(input,A,B,debug,opts.includes('--3mm')?3:8)
 if(opts.includes('--compact'))result.meta={...meta,version}
 print(result,opts)
}
