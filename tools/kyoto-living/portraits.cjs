module.exports=async({p,shot,key,log})=>{
 const fit=(k,v)=>p.locator('#fit-'+k).selectOption(''+v,{force:true,timeout:4000})
 await key('h')
 await fit('motion','静立')
 log.faces=[]
 for(let j=0;j<8;j++){
  await fit('suit',[2,4,5,6].includes(j)?(['ume','asagi','wisteria'][j%3]):j===7?'smith':'rice')
  await fit('portrait',j)
  await p.evaluate(()=>life.fitting.frame(.94,1.546,.02))
  await shot('p'+j,500)
  await p.evaluate(()=>life.fitting.frame(.94,1.546,.95))
  await shot('q'+j,290)
  log.faces.push(await p.evaluate(()=>life.fitting.actor.portrait))
 }
 await p.evaluate(()=>life.fitting.frame(4.15,.93,.86))
 for(const id of ['挑担','泼水','取水','锻打','蹲下','起身']){
  await fit('motion',id)
  for(let i=0;i<3;i++)await shot(id+i,325)
 }
}
