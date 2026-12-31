// Run with node examples/focus.mjs. No renderer, model or audio required.
import assert from 'node:assert/strict'
import {createAttention,createFocusTracker} from '@astra/engine/focus'

const attention=createAttention({grace:.25})
const look=createFocusTracker()
const eyes=[0,0,1.55], heading=0, dt=1/25
const points=new Map([['客人',[1.6,-.8,1.63]],['玩家',[1,0,1.55]],['门口',[1,1.5,1.7]]])
const events=[]
const talk=attention.begin('客人',{priority:10})
let previous
for(let frame=0;frame<225;frame++){
  // The camera returns at 1.88 s. A low-priority request cannot end the turn.
  if(frame===47)attention.begin('玩家',{priority:1})
  if(frame===75)points.get('客人')[1]=-.4
  // Audio ends at frame 135. Keep listening to the same person.
  if(frame===150)attention.begin('门口',{priority:20,duration:.4})
  if(frame===190)attention.end(talk)

  const active=attention.step(dt,id=>points.get(id))
  const pose=look.step(dt,eyes,heading,active?.point,'torso')
  if(active?.target!==previous){
    previous=active?.target
    events.push(previous)
  }
  if([46,47,74,134,135,149,150,160,189,190,224].includes(frame)){
    const degrees=x=>(x*180/Math.PI).toFixed(1)
    console.log((frame*dt).toFixed(2)+' s',previous,
      '眼 '+degrees(pose.eyes.yaw)+'°','头 '+degrees(pose.head.yaw)+'°',
      '上身 '+degrees(pose.torso.yaw)+'°')
  }
  if(frame===135){
    assert.equal(active.id,talk)
    assert.ok(Math.abs(pose.yaw-Math.atan2(-.4,1.6))<.01)
  }
}
assert.deepEqual(events,['客人','门口','客人','玩家'])
