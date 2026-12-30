// R62208 profile read from the district, with the same wardrobe resolver.
// Fixed 60 Hz articulation and transfer test, independent of the city clock.
require('node:os').setPriority(0,19)
const assert=require('node:assert/strict'),{stats}=require('./motion-stride.cjs')
const h=require('../kyoto-actor/humanoid.js').humanoid()
const r=require('./motion.js').livingRig(require('@astra/engine/animation'),h)
const ward=require('./wardrobe.js').wardrobe(h,true,true,true,true,true,true)
const {hypot,PI,acos,abs}=Math
function at(m,name,x,y,z){
 const i=h.index[name]*16
 if(z==null){x=-h.bind[i+12];y=-h.bind[i+13];z=-h.bind[i+14]}
 return [0,1,2].map(j=>m[i+12+j]+m[i+j]*x+m[i+4+j]*y+m[i+8+j]*z)
}
const dist=(a,b)=>hypot(...a.map((u,i)=>u-b[i]))
const a={id:62208,uid:'R62208',sex:'女',role:'町人',face:2,age:51,width:.878,height:1.003,temper:'寡言',stride:1.2765097222222221,color:[.195,.182,.26],rank:2,name:'山下阿绢',activity:'整理行装',x:0,y:0,z:0,angle:0,speed:0,phase:.4,lod:0,poseLOD:0,strength:0,parasol:{phase:'folded',open:0,elapsed:0,duration:0,stowed:true,back:1}}
function sample(phase,t,duration,clock,floor=0){
 a.pack={phase,item:'细绢',elapsed:t,duration,anchor:[.51,0,floor],yaw:0}
 a.purchaseItem=(phase==='worn'||(phase==='store'&&t>=.96))?null:'细绢'
 a.suit=ward.dress(a);a.handTool=a.suit.tool;a.lastTick=clock
 const m=r.sample(a,clock)
 const el=at(m,'lowerarm_r'),wr=at(m,'hand_r'),the=at(m,'middle_01_r')
 const wrist=acos(el.reduce((u,v,i)=>u+(wr[i]-v)*(the[i]-wr[i]),0)/dist(el,wr)/dist(wr,the))*180/PI
 return {m,wrist}
}

const {groups}=require('./motion-bed.cjs')
const {max,min,round}=Math
const mm=v=>round(v*1e6)/1e3
// Penetration of a skinned N vertex into the three broadcloth cylinders.
// The wooden plugs and ties are outside this test; wardrobe-bundle.cjs
// samples contacts against the complete meshes on the city route.
function intersect(m){
 const b=h.index.ik_hand_gun*16
 const result={}
 for(const {v,start,end,stride,group} of groups){
  if(!/arm|hand|leg/.test(group))continue
  let worst=result[group]||0
  for(let i=start;i<end;i+=stride){
    const x=v[i],y=v[i+1],z=v[i+2],j=16*v[i+9],k=16*v[i+10],f=v[i+11],e=1-f
    const X=e*(m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12])+f*(m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12])-m[b+12]
    const Y=e*(m[j+1]*x+m[j+5]*y+m[j+9]*z+m[j+13])+f*(m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13])-m[b+13]
    const Z=e*(m[j+2]*x+m[j+6]*y+m[j+10]*z+m[j+14])+f*(m[k+2]*x+m[k+6]*y+m[k+10]*z+m[k+14])-m[b+14]
    const u=(m[b]*X+m[b+1]*Y+m[b+2]*Z)/(m[b]**2+m[b+1]**2+m[b+2]**2)
    if(abs(u)>.207)continue
    const y1=(m[b+4]*X+m[b+5]*Y+m[b+6]*Z)/(m[b+4]**2+m[b+5]**2+m[b+6]**2)
    const z1=(m[b+8]*X+m[b+9]*Y+m[b+10]*Z)/(m[b+8]**2+m[b+9]**2+m[b+10]**2)
    const d=min(hypot(y1-.307,z1-.98),hypot(y1-.422,z1-.98),hypot(y1-.36,z1-1.076))
    worst=max(worst,min(.207-abs(u),.058-d))
  }
  if(worst>0)result[group]=worst
 }
 return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,mm(v)]))
}

const results={}
let tick=0
function add(section,key,v){
 const bins=results[section]??={}
 ;(bins[key]??=[]).push(v)
}
function survey(phase,duration,floor=0){
 let prior
 const n=round(duration*60),section=phase+(floor?'@'+floor:'')
 for(let i=0;i<=n;i++){
  const t=duration*i/n,u=i/n
  const worn=['take','opening','walk','closing','stow'].includes(phase)
  const back=phase==='take'?1-u:phase==='stow'?u:1
  a.speed=phase==='walk'?1.12:0;a.strength=+(a.speed>0)
  if(a.speed)a.phase+=1/n
  a.parasol=phase==='opening'?r.parasolDemo(.75+t):phase==='walk'?r.parasolDemo(3+t):
   phase==='closing'?r.parasolDemo(5.78+t):{phase:'folded',stowed:back===1,open:0,back}
  const q=sample(worn?'worn':phase,t,duration,tick++/60,floor)
  const m=q.m
  const slots=a.suit.items
  const delivered=phase==='store'&&t>=.96
  assert.equal(slots.filter(k=>k==='bolt').length,+!delivered)
  assert.equal(slots.filter(k=>k==='parasol').length,1)
  add(section,'wristRdeg',q.wrist)
  const palms=[]
  for(const s of [-1,1]){
   const name=s<0?'hand_l':'hand_r',p=at(m,name,s*.264,.069,.739)
   palms.push(p)
   if(prior)add(section,'stepMM',1000*dist(p,prior[s<0?0:1]))
   if(!worn&&(phase==='store'?t<=.96:phase==='unfasten'?u>=.4:u<=.6)){
    const obj=at(m,'ik_hand_gun',s*.236,.37,1.02)
    add(section,'rollGripMM',1000*dist(p,obj))
   }
   const runner=phase==='opening'?u:phase==='closing'?1-u:0
   if((s>0&&(phase==='walk'||phase==='opening'||phase==='closing'))||(s<0&&runner>=.25&&runner<=.76)){
    const hand=at(m,name,s<0?-.2335:.2365,.053,s<0?.7155:.722)
    const axis=at(m,'ik_hand_root',.264,.069+(s<0?.095+.368*a.parasol.open:0),.739)
    add(section,'handleMM',1000*dist(hand,axis))
   }
   if(phase==='store'){
    const foot=at(m,s<0?'foot_l':'foot_r',s*.103,.105,0)
    add(section,'floorMM',1000*abs(foot[2]))
    if(t>=.92){
     for(const v of [[0,.37,1.02],[s*.207,.307,.98],[s*.207,.36,1.076]]){
      const [x,y,z]=at(m,'ik_hand_gun',...v)
      add(section,'transferMM',1000*dist([x*a.width,y*a.width,z*a.height],[v[0],.51+v[1]-.37,floor+.1+v[2]-1.02]))
     }
    }
   }
  }
  if(!delivered){
   const hits=intersect(m)
   add(section,'cylinderMM',max(0,...Object.values(hits)))
  }
  prior=palms
 }
}
for(const [phase,d] of [['fasten',1.45],['take',1.2],['opening',1.68],['walk',1],['closing',1.32],['stow',1.2],['unfasten',1.45]])survey(phase,d)
for(const dz of [0,.0615,.3666])survey('store',1.5,dz)
for(let i=0;i<=60;i++){
 a.parasol=r.parasolDemo(.75+1.68*(.25+.51*i/60))
 for(let k=0;k<36;k++){
  const {m}=sample('worn',0,1,20+k*.11)
  for(const s of [-1,1]){
   const p=at(m,s<0?'hand_l':'hand_r',s<0?-.2335:.2365,.053,s<0?.7155:.722)
   const axis=at(m,'ik_hand_root',.264,.069+(s<0?.095+.368*a.parasol.open:0),.739)
   add('runner','handleMM',1000*dist(p,axis))
  }
 }
}
for(const [key,group] of Object.entries(results)){
 for(const k in group){
  if(/^(handle|transfer|floor|rollGrip)MM$/.test(k))assert(max(...group[k])<.001,key+' '+k)
  group[k]=stats(group[k])
 }
 if(!process.argv.includes('--json'))console.log(key,(group.wristRdeg??group.handleMM).n,Object.entries(group).map(([k,v])=>k+'='+v.max).join(' '))
}
if(process.argv.includes('--json'))console.log(JSON.stringify(results,null,2))
