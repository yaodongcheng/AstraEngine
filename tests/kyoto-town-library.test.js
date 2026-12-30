import test from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import * as anim from '@astra/engine/animation'
import {humanoid} from '../tools/kyoto-actor/humanoid.js'
import {cityRigOrder} from '../tools/kyoto-living/rig-order.js'
import {townPlayer} from '../tools/kyoto-actor/town-player.js'
import {streetPeople} from '../tools/kyoto-actor/street-people.js'

// Independent synthetic keys. No private package or renderer required.
const {human}=cityRigOrder(humanoid())
const names='静立 观察 回头 转身 起步 停步 行走 小跑 奔跑 侧移 行礼 点头 交谈 指向 让路 围观 惊讶 避火 蹲下 弯腰 坐下 起身 正坐 盘坐 打盹 挑担 搬箱 搬运米袋 推车 提桶 取水 泼水 扫地 研药 锻打 锄地 记账 称米 展扇 展开绢布 整理货物 拿取 交接 开门 关门 侧卧 诵念 互礼 撑伞'.split(' ')
function bank(){
 const aliases={交谈:['招呼'],惊讶:['恐惧'],拿取:['放置']}
 const frames=[]
 const clips=names.map((name,i)=>{
  for(const k of [0,1,2]){
   const pose=human.rest.slice()
   pose[0]=i+k*.25
   frames.push(Buffer.from(pose.buffer))
  }
  return {name,aliases:aliases[name]||[],frames:3,duration:2,speed:name==='行走'?1.18:0}
 })
 return {manifest:{clips},data:gzipSync(Buffer.concat(frames)).toString('base64')}
}

test('street crowds retain independent playback, conversation turns and pause across all densities',()=>{
 const speeds={行走:1.18,小跑:1.84,搬箱:.89,搬运米袋:.92,提桶:1.01}
 const clips=names.map(name=>({name,duration:2,speed:speeds[name]||0}))
 for(const count of [18,36,54]){
  const sim=streetPeople({clips},()=>0,()=>true,count)
  assert.equal(sim.actors.length,count)
  const movers=sim.actors.filter(a=>a.role==='traveller')
  assert.equal(movers.length,sim.info.travellers)
  const pair=sim.actors.filter(a=>a.lead&&!a.stock)[0]
  const listener=sim.actors[pair.partner-1]
  const speakers=new Set()
  for(let i=0;i<250;i++){
   sim.tick(.04)
   assert.ok(pair.speech<0||listener.speech<0)
   for(const a of [pair,listener])if(a.speech>=0)speakers.add(a.id)
  }
  assert.equal(speakers.size,2)
  assert.ok(movers.every(a=>a.travelled>0&&Number.isFinite(a.motionTime)))
  assert.ok(new Set(movers.map(a=>a.motionTime)).size>1)
  const before=structuredClone(sim.actors)
  sim.paused=true
  sim.tick(.04)
  assert.deepEqual(sim.actors,before)
 }
})

test('all labels select the authored keys and seek independently of live state',async()=>{
 const p=await townPlayer(anim,human,bank()),a={cart:true,turnRate:2,phase:.3,speed:3}
 for(const motion of p.presets){
  a.motion=motion;a.motionTime=.5
  const pose=p.sample(a,1)
  assert.equal(pose[12],names.indexOf(a.libraryClip)+.125)
  assert.equal(a.libraryFrame,.5)
 }
 assert.equal(p.clips.get('交谈'),p.clips.get('招呼'))
 assert.equal(p.clips.get('恐惧'),p.clips.get('惊讶'))
 assert.equal(p.clips.get('放置'),p.clips.get('拿取'))
 assert.throws(()=>p.sample({motion:'missing'},0),/Unknown town motion/)
 const incomplete=bank()
 incomplete.manifest.clips.pop()
 await assert.rejects(townPlayer(anim,human,incomplete),/Incomplete/)
})

test('route transitions, station work, hand props and social events use bank clips',async()=>{
 const p=await townPlayer(anim,human,bank())
 const a={speed:0,phase:0}
 for(const [time,speed,name] of [[0,0,'静立'],[.1,.4,'起步'],[.5,1.21,'行走'],[.6,1.8,'小跑'],[.7,3,'奔跑'],[.8,0,'停步'],[1.4,0,'静立']]){
  a.speed=speed;p.sample(a,time)
  assert.equal(a.libraryClip,name)
 }
 for(const [actor,name] of [
  [{turnRate:3},'转身'],[{handTool:'pole',carry:true},'挑担'],[{station:{kind:'rice'}},'称米'],
  [{shutter:{opening:false,elapsed:.42}},'关门'],[{rite:{kind:'chant',elapsed:1,duration:10}},'诵念'],
  [{parasol:{phase:'open'},handTool:'parasol',speed:1,phase:.5},'撑伞'],[{exchange:{elapsed:1}},'交接'],
  [{activity:'逃跑',speed:3},'避火'],[{restWeight:1,restStyle:'盘坐'},'盘坐'],[{speech:0},'交谈']
 ]){
  assert(p.sample(actor,1).every(Number.isFinite))
  assert.equal(actor.libraryClip,name)
 }
})
