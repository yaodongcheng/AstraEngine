import {counterFollow,aislePositions} from './inside-follow.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('cloth shop without production bench enters through the doorway, screens the curtain and returns',()=>{
 const door=[0,0],b={door,turnIn:[0,.538],counter:[-.8568,2.058],desk:[-.017,1.982],floorZ:.3666,c:1,v:0}
 const free=(x,y)=>y>.46?x<.38:Math.abs(x)<.2
 const a={destination:b,x:b.counter[0],y:b.counter[1],inside:b,transaction:'采购'}
 const eye=[-.112,-1.933,1.71],traces=[]
 const step=counterFollow(()=>({triangles:24,clear:start=>start[1]>.62}),r=>traces.push(r))
 const tick=()=>step(a,eye,1/60,free,()=>true,()=>b.floorZ)
 for(let i=0;i<164;i++){
  const [x,y]=eye
  tick()
  assert(free(...eye))
  assert(Math.hypot(eye[0]-x,eye[1]-y)<.054)
 }
 assert(!b.exchangeDesk)
 assert.equal(traces.length,1)
 assert.deepEqual(traces[0].visible,Array(7).fill(true))
 assert(Math.abs(eye[0]-aislePositions(b).anchor[0])<.01&&eye[1]>.62)
 a.transaction=a.destination=null
 for(let i=0;i<320;i++){
  a.y=Math.max(-3.9,a.y-.021)
  a.x=Math.min(0,a.x+.012)
  tick()
  assert(free(...eye))
 }
 assert(eye[1]<-.54)
 assert.equal(tick(),null)
})
test('after the final exchange wait on the sales floor until the carrier walks out',()=>{
 const step=counterFollow(),eye=[0,-2.1,1.61]
 const b={v:0,c:1,door:[0,0],turnIn:[0,.73],exchangeDesk:{anchor:[1.02,1.79],guest:[1.65,1.79]}}
 const a={x:1.65,y:1.79,inside:b,destination:b,transaction:'送货'}
 const free=(x,y)=>Math.abs(y)>.45||Math.abs(x)<.4
 const tick=()=>step(a,eye,1/60,free,()=>true,()=>0)
 for(let j=0;j<160;j++)tick()
 a.destination=null;a.transaction=null
 for(let j=0;j<96;j++)assert(tick())
 a.activity='出门'
 for(let j=0;j<165;j++){
  a.x=Math.max(0,1.65-j*.02)
  a.y=Math.max(.73,1.79-j*.015)
  assert(tick())
 }
 for(let j=0;j<180;j++){
  a.y-=.02
  assert(tick())
  assert(free(...eye))
 }
 assert(Math.abs(eye[0])<.1&&eye[1]<-.44)
})
test('desk camera enters rotated doorway before lateral steps, follows floor and releases',()=>{
 for(let angle of [0,1.13,Math.PI,-Math.PI/2]){
  const c=Math.cos(angle),v=Math.sin(angle),place=(p,q)=>[p*c+q*v,-p*v+q*c]
  const b={v,c,door:[0,0],turnIn:place(0,.74),exchangeDesk:{anchor:place(1.02,1.83),guest:place(1.67,1.83)}}
  const camera=counterFollow(),a={transaction:'送货',destination:b},eye=[...place(0,-2.49),1.61]
  const clear=(x,y)=>Math.abs(-x*v-y*c)>.26||Math.abs(x*c-y*v)<.48
  let focus
  for(let j=0;j<=210;j++){
   const t=Math.min(1,j/104)
   ;[a.x,a.y]=place(1.67*Math.max(0,2*t-1),1.83*t)
   const was=eye.slice()
   focus=camera(a,eye,1/60,clear,()=>true,()=>.42)
   assert(clear(...eye))
   assert(Math.hypot(eye[0]-was[0],eye[1]-was[1])<.054)
   if(j>=180)assert(Math.hypot(eye[0]-was[0],eye[1]-was[1])<.001)
  }
  assert(eye[2]>2)
  assert(Math.hypot(eye[0]-focus[0],eye[1]-focus[1])>1.12)
  assert(Math.hypot(focus[0]-b.exchangeDesk.anchor[0],focus[1]-b.exchangeDesk.anchor[1])<.05)
  a.transaction=null
  for(let n=0;n<26;n++)focus=camera(a,eye,1/60,clear,()=>true,()=>.42)
  assert.equal(focus,null)
 }
})
