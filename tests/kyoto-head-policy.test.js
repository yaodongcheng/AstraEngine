import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ledger} from '../tools/ledger.js'
import policy from '../tools/kyoto-actor/legacy-head.cjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const flag='--legacy-head-test',blocked={code:'KYOTO_HEAD_REJECTED'}
test('the rejection ledger lists the specific art, preserving other technical studies',()=>{
 const lookup=word=>ledger(root,[],{rows:[],tasks:[],errors:[]},root,[word]).studies
 const all=lookup('弃用')
 for(const id of ['kiyosu-speed','temple-hd','kyoto-actor','kyoto-living'])
  assert(all.some(s=>s.id===id&&s.rejected!=='未记录'),id)
 const heads=lookup('face-01/v5')
 assert.deepEqual(heads.map(s=>s.id).sort(),['kyoto-actor','kyoto-living'])
 for(const s of heads){
  assert.equal(s.rejected,policy.rejected)
  assert.match(s.rejected,/衍生外观已否决/)
  assert(s.files.includes('tools/kyoto-actor/legacy-head.cjs'))
 }
})
test('legacy routes fail before creating files, opening a browser or loading a character',t=>{
 const dir=mkdtempSync(join(tmpdir(),'astra-head-policy-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const face=join(dir,'face-01','v5'),actor=join(dir,'actor-01')
 mkdirSync(face,{recursive:true})
 writeFileSync(join(face,'head.glb'),'fixture')
 for(const [tool,...args] of [
  ['kyoto-actor/build',actor,'new-name','both','indexed'],
  ['kyoto-living/build',dir,'new-name','both'],
  ['kyoto-actor/maps','unused',actor,'new-name'],
  ['costume-atlas/face-check','unused','unused',join(dir,'face-01'),'new-name'],
  ['costume-atlas/head','unused','unused',face,'new-name']
 ]){
  const run=spawnSync(process.execPath,[join(root,'tools',tool+'.cjs'),...args],{encoding:'utf8'})
  assert.equal(run.status,1,tool)
  assert.match(run.stderr,/KYOTO_HEAD_REJECTED/,tool)
  for(const folder of [actor,dir,join(dir,'face-01'),face])assert(!existsSync(join(folder,'new-name')))
 }
})
test('only explicitly labelled historical builds accept known head hashes in the correct tier',()=>{
 for(const argv of [['dir','new'],['dir','new','--force'],['dir','new',flag,'both'],['dir','new',flag,flag]])
  assert.throws(()=>policy.regressionArgs(argv),blocked)
 const args=['dir','new','both','indexed']
 assert.deepEqual(policy.regressionArgs([...args,flag]),args)
 const hashes=['c7f321521f9bd2d3935d8c25d72bbb8245114327e42fb3da468cc58233b8c0ab',
  '08b2591cc2a34e5890cb68e8a4bdcb1ec236a0226b73ddc120e9c381fa20b9d4']
 for(const [i,hash] of hashes.entries()){
  assert.deepEqual(policy.record(hash,!!i),{source:'face-01/v5',sha256:hash,status:'rejected',usage:'regression-only'})
  assert.throws(()=>policy.record(hash,!i),blocked)
  assert.throws(()=>policy.record(undefined,!!i),blocked)
 }
 const page=policy.markPage('<title>Test</title><body></body>')
 assert.match(page,/<title>Test · 旧头模已否决/)
 assert.match(page,/<span data-rejected-head="face-01\/v5".*仅限技术回归/)
 assert.throws(()=>policy.markPage('<title>Test</title>'),blocked)
 assert.throws(()=>policy.checkUpstream('C:\\art\\FACE-01\\v6'),blocked)
 assert.doesNotThrow(()=>policy.checkUpstream('unrelated/face-010/v5',Buffer.from('other')))
})
