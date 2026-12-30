module.exports=async({p,key,wait,shot,log})=>{
 log.visits=[]
 await shot('street')
 const move=async(key,d)=>{
  const start=await p.evaluate(()=>templeStats.eye)
  await p.keyboard.down(key)
  await p.waitForFunction(([x,y,d])=>Math.hypot(templeStats.eye[0]-x,templeStats.eye[1]-y)>=d,[...start.slice(0,2),d],{timeout:Math.ceil(1350+1000*d/2.4)}).catch(()=>{})
  await p.keyboard.up(key)
 }
 for(let i=0;i<=9;i++){
  const b=await p.evaluate(i=>{
   const b=i===8?life.horse:life.eight[i%9]
   life.visit(b)
   return {uid:b.id,s:b.s,set:b.set,name:b.type,shop:b.owner?.name}
  },i)
  await shot('door'+i,490)
  await move('w',(b.set===56?1.88:4.92)*b.s)
  await wait(280);await key('x');await shot('counter'+i,610)
  const hello=await p.evaluate(()=>({talk:life.talk?.uid,activity:life.talk?.activity,visits:life.talk?.visits,greet:life.talk?.greet}))
  if(hello.talk)await key('x')
  await move('s',5.18*b.s)
  await wait(920)
  const state=await p.evaluate(id=>{const a=life.byId.get(id);return {work:a.work,activity:a.activity,greet:a.greet,closest:life.closest?.uid}},b.uid)
  log.visits.push({b,hello,state,received:hello.talk===b.uid})
  console.log('shop',i,b.name,b.uid,hello.talk,state.work)
 }
}
