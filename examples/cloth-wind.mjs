// node examples/cloth-wind.mjs · metres, seconds, Z up
import {clothGrid, createCloth} from '@astra/engine/cloth'
import {createWindField} from '@astra/engine/wind'

// The upper edge follows a moving support. The other two rows hang freely.
const rest = [-.3,0,1, 0,0,1, .3,0,1, -.3,0,.7, 0,0,.7, .3,0,.7, -.3,0,.4, 0,0,.4, .3,0,.4]
const cloth = createCloth({...clothGrid(rest,3), limits:[0,0,0,.3,.3,.3,.6,.6,.6],
  gravity:[0,0,-9.81], drag:4, follow:18, airDrag:1})
const targets = rest.slice(), anchor = [0,0,1], air = [0,0,0]
const dt = 1/60
cloth.reset(rest)
const phases = [
  ['静止',0,0], ['向前移动',0,1], ['停下',0,0],
  ['顺风',4,0], ['逆风',-4,0], ['风停',0,0]
]
for (const [label,speed,motion] of phases) {
  const field = createWindField({velocity:[0,speed,0]})
  for (let frame=1; frame<=60; frame++) {
    anchor[1] += motion*dt
    for (let i=1; i<targets.length; i+=3) targets[i] = rest[i]+anchor[1]
    field.sample(frame*dt,anchor,air)
    const p = cloth.step(dt,targets,[],air)
    if (frame===6 || frame===60) {
      console.log(label, frame*dt+' s', '底边中点相对固定边的 Y 偏移', (p[22]-anchor[1]).toFixed(3)+' m')
    }
  }
}
