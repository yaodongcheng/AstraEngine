import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspectStudies } from '../tools/studies.js'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
test('NPC dialogue guidance and runnable example remain discoverable without local recordings',()=>{
  for(const term of ['持续注意力','交谈对象','双语口型','createAttention']){
    const s=inspectStudies(root,[term],undefined,{shared:true}).find(r=>r.id==='kyoto-shijo-reactions')
    assert.equal(s.entry,'docs/npc-dialogue.md')
    assert.ok(s.modules.includes('focus'))
    assert.ok(s.files.includes('examples/focus.mjs'))
    assert.ok(s.files.includes('docs/kyoto-actor-audit.md'))
    assert.ok(s.unchecked.includes(s.candidate))
    assert.ok(s.ok,s.missing.join(', '))
  }
})
test('Mouth binding is searchable without local character assets',()=>{
  for(const term of ['张口','口型','jaw']){
    const topic=inspectStudies(root,[term],undefined,{shared:true}).find(s=>s.id==='jaw-binding')
    assert.equal(topic.entry,'docs/jaw-binding.md')
    assert.ok(topic.ok)
    assert.ok(topic.files.includes('tools/jaw_binding.py'))
    assert.ok(topic.unchecked.includes(topic.candidate))
  }
})
test('Living Kyoto has an independent local portal, reproducible probes and preserved route failures',()=>{
  const [s]=inspectStudies(root+'absent-local-studies',['活人城市'])
  assert.equal(s.id,'kyoto-living')
  assert.equal(s.entry,'docs/kyoto-living.md')
  assert.match(s.scope,/旧头模已否决/)
  assert.ok(s.files.includes('docs/kyoto-living-handoff.md'))
  assert.ok(s.files.includes('docs/kyoto-actor-audit.md'))
  for(const p of ['kyoto-actor/ue4-audit.cjs','kyoto-living/standard-rig.test.js','kyoto-living/pose-capacity.cjs','kyoto-living/rig-order.js','kyoto-living/rig-order.test.js'])
    assert.ok(s.files.includes('tools/'+p))
  for(const path of ['/r50/night/report.json','/r57/orders/report.json','/r60/audit.json','/r60/night/report.json','/r64/sources.json','/r65b-rig/sources.json']){
    assert.ok(s.missing.some(p=>p.endsWith(path)),path)
  }
  assert.equal(s.candidatePresent,false)
  assert.match(s.candidate,/kyoto-living-r21\/index\.html$/)
  assert.ok(s.missing.includes(s.candidate))
  assert.ok(s.files.includes('tools/kyoto-living/bench.cjs'))
  assert.ok(s.files.some(p=>p.endsWith('/q1/replay.json')))
  assert.ok(s.files.some(p=>p.endsWith('/q2/replay.json')))
  for(const path of ['/r40/silk/report.json','/r40/silk2/report.json','/r42/journey/report.json',
      '/r47/panels/report.json','/r47/panels2/report.json','/r49/silkroad/report.json','/r44/day/report.json','/r50/day/report.json','/r42/bridgefilm/report.json']){
    assert.ok(s.files.some(p=>p.endsWith(path)),path)
  }
})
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
test('Kyoto lookup distinguishes HD and packed Kyoto from Kiyosu and the two plans',()=>{
  for(const term of ['京都','本能寺','洛东','清水寺','二条新御所','五区','洛北','洛南','洛西','伏见稻荷大社','金阁寺','岚山','京之町','二条城','609898']){
    const [r]=inspectStudies(root,[term])
    assert.equal(r.kyotoPlan,'docs/jp-kyoto.md')
    assert.ok(!r.missing.includes(r.kyotoPlan))
    assert.ok(r.kyotoHD.endsWith('/kyoto-hd/京之町高清.html'))
    assert.ok(r.kyotoPacked.endsWith('/kyoto-hd/京之町压缩.html'))
    for(const entry of [r.kyotoHD,r.kyotoPacked])assert.match(r.fingerprints[entry],/^[a-f0-9]{64}$/)
    assert.ok(r.memoryCandidate.includes('/kiyosu-life/'))
  }
})
test('Kyoto river and camera map lookup preserves the original pair',()=>{
  for(const term of ['鸭川','河岸','小地图','当前位置','613217']){
    const [r]=inspectStudies(root+'absent-local-studies',[term])
    for(const [name,original] of [[r.kyotoRiverHD,r.kyotoHD],[r.kyotoRiverPacked,r.kyotoPacked]]){
      assert.equal(name,original.replace('/kyoto-hd/','/kyoto-river/'))
      assert.ok(r.missing.includes(name))
      assert.match(r.fingerprints[name],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[name],r.fingerprints[original])
    }
  }
})
test('fire response study registers three origins, responders and both builds',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['京都','通用火灾'])
  for(const suffix of ['Entry','Well','Shop','West','HD','Packed']){
    const file=r['kyotoElements'+suffix]
    assert.ok(file.includes('/kyoto-elements/')&&r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
  }
  assert.notEqual(r.fingerprints[r.kyotoElementsPacked],r.fingerprints[r.kyotoPlumePacked])
})
test('Honnoji volume study has separate builds and retains the well route',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['体积火焰','本堂火势'])
  for(const suffix of ['Entry','Well','HD','Packed']){
    const file=r['kyotoPlume'+suffix]
    assert.ok(file.includes('/kyoto-plume/')&&r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
  }
  assert.equal(r.fingerprints[r.kyotoPlumeWell],r.fingerprints[r.kyotoKindlingWell])
  assert.notEqual(r.fingerprints[r.kyotoPlumePacked],r.fingerprints[r.kyotoKindlingPacked])
})
test('Kyoto smaller flame study keeps the well route and earlier brigade intact',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['小火焰','町屋火苗'])
  for(const suffix of ['Entry','Well','HD','Packed']){
    const file=r['kyotoKindling'+suffix]
    assert.ok(file.includes('/kyoto-kindling/')&&r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
  }
  assert.equal(r.fingerprints[r.kyotoKindlingWell],r.fingerprints[r.kyotoBrigadeEntry])
  assert.notEqual(r.fingerprints[r.kyotoKindlingPacked],r.fingerprints[r.kyotoBrigadePacked])
})
test('Kyoto bucket brigade has a distinct local entry and both full-city builds',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['居民救火','水井打水'])
  for(const suffix of ['Entry','HD','Packed']){
    const name=r['kyotoBrigade'+suffix]
    assert.ok(name.includes('/kyoto-brigade/')&&r.missing.includes(name))
    assert.match(r.fingerprints[name],/^[a-f0-9]{64}$/)
    assert.notEqual(r.fingerprints[name],r.fingerprints[r['kyotoFire'+suffix]])
  }
})
test('Kyoto incident is discoverable separately from the normal full city',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['火烧本能寺','汲水救町'])
  for(const suffix of ['Entry','Street','HD','Packed']){
    const file=r['kyotoFire'+suffix]
    assert.ok(file.includes('/kyoto-fire/')&&r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
  }
  assert.notEqual(r.kyotoFireEntry,r.kyotoFireStreet)
  assert.notEqual(r.fingerprints[r.kyotoFirePacked],r.fingerprints[r.kyotoGalleryPacked])
})
test('Kiyomizu gallery lookup keeps the tower and Oku entrances and the prior pair',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['连廊断裂'])
  assert.ok(r.kyotoGalleryEntry.endsWith('/kyoto-gallery/塔畔连廊.html'))
  assert.ok(r.kyotoGalleryOku.endsWith('/kyoto-gallery/清水寺巡礼.html'))
  for(const suffix of ['Entry','Oku','HD','Packed']){
    const file=r['kyotoGallery'+suffix]
    assert.ok(r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
    if(suffix==='HD'||suffix==='Packed'){
      const prior=r['kyotoDeck'+suffix]
      assert.equal(file,prior.replace('/kyoto-deck/','/kyoto-gallery/'))
      assert.notEqual(r.fingerprints[file],r.fingerprints[prior])
    }
  }
})
test('Kiyomizu deck fix keeps the earlier city builds available for reproduction',()=>{
  const [r]=inspectStudies(root+'absent-local-studies',['木台闪烁'])
  for(const suffix of ['Entry','HD','Packed']){
    const file=r['kyotoDeck'+suffix],prior=r['kyotoValley'+suffix]
    assert.equal(file,prior.replace('/kyoto-precinct/','/kyoto-deck/'))
    assert.ok(r.missing.includes(file))
    assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
    if(suffix!=='Entry')assert.notEqual(r.fingerprints[file],r.fingerprints[prior])
  }
})
test('Kiyomizu valley entry and both city builds are independent of the ridge study',()=>{
  for(const term of ['双舞台','弁天池','逆行归山','外阵','628612']){
    const [r]=inspectStudies(root+'absent-local-studies',[term])
    assert.ok(r.kyotoValleyEntry.endsWith('/kyoto-precinct/清水寺巡礼.html'))
    for(const suffix of ['Entry','HD','Packed']){
      const file=r['kyotoValley'+suffix],prior=r['kyotoRidge'+suffix]
      assert.ok(file.includes('/kyoto-precinct/')&&r.missing.includes(file))
      assert.match(r.fingerprints[file],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[file],r.fingerprints[prior])
    }
  }
})
test('Kyoto footpath and photo entry keep the earlier Otowa pair separate',()=>{
  for(const term of ['拍照点','观景点','南岭','626850']){
    const [r]=inspectStudies(root+'absent-local-studies',[term])
    assert.ok(r.kyotoRidgeEntry.endsWith('/kyoto-okunoin/清水寺观景.html'))
    for(const [current,old] of [[r.kyotoRidgeHD,r.kyotoOtowaHD],[r.kyotoRidgePacked,r.kyotoOtowaPacked]]){
      assert.equal(current,old.replace('/kyoto-otowa/','/kyoto-okunoin/'))
      assert.ok(r.missing.includes(current))
      assert.match(r.fingerprints[current],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[current],r.fingerprints[old])
    }
  }
})

test('Otowa study resolves the whole Kyoto scene separately from the previous courts',()=>{
  for(const term of ['清水巡礼','清水寺','音羽山','悬造舞台','奥之院','625374']){
    const [r]=inspectStudies(root+'absent-local-studies',[term])
    for(const [name,prior] of [[r.kyotoOtowaHD,r.kyotoCourtsHD],[r.kyotoOtowaPacked,r.kyotoCourtsPacked]]){
      assert.equal(name,prior.replace('/kyoto-courts/','/kyoto-otowa/'))
      assert.ok(r.missing.includes(name))
      assert.match(r.fingerprints[name],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[name],r.fingerprints[prior])
    }
  }
})

test('Kyoto landmarks resolve to their own files and preserve the field study',()=>{
  for(const term of ['双地标','龙跃池','车寄','石垣壕沟','闭门','621128']){
    const [r]=inspectStudies(root+'absent-local-studies',['京都',term])
    for(const [name,original] of [[r.kyotoCourtsHD,r.kyotoFieldsHD],[r.kyotoCourtsPacked,r.kyotoFieldsPacked]]){
      assert.equal(name,original.replace('/kyoto-fields/','/kyoto-courts/'))
      assert.match(r.fingerprints[name],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[name],r.fingerprints[original])
    }
  }
})

test('Kyoto field and grass references keep river and city baselines accessible',()=>{
  for(const term of ['野地','郊野','田埂','草丛','616041']){
    const [r]=inspectStudies(root+'absent-local-studies',['京都',term])
    for(const [name,original] of [[r.kyotoFieldsHD,r.kyotoRiverHD],[r.kyotoFieldsPacked,r.kyotoRiverPacked]]){
      assert.equal(name,original.replace('/kyoto-river/','/kyoto-fields/'))
      assert.ok(r.missing.includes(name))
      assert.match(r.fingerprints[name],/^[a-f0-9]{64}$/)
      assert.notEqual(r.fingerprints[name],r.fingerprints[original])
    }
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
