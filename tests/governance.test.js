import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {inspectStudies,registry,studyInventory} from '../tools/studies.js'
import {handoff,inspectArtifact,references} from '../tools/evidence.js'
import {groupWork} from '../tools/work-items.js'
import {reuseReport} from '../tools/ledger.js'
const root=fileURLToPath(new URL('../',import.meta.url))
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'astra-governance-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  function put(name,data='sample'){
    const file=join(dir,name)
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file,typeof data==='object'?JSON.stringify(data):data)
    return file
  }
  return {dir,put}
}
function run(dir,...args){
  const r=spawnSync(process.execPath,[join(root,'tools/astra.js'),...args],
    {cwd:dir,encoding:'utf8',windowsHide:true,maxBuffer:4e6})
  assert.equal(r.stderr,'')
  return {code:r.status,value:JSON.parse(r.stdout)}
}

test('strict entry check rejects a missing candidate even with shared notes present',t=>{
  const {dir,put}=fixture(t)
  const doc='docs/plan.md'
  put(doc)
  const record={id:'map',entry:doc,candidate:'input/map.html?weather=rain#walk',files:[]}
  const read=()=>inspectStudies(dir,[],[record])[0]
  assert.equal(read().ok,false)
  assert.equal(read().candidatePresent,false)
  mkdirSync(join(dir,'input/map.html'),{recursive:true})
  assert.equal(read().ok,false)
  const local=inspectStudies(dir,[],[record],{shared:true})[0]
  assert.equal(local.ok,true)
  assert.deepEqual(local.unchecked,['input/map.html'])
  assert.equal(local.candidatePresent,undefined)
  put('input/page.html')
  record.candidate='input/page.html#barrel'
  assert.equal(read().ok,true)
  record.fingerprints={'input/page.html':'invalid'}
  assert.deepEqual(read().changed,['input/page.html'])
  assert.equal(read().ok,false)
  record.fingerprints={'input/page.html?test#barrel':'invalid'}
  assert.deepEqual(read().changed,['input/page.html'])
  assert.equal(read().required.filter(f=>f==='input/page.html').length,1)
  const summary=handoff(dir,[read()],studyInventory(dir))
  assert.match(summary.git,/无 Git/)
  assert.deepEqual(summary.studies[0].changed,['input/page.html'])
})

test('all legacy Kiyosu paths remain required, including secondary candidates',t=>{
  const {dir}=fixture(t)
  const [town]=inspectStudies(dir,['town'],registry,{exact:true})
  const pages=Object.values(town).filter(v=>typeof v==='string'&&v.includes('/kiyosu-')&&v.endsWith('.html'))
  assert.ok(pages.length>=12)
  for(const path of pages)assert.ok(town.missing.includes(path),path)
  assert.equal(town.ok,false)
  assert.ok(Object.keys(town.fingerprints).length>=54)
  for(const [name,tool] of [['candidate','prepare'],['entrance','prepare'],['packedCandidate','build'],['memoryCandidate','build']]){
    const pin=town.fingerprints[town[name]]
    assert.match(pin,/^[0-9a-f]{64}$/)
    assert.ok(readFileSync(join(root,'tools/kiyosu/'+tool+'.cjs'),'utf8').includes(pin))
  }
  const [barrel]=inspectStudies(dir,['temple-barrel'],registry,{exact:true})
  assert.equal(barrel.missing.some(p=>p.includes('kyoto')),false)
  assert.ok(barrel.missing.some(p=>p.includes('v21')))
})

test('strict CLI on a portable checkout distinguishes reading from local replay',t=>{
  const {dir,put}=fixture(t)
  const cli=put('cli.mjs',"import {governance} from '"+new URL('../tools/governance.js',import.meta.url).href+"'\n"+
    "await governance('study',process.argv.slice(2),process.cwd())")
  put('docs/jp-okehazama.md')
  put('docs/jp-okehazama-study.md')
  function check(...args){
    const r=spawnSync(process.execPath,[cli,'--id','okehazama','--strict',...args],{cwd:dir,encoding:'utf8'})
    assert.equal(r.stderr,'')
    return {status:r.status,study:JSON.parse(r.stdout)[0]}
  }
  assert.equal(check().status,1)
  assert.equal(check().study.candidatePresent,false)
  assert.equal(check('--shared').status,0)
  put('input/okehazama/index.html')
  assert.equal(check().status,0)
  assert.equal(run(dir,'study','--id','no-such-study','--strict').code,1)
})

test('shared documentation, history and domain searches survive without private inputs',t=>{
  const {dir}=fixture(t)
  const shared=run(dir,'study','--shared','--strict')
  assert.equal(shared.code,0)
  const records=shared.value
  assert.equal(new Set(records.map(r=>r.id)).size,records.length)
  for(const r of records)for(const id of r.compare??[])assert.ok(records.find(s=>s.id===id),id)
  for(const [word,id] of Object.entries({人物:'pc-contact',天气:'temple-weather',秀吉:'actor-archive',物理:'physics',
    水体:'water',AI:'combat',木桶:'temple-barrel',火灾:'kyoto-elements',战斗:'combat',清洲:'kiyosu-speed'}))
    assert.ok(inspectStudies(dir,[word]).some(s=>s.id===id),word)
  assert.deepEqual(inspectStudies(dir,['AI']).map(s=>s.id),['combat'])
  const inventory=studyInventory(dir)
  assert.ok(inventory.folders.length>=48)
  assert.ok(inventory.folders.every(f=>!f.present))
  mkdirSync(join(dir,'ResourceLibrary/architecture/jp-sengoku/studies/unclassified'),{recursive:true})
  assert.deepEqual(studyInventory(dir).unregistered,['unclassified'])
})

test('a shared battle guide never certifies missing workstation studies',t=>{
  const {dir,put}=fixture(t)
  const inspect=shared=>inspectStudies(dir,['field-camp'],registry,{exact:true,shared})[0]
  assert.deepEqual(inspect(true).missing,['docs/jp-okehazama.md'])
  put('docs/jp-okehazama.md')
  const shared=inspect(true)
  assert.equal(shared.ok,true)
  assert.equal(shared.workspaceMissing.length,6)
  assert.deepEqual(shared.unchecked,shared.workspaceMissing)
  assert.equal(inspect(false).ok,false)
  for(const f of shared.workspaceMissing)put(f)
  assert.equal(inspect(false).ok,true)
})

test('ledger derives each public entry and flags exact consumer gaps without running project code',t=>{
  const {dir,put}=fixture(t)
  const data=run(dir,'ledger','--json','--project',dir)
  const pkg=JSON.parse(readFileSync(join(root,'package.json')))
  assert.equal(data.code,0)
  assert.deepEqual(data.value.modules.map(m=>m.file).sort(),Object.values(pkg.exports).sort())
  assert.deepEqual(reuseReport(data.value).issues,[])
  for(const m of data.value.modules){
    assert.ok(m.tests.length&&m.symbols.length,m.id)
    assert.notEqual(m.category,'待分类')
    assert.ok(readFileSync(join(root,m.doc)).length)
  }
  assert.ok(data.value.warnings.some(s=>s.includes('未发现')))
  assert.equal(data.value.warnings.some(s=>s.includes('未知模块')),false)
  put('src/main.js',"throw Error('never load'); import '@astra/engine/fire'")
  put('labs/child/src/file.js',"import '@astra/engine/weather'")
  put('dist/old.html',"import '@astra/engine/water'")
  const refs=references(dir,{project:true,exclude:[join(dir,'labs/child')]})
  assert.deepEqual(Object.keys(refs),['fire'])
  assert.equal(refs.fire[0].line,1)
})

test('each study is reachable through its package entry and pending project work',t=>{
  const {dir,put}=fixture(t)
  put('game/docs/PROGRESS.md','- [ ] [Astra] kyoto-face-fit | missing | verify | next\n- [x] [Astra] 通用捏脸')
  put('other/docs/PROGRESS.md','- [ ] [Astra] other')
  const query=q=>run(dir,'ledger','--project',dir,'--json',q).value
  const pkg=query('@astra/engine/assembly')
  assert.deepEqual(pkg.modules.map(m=>m.id),['@astra/engine/assembly'])
  assert.ok(pkg.studies.some(s=>s.id==='taikou-faces'))
  assert.deepEqual(pkg.work.map(t=>t.project),['game'])
  assert.deepEqual(query('太阁风姿').work.map(t=>t.line),[1])
  assert.ok(query('createMassBatch').studies.some(s=>s.id==='mass-batch'))
  const report=run(dir,'handoff','--project',dir,'--json').value.handoff.reuse
  assert.deepEqual(report.issues,[])
  assert.deepEqual(report.unclassified,[{project:'other',lines:[1]}])
})

test('reuse audit catches broken routes and separates installed code from references',()=>{
  const consumer={project:'game',version:'1',verified:true,locations:[],available:true}
  const modules=['a','b','c','d'].map((key,i)=>({id:'pkg/'+key,studies:i===0?['sample']:[],
    consumers:[{...consumer,...[{comparison:'same'},{comparison:'different'},
      {available:false,locations:[{file:'src/main.js'}]},{comparison:'unknown'}][i]}]}))
  const studies=[{id:'empty',related:[]},{id:'sample',related:['a','b','missing']}]
  const report=reuseReport({modules,studies},[{topic:'pending',study:'absent'}])
  assert.deepEqual(report.projects,[{project:'game',version:'1',verified:true,missing:['c'],
    different:['b'],unknown:['d'],referenced:['c']}])
  for(const issue of ['empty 未关联公开模块','sample 未知模块 missing','b 无法反查 sample',
    'd 缺少复用专题','pending 未知专题 absent'])assert.ok(report.issues.includes(issue))
})

test('artifact binds to the closest lock and only associates the exact QC candidate',t=>{
  const {dir,put}=fixture(t)
  const rows=[{path:'game',version:'2'},{path:'game/labs/a',version:'1'}]
  const base='game/labs/a/', pkg=base+'node_modules/@astra/engine/'
  put(pkg+'package.json',{exports:{'./a':'./src/a.js'}})
  put(pkg+'src/a.js','sample')
  const html='<script type="importmap">'+JSON.stringify({imports:{'@astra/engine/a':'data:text/javascript;base64,'+Buffer.from('sample').toString('base64')}})+'</script>'
  const page=put(base+'candidate/index.html',html)
  const report=put('qc.json',{status:'PASS',candidate:'stale'})
  const read=()=>inspectArtifact(dir,rows,page,report)
  assert.equal(read().version,'1')
  assert.deepEqual(read().qc,{matches:false})
  assert.equal(read().consistent,false)
  put('qc.json',{status:'BLOCKED',candidate:createHash('sha256').update(html).digest('hex')})
  assert.equal(read().qc.status,'BLOCKED')
  assert.equal(read().modules[0].state,'same')
  assert.equal(read().consistent,false)
  put(pkg+'src/a.js','other')
  assert.equal(read().modules[0].state,'different')
  put(base+'candidate/index.html','<html></html>')
  assert.equal(read().consistent,false)
  assert.throws(()=>inspectArtifact(dir,rows,join(dir,'other.html')))
})

test('task grouping retains old text, duplicates and pending rechecks without auto-closing',()=>{
  const tasks=[{id:1,project:'a',line:1,text:'weather.js 融冻见下方待办'},
    {id:2,project:'a',line:2,text:'融冻已接回',done:true},
    {id:3,project:'a',line:3,text:'新专题'},{id:3,project:'a',line:4,text:'新专题'}]
  const groups=groupWork(tasks)
  assert.equal(groups[0].review[0].line,1)
  assert.deepEqual(groups[1].duplicates,[3,4])
  assert.equal(groups[1].topic,'待分类')
  assert.equal(tasks[0].done,undefined)
})

test('fresh session can distinguish approval, migration, actor study and fire access',t=>{
  const {dir}=fixture(t)
  const query=term=>run(dir,'ledger','--project',dir,'--json',term).value
  const wood=query('木桶').studies
  assert.deepEqual(wood.map(r=>r.id),['temple-barrel','temple-engine'])
  assert.match(wood[0].approved,/仅 V21/)
  assert.equal(wood[1].approved,'未记录')
  assert.equal(query('createFloorSampler').studies[0].id,'pc-contact')
  const fire=query('火灾').studies
  assert.match(fire.find(r=>r.id==='kyoto-elements').scope,/未接正式/)
  assert.equal(fire.find(r=>r.id==='structure').stage,'研究设想')
  const field=query('桶狭间').studies
  assert.ok(field.find(s=>s.id==='okehazama-relief'))
  assert.match(field.find(s=>s.id==='okehazama-field').scope,/未接入兵力/)
})
