const assert=require('node:assert/strict')
module.exports=async({p,shot,key,log,wait})=>{
 const click=id=>p.locator('#'+id).click({timeout:2700})
 const checks=log.hud=[]
 const check=async(id,visible,invisible,delay=360)=>{
  await shot(id,delay)
  const state=await p.evaluate(ids=>Object.fromEntries(ids.map(id=>{
   const el=document.getElementById(id)
   if(!el)return [id,null]
   const {x,y,width:w,height:h}=el.getBoundingClientRect()
   return [id,{open:!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden',x,y,w,h,text:el.textContent.trim().slice(0,136)}]
  })),visible.concat(invisible))
  checks.push({id,state})
  for(const k of visible){
   assert(state[k]?.open,id+' missing '+k)
   const {x,y,w,h}=state[k]
   assert(x>=-1&&x+w<=1281&&y>=-1&&y+h<=721,id+' clipped '+k)
  }
  for(const k of invisible)assert(!state[k]?.open,id+' showing '+k)
 }
 await check('arrival',['footBar','wayfarer','locator'],['bar','cityStatus'])
 await click('journeyMore')
 await check('options',['bar','walkBack','cityStatus'],['footBar'])
 await key('F2')
 await click('journeyMap')
 await check('map',['guide'],['footBar','wayfarer'])
 await key('Escape')
 await click('journeyBook')
 await check('list',['residents','footBar'],['wayfarer'])
 await p.fill('#findTown','R62208');await key('Enter')
 await click('dismiss')
 await check('follow',['wayfarer','journeyTrack'],['residents'])
 assert.equal(log.frames.at(-1).trail[0],'R62208')
 await click('journeyShop')
 await check('door',['footBar'],['bar','business'])
 await p.keyboard.down('w');await wait(1550);await p.keyboard.up('w')
 await check('ask',['shopPrompt'],['business'])
 await key('x')
 await check('trade',['business','footBar'],['bar','shopPrompt'])
 await key('x');await key('r');await key('h')
 await check('hidden',[],['panel','footBar','business','wayfarer','cityStatus','shopPrompt'])
 await key('h');await key('p')
 await check('stats',['profile','wayfarer'],['bar'])
 await key('p');await key('j')
 await check('next',['wayfarer','footBar'],['bar','business'])
 assert(!log.errors.length)
}
