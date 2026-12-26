import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync,renameSync,existsSync} from 'node:fs'
import {library,sha256,verifyPackage,validateLock} from '../tools/resource-kit/index.js'
import {preview} from '../tools/resource-kit/preview.js'
import {deflateSync} from 'node:zlib'

function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'astra-content-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const path=join(dir,'bytes')
  writeFileSync(path,'oneTWOend')
  const root=join(dir,'library'),lib=library(root)
  const add=(id,options={})=>lib.register({id,version:'1.0.0',license:'original fixture',origin:'test',scope:'distribute',path,...options})
  return {dir,path,root,lib,add}
}
test('two consumers, source and output deduplication, exact segments, independent restore and offline package',t=>{
  const {lib,dir,path,root,add}=setup(t)
  const segments=[{name:'first',start:0,bytes:3},{name:'last',start:6,bytes:3}]
  const a=add('animation/a',{segments}),b=add('animation/b',{segments,deps:[a]})
  const first=lib.lock([a]),second=lib.lock([b])
  assert.deepEqual(lib.check(second),{references:2,logicalBytes:18,sourceFiles:1,sourceBytes:9,uniqueHashes:1,uniqueBytes:9})
  assert.equal(lib.get(first,a.id).toString(),'oneTWOend')
  assert.equal(lib.search('animation/').length,2)
  const selected=lib.lock([a,b].map(r=>({...r,select:['last','first']})))
  writeFileSync(path,'other')
  const unrelated=add('audio/chime')
  const full=lib.lock([...selected.resources,unrelated])
  const dest=join(dir,'output'),backup=join(dir,'backup'),fresh=library(join(dir,'fresh'))
  lib.backup(full,backup,[b.id])
  const report=lib.pack(full,dest,[b.id])
  assert.equal(report.objectBytes,6)
  assert.equal(readdirSync(join(dest,'objects')).length,1)
  assert.throws(()=>lib.pack(full,dest),/EEXIST/)
  assert.ok(!readFileSync(join(dest,'manifest.json'),'utf8').includes(dir))
  renameSync(root,root+'-offline')
  assert.deepEqual(verifyPackage(dest),{resources:2,objects:1})
  assert.equal(readFileSync(join(dest,'objects',sha256('endone'))).toString(),'endone')
  fresh.restore(full,backup,[b.id])
  assert.equal(fresh.get(first,a.id).toString(),'oneTWOend')
  assert.equal(fresh.get(selected,b.id).toString(),'endone')
  assert.throws(()=>fresh.check(full),/audio\/chime@1.0.0.*Missing/)
  writeFileSync(join(dest,'extra.js'),'stale')
  assert.throws(()=>verifyPackage(dest),/Extra/)
})
test('permission is per source, restricted dependencies and forged lock fields are rejected',t=>{
  const {lib,dir,add,path}=setup(t)
  const local=add('animation/local',{reference:true,scope:'local'}),publicCopy=add('animation/sample')
  assert.equal(publicCopy.sha256,local.sha256)
  const lock=lib.lock([local])
  assert.equal(lib.get(lock,local.id).length,9)
  for(const op of ['pack','backup'])assert.throws(()=>lib[op](lock,join(dir,'forbidden')),/Restricted/)
  assert.equal(existsSync(join(dir,'forbidden')),false)
  assert.throws(()=>add('animation/unsafe',{deps:[local]}),/Restricted/)
  assert.throws(()=>add('audio/unknown',{scope:null}),/scope/)
  assert.throws(()=>add('audio/unknown',{license:''}),/provenance/)
  assert.throws(()=>add('audio/unknown',{expected:'0'.repeat(64)}),/Source hash/)
  for(const field of ['path','scope','external']){
    const fake=structuredClone(lock)
    fake.resources[0][field]='distribute'
    assert.throws(()=>lib.check(fake),/Unexpected/)
  }
  writeFileSync(path,'!neTWOend')
  assert.throws(()=>lib.get(lock,local.id),/Hash mismatch/)
  assert.equal(lib.get(lib.lock([publicCopy]),publicCopy.id).toString(),'oneTWOend')
  renameSync(path,path+'-gone')
  assert.throws(()=>lib.check(lock),/animation\/local@1.0.0.*dev.*Missing/)
})
test('immutable versions, rollback, lock and dependency errors fail closed',t=>{
  const {lib,path,add}=setup(t)
  const a=add('materials/pine'),b=add('architecture/timber',{deps:[a]})
  const old=lib.lock([b])
  writeFileSync(path,'v2')
  assert.throws(()=>add(a.id),/Immutable/)
  const newer=add(a.id,{version:'2.0.0'})
  assert.equal(lib.get(lib.lock([newer]),a.id).toString(),'v2')
  assert.equal(lib.get(old,a.id).toString(),'oneTWOend')
  assert.throws(()=>lib.lock([newer,b]),/Conflicting/)
  for(const [change,re] of [
    [rs=>rs.push(rs[0]),/Duplicate/],[rs=>rs.pop(),/Missing dependency/],
    [rs=>rs[1].deps.push(b.id),/cycle/],[rs=>rs[0].deps=[],/Dependency mismatch/],
    [rs=>rs[0].id='materials/../x',/Invalid/],
    [rs=>rs[0].select=['unknown'],/Unknown segment/],
    [rs=>rs[1]={...newer,deps:[]},/Dependency mismatch/],
    [rs=>rs[0].sha256='0'.repeat(64),/mismatch/]
  ]){
    const fake=structuredClone(old)
    change(fake.resources)
    assert.throws(()=>lib.check(fake),re)
  }
  assert.throws(()=>validateLock({format:1,resources:[]}),/Empty/)
  assert.throws(()=>add('materials/bad',{segments:[{name:'bad',start:0,bytes:10}]}),/segment/)
})
test('script bank is parsed without execution and preview serves only pinned routes',async t=>{
  const {lib,path,add}=setup(t)
  const bank='document.currentScript.bank="'+deflateSync('aaabbbccc').toString('base64')+'"\n'
  writeFileSync(path,bank)
  const opts={scope:'local',reference:true,codec:'script-deflate',decodedBytes:9,
    segments:[{name:'a',start:0,bytes:3},{name:'c',start:6,bytes:3}]}
  const entry=add('animation/plain',opts)
  const lock=lib.lock([{...entry,select:['c','a']}])
  const service=await preview(lib,lock,{pages:{'index.html':'demo'},resources:{'data/test.bin':entry.id}})
  t.after(service.close)
  const get=path=>fetch(service.url+path)
  assert.equal(await (await get('index.html')).text(),'demo')
  assert.equal(await (await get('data/test.bin')).text(),'cccaaa')
  for(const path of ['../index.html','data/%2e%2e/catalog.json','data/test.js','bytes'])
    assert.equal((await get(path)).status,404)
  writeFileSync(path,bank+'alert(0)')
  assert.equal((await get('data/test.bin')).status,409)
  const bad=add('animation/malformed',opts)
  assert.throws(()=>lib.get(lib.lock([{...bad,select:['a']}]),bad.id),/envelope/)
})
