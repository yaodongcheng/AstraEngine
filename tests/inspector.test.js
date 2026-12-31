import test from 'node:test'
import assert from 'node:assert/strict'
import {createAnimationInspector} from '@astra/engine/animation-inspector'
import {compileAnimationController} from '@astra/engine/animation'
test('inspector renders arbitrary layer keys, selects nodes, and never advances the player',()=>{
  const doc={createElement(){
    return {ownerDocument:doc,children:[],dataset:{},style:{},
      append(node){this.children.push(node)},setAttribute(k,v){this[k]=v},
      replaceChildren(){this.children=[]},remove(){this.removed=true}}
  }}
  const make=compileAnimationController({feet:{initial:'hold',states:[{name:'hold'}]},
    face:{initial:'blink',states:[{name:'blink'},{name:'smile',fade:.2,condition:'happy'}]}})
  const actor=make()
  actor.step(.1,'smile')
  const host=doc.createElement(),view=createAnimationInspector(host,make.layers)
  const before=actor.inspect()
  view.update(before)
  view.select('face')
  const root=host.children[0],find=key=>root.children.find(e=>e.className===key)
  assert.match(find('path').textContent,/blink → smile.*50%/)
  assert.equal(find('tree').children[0].dataset.live,'previous')
  find('tree').children[0].onclick()
  assert.match(find('detail').textContent,/blink/)
  assert.deepEqual(actor.inspect(),before)
  view.dispose()
  assert.ok(root.removed)
})
