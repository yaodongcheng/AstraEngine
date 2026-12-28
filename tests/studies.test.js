import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspectStudies } from '../tools/studies.js'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
test('Chinese and English queries locate town art even without private files',()=>{
  for(const term of ['城镇','清洲','町屋','Town','施工','井院','俯视','路面','贴花','商业街','柳井屋','空地','草簇','碎土']){
    const [study]=inspectStudies(root+'absent-local-studies',[term])
    assert.equal(study.id,'town')
    assert.equal(study.views.length,3)
    assert.match(study.views[2],/temple-street-v21\/Temple\.html.*#barrel$/)
    assert.equal(study.candidatePresent,false)
    assert.ok(study.priorKeep.endsWith('/kiyosu-jo/清洲桥市.html'))
    assert.ok(study.yardCandidate.endsWith('/kiyosu-yard/清洲桥市.html'))
    assert.ok(study.candidate.endsWith('/kiyosu-speed/清洲桥市.html'))
    assert.ok(study.entrance.endsWith('/kiyosu-speed/清洲城町入口.html'))
    assert.ok(study.previousCandidate.endsWith('/kiyosu-earth/清洲桥市.html'))
    assert.ok(study.marketCandidate.endsWith('/kiyosu-market/清洲桥市.html'))
    assert.ok(study.roadCandidate.endsWith('/kiyosu-road/清洲桥市.html'))
    assert.ok(study.courtyard.endsWith('/kiyosu-court/清洲桥市.html'))
    assert.ok(study.layoutCandidate.endsWith('/kiyosu-a/清洲桥市.html'))
    for(const view of study.views)assert.ok(study.fingerprints[view.split(/[?#]/)[0]])
    assert.ok(study.missing.includes(study.entry))
    assert.ok(study.files.some(p=>p.endsWith('/light.js')))
  }
  assert.deepEqual(inspectStudies(root,['no-such-study']),[])
})
test('castle, town and isolated fort questions find the same Kiyosu study',()=>{
  for(const t of ['清州','城町一体化','孤城','町入口','城入口','练兵场','弓靶','置盾','城主间','攻守关系','出丸','扩建','巡场','草靶','候见','守卫间','帧率','地形分块','倒影','实例合批']){
    const [s]=inspectStudies(root,[t])
    assert.equal(s.id,'town')
    assert.equal(new URL(s.entrance,'file:///').pathname.split('/').at(-2),'kiyosu-speed')
    assert.equal(new URL(s.candidate,'file:///').pathname.split('/').at(-2),'kiyosu-speed')
    assert.equal(new URL(s.yardCandidate,'file:///').pathname.split('/').at(-2),'kiyosu-yard')
    assert.ok(s.castlePlan.endsWith('/kiyosu-plan/清洲城郭三图.html'))
  }
})
test('compression lookup preserves the unpacked Kiyosu comparison and Temple references',()=>{
  for(const term of ['无损压缩','500K','439701']){
    const [s]=inspectStudies(root+'absent-local-studies',[term])
    assert.equal(s.id,'town')
    assert.ok(s.packedCandidate.endsWith('/kiyosu-pack/清洲桥市.html'))
    assert.ok(s.candidate.endsWith('/kiyosu-speed/清洲桥市.html'))
    assert.ok(s.entrance.endsWith('/kiyosu-speed/清洲城町入口.html'))
    assert.ok(s.views.some(x=>x.includes('temple-street-v21/Temple.html')))
  }
})
test('runtime memory lookup keeps the packed and development controls distinct',()=>{
  for(const term of ['内存优化','临时缓冲','440283']){
    const [s]=inspectStudies(root+'absent-local-studies',[term])
    assert.equal(s.id,'town')
    assert.ok(s.memoryCandidate.endsWith('/kiyosu-life/清洲桥市.html'))
    assert.ok(s.packedCandidate.endsWith('/kiyosu-pack/清洲桥市.html'))
    assert.ok(s.candidate.endsWith('/kiyosu-speed/清洲桥市.html'))
  }
})
test('query and fragment are not part of the local reference filename',()=>{
  const [r]=inspectStudies(root,[],[{entry:'README.md',files:[],views:['README.md?clean#ref','missing.html#ref']}])
  assert.deepEqual(r.missing,['missing.html'])
})
test('separate missing inputs from drift in an existing reference',()=>{
  const [r]=inspectStudies(root,[],[{entry:'README.md',files:['absent-study-file'],fingerprints:{'README.md':'invalid'}}])
  assert.deepEqual(r.changed,['README.md'])
  assert.deepEqual(r.missing,['absent-study-file'])
})
