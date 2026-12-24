import {createFixedClock} from '@astra/engine/simulation'
import {createCommandBuffer} from '@astra/engine/input'
import {compileTrack} from '@astra/engine/timeline'
import {rootDelta} from '@astra/engine/animation'

// A unit platform accepts one move at a time. The host owns the display loop.
export function platform(emit){
  const clock=createFixedClock({hz:60,epsilon:1e-10})
  const queue=createCommandBuffer()
  const track=compileTrack({duration:1,markers:[{at:.5,id:'halfway'}]})
  const delta=[0],path=[0,1]
  let time=1,x=0
  function tick(dt){
    if(time===1&&queue.consume(()=>true))time=0
    const before=time
    time=Math.min(1,time+dt)
    x+=rootDelta(delta,path,before,time)[0]
    track.visit({from:before,to:time},emit)
    queue.advance(dt)
  }
  return {
    move(){queue.push(true,.5)},
    update(seconds){clock.advance(seconds,1,tick);return x}
  }
}
