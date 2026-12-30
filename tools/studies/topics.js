import {area,town} from './town.js'
import legacyHead from '../kyoto-actor/legacy-head.cjs'

const pc=area+'pc-town/', actor='ResourceLibrary/characters/studies/hideyoshi-lossless/'
const wardrobe=area+'kyoto-life-r20/wardrobe/',atlas=wardrobe+'catalog-02/'
const resident=area+'kyoto-life-r20/actor-01/',portrait=area+'kyoto-life-r20/face-01/',solo=resident+'i/'
const gaze=resident+'n/',indexed=resident+'o/'
const living=area+'kyoto-living-r21/',laboratory='tools/kyoto-living/'
const cast='ResourceLibrary/characters/studies/kyoto-cast-local/'
const headChecks=['tools/kyoto-actor/legacy-head.cjs','tests/kyoto-head-policy.test.js']
const facialShots='open partial shut recover smile lift knit return answer restored right rightLook left leftLook threequarter threequarterLook profile profileLook distance'
const streetShots='open front face neutral smile brow focus auto bow side back angle step run run2 shop evening night return walk'
const stills=(dir,shots)=>shots.split(' ').map(key=>dir+key+'.jpg')
const temple=n=>area+'temple-street-v'+String(n).padStart(2,'0')+'/'
const page=n=>temple(n)+(n===1?'README.md':n===14?'compile.py':n===13?'寺前町·藤吉郎.html':
  n===15?'寺前町·整街.html':n===16||n===17?'寺前町·横屏.html':n>=18?'Temple.html':'index.html')
const pins=(...prefixes)=>Object.fromEntries(Object.entries(town.fingerprints)
  .filter(([p])=>prefixes.some(prefix=>p.startsWith(prefix))))
const list=(prefix,names)=>names.split(' ').map(name=>prefix+name)
const study=(id,title,tags,entry,scope,modules,options={})=>({
  id,title,tags,entry,scope,modules:modules.split(' '),files:[],...options
})

// Keep each replay independent. Historical comparisons do not silently replace the selected input.
export const topics=[
  study('kyoto-living','京之町活人城市 · 市井百景','活人城市 京之町 城市生活 町人录 NPC 店主 交货 过桥 分层人口 商业街 人物工坊 多人性能 路人行走 市井动作 转身 落脚 手部重定向 抓握 诵念 念珠 手指穿插','docs/kyoto-living.md',
    'R19e 整城生活研究。R49 首页，R60 昼夜火警实测，R64 短程复看，R65b 仅在 Astra 验证 UE4 骨序，保留 N 绑定。旧头模已否决，仅供技术对照。仁王人物与千人战场选型见 docs/kyoto-actor-audit.md。L 选居民，J 访店，X 招呼，V 跟随，H 净景。','animation navigation resources fire elements',{
      candidate:living+'index.html',rejected:legacyHead.rejected,
      views:list(living,'reviews/r49-film.html r49/京之町.html r49/原图全模.html r49/details.html r49/silkroad/silk107.jpg r49/silkroad/oldsave.jpg r48/details.html r47/cost.html r45/details.html r44/details.html r43/details.html r42/bridgefilm/京之町.webm r42/fabricfilm/京之町.webm r42/relayfilm/京之町.webm r42/walkfilm/京之町.webm r39/cameras.html r39/ranges.html reviews/r42-quarter.html r42/京之町.html r42/原图全模.html r42/details.html r42/journey/shop45.jpg r42/cloth/shift31.jpg r41/knees.html r41/details.html r41/silt/sole16.jpg r40/details.html r40/rice/shift30.jpg r39/full.html r39/compare.html reviews/r39-market.html r39/京之町.html r39/原图全模.html r39/details.html r39/repair.html r39/indigo/batch23.jpg r39/silk/after.jpg r38/bridge/road29.jpg r38/kin/merchant.jpg r38/journey/shop31.jpg r38/details.html r37/details.html r36/faces.html r36/details.html r36/submission.html reviews/r32-living.html r32/京之町.html r32/原图全模.html r32/details.html r32/cycle/start.jpg r32/friends/京之町.webm r32/closing/京之町.webm r34/details.html r24/full.html r24/compare.html r17/京之町.html r17/原图全模.html r17/details.html r16/road/京之町.webm r16/bed/rest17.jpg r14b/iron/strike1-1.jpg r16/silk/stage4.jpg r13/brigade/京之町.webm m/reel/京之町.webm n1/full.html r10/size.html q4/dynamic.html r3/split.html r6/route.html r7b/compare.html r8b/selection.html r9d/watch/start.jpg r7b/prayer/worship7.jpg r9d/portraits/q4.jpg r10/rice/hands10.jpg r10/greens/after.jpg n1/visits/counter9.jpg m/diary/bridge.jpg p1/labor/挑担-3.jpg r3/portraits/q4.jpg r2/shops/hands9.jpg q4/repose/sleep.jpg'),
      files:[...headChecks,'docs/kyoto-living-handoff.md','docs/kyoto-actor-audit.md','tools/kyoto-actor/ue4-audit.cjs',
        'tools/kyoto-actor/solo.js','tests/kyoto-actor.test.js',
        'tools/kyoto-actor/town-walk.cjs','tools/kyoto-actor/town-walk.py','tests/kyoto-town-walk.test.js',
        ...list('tools/kyoto-actor/','town-library.cjs town-library-check.cjs town-player.js town-controls.js town-props.cjs town-gallery.cjs town-gallery.html'),
        ...list('tools/kyoto-actor/','town-hands.cjs town-hands.html'),
        'tests/kyoto-town-library.test.js',
        ...list(laboratory,'standard-rig.test.js pose-capacity.cjs rig-order.js rig-order.test.js skin-pack.cjs skin-stream.js skin-probe.cjs skin-stream.test.js'),
        'tools/kyoto-actor/jaw-audit.cjs',
        ...list('tools/kyoto-actor/','cast-build.cjs cast-render.js cast-views.js cast-transfer.py cast-check.py cast-review.html'),
        ...list('tools/kyoto-actor/','cast-outfit.ps1 cast-outfit.py cast-walk.py cast-walk.js cast-walk-check.py cast-wardrobe.html'),
        ...list(living,'r65b-rig/sources.json r65b-rig/京之町.html r65b-rig/原图全模.html'),
        ...list(living,'r49/home/report.json r49/reading/report.json r50/night/report.json r51/cost.html r51/cost.json r51/standard/report.json r51/spans/report.json r54/letters.html r54/greens/report.json r54/fan/report.json'),
        ...list(living,'r57/compare.html r57/steady/report.json r57/cloud/report.json r57/regular/report.json r57/orbit/report.json r57/orders/report.json r57/plant/report.json r58/sources.json r59/sources.json r59/night/report.json r59/plant/report.json r59/direct/report.json r59/buffered/report.json'),
        ...list(living,'r60/audit.json r60/day/report.json r60/night/report.json r60/nightfilm/report.json r60/nightfilm/京之町.webm r61/sources.json r62/sources.json r63/sources.json r64/sources.json r64/京之町.html r64/原图全模.html'),
        ...list(laboratory,'affine.js affine.test.js district-alarm.md district-alarm.test.cjs district-exchange.cjs district-production.cjs drapery.md letter-ledger.cjs motion-doorstep.cjs motion-sole.cjs motion-stride.cjs motion-weight.cjs pair-audit.cjs passage.js passage.test.js plant-cart.js plant-report.md street-pairs.cjs trail-audit.cjs wardrobe-coiffure.cjs wardrobe-lap.cjs wardrobe-locks.cjs wardrobe-survey.cjs wares-view.cjs wares.js wares.test.js'),
        'tools/kyoto-actor/cloth.cjs','tools/kyoto-life/pose.js',
        ...list(laboratory,'build.cjs baseline.cjs render.js levels.js material.cjs landmarks.py fitting.js fittings.cjs tailoring.cjs portraits.cjs'),
        ...list(laboratory,'berth-map.cjs berth.js berth.test.js smith.js bolt.js bolt.cjs bolt-test.cjs bolt.md forge.cjs station.cjs spray.cjs pail.js pail.test.js house.cjs kin.cjs pair-follow.js pair-follow.test.js'),
        ...list(laboratory,'motion-steps.cjs motion-repose.cjs motion-bed.cjs motion-station.cjs district-social.cjs district-work.cjs district-travel.cjs district-watch.cjs wardrobe-bedding.cjs wardrobe-inspection.cjs'),
        ...list(laboratory,'batch.js batch.test.js wet-projection.js wet-projection.test.js sequence.cjs sequence.html parcel.cjs parcel.test.js expression-life.js expression-life.test.js voices.cjs freight.cjs composition.cjs'),
        ...list(laboratory,'district-freight.cjs surface-pack.cjs surfaces.js surfaces.test.js inside-follow.js inside-follow.test.js waybill.js waybill.test.js walkjob.cjs writing.cjs face-angle.cjs wardrobe-ledger.cjs wardrobe-fingers.cjs wardrobe-elbow.cjs motion-ledger.cjs doors.cjs satellite.cjs compare.cjs shutters.js shutters.test.js'),
        ...list(living,'r18/details.html r19/details.html r20a/wall.html r21/details.html r21/voices/report.json r21/side/q4.jpg r22/details.html r22/tea/report.json r23/table.html r24/details.html r24/life.html r26/details.html r26/walkjob/report.json r27/doors.json r27/benches.json'),
        ...list(living,'r10/京之町.html r10/原图全模.html n1/size.html r11clip/reflection.html r11clip/day/report.json r12/details.html r13/brigade/report.json r14b/details.html r15/details.html r15/geometry.html r16/details.html r16/pipelines.html r16/road/report.json r17/six/report.json r17/maple/report.json r17/silk/report.json'),
        ...list(living,'r27/details.html r28b/details.html r29/details.html r29c/details.html r29c/home/report.json r31a/details.html r31a/markers.html r31a/depth.html r32/cycle/report.json r32/night/report.json r32/hat/report.json r33/aprons.json r34/home/report.json r34/reading/report.json r34/desks/report.json r34/rack/report.json r35/both/report.json r35/wet/report.json'),
        ...list(laboratory,'foot-contact.cjs sole-occlusion.js sole-occlusion.test.js bound-silk.cjs bundle-follow.js motion-bundle.cjs wardrobe-bundle.cjs wander.js street-hud.cjs floor-audit.cjs underdress.js underdress.test.js body-probe.cjs district-alarm.cjs alarm-watch.cjs'),
        ...list(laboratory,'drapery.js drapery-apron.cjs drapery-check.cjs plant-step.js plant-verify.cjs plant-audit.cjs errand-book.js errand-book.md errand-book.test.cjs errand-walk.cjs letter-walk.cjs sky-blend.js sky-blend.test.js weather-check.cjs trunk-camera.js door-orbit.cjs'),
        ...list(living,'r39/views/summary.json r39/ranges.json r42/bridgefilm/report.json r42/fabricfilm/report.json r42/relayfilm/report.json r42/walkfilm/report.json r43/contact/report.json r43/track/report.json r44/silkroad/report.json r44/first/report.json r45/hud/report.json'),
        ...list(living,'r47/floor/report.json r47/layers/report.json r47/stock/report.json r47/panels/report.json r47/panels2/report.json r47/cost.json r47/reading/report.json r48/first/report.json r49/silkroad/report.json r49/companions2/report.json r50/locks/report.json r50/fibres/report.json r50/market/report.json r44/day/report.json r50/day/report.json r44/night/report.json'),
        ...list(laboratory,'head-ranges.js head-ranges.test.js head-samples.cjs textiles.js textiles.test.js lot.cjs visitors.js visitors.test.js visitors.cjs lookup.cjs portraits-compare.html portraits-compare.cjs submit.cjs rain-shop.cjs parasol.cjs district-parasols.cjs wardrobe-parasol.cjs motion-parasol.cjs weathering.js weathering.test.js damp-route.cjs'),
        ...list(laboratory,'inside-follow.js inside-follow.test.js shift-lens.js shift-lens.test.js relief.cjs foot-rain.cjs seams-compare.cjs seams.cjs motion-focus.cjs motion-friends.cjs district-shift.cjs'),
        ...list(living,'r39/home/report.json r39/reading/report.json r40/companions2/report.json r40/journey/report.json r40/silk/report.json r40/silk2/report.json r40/rice/report.json r40/rain/report.json r41/companions2/report.json r41/lap/report.json r41/sole/report.json r41/silt/report.json r42/sources.json r42/journey/report.json r42/street/report.json r42/cloth/report.json'),
        ...list(living,'r35/depth.html r35/submission.html r35/details.html r36/lookup/report.json r36/rack/report.json r36/eaves/report.json r36/desks/report.json r37/home/report.json r37/reading/report.json r38/kin/report.json r38/bridge/report.json r38/journey/report.json r38/tress/report.json r38/hair.html r39/indigo/report.json r39/silk/report.json r39/samples/report.json r39/sources.json'),
        ...list(laboratory,'prayer-follow.js prayer.cjs clothing-street.cjs shopdoor.cjs motion-shutter.cjs district-shutter.cjs district-rites.cjs wardrobe-rites.cjs motion-rites.cjs wardrobe-distinct.cjs wardrobe-hamper.cjs'),
        ...list(laboratory,'complexion.cjs desk-lens.js desk-lens.test.js desks.cjs timing.cjs queue-report.cjs day.cjs showers.cjs district-showers.cjs district-yoke.cjs wardrobe-yoke.cjs motion-yoke.cjs yoke.cjs gait-freight.cjs motion-walk.cjs read-reports.cjs'),
        ...list(laboratory,'register.js street.js walk.js counter.js incident.cjs incident.js tracks.js shops.js occupations.cjs emergency.cjs errand.cjs visits.cjs journal.cjs'),
        ...list(laboratory,'district.js district.test.js district.md district-fixture.cjs district-replay.cjs district-wake.cjs district-wake-test.cjs'),
        ...list(laboratory,'motion.js motion.md motion.test.js motion-quality.cjs motion-retarget.cjs motion-contact.cjs motion-scene.cjs motion-share.cjs'),
        ...list(laboratory,'wardrobe.js wardrobe.md wardrobe-material.cjs wardrobe-audit.cjs wardrobe-coverage.cjs wardrobe-check.cjs wardrobe-contact.cjs wardrobe-seams.cjs wardrobe-size.cjs wardrobe-shops.cjs'),
        ...list(laboratory,'bench.cjs film.cjs memory.cjs inspect.cjs size.cjs report.cjs review.cjs review-test.cjs review.html'),
        ...list(laboratory,'collar.js metrics.js passers.js passers.test.js day.cjs closing.cjs rest.cjs meet.cjs teams.cjs profiler.cjs outfits.cjs route-report.cjs route-report.html views.cjs'),
        ...list(laboratory,'follow.js follow.test.js reach.js reach.test.js timing.cjs pair.cjs pair.html read-reports.cjs exchange.cjs lanterns.cjs shrine.cjs journeys.cjs nightwatch.cjs motion-gait-audit.cjs motion-gait-replay.cjs motion-handoff.cjs wardrobe-exchange.cjs wardrobe-lantern.cjs wardrobe-carry.cjs wardrobe-scalp.cjs'),
        ...list(living,'r3/route.html r4/parking/report.json r5b/arrival/report.json r6/pass/report.json r6/long.html r7b/views/summary.json r7b/prayer/report.json r7b/light/report.json r7b/dark/report.json r8b/rice/report.json r8b/silk/report.json r9d/rice/report.json r9d/silk/report.json r9d/watch/report.json r10/sources.json r10/rice/report.json r10/greens/report.json r10/gait/report.json'),
        ...list(laboratory,'district-map.cjs district-audit.cjs motion-repose.cjs motion-walk.cjs motion-replay.cjs wardrobe-belt.cjs wardrobe-fold.cjs wardrobe-sight.cjs'),
        ...list(living,'q3/cycle/report.json q4/sources.json q4/profile/report.json q4/profile/capture.json q4/repose/report.json q4/home/report.json r2/shops/report.json r2/trade/report.json r3/sources.json r3/portraits/report.json r3/suits/report.json'),
        ...list(living,'profiles.json faces/profiles.json faces/atlas.png faces/atlas-81.webp baseline.json h/alarm/report.json m/diary/report.json m/reel/report.json n1/sources.json n1/home/report.json n1/visits/report.json n1/memory-1280.json n1/memory-1920.json n1/memory-native-1920.json n1/matrix/1280-all-life.json n1/matrix/1920-all-life.json q1/replay.json q2/replay.json'),
        ...list(area,'kyoto-life-r20/atlas-81.webp kyoto-life-r20/atlas.png kyoto-soil-r19e/京之町高清.html kyoto-soil-r19e-native/京之町高清.html kiyosu-pack/prepare.cjs'),
        ...list(area+'kyoto-life-r20/actor-01/n/','四条町人.html 町人原图.html skeleton.json inputs.json'),'tools/kyoto-life/tailor.js','tools/kyoto-life/timers.cjs',
        ...list('tools/kyoto-actor/','bind.cjs render.js columns.js humanoid.js expression.js eyes.js portrait-fit.js floors.js memory.cjs')],
      compare:['kyoto-actor','costume-atlas','kyoto-ahead']}),
  study('kyoto-actor','京之町四条町人 · 骨架、近景表情与实走','人物 町人 衣装 表情 皮肤 头部 眨眼 骨骼 GPU 蒙皮 行礼 角色','docs/kyoto-actor.md',
    '单人历史技术对照。旧头模已否决，保留骨架、动画和绑定工具。P 近看，N 切表情，B 无声应答，X 行礼，C 往返米铺。六轮跟随有超预算样本。','animation navigation resources',{
      candidate:gaze+'四条町人.html',rejected:legacyHead.rejected,stage:'历史技术对照',
      views:[...list(gaze,'实景对照.html 町人原图.html motion.webm compare/base.jpg compare/town.jpg eyes/answer.jpg eyes/profile.jpg review/shop.jpg review/run.jpg'),
        ...list(solo,'四条町人.html 町人原图.html')],
      files:['docs/kyoto-gaze.md',...list('tools/kyoto-actor/','bind.cjs build.cjs check.cjs cloth.cjs columns.js compare.cjs expression.js humanoid.js maps.cjs movie.cjs path.cjs profile.cjs reference.py render.js report.cjs solo.js'),
        ...headChecks,'docs/kyoto-actor-audit.md',...list('tools/kyoto-actor/','eyes.js eye-review.cjs portrait-fit.js route.cjs memory.cjs review.html review-check.cjs floors.js floor-check.cjs'),
        ...list(resident,'cut-l.cjs cut-m.cjs'),
        ...list(gaze,'skeleton.json inputs.json review/report.json full/report.json compare/view.json cost-1280.json cost-1920.json split-1280.json split-1920.json summary.json eyes/frames.json eyes-full/frames.json album/checks.json follow-1280.json follow-1920.json memory-1280.json memory-1920.json floor-check.json compare/baseNative.jpg compare/townNative.jpg'),
        ...stills(solo+'eye-baseline/',facialShots.replace(' answer restored','')),
        ...stills(solo+'review/',streetShots),
        ...stills(gaze+'eyes/',facialShots).filter(p=>!p.endsWith('/answer.jpg')&&!p.endsWith('/profile.jpg')),
        ...stills(gaze+'eyes-full/',facialShots),
        ...stills(gaze+'review/',streetShots).filter(p=>!p.endsWith('/shop.jpg')&&!p.endsWith('/run.jpg')),
        ...stills(gaze+'full/',streetShots),
        ...list(indexed,'四条町人.html 町人原图.html inputs.json skeleton.json follow-1280.json follow-1920.json repeat-1920.json review/report.json full/report.json'),
        ...stills(indexed+'review/',streetShots),...stills(indexed+'full/',streetShots),
        ...list('tools/costume-atlas/','face-check.cjs refine-head.js head.cjs head.html head-review.cjs'),
        'tools/portrait.py','tests/portrait_test.py','tests/kyoto-actor.test.js','tools/kyoto-life/timers.cjs',
        area+'kyoto-life-r20/atlas.png',...list(portrait,'canonical_face_model.obj fit.json town.json fold/0/face.gltf v5/head.glb v5/view02/head-webp.glb v5/view02/bytes.json'),
        ...list(resident,'workwear.png maps01/portrait.webp maps01/fabric.webp cut.cjs site.json skeleton.json refs.json'),
        ...list(solo,'skeleton.json inputs.json review/report.json full/report.json compare/view.json cost-1280.json cost-1920.json split-1280.json split-1920.json summary.json motion.webm')],
      compare:['kyoto-ahead','costume-atlas']}),
  study('kyoto-street-crowd','京之町 · 四条市多人实景','四条市 市井人群 男女老少 人物情绪 有说有笑 多人跟拍 街景人群','docs/kyoto-living-handoff.md',
    'r47 用 11/14 同一头身测试 18、36、54 人。1–4 切机位，J 换人，空格暂停，H 净景。仅一段街道，人物差异与情绪表现未验收。','animation',{
      stage:'本机多人技术样段',candidate:cast+'r47/京之町.html',
      views:[cast+'r47/市井人群实录.mp4'],compare:['kyoto-living','jaw-binding'],
      files:[cast+'r47/manifest.json','docs/kyoto-actor-audit.md','tests/kyoto-town-library.test.js',
        ...list('tools/kyoto-actor/','street.js street-people.js street-render.js street-check.cjs cast-build.cjs cast-render.js town-player.js town-props.cjs town-contact.cjs town-contact-check.cjs town-grip-review.html'),
        ...list(laboratory,'affine.js wardrobe.js')]
    }),
  study('jaw-binding','角色张口 · 下颌绑定与唇缝检查','张嘴 开口 嘴巴没张开 说话 口型 嘴型 下巴 嘴唇 下唇 面部 表情 蒙皮 权重 骨骼 交谈 jaw lip mouth speech','docs/jaw-binding.md',
    '简化骨架前保留下颌分支，按绑定姿态转轴变形并测上下唇间距。京之町 11/14 r22a 近景按 B，手选交谈可拖动。无声应答，未做音素同步。换模型重查权重、转轴与唇缝。','animation',{
      stage:'离线工具与本机样段',candidate:cast+'r22a/京之町.html',
      views:[cast+'r22a/review/应答对照.mp4',...stills(cast+'r22a/review/','r22aclose r22afront r22achin r22aend')],
      compare:['kyoto-living'],
      files:['tools/jaw_binding.py','tools/test_jaw_binding.py','docs/kyoto-actor-audit.md',
        ...list('tools/kyoto-actor/','cast-transfer.py cast-render.js cast-build.cjs cast-check.py expression.js town-controls.js'),
        ...list(cast,'source/npc_11_14.glb r21/京之町.html r22a/manifest.json r22a/review/palette.json')]
    }),
  study('costume-atlas','京之町衣装图鉴与装配关系','织丰 太阁 仁王 町人 分件 骨架 蒙皮 头盔 遮发 LOD Shokuho Taikou LivingWorldNpcs','docs/costume-atlas.md',
    '本机静态投影和装配清单。按模块核查套装、遮蔽与正权重骨。旧人物未获认可，分件检查不验证整城实玩。','animation resources pose-codec',{
      candidate:atlas+'衣装图鉴.html',
      views:[atlas+'review/town.jpg',atlas+'review/angle.jpg',atlas+'review/kit4.jpg',atlas+'review/kit6.jpg',wardrobe+'衣装核查.html'],
      files:[...list('tools/costume-atlas/','read.ps1 Plate.cs index.cjs build.cjs viewer.html verify.cjs'),
        ...list(wardrobe,'resolved.json sets.json'),...list(atlas,'records.json sources.json plates.json review/report.json'),
        ...Array.from({length:688},(_,i)=>atlas+'衣装图鉴-plates/'+i+'.js'),'tests/costume-atlas.test.js'],
      compare:['kyoto-ahead']}),
  study('temple-barrel','寺前町 V21 木桶运动基线','竖缝 桶箍 闪烁 barrel','docs/stability.md',
    '选 PC 标准，确认 barrel，拖镜观察缝隙和上下绳圈。整街和高清等价未签收。','stability',{
      approved:'仅 V21 木桶移动稳定，见 docs/stability.md',candidate:page(21),views:[town.views[2]],
      files:[temple(21)+'pan.cjs'],fingerprints:pins(temple(21)),compare:['temple-engine']}),
  study('temple-engine','寺前町 V22 公共接口接入','stability 木桶 运动 抗锯齿','docs/stability.md',
    '选 PC 标准。仅空街迁移，83 类、703 处。先查 V21 原片，同镜位复走。','stability',{
      candidate:page(22),files:[temple(22)+'build.py'],compare:['temple-barrel']}),
  study('temple-hd','寺前町 V06 高清原件与 V15 计量','高清 建筑 屋瓦 近景','docs/stability.md',
    '同布局、材质和全部原机位核对。区分 V07 压缩与 V08 程序商屋。','detail terrain',{
      candidate:page(6),views:[page(15)],rejected:'积木替代高清原件，细节与材质退化'}),
  study('temple-weather','寺前町 V12 融冻与深雪','天气 环境 雨雪 车辙 结冰','docs/art-pipeline.md',
    '同时间复测融冻、六档雪厚、脚印与眼高。降水坐标和调色留样段。','weather terrain',{
      candidate:temple(12)+'寺前町·引擎版.html',views:[temple(12)+'深雪对照.html'],
      files:list(temple(12),'weather.js test-snow.mjs')}),
  study('temple-actor','寺前町 V13 秀吉进店','人物 角色 动画 落脚 IK 台阶','docs/stability.md',
    'G 到门口，W 进店，5 看鞋底。56 骨单角色，第二骨架与楼梯需另测。','animation settlement weather',{
      candidate:page(13),compare:['pc-contact','actor-archive']}),
  study('pc-contact','PC 寺前町商屋与人物接触','近景 建筑 室内 进店 镜头 遮挡 秀吉 createFloorSampler createMeshQuery sweepCylinderPath','docs/reuse.md',
    'shop、walk 为固定镜位。清除片段再行走。复查一号无路、七九十号穿插、四号帘柱。','terrain animation mesh-query mesh-sweep detail weather',{
      candidate:town.entry,views:town.views.slice(0,2),fingerprints:pins(pc),
      files:[...town.files.filter(f=>f.startsWith(pc)),...list(pc+'src/','sight.js control.js follow.js actor.js rig.js feet-center.js contact-center.js framing-default.js launch.js'),
        pc+'path-sweep.cjs',pc+'grid-floor.cjs',actor+'five.hys',actor+'result.json','tools/locked_engine.py','tools/artifact_audit.py'],
      optional:list('docs/','pc-camera.md pc-contact.md pc-town.md'),compare:['temple-actor','temple-barrel']}),
  study('pc-daylight','寺前町整街光照与模型分页','写实渲染 开放世界 泥地 檐下 门口反射光 整街分页','docs/pc-daylight.md',
    '本机 R4。P 进出、V 平视、B 预算。保留一号无路、四号帘柱和额外材质成本。未验收整城。','resources detail stability environment',{
      candidate:pc+'daylight/r4/Town.html',
      views:['shop','walk','barrel'].map(k=>pc+'daylight/r4/Town.html?clean&light=0#'+k),
      files:[town.entry,pc+'daylight/r4/inputs.json',pc+'daylight/r4/Town.json',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py pages.js residency.js camera.js lighting.glsl surface.glsl resolve.glsl materials.js capture.cjs metrics.py review.py'),
        'tests/street-lab.test.js','tools/street-lab/replay.py','tools/motion_review.py','tools/kiyosu/lifetime.js'],
      fingerprints:{[pc+'daylight/r4/Town.html']:'95ddc34995397fe38a98f35416e4d565dd035d0b29393d016c38628cb19a6ef5'},
      compare:['pc-contact','pc-surface','temple-barrel','kiyosu-life','kyoto-gallery']}),
  study('pc-field','寺前町南街 R5 · 侧光与湿泥','写实渲染 开放世界 南街 侧向遮蔽 路肩 湿泥','docs/pc-field.md',
    '独立研究候选。Street.html 起步，G 回店、P 进出、V 平视。保留 GPU 开销、上箍波动、空室和遮挡，画质未获认可。','resources detail stability environment',{
      candidate:pc+'daylight/r5/Town.html',
      views:[pc+'daylight/r5/Street.html',...['shop','walk','barrel'].map(k=>pc+'daylight/r5/Town.html?clean&light=0#'+k)],
      files:[town.entry,pc+'daylight/r5/inputs.json',pc+'daylight/r5/Town.json',pc+'daylight/r5/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py horizon.glsl air.glsl mud.glsl verge.js street.html capture.cjs metrics.py replay.py field_review.py'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r5/Town.html']:'c6e29e0f3d815d831951d765f1231ff46ee7935a7f294bb88361f472c72186c6'},
      compare:['pc-daylight','pc-contact','temple-barrel']}),
  study('pc-shared-light','寺前町 R6 · 人物与建筑共用光照','人物融合 受光 衣甲 鞋底 接触阴影 写实渲染','docs/pc-shared-light.md',
    '保留 R5 整街和原人物。Street.html 街心起步，G 回店、P 进出。默认衣甲试验，近镜点纹、暗部和 GPU 成本未验收。','resources stability environment',{
      candidate:pc+'daylight/r6/Town.html',
      views:[pc+'daylight/r6/Street.html',...['shop','walk','barrel'].map(k=>pc+'daylight/r6/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r6/inputs.json',pc+'daylight/r6/Town.json',pc+'daylight/r6/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py wear.js wear.glsl return-light.glsl sole-light.js sole-light.glsl street.html capture.cjs metrics.py replay.py light_review.py light_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r6/Town.html']:'3df3e4d5c20f7d45ecd64881c6658dfc159751bedb32012cd789d59fa1837604'},
      compare:['pc-field','pc-contact','temple-barrel']}),
  study('pc-merchants','寺前町 R7d · 布店与陶铺','町屋 商屋 织物 陶器 店面 室内 货架 写实渲染 开放世界','docs/pc-merchants.md',
    '沿用 R6 人物和整街。四号布店、八号陶铺可进出环视。一号无路、暗部和模型缓存超预算保留。','resources stability environment',{
      candidate:pc+'daylight/r7d/Town.html',
      views:[pc+'daylight/r7d/Street.html',...['shop','walk','barrel'].map(k=>pc+'daylight/r7d/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r7d/inputs.json',pc+'daylight/r7d/Town.json',pc+'daylight/r7d/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py merchant.py stock.js merchant.glsl print.glsl glaze.glsl cabinet.glsl street.html capture.cjs metrics.py replay.py merchant_review.py merchant_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r7d/Town.html']:'06c2dd6f421b130d825d686aa6e460c3df1e843f5b7c3881c0dc5ed8c44f6df1'},
      compare:['pc-shared-light','pc-field']}),
  study('pc-district','寺前町 R8 · 雨后长街','町屋 格窗 纸门 透光 挑檐 院落 作坊 植被 泥土 积水 湿地 写实渲染 开放世界','docs/pc-district.md',
    '沿用 R7d 整街。Street.html 起步，四号布店、八号陶铺。院界为局部重排，纸窗为近似透光，一号自动进店无路。','resources stability environment terrain',{
      candidate:pc+'daylight/r8/Town.html',
      views:[pc+'daylight/r8/Street.html',...['shop','walk','barrel'].map(k=>pc+'daylight/r8/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r8/inputs.json',pc+'daylight/r8/Town.json',pc+'daylight/r8/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py merchant.py stock.js district.py bays.js grove.js paper.glsl awning.glsl spill.glsl table.glsl street.html capture.cjs metrics.py replay.py merchant_review.py district_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r8/Town.html']:'bc08ac3ee71185a5a06216abeea5e5e9caaf0e60377c8049b306cba6128d60eb'},
      compare:['pc-merchants','pc-shared-light','pc-field']}),
  study('pc-machiya','寺前町 R9 · 高低町屋','屋顶 高低町屋 山墙 门头 后间隔断 漫反射 间接光 车辙 排水沟 脚印 写实渲染','docs/pc-machiya.md',
    'R8 同街，加高六间屋身，六面三次漫反射，石沟和车辙实测。上层不可进。跑街眼高和脚底间隙有微小差值，严格轨迹未通过。','resources stability terrain environment mesh-query',{
      candidate:pc+'daylight/r9/Town.html',
      views:[pc+'daylight/r9/Street.html',...['shop','walk','barrel'].map(k=>pc+'daylight/r9/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r9/inputs.json',pc+'daylight/r9/Town.json',pc+'daylight/r9/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py merchant.py stock.js district.py bays.js grove.js paper.glsl machiya.py lift.js loft.js room-light.js bounce.glsl lane.js street.html capture.cjs metrics.py replay.py merchant_review.py district_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r9/Town.html']:'289079a6fd9372a9a67a2166caa107370a66271aae75e6da3bb4e34eaf2f15ce'},
      compare:['pc-district','pc-merchants','pc-shared-light']}),
  study('pc-soil','寺前町 R10 · 雨后泥路','地面 泥土 车辙 泥脊 积水 湿边 砾石 旧脚印 沟石 贴地移动 写实渲染','docs/pc-soil.md',
    '沿用 R9 整街与人物。复核路肩、轮沟、横街和贴地移动。部分灰度波动增大，地表常驻开销增加，未做整城或美术验收。','resources stability terrain environment mesh-query',{
      candidate:pc+'daylight/r10/Town.html',
      views:[pc+'daylight/r10/Street.html',...['ruts','rain','walk','barrel'].map(k=>pc+'daylight/r10/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r10/inputs.json',pc+'daylight/r10/Town.json',pc+'daylight/r10/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py merchant.py district.py machiya.py soil.py soil_motion.py shingle.js wash.js lane.js grove.js verge.js materials.js mud.glsl impress.glsl alluvium.glsl street.html capture.cjs metrics.py replay.py merchant_review.py district_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r10/Town.html']:'5e046119ede551d38fa32d687e86c019000ed7bb6eb2869e3e0f21e0bab880a5'},
      compare:['pc-machiya','pc-district','pc-field']}),
  study('pc-imprint','寺前町 R11c · 落脚与水纹','地面 踩水 积水 波纹 脚印 泥土 车辙 砾石 树根 枫叶 贴地移动 写实渲染','docs/pc-imprint.md',
    '沿用 R10 整街，按鞋底落点区分洼地积水与短时泥印。复看贴地运动、沟沿和树根。未做永久变形、整城或美术验收。','resources stability terrain environment mesh-query',{
      candidate:pc+'daylight/r11c/Town.html',
      views:[pc+'daylight/r11c/Street.html',...['maple','ruts','walk','barrel'].map(k=>pc+'daylight/r11c/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r11c/inputs.json',pc+'daylight/r11c/Town.json',pc+'daylight/r11c/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py daylight.py field.py shared_light.py merchant.py district.py machiya.py soil.py soil_motion.py shingle.js wash.js lane.js grove.js verge.js materials.js mud.glsl impress.glsl alluvium.glsl imprint.py roots.js windrow.js maple.js depression.js heel.glsl stamp.glsl street.html capture.cjs metrics.py replay.py merchant_review.py district_review.html'),
        'tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r11c/Town.html']:'2604dbdb59f72279745783258f2f0cb9f75b00303f11ceec17ec36060febcef7'},
      compare:['pc-soil','pc-machiya','pc-district']}),
  study('pc-wake','寺前町 R12f · 一步入水','地面 踩水 积水 波纹 涟漪 鞋底 浅水 水滴 倒影 写实渲染','docs/pc-wake.md',
    '用户指出 R11c 过于规则的涟漪。沿用整街，近看分段落脚与泥岸的浅水波。复拍逐像素比对有差异，未做美术验收。','weather terrain environment stability',{
      candidate:pc+'daylight/r12f/Town.html',
      views:[pc+'daylight/r12f/Street.html',...['ruts','rain','walk','barrel'].map(k=>pc+'daylight/r12f/Town.html?clean&light=0#'+k)],
      files:[pc+'daylight/r12f/inputs.json',pc+'daylight/r12f/Town.json',pc+'daylight/r12f/Street.html',pc+'fixed-clock.cjs',
        ...list('tools/street-lab/','build.py imprint.py depression.js shoal.py wake.js droplets.js capture.cjs wake_review.py wake_review.html street.html'),
        'tests/shoe-water.test.js','tests/street-lab.test.js'],
      fingerprints:{[pc+'daylight/r12f/Town.html']:'1b3bfaf6aebf0d601c3d4982e66ce7eb37553f7014a93a99193ca55a73db8e1f'},
      compare:['pc-imprint','pc-soil']}),
  study('kyoto-ahead','京之町 R19e · 分区阴影与连续帧时间','京都 四条 鸭川 阴影 预加载 性能 帧率 60 帧 显存 车辙 地表 地面 遮挡','docs/kyoto-ahead.md',
    '保留 R18f 画质设置。提前分帧绘制交界阴影，拆分地表着色。六轮、短程与跨区分开验证，未验收全城恒定 60 帧。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r19e/京之町压缩.html',
      views:[area+'kyoto-soil-r19e/京之町高清.html',area+'kyoto-soil-r19e-native/京之町高清.html',area+'kyoto-soil-r18f/京之町压缩.html'],
      files:[area+'kyoto-soil-r19e/inputs.json',area+'kyoto-soil-r19e-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl traffic.cjs traffic.glsl printbed.js litter.js axles.js cart.cjs stream.cjs silt.glsl passes.py fast.cjs buffers.js district-run.cjs delta.py ahead.cjs ahead.js speed.py speed.html'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js impress.glsl'),'tests/kyoto-ahead.test.js','tests/kyoto-fast.test.js','tests/kyoto-stream.test.js',
        'docs/town-rendering-lessons.md'],
      fingerprints:{[area+'kyoto-soil-r19e/京之町压缩.html']:'e0559fc75ae8bdcd3e3080c573c664a62f7e689c668b56b455f801d9da4e9c50',
        [area+'kyoto-soil-r19e/京之町高清.html']:'39ddbc012b0cddf07972bc38926379ac28c9f30ffc1a684cd995b3765c11904b',
        [area+'kyoto-soil-r19e-native/京之町高清.html']:'99eb6f2ea9685bb53c164021f76a44bcc732a4a11504de48668b17d63f0748b5'},
      compare:['kyoto-fast','kyoto-stream']}),

  study('kyoto-fast','京之町 R18f · 整城绘制与帧时间','京都 四条 性能 帧率 60 帧 显存 车辙 地表 地面 遮挡','docs/kyoto-fast.md',
    '保留 R17d 地面、倒影和光照。按需上传原精度几何，并按实墙剔除遮挡。实走与慢帧见记录，全城稳定 60 帧待验。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r18f/京之町压缩.html',
      views:[area+'kyoto-soil-r18f/京之町高清.html',area+'kyoto-soil-r18f-native/京之町高清.html',area+'kyoto-soil-r17d/京之町压缩.html'],
      files:[area+'kyoto-soil-r18f/inputs.json',area+'kyoto-soil-r18f-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl traffic.cjs traffic.glsl printbed.js litter.js axles.js cart.cjs stream.cjs silt.glsl passes.py fast.cjs buffers.js district-run.cjs delta.py'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js impress.glsl'),'tests/kyoto-fast.test.js','tests/kyoto-stream.test.js'],
      fingerprints:{[area+'kyoto-soil-r18f/京之町压缩.html']:'6bdb3b80ca8b8992b162eed691de618b848873d4524822783ac0dde0ec8f79f6',
        [area+'kyoto-soil-r18f/京之町高清.html']:'45438efaa798457e5ccd36192f55ed78003f7b136429827fe8c065c9d29758c5',
        [area+'kyoto-soil-r18f-native/京之町高清.html']:'53a64a2302898266c0c4a9cd261c83893f088c77d67801ab85e8ac4e0db1f7a0'},
      compare:['kyoto-stream','kyoto-axles']}),

  study('kyoto-stream','京之町 R17d · 倒影与路肩','京都 四条 路肩 湿泥 砂砾 水面 倒影 性能 车辙 地表 地面 帧率 包体','docs/kyoto-stream.md',
    '沿用 R16a 的车次与路网。调整街道远处倒影的细节切换、近地可见性、泥水边缘与路肩植被。待复看。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r17d/京之町压缩.html',
      views:[area+'kyoto-soil-r17d/京之町高清.html',area+'kyoto-soil-r17d-native/京之町高清.html',area+'kyoto-soil-r16a/京之町压缩.html'],
      files:[area+'kyoto-soil-r17d/inputs.json',area+'kyoto-soil-r17d-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl traffic.cjs traffic.glsl printbed.js litter.js axles.js cart.cjs stream.cjs silt.glsl passes.py mirror-check.cjs'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js impress.glsl'),'tests/kyoto-stream.test.js','tests/kyoto-axles.test.js','tests/kyoto-traffic.test.js','tests/kyoto-soil.test.js','tests/kyoto-banks.test.js'],
      fingerprints:{[area+'kyoto-soil-r17d/京之町压缩.html']:'37622f0e704c71da5bc0fefe8247377bb0a2eb7a53eaf69c0c9f7a869de3003c',
        [area+'kyoto-soil-r17d/京之町高清.html']:'1a2c11ea5c76aaa05f0cdfbcf0ea44ee6faa35e059aafb4b14406a768c91b58f',
        [area+'kyoto-soil-r17d-native/京之町高清.html']:'717cc7f8945c4890eebe5269d5bcfac1f62eb7e8303f092b4a62572045d5b37c'},
      compare:['kyoto-axles','kyoto-traffic']}),

  study('kyoto-axles','京之町 R16a · 多轮距车辙','京都 地面 四条 零散 车辙 车轴 轮距 整城 泥脊 积水 包体','docs/kyoto-axles.md',
    '沿用 R15c 近景分页，按车次生成偏移、轮距与压痕，湿泥和泥脊共用轨迹。待美术与性能复看。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r16a/京之町压缩.html',
      views:[area+'kyoto-soil-r16a/京之町高清.html',area+'kyoto-soil-r16a-native/京之町高清.html',area+'kyoto-soil-r15c/京之町压缩.html'],
      files:[area+'kyoto-soil-r16a/inputs.json',area+'kyoto-soil-r16a-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl traffic.cjs traffic.glsl printbed.js litter.js axles.js cart.cjs survey.cjs'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js impress.glsl'),'tests/kyoto-axles.test.js','tests/kyoto-traffic.test.js','tests/kyoto-soil.test.js','tests/kyoto-banks.test.js'],
      fingerprints:{[area+'kyoto-soil-r16a/京之町压缩.html']:'f0602b27b6cfae41d7cfd62ee328397d177d3368df67f4ea30d42646a1df4bc6',
        [area+'kyoto-soil-r16a/京之町高清.html']:'58d9cbc49870b4422c08e84cb9dbafff6831004714ddf7c8e4c9beac8b5d78cf',
        [area+'kyoto-soil-r16a-native/京之町高清.html']:'29dae206314760737f4dd0c8ccd828fc9719831f3f58932daab73697f615cfc8'},
      compare:['kyoto-traffic','kyoto-banks']}),

  study('kyoto-traffic','京之町 R15c · 街面车辙','京都 地面 四条 近景 整城 泥脊 车辙 碎石 积水 草梗 落叶 包体','docs/kyoto-traffic.md',
    '沿用 R14d 地表与分页，增加车辙积水、草鞋印、零碎沉积和近景接触阴影。待美术与性能复看。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r15c/京之町压缩.html',
      views:[area+'kyoto-soil-r15c/京之町高清.html',area+'kyoto-soil-r15c-native/京之町高清.html',area+'kyoto-soil-r14d/京之町压缩.html'],
      files:[area+'kyoto-soil-r15c/inputs.json',area+'kyoto-soil-r15c-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl traffic.cjs traffic.glsl printbed.js litter.js'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js impress.glsl'),'tests/kyoto-soil.test.js','tests/kyoto-banks.test.js','tests/kyoto-traffic.test.js'],
      fingerprints:{[area+'kyoto-soil-r15c/京之町压缩.html']:'1a1fc66cfa8ed0500be461be769fa694aea111bf1c2752dd86b2ab34f44b9f34',
        [area+'kyoto-soil-r15c/京之町高清.html']:'b366d41dc1d508374e9112e478f51313338b98fec3d84588e2cbc0c4c97b4478',
        [area+'kyoto-soil-r15c-native/京之町高清.html']:'870ad69fff1929e7dbb40f09ee67953ad853bee4d62ac845257875512c01e50f'},
      compare:['kyoto-banks','pc-imprint']}),

  study('kyoto-banks','京之町 R14d · 水岸与地表','京都 地面 整城 镜湖池 鸭川 岸距 卵石 草丛 小包 材质 东福寺','docs/kyoto-banks.md',
    '沿用 R13d 材质和原地形。池塘连续岸距、湿砂过渡和近岸分页，保留旧包及整套原贴图。待美术复看。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-r14d/京之町压缩.html',
      views:[area+'kyoto-soil-r14d/京之町高清.html',area+'kyoto-soil-r14d-native/京之町高清.html',area+'kyoto-soil-d/京之町压缩.html'],
      files:[area+'kyoto-soil-r14d/inputs.json',area+'kyoto-soil-r14d-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町高清.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html route.cjs banks.js districts.cjs strand.js zones.glsl grain.glsl'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js'),'tests/kyoto-soil.test.js','tests/kyoto-banks.test.js'],
      fingerprints:{[area+'kyoto-soil-r14d/京之町压缩.html']:'922b1d2e0a869b7211f68a671fb1b191ac1e93655c3ab51b4db3449ed0f009b7',
        [area+'kyoto-soil-r14d/京之町高清.html']:'2b12926a7b83ce6be9a665a716e6be09bc4e71930c31f00e43f1631f469dfbc3',
        [area+'kyoto-soil-r14d-native/京之町高清.html']:'b0666266a771d5cee05020fca8a180641080b8827d57774647f109b840ce962d'},
      compare:['kyoto-soil','pc-wake']}),

  study('kyoto-soil','京之町 R13d · 雨后的路','京都 地面 整城 泥土 水洼 分块 车辙 材质 贴图 体积 包体 浅水','docs/kyoto-soil.md',
    '整城近地面，按距离生成和回收碎石、泥脊与落叶。保留整套原贴图版。小包纹理有损，未做整城美术验收。','weather terrain environment stability',{
      candidate:area+'kyoto-soil-d/京之町压缩.html',
      views:[area+'kyoto-soil-d/京之町高清.html',area+'kyoto-soil-native/京之町高清.html',area+'kyoto-gallery/京之町高清.html'],
      files:[area+'kyoto-soil-d/inputs.json',area+'kyoto-soil-native/inputs.json',pc+'fixed-clock.cjs',
        ...list(area+'kyoto-gallery/','build.cjs pack.cjs layout.json 京之町压缩.html'),
        ...list('tools/kyoto-soil/','build.cjs walk.cjs materials.py expand.js original.js contact.js relief.glsl strata.js tiles.js capture.cjs review.py review.html'),
        ...list('tools/street-lab/','wake.js heel.glsl droplets.js'),'tests/kyoto-soil.test.js'],
      fingerprints:{[area+'kyoto-soil-d/京之町压缩.html']:'c717989f6dc7342ed003c4ee0445cc3cc5afdc2982544c8db855df069bf20c0a',
        [area+'kyoto-soil-d/京之町高清.html']:'e4b8200697079c0012e8ffc02e32a823ef6b66c59dc5ea3f0c2d0591d8e52124',
        [area+'kyoto-soil-native/京之町高清.html']:'860356ce003a9c44ffc7a3c4fafb27042b3db60a6b8a349d0cc0132c2c1c08d0'},
      compare:['pc-wake','pc-soil']}),
  study('pc-surface','PC 模型分块与切店','性能 资源池 显存 材质 近景 静态顶点 compactIndexedTriangles','docs/art-pipeline.md',
    '同路线测上传、缺页、内存回落和上下文恢复。不能把压紧当作减面。','resources detail mesh-buffers budget',{
      files:[pc+'src/store-tour.js'],optional:['docs/pc-surface.md']}),
  study('actor-archive','秀吉五套无损人物审片','人物 角色 服装 蒙皮 归档','docs/art-pipeline.md',
    '0.21.0 审片，保留原精度，核对五套还原和握点。仅本机研究。','animation pose-codec',{
      candidate:actor+'秀吉·无损审片.html',files:list(actor,'README.md result.json five.hys verify.mjs')}),
  study('buildings','日式建筑选材与城镇规划','建筑 清查 地编 城镇生成 原型','docs/jp-building-census.md',
    '按文档定位 book49a，运行 census.py verify。445 原型不代表比例、进入性或授权。','settlement',{
      files:[pc+'census.py','docs/jp-building-guide.md','docs/jp-town-layout.md'],optional:['docs/pc-library.md','input/town-study.html']}),
  study('kiyosu-speed','清洲城町开发与性能','城镇 清洲 帧率 LOD 合批','docs/jp-kiyosu-construction.md',
    'yard 为原版。按原路线复测近景、俯视和远景差异。','detail stability',{
      candidate:town.candidate,views:[town.entrance,town.yardCandidate],files:list(area+'kiyosu-speed/','tiles.js lod.js batch.js'),
      fingerprints:pins(area+'kiyosu-speed/'),
      rejected:'简化渲染器、裸模型和平涂地表退回，保留 A 案布局。见 docs/reuse.md'}),
  study('kiyosu-pack','清洲单文件封装','清洲 压缩 二进制','docs/jp-kiyosu-construction.md',
    '对照 speed 全景与双入口。不得转码保存。','budget',{candidate:town.packedCandidate,
      files:['tools/kiyosu/build.cjs',town.candidate,town.entrance],fingerprints:pins(area+'kiyosu-speed/',town.packedCandidate),compare:['kiyosu-speed']}),
  study('kiyosu-life','清洲内存回收','清洲 性能 显存 释放','docs/jp-kiyosu-construction.md',
    '普通入口测往返和重进，?check 另测碰撞。','resources webgl',{candidate:town.memoryCandidate,
      files:['tools/kiyosu/lifetime.js','tests/kiyosu.test.js'],fingerprints:pins(town.memoryCandidate),compare:['kiyosu-pack']}),
  study('kyoto-gallery','京都常态城景与连廊','京都 清水寺 奥之院','docs/jp-kyoto.md',
    '75 至 78 号看转角、柱础和支路。57 号是旧南岭观察点。','terrain settlement',{
      candidate:town.kyotoGalleryEntry,fingerprints:pins(area+'kyoto-gallery/')}),
  study('kyoto-elements','京都本能寺火灾与取水','京都 火灾 救火 延烧 火焰 元素反应 createFireWorld createFireResponse','docs/jp-kyoto.md',
    '0.27.0 独立预览。运行 node tools/kyoto/fire-test.cjs。临时响应者，未接正式居民、存档或战损。','fire elements navigation fx',{
      candidate:town.kyotoElementsEntry,views:[town.kyotoElementsWell,town.kyotoElementsShop,town.kyotoElementsWest],
      files:[...list('tools/kyoto/','incident.js fire-test.cjs audit.cjs plume-test.cjs inject.cjs'),
        ...list(area+'kyoto-elements/','layout.json world.js place.js banks.js country.js courts.js gallery.js ridge.js otowa.js'),
        area+'kiyosu-pack/prepare.cjs'],
      fingerprints:pins(area+'kyoto-elements/',area+'kiyosu-speed/'),compare:['kyoto-gallery']}),
  study('structure','建筑烧穿与承重倒塌','火灾 物理 破坏','docs/jp-structure-handoff.md',
    '仅方案。先查单栋构件连接，未验证倒塌。','fire mesh-sweep',{stage:'研究设想'}),
  study('portrait','人物近景制作与装配','角色 头发 美术 绑定','docs/portrait-study.md',
    '离线半身试验。全身、异体型和换装恢复另验。','animation',{files:list('tools/','portrait.py portrait-rig.js portrait-hair.js portrait-fibres.js portrait-surface.js')}),
  study('resources','资源锁与动作选段','动画 骨架 动作 内容包 资源管理','docs/resource-kit.md',
    'resource-kit 1.1.0。按锁检查依赖、来源和选择范围。','resources animation',{files:['tools/audit-resources.js',...list('tools/resource-kit/','package.json index.js cli.js motion.js preview.js')]}),
  study('art-tools','材质烘焙与序列帧','美术 贴图 材质 图集 工具','docs/flipbook.md',
    '复核贴图通道、图集边缘和采样。源文件与许可留在项目。','flipbook surface-fx',{stage:'离线工具',
      files:['tools/materials.py','tools/flipbook.py','tests/assets_test.py','tools/test_flipbook.py']}),
  study('cinematic','演出与镜头研究','镜头 动画 演出','docs/cinematic-study.md',
    '只保留技术调查，未作为公共接口或开发排期。','controls animation',{stage:'研究设想'}),
  study('audio','空间混音与声音索引','音频 声音 音效','docs/quality-progress.md',
    '阵前与烬关选源各自保留。检查距离、遮挡和并发，听感另验。','audio',{files:list('tools/','soundbank.py audition.py')}),
  study('water','水体与流场','水面 波浪 海流 倒影','docs/environment.md',
    '区分波面斜率和海流，重放正反向水流及干地遮罩。','water webgl',{files:list('tests/','water_browser.py wave_browser.py')}),
  study('physics','物理、导航与外部组件评估','刚体 碰撞 寻路','docs/component-study.md',
    '隔离实验，尚无整套刚体运行时。先核对几何、格网与离线扫掠。','geometry navigation mesh-sweep',{stage:'技术原型'}),
  study('combat','战斗和 AI 的职责边界','战斗 AI 群体 行为 决策 技能','docs/standard-runtime.md',
    '数值和时序复用公开接口。战术、命中裁决和回写留在游戏。旧讨论签名不可直接调用。','geometry simulation timeline motion input controls animation abilities',{
      files:['docs/combat-controls.md','docs/capability-audit.md','examples/fixed-motion.js']}),
  study('qc','视觉验证与性能诊断','QC 验收 回归 运动 闪烁','tools/qc/README.md',
    '诊断、自测、候选验收和发布分开。只读比较匹配候选的报告。','stability budget',{
      files:list('tools/','artifact_audit.py motion_review.py qc/gate_core.py qc/meter.js')}),
  study('meadow','秋野与七景单文件','自然 地形 植被 环境','docs/meadow.md',
    'standalone.js 接受 0.12.0 或 0.13.0，七景只接受 0.13.0。不能用源码页替代单文件。','terrain environment',{
      files:['examples/meadow/standalone.js','examples/meadow/index.html','tests/meadow_browser.py','tests/environment_browser.py']})
]

// Keep a route even for superseded material. These are entry points, not additional approvals.
export const history=Object.fromEntries([
  atlas+'衣装图鉴.html',
  ...Array.from({length:22},(_,i)=>page(i+1)),
  ...['a','b','c','d'].map(v=>area+'kyoto-soil-'+v+'/京之町压缩.html'),
  ...['full','native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),

  ...['r14a','r14b','r14c','r14d-native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),
  area+'kyoto-soil-r14d/京之町压缩.html',

  ...['r15a','r15b','r15c-native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),
  area+'kyoto-soil-r15c/京之町压缩.html',

  area+'kyoto-soil-r16a-native/京之町高清.html',
  area+'kyoto-soil-r16a/京之町压缩.html',

  ...['r17a','r17b','r17c','r17d-native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),
  area+'kyoto-soil-r17d/京之町压缩.html',

  ...['r18a','r18b','r18c','r18d','r18e','r18f-native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),
  ...['r18e','r18f'].map(v=>area+'kyoto-soil-'+v+'/京之町压缩.html'),

  ...['r19a','r19b','r19c','r19d','r19d-native','r19e-native'].map(v=>area+'kyoto-soil-'+v+'/京之町高清.html'),
  ...['r19a','r19d','r19e'].map(v=>area+'kyoto-soil-'+v+'/京之町压缩.html'),

  ...Object.values(town).filter(v=>typeof v==='string'&&v.startsWith(area)),
  town.entry
].map(path=>[path.slice(area.length).split('/')[0],path]))
