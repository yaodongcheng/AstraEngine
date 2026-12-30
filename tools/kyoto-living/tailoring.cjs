module.exports=async({p,shot,wait,key,log})=>{
 const fit=(k,v)=>p.selectOption('#fit-'+k,''+v)
 await key('h')
 for(const id of ['rice','ume','asagi','wisteria','mounted','rain','bow','porter']){
  await fitHidden('suit',id)
  const frame=(d,z,q)=>p.evaluate(([d,z,q])=>life.fitting.frame(d,z,q),[d,z,q])
  await fitHidden('motion','静立')
  await frame(3.72,.93,0);await shot(id+'-front')
  await frame(3.72,.93,1.57);await shot(id+'-side')
  await frame(3.72,.93,3.14);await shot(id+'-back')
  await frame(1.05,1.55,.36);await shot(id+'-face')
  if(['rice','porter','ume'].includes(id)){
   await frame(1.16,1.21,.32);await shot(id+'-weave')
   await frame(1.35,1.09,-1.06);await shot(id+'-sleeve')
  }
  await frame(3.85,.93,.68)
  await fitHidden('motion','行走');await shot(id+'-walk',565)
  if(id==='ume'||id==='asagi')for(let i=0;i<4;i++)await shot(id+'-step'+i,116)
 }
 await fitHidden('suit','rice');await p.evaluate(()=>life.fitting.frame(3.91,.94,-.63))
 for(const m of ['记账','扫地','展扇','研药','称米','推车','搬箱']){
  await fitHidden('motion',m);await shot(m,830)
 }
 async function fitHidden(k,v){
  await p.locator('#fit-'+k).selectOption(v,{force:true,timeout:4000})
 }
}
