import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {standalone} from '../examples/elements/build.js'
import {surfaceFilmGLSL,surfaceVolumeGLSL} from '@astra/engine/surface-fx'
import {createLab,FIRE,WATER,ICE,BOLT,STEAM,CHARGE,POISON,OIL,ASH,cx,cy} from '../examples/elements/lab.js'

function step(g,n,dx=0,dy=0){
  for(let i=0;i<n;i++)g.advance(1/60,dx,dy)
}
const at=(g,x,y)=>g.ground.kind[g.ground.index(x,y)]

test('offline element lab exactly embeds the current public modules',()=>{
  const file=readFileSync(new URL('../examples/elements/index.html',import.meta.url),'utf8')
  assert.equal(file.replaceAll('\r\n','\n')===standalone(),true,'Run node examples/elements/build.js')
  assert.doesNotMatch(file,/<(?:script|img|link)\b[^>]*\s(?:src|href)=/i)
  const {imports}=JSON.parse(file.match(/<script type="importmap">([\s\S]+?)<\/script>/)[1])
  const module=id=>Buffer.from(imports[id].split(',')[1],'base64').toString()
  for(const shader of [surfaceFilmGLSL,surfaceVolumeGLSL]){
    assert(module('@astra/engine/surface-fx').includes(shader.replaceAll('\r\n','\n')))
  }
  assert.match(module('demo/passes'),/from '@astra\/engine\/surface-fx'/)
})
test('camera focus persists after impact labels disappear, reset clears the target',()=>{
  const g=createLab(false)
  assert.equal(g.lastHit,undefined)
  g.cast(ICE,62,23)
  step(g,155)
  assert.equal(g.effects.length,0)
  assert.deepEqual(g.lastHit,[62,23])
  assert.equal(createLab(false).lastHit,undefined)
})
test('oil spreads fire, water produces temporary steam and unquenched cells char',()=>{
  const g=createLab(false)
  assert(!g.cast(FIRE,0,0))
  assert(g.cast(FIRE,19,26))
  step(g,5)
  assert.equal(at(g,19,26),OIL)
  step(g,85)
  assert.equal(at(g,32,32),FIRE)
  assert.equal(at(g,31,46),OIL)
  g.cast(WATER,23,28)
  step(g,40)
  assert.equal(at(g,23,28),STEAM)
  step(g,285)
  assert.equal(at(g,23,28),WATER)
  assert.equal(at(g,19,22),ASH)
})
test('ice interrupts propagation and melting reconnects the two sides',()=>{
  const g=createLab(false)
  for(let x=34;x<=54;x++)g.ground.set(g.ground.index(x,40),WATER)
  g.cast(ICE,44,40);step(g,30)
  assert.equal(at(g,44,40),ICE)
  g.cast(BOLT,34,40);step(g,28)
  assert.equal(at(g,38,40),CHARGE)
  assert.equal(at(g,50,40),WATER)
  g.cast(BOLT,44,40);step(g,10)
  assert.match(g.log[0].text,/阻断/)
  g.cast(FIRE,44,40);step(g,115)
  assert.equal(at(g,44,40),WATER)
  g.cast(BOLT,34,40);step(g,55)
  assert.equal(at(g,53,40),CHARGE)
  step(g,120)
  assert.equal(at(g,53,40),WATER)
})
test('instant lightning does not swallow the next cast',()=>{
  const g=createLab(false)
  g.cast(ICE,62,23)
  step(g,40)
  g.cast(BOLT,62,23)
  step(g,1)
  assert.match(g.log[0].text,/阻断/)
  assert(g.cast(FIRE,62,23))
  step(g,40)
  assert.equal(at(g,62,23),WATER)
})
test('contact spreads fire across dry ground, water extinguishes and poison slows',()=>{
  const g=createLab(false)
  for(const [offset,m] of [[2,FIRE],[6,OIL],[11,WATER],[13,POISON]])
    g.ground.set(g.ground.index(cx+offset,cy),m)
  step(g,32,1)
  assert(g.state.get('燃烧'))
  assert.equal(at(g,cx+6,cy),FIRE)
  step(g,16,1)
  assert(!g.state.get('燃烧'))
  assert(g.state.get('潮湿'))
  step(g,9,1)
  assert(g.state.multiplier('speed')<1)
  g.cast(WATER,cx+13,cy);step(g,15)
  assert(!g.state.get('中毒'))
})
test('frozen actor recovers and the water beneath thaws independently',()=>{
  const g=createLab(false)
  g.cast(WATER,cx,cy);step(g,15)
  g.cast(ICE,cx,cy);step(g,16)
  assert(!g.cast(FIRE,cx,cy))
  step(g,30,1)
  assert.equal(g.hero.x,cx)
  step(g,80)
  assert(g.state.allows('cast'))
  assert.equal(at(g,cx,cy),ICE)
  step(g,390)
  assert.equal(at(g,cx,cy),WATER)
})
test('demo completes on the same simulation clock without overflow, manual input takes over',()=>{
  const g=createLab(),seen=new Set()
  for(let i=0;i<1160;i++){
    step(g,1)
    for(const e of g.log)seen.add(e.text)
  }
  assert(g.finished)
  for(const word of ['油脂引燃','蒸汽','冻结','融化','导电','毒液引燃'])
    assert([...seen].some(s=>s.includes(word)),word)
  assert.equal(g.waves.dropped+g.fx.dropped,0)
  const free=createLab()
  free.manual()
  step(free,300)
  assert.equal(free.log.length,0)
})
