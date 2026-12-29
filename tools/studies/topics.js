import {area,town} from './town.js'

const pc=area+'pc-town/', actor='ResourceLibrary/characters/studies/hideyoshi-lossless/'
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
  ...Array.from({length:22},(_,i)=>page(i+1)),
  ...Object.values(town).filter(v=>typeof v==='string'&&v.startsWith(area)),
  town.entry
].map(path=>[path.slice(area.length).split('/')[0],path]))
