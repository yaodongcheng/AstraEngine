// CPU checks against an actual Kyoto page. No animation, cloth or render proof.
const assert=require('node:assert/strict'),path=require('node:path')
const args=process.argv.slice(2),file=args.find(s=>!s.startsWith('--'))||
 path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r29/京之町.html')
const W=require('./district-map.cjs')(file,args.includes('--embedded'),{
 sliding:args.includes('--sliding'),craftRows:args.includes('--craftRows'),rites:true})
const L=W.create(),focus=args.includes('--monk')?'R61902':'R60003'
const fps=Number(args.find(s=>s.startsWith('--hz='))?.slice(5)||30),dt=1/fps
const ids=['R60003','R60204','R61902'],actors=()=>ids.map(id=>L.byId.get(id))
const report={...W.info,fps,focus,events:[],issues:[]},states={},seen=new Set()
const check=(ok,...args)=>{if(!ok&&report.issues.length<12)report.issues.push(args)}
const round=n=>Math.round(n*1000)/1000
const tick=(h=10.9)=>{
 const a=L.trail=L.byId.get(focus)
 L.tick(dt,[a.x-1.6,a.y,1.56],h,false)
}
const facing=(a,x,y)=>Math.cos(a.angle-Math.atan2(y-a.y,x-a.x))
const copy=()=>JSON.stringify(L.snapshot())
const prior=new Map(),marks={}
const idle=new Int32Array(new SharedArrayBuffer(4))
let gap
for(let n=0;n<fps*75;n++){
 tick()
 if(n&&n%(fps*20)===0)Atomics.wait(idle,0,0,95)
 for(const a of actors()){
  const k=a.rite,type=k?.kind||a.riteQueued&&'wait'||a.action
  if(prior.get(a.uid)!==type){
   report.events.push([round(L.clock),a.uid,type,round(a.x),round(a.y)])
   prior.set(a.uid,type)
  }
  if(!k)continue
  check(a.activity==='参拜'&&a.action==='参拜'&&a.speed<.07&&a.greet<.01&&!a.carry&&!a.path.length&&W.free(a.x,a.y),'overlap',a.uid)
  if(k.kind==='chant'){
   check(a.uid===ids[2]&&a.role==='僧侣'&&a.journey.site==='天龙寺'&&facing(a,...a.journey.hall)>.999,'chant',a.uid)
  }else{
   const b=L.byId.get(k.peer)
   check(b.rite?.peer===a.uid&&b.rite.elapsed===k.elapsed&&b.rite.duration===k.duration&&k.duration===3,'peer',a.uid)
   gap=Math.hypot(a.x-b.x,a.y-b.y)
   check(a.journey.site==='祇园社'&&gap>1.2&&gap<2.66&&(!k.elapsed||facing(a,b.x,b.y)>.999),'bow',a.uid)
  }
  if(k.elapsed>0)marks[k.kind]??=round(L.clock)
  if(k.elapsed>=1&&!states[k.kind])states[k.kind]=copy()
 }
 for(const f of L.failures)if(!seen.has(f)){seen.add(f);check(!ids.includes(f.uid),'route',f)}
 if(L.info.chants&&L.info.salutes&&actors().every(a=>a.action==='返店歇脚'))break
}
Object.assign(report,{marks,gap:round(gap),chants:L.info.chants,salutes:L.info.salutes,blocked:L.info.blocked,noRoute:L.info.noRoute,failures:[...seen].slice(0,3)})
for(const kind of ['bow','chant']){
 if(!states[kind]){check(false,'missing',kind);continue}
 const index=kind==='chant'?2:0
 const read=()=>{L.restore(JSON.parse(states[kind]));return actors()[index]}
 const a=read(),at=a.rite.elapsed
 tick()
 check(Math.abs(a.rite.elapsed-at-dt)<.0001,'restore',kind)
 const bad=JSON.parse(states[kind]),target=bad.actors.find(row=>row.uid===a.uid)
 if(kind==='bow')target.rite.peer=ids[2]
 else target.rite.duration=240
 assert.throws(()=>L.restore(bad),/参拜/)
 check(L.byId.get(a.uid)===a,'invalid save consumed',kind)
 read()
 tick(21)
 check(!actors()[index].rite&&(index!==0||!actors()[1].rite),'time change',kind)
 const q=read()
 L.fire=[q.x+2,q.y]
 tick()
 check(!q.rite&&(index!==0||!actors()[1].rite),'fire',kind)
 const speaker=read()
 L.trail=null;L.observer=false
 L.chat={person:speaker,since:L.clock,end:L.clock+2}
 L.tick(dt,[speaker.x+1,speaker.y,1.56],10.9,false)
 check(!speaker.rite&&(index!==0||!actors()[1].rite)&&speaker.activity==='应答','greeting',kind)
 W.network.rites=false
 const plain=W.create()
 plain.restore(JSON.parse(states[kind]))
 check(!plain.actors.some(a=>a.rite||a.riteQueued)&&plain.actors.length===1705,'disabled',kind)
 W.network.rites=true
}
console.log(JSON.stringify(report))
assert.deepEqual(report.issues,[])
