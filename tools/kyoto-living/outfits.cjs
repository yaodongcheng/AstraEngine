module.exports=async({p,key,shot,log})=>{
 const select=(id,v)=>p.locator('#fit-'+id).selectOption(v,{force:true,timeout:3000})
 const frame=(q,d=3.82,z=.92)=>p.evaluate(([q,d,z])=>life.fitting.frame(d,z,q),[q,d,z])
 await key('h')
 log.costumes=[]
 for(const id of ['nando','kuri','susuki','ai','koke','akane','ume']){
  await select('suit',id)
  await select('motion','静立')
  for(let j=0;j<3;j++){
   await frame([.06,1.46,3.23][j])
   await shot(id+j,240)
  }
  await frame(-.5)
  await select('motion','行走')
  await shot(id+'step',580)
  log.costumes.push(await p.evaluate(()=>life.fitting.actor.suit))
  if(id==='ai'||id==='ume')for(const m of ['正坐','盘坐']){
   await select('motion',m)
   await p.evaluate(()=>{life.fitting.state.age=4})
   await frame(.54,3.12,.64);await shot(id+m,260)
   await frame(-1.37,2.54,.5);await shot(id+m+'side',360)
  }
 }
}
