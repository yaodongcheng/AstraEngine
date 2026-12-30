module.exports=async({p,key,wait,shot,log})=>{
 const fit=(k,v)=>p.selectOption('#fit-'+k,''+v)
 await shot('open')
 log.presets=await p.evaluate(()=>life.ward.presets.map(x=>x.id))
 log.motion=await p.evaluate(()=>life.rig.presets)
 log.suits=[]
 for(const id of log.presets){
  await fit('suit',id)
  await shot(id,160)
  log.suits.push(await p.evaluate(()=>life.fitting.actor.suit))
 }
 await fit('suit','rice')
 for(const [i,button] of ['正面','侧面','背面','近看'].entries()){
  await p.locator('#fitting button',{hasText:button}).click()
  await shot('view'+i)
 }
 for(let j=0;j<5;j++){await fit('expression',j);await shot('emote'+j,480)}
 await key('b');await shot('reply',240)
 await p.locator('#fitting button',{hasText:'正面'}).click()
 await fit('head','suge');await fit('back','pack')
 await p.locator('#fitting button',{hasText:'骨架'}).click()
 await shot('bones')
 await fit('view',2);await shot('weights')
 await p.locator('#fitting button',{hasText:'骨架'}).click()
 await fit('view',1);await shot('material');await fit('view',0)
 await fit('suit','potter')
 for(let i=0;i<=3;i++){await fit('level',i);await shot('level'+i)}
 await fit('level',0)
 await p.mouse.move(650,300);await p.mouse.down();await p.mouse.move(565,325,{steps:8});await p.mouse.up()
 await p.mouse.wheel(0,-124);await shot('drag')
 for(const m of ['行走','搬箱','推车','记账','研药','扫地','称米','展扇','行礼']){
  if(log.motion.includes(m)){
   await fit('motion',m)
   await shot(m,650)
  }
 }
 log.exit=await p.locator('#fitting a').getAttribute('href')
}
