// Optional walking commissions. The ordinary counter owns every item,
// reservation and exchange. The book only witnesses committed transactions.
export function merchantErrands(sim,walkingBill){
 if(sim.commissions)return sim.commissions
 const {tick,reset,snapshot,restore,offer,trade}=sim
 const plans=[],records=new Map()
 let active=null,notice=null,guideKey=null,directions=null
 const build=(id,title,indices,names,items,story)=>{
  const stores=indices.map(i=>sim.eight[i])
  if(!stores.every((b,i)=>b&&b.type===names[i]))return
  const legs=items.map((item,i)=>({item,from:stores[i],to:stores[(i+1)%stores.length]}))
  if(legs.some(l=>l.from.partner!==l.to||l.from.item!==l.item))return
  const issuer=stores[0],route=stores.map(b=>b.type).concat(issuer.type).join(' → ')
  plans.push({id,title,issuer,route,legs,story})
 }
 build('greens','阿菊的早市',[7,0,1],['青物','米铺','座'],['青菜','白米'],{
  offer:'宗兵卫等着这篮菜。到了米铺，再替他送袋米去新九郎处，回来告诉我一声。',
  send:['菜刚理好，趁着新鲜送去米铺吧。','青菜收下了。新九郎要的米也备好了，劳您再走一趟。'],
  enroute:['宗兵卫在街那头的米铺，菜交给他就好。','请把这袋白米交给座里的新九郎。'],
  receive:['是阿菊家的菜吧？我这就收下。','宗兵卫让您送米来啦？放这儿吧。'],
  reply:'米已收妥。烦您过街告诉阿菊，两家都收到了。',
  report:'宗兵卫收了菜，新九郎也拿到了米？来，我给您盖个印。',
  done:'早市那趟真多亏了您，菜和米都送到了。'
 })
 build('fan','弥七的回礼',[4,5,6],['纸扇铺','药铺','旅宿'],['折扇','香囊','草鞋'],{
  offer:'帮我送把扇子给宗久吧。他有香囊托给旅宿，阿松还给我留了一双草鞋。',
  send:['这把折扇是给药铺宗久的，路上别压坏了。','扇子收妥了。阿松订的香囊也好了，劳您送去旅宿。','香囊到了，正好。把这双草鞋带给纸扇铺的弥七吧。'],
  enroute:['折扇请交给药铺宗久。','旅宿的阿松等着这份香囊。','这双鞋照弥七的脚做的，别送错铺子了。'],
  receive:['弥七送来的折扇？我瞧瞧。','这是宗久包好的香囊吧？辛苦了。','是阿松留给我的草鞋吧？劳您跑了这一圈。'],
  report:'扇子送到了，香囊也交了。这双鞋正合脚，来盖个印吧。',
  done:'阿松那双草鞋穿着轻快。上次您跑的这一圈，我还记得。'
 })
 const present=p=>sim.mode==='life'&&p.legs.every(l=>l.from.owner&&l.to.owner)
 const whole=n=>Number.isSafeInteger(n)&&n>=0
 const serial=(b,k)=>b.memory[k]||0
 const carried=(q,l)=>q&&q.qty===1&&q.item===l.item&&q.fromUid===l.from.id&&q.targetUid===l.to.id
 const supplied=l=>(l.from.lots[l.item]||0)+l.from.reserve
 // Protect just the last unit, without subtracting from the shelf or
 // creating a parallel inventory. Only future pickups of an accepted
 // trip are eligible. A parcel being carried has already left the store.
 function reserved(b){
  if(!active||!b)return false
  const first=records.get(active.id).steps.length
  for(let i=first;i<active.legs.length;i++){
   const l=active.legs[i]
   if(b===l.from)return supplied(l)===1
  }
  return false
 }
 function unavailable(b){
  const e=b.owner?.exchange
  if(e?.giver&&!e.committed&&e.item===b.item)return true
  const a=b.holdUid&&sim.byId.get(b.holdUid),f=a?.haul
  return f?.held===b.id&&f.to===b.id&&f.until>sim.clock&&!a.carry
 }
 function reservedReason(kind,a){
  if(!active||kind!=='take'&&kind!=='buy'||!reserved(a?.biz))return ''
  const r=records.get(active.id)
  return kind==='take'&&phase(active,r)==='take'&&active.legs[r.steps.length].from===a.biz
   ?'':'最后一份'+a.biz.item+'已留给「'+active.title+'」'
 }
 const open=b=>sim.hourNow>=b.open&&sim.hourNow<b.close&&b.owner?.open
 const threatened=b=>sim.fire&&Math.hypot(b.x-sim.fire[0],b.y-sim.fire[1])<28
 const phase=(p,r)=>!r?'offer':r.seal!==null?'done':r.steps.length===p.legs.length&&r.steps.at(-1)?.end!=null?'report':
  r.steps.at(-1)?.end===null?'deliver':'take'
 const finished=r=>r?r.steps.filter(s=>s.end!==null).length:0
 const blank=()=>({canRelease:false,active:false,phase:'idle',id:null,title:'',item:'',name:'',target:'',targetUid:null,button:'',reason:'',line:'',hint:'',ok:false,done:0,total:0,seal:null})
 function list(){
  return plans.filter(present).map(p=>{
   const r=records.get(p.id),b=p.issuer
   return {id:p.id,title:p.title,issuerUid:b.id,issuer:b.type,issuerName:b.owner.name,route:p.route,
    phase:phase(p,r),done:finished(r),total:p.legs.length,seal:r?.seal??null,active:active===p,
    open:Math.max(...p.legs.map(l=>l.from.open),p.legs.at(-1).to.open),
    close:Math.min(...p.legs.map(l=>l.from.close),p.legs.at(-1).to.close),
    receipts:(r?.steps||[]).map((s,i)=>({item:p.legs[i].item,from:p.legs[i].from.type,to:p.legs[i].to.type,
     take:s.take,end:s.end,receipt:s.end===null?null:s.before+1}))}
  })
 }
 function problem(p,stage,leg){
  if(stage==='done')return ''
  if(sim.basket.pending)return '正在交接'
  if(stage!=='deliver'&&sim.basket.parcel)return '先送完手里的'+sim.basket.parcel.item
  if(stage==='offer'||stage==='take'){
   for(const l of stage==='offer'?p.legs:[leg]){
    for(const b of [l.from,l.to]){
     if(threatened(b))return b.type+'附近有火警，先到安全处'
     if(!open(b))return b.type+'已歇业，'+b.open+' 时开门'
    }
    if(!supplied(l))return l.from.type+'暂缺'+l.item
    if(stage==='offer'&&supplied(l)===1&&unavailable(l.from))return l.from.type+'的'+l.item+'已有客人预订'
    if(l.to.stock>=99)return l.to.type+'货架已满'
   }
  }
  return ''
 }
 function status(a=sim.talk){
  const p=active||plans.find(p=>p.issuer.owner===a)
  if(!p||!present(p))return blank()
  const r=records.get(p.id),stage=phase(p,r),n=finished(r),leg=p.legs[n]
  const b=stage==='deliver'?leg.to:stage==='take'?leg.from:p.issuer
  const to=b.owner,here=a===to,method=stage==='take'||stage==='deliver'?stage:null
  const {story}=p
  let line='',hint='',button='',reason=problem(p,stage,leg)
  if(stage==='offer'){
   button='接下差事';line=story.offer;hint=p.route
  }else if(stage==='take'){
   if(here)line=story.send[n]
   hint='找'+b.type+'的'+to.name+'取'+leg.item+'　U'
  }else if(stage==='deliver'){
   if(here)line=story.receive[n]
   else if(a===leg.from.owner)line=story.enroute[n]
   hint='把'+leg.item+'交给'+b.type+'的'+to.name+'　O'
   if(!carried(sim.basket.parcel,leg))reason='托物与差事不符'
  }else if(stage==='report'){
   if(here)line=story.report
   else if(a===p.legs.at(-1).to.owner)line=story.reply||''
   button='回话领印';hint='向'+b.type+'的'+to.name+'回话领印'
  }else{
   if(here)line=story.done
   hint='已盖印 · '+p.title
  }
  if(stage!=='done'&&!reason){
   if(threatened(b))reason=b.type+'附近有火警，先到安全处'
   else if(!open(b))reason=b.type+'已歇业，'+b.open+' 时开门'
   else if(here){
    const q=offer(to)
    reason=(method?q[method]:q).reason
   }
  }
  if(!here)button=''
  if(sim.basket.parcel&&stage!=='deliver'||reason&&(stage==='offer'||stage==='take')&&
     (reason.includes('暂缺')||reason.includes('预订')))line=''
  return {id:p.id,title:p.title,phase:stage,total:p.legs.length,done:n,seal:r?.seal??null,item:leg?.item||'',
   target:b.type,targetUid:b.id,name:to.name,issuerUid:p.issuer.id,ok:stage!=='done'&&here&&!reason,button,
   line,hint,reason,route:p.route,active:active===p,
   canRelease:active===p&&!sim.basket.pending&&stage!=='report'}
 }
 // Scalar copies in the issuer's normal memory survive an intervening
 // session with this optional module disabled. No nested live references.
 function store(p,r){
  records.set(p.id,r)
  p.issuer.memory.errandNote=JSON.stringify(r)
 }
 function act(){
  const a=sim.talk,q=status(a)
  if(!q.ok||!q.button)return {ok:false,reason:q.reason||(q.phase==='done'?'已经领过印了':'请先找委托人回话')}
  const p=plans.find(p=>p.id===q.id)
  if(q.phase==='offer'){
   active=p
   store(p,{id:p.id,start:sim.clock,steps:[],seal:null,credit:0})
   a.replyTime=0
   return notice={ok:true,reason:'已接下 · '+p.title,time:sim.clock,id:p.id}
  }
  if(q.phase!=='report'||p!==active)return {ok:false,reason:'还有托物没送到'}
  const r=records.get(p.id),m=p.issuer.memory
  // A stamp is a one-off relationship credit only. Delivered goods have
  // already been received and accounted for by the core trade.
  r.seal=sim.clock;r.credit=m.trust<99?1:0;m.trust+=r.credit
  m.errandStamp=r.seal
  store(p,r);active=null;a.replyTime=0
  return notice={ok:true,id:p.id,time:r.seal,credit:r.credit,reason:'已盖印 · '+p.title+(r.credit?'　往来 +1':'　往来已满')}
 }
 function release(){
  if(!active||sim.basket.pending)return {ok:false,reason:active?'交接完毕后才可撤下差事':'没有进行中的差事'}
  if(phase(active,records.get(active.id))==='report')return {ok:false,reason:'都送到了，回去领印吧'}
  delete active.issuer.memory.errandNote
  records.delete(active.id);active=null
  return notice={ok:true,reason:'已撤下差事，已交付不退'+(sim.basket.parcel?'，在手托物仍须送达':''),time:sim.clock}
 }
 function guide(eye,yaw){
  if(!active)return null
  const r=records.get(active.id),stage=phase(active,r),leg=active.legs[finished(r)]
  if(sim.basket.parcel&&stage!=='deliver')return null
  const dest=stage==='deliver'?leg.to:stage==='report'?active.issuer:leg.from
  const src=stage==='deliver'?leg.from:stage==='report'?active.legs.at(-1).to:null
  const key=active.id+stage+dest.id
  if(key!==guideKey){guideKey=key;directions=walkingBill(src===dest?null:src,dest)}
  return {...directions.guide(eye,yaw),targetUid:dest.id,target:dest.type,name:dest.owner.name}
 }
 function observe(p,j,prior){
  const {last,parcel}=sim.basket
  if(!last||!last.ok||last.uid!==j.uid||last.kind!==j.kind||last.start!==j.start||last.time!==sim.clock)return
  const r=records.get(p.id),n=finished(r),l=p.legs[n]
  if(!l||last.item!==l.item||phase(p,r)!==j.kind)return
  if(j.kind==='take'){
   if(prior||j.uid!==l.from.id||!carried(parcel,l))return
   r.steps.push({take:sim.clock,end:null,before:sim.info.playerDeliveries,sent:serial(l.from,'sent'),
    done:serial(l.from,'done'),received:serial(l.to,'received')})
  }else{
   const s=r.steps[n]
   if(parcel||!carried(prior,l)||j.uid!==l.to.id||sim.info.playerDeliveries!==s.before+1)return
   s.end=sim.clock
  }
  store(p,r)
  notice={ok:true,id:p.id,time:sim.clock,reason:last.reason}
 }
 function read(save){
  const sheet=save?.commissions,next=new Map()
  const fail=()=>{throw Error('差事记录与商家回执不符')}
  if(sheet&&(sheet.version!==1||!Array.isArray(sheet.rows)||sheet.rows.length>plans.length))fail()
  let current=null
  const delivered=save?.counters?.playerDeliveries
  const memory=b=>save.shops.find(v=>v[0]===b.id)?.[11]
  const validTime=(v,t)=>Number.isFinite(v)&&v>=t&&v<=save.clock
  for(const p of plans){
   const m=memory(p.issuer),note=m?.errandNote
   if(note===undefined){
    if(m?.errandStamp!==undefined)fail()
    continue
   }
   if(typeof note!=='string'||note.length>1536||save.mode!=='life'||!whole(delivered))fail()
   let r
   try{r=JSON.parse(note)}catch{fail()}
   if(!r||r.id!==p.id||m.errandStamp!==undefined&&m.errandStamp!==r.seal||
      sheet&&JSON.stringify(sheet.rows.find(v=>v?.id===p.id))!==note||
      !validTime(r.start,0)||!Array.isArray(r.steps)||r.steps.length>p.legs.length||
      !p.legs.every(l=>save.actors.some(a=>a.uid===l.from.id)&&save.actors.some(a=>a.uid===l.to.id)))fail()
   let time=r.start,ordinal=0
   for(const [i,s] of r.steps.entries()){
    const l=p.legs[i],src=memory(l.from),dst=memory(l.to)
    if(!s||!src||!dst||!validTime(s.take,time)||![s.before,s.sent,s.done,s.received].every(whole)||
       !s.sent||s.sent>9999||s.done>9999||s.received>9999||!(src.sent>=s.sent)||
       s.before<ordinal||s.before>delivered)fail()
    // A user may have completed the delivery with the optional book off.
    // Only reconcile it if the old, single-parcel ledger proves receipt.
    const booked=s.before<delivered&&src.done>=Math.min(9999,s.done+1)&&dst.received>=Math.min(9999,s.received+1)
    if(s.end===null&&!sheet&&booked){s.end=save.clock;s.reconciled=true}
    if(s.end===null){
     if(i!==r.steps.length-1||delivered!==s.before||!carried(save.basket?.parcel,l))fail()
    }else{
     if(!booked||!validTime(s.end,s.take))fail()
     time=s.end;ordinal=s.before+1
    }
   }
   if(r.seal===null){
    if(current||r.credit!==0)fail()
    current=p
   }else if(!validTime(r.seal,time)||finished(r)!==p.legs.length||
     ![0,1].includes(r.credit)||!whole(m.trust)||m.trust<r.credit)fail()
   next.set(p.id,r)
  }
  if(sheet&&(sheet.rows.length!==next.size||sheet.active!==(current?.id??null)))fail()
  return {next,current}
 }
 function clear(){
  records.clear();active=notice=guideKey=directions=null
 }
 // Keep the original offer fields and transaction timing. The talk strip
 // and lip cues both read the same speaker's line.
 sim.offer=function(a=sim.talk){
  const base=offer(a)
  if(base.ok&&active){
   for(const kind of ['buy','take']){
    const reason=base[kind].ok&&reservedReason(kind,a)
    if(reason)base[kind]={ok:false,reason}
   }
  }
  if(a&&a===sim.talk&&!sim.basket.pending){
   const line=status(a).line
   if(line)base.line=line
  }
  return base
 }
 sim.trade=function(kind,a=sim.talk){
  const reason=reservedReason(kind,a)
  return reason?{ok:false,kind,reason}:trade(kind,a)
 }
 sim.tick=function(...args){
  const j=active&&sim.basket.pending,prior=j&&sim.basket.parcel
  const result=tick(...args)
  if(j&&sim.basket.pending!==j&&(j.kind==='take'||j.kind==='deliver'))observe(active,j,prior)
  return result
 }
 sim.snapshot=function(){
  const save=snapshot()
  save.commissions={version:1,active:active?.id??null,rows:Array.from(records.values(),r=>JSON.parse(JSON.stringify(r)))}
  return save
 }
 sim.restore=function(save){
  const book=read(save)
  const result=restore(save)
  clear();active=book.current
  for(const p of plans)if(book.next.has(p.id))store(p,book.next.get(p.id))
  return result
 }
 sim.reset=function(...args){
  const result=reset(...args)
  clear()
  return result
 }
 if(plans.some(p=>p.issuer.memory?.errandNote!==undefined)){
  const book=read(snapshot())
  active=book.current
  for(const p of plans)if(book.next.has(p.id))store(p,book.next.get(p.id))
 }
 return sim.commissions={list,status,act,guide,release,reserved,get last(){return notice&&{...notice}}}
}
