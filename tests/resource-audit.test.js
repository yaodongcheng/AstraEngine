import {review} from '../tools/audit-resources.js'
import assert from 'node:assert/strict'
import test from 'node:test'
test('inspect JS, JSON and HTML payloads independently of extension and declared location',()=>{
  for(const ext of ['mjs','js','json','html','html.in']){
    assert.ok(review('code.'+ext,Buffer.from('"'+ 'a'.repeat(1024)+'"')).includes('encoded data'))
    assert.ok(review('code.'+ext,Buffer.from('1,'.repeat(600))).includes('numeric array'))
  }
  assert.deepEqual(review('ResourceLibrary/README.md',Buffer.from('ok')),[])
  assert.deepEqual(review('ResourceLibrary/cache/a.js',Buffer.from('ok')),['local tree'])
})
