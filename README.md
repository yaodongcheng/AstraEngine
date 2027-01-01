# Astra Engine

**0.38.0 · 群体模拟**　从 `@astra/engine/mass` 导入 `createMassBatch(keys,schema,{chunkSize:64})`。同一名册内以稳定键索引稠密行，schema 按字段给出数值类型数组构造器。通过 columns 读写列、flags 设置标签。query({all,none}) 生成处理器，以 (tick,visit,{period,phase}) 分频执行。visit(columns,rows,start,end) 仅读取本块的 rows[start..end)，行号缓存不得跨调用保存。当前查询的成员在回调前固定，改标签影响后续查询。变更名册请按键重建，存档和策略由项目持有。参见 tests/mass.test.js。

**0.37.0 · 角色装配**　从 `@astra/engine/assembly` 导入 `compileAssembly({rig,slots,required,sockets,items})`。按 slots 从外到内装配，每件提供 id、slot、parts，可指定 rig、独占挂点 uses、向下遮蔽的槽 hide 和无符号 32 位覆盖 mask。挂点表把名称映到关节下标或节点名，调用者负责校验实际骨表。返回的 dress 接收槽到物件 ID 的字典，结果 worn 可存盘，visible 给出有效分件，parts 依次引用原资源。用 change({head:null}) 卸下头具并恢复被遮蔽的内层，冲突抛错且保留旧结果。装备所有权、动作时机、实际网格和材质由调用方决定。见 tests/assembly.test.js 和太阁世界四入口。

**0.36.0 · 动画复用**　`compileAnimationController` 的单层工厂可用 `single(emit,first)` 取得带 step、state、time 和 inspect 的播放器。层可提供 `select(input,player)` 按名称直选，空值继续播放。restart 取 never、ended 或 always，分别表示同状态继续、播完重入或每次请求重入。不要同时配置 select 和逐状态 when。多层接口与原 animationGraph 保留。

- `compilePoseTransitions(parents,{body:{whole:true}})` 可用唯一整身区。更换 state 时，控制项的 capture(source) 可对中断姿势施加一次局部修正，normalizeEnd 用于过渡末帧归一化。samplePose 的第六参数 true 对整帧也归一化。
- `createPosePipeline` 增加 limbs 名到末端骨索引的映射。局部目标通过 targets 的 point、pole、weight 给出，无历史，适用于烘焙。先解这些目标再解有历史的 contacts。
- `samplePoseRows(out,{first,n},frame,options)` 给出骨骼纹理的 row、next 和混合到 next 的 weight。loop、stride、interpolate 控制显示，previous 和 weight 指定旧行和新动作权重。调用不改变动作时间。

**0.35.0 · 角色动画控制器**　`@astra/engine/animation` 增加多层状态选择、临时动作、动作采样、分区过渡和接触调度。旧 animationGraph 保留。控制器和姿势工厂按配置创建，每人各建一个实例。京之町 68 骨与太阁主工程 56 骨共用调度，角色规则、片段表与接触参数留在调用方。

```js
import {compileAnimationController,createPoseSampler} from '@astra/engine/animation'
import {createAnimationInspector} from '@astra/engine/animation-inspector'
const make = compileAnimationController({
  body:{initial:'idle',states:[
    {name:'run',clip:1,when:s=>s.speed>2,fade:.12,rate:1.1},
    {name:'idle',clip:0,when:()=>true}]},
  arms:{initial:'free',states:[
    {name:'hurt',priority:10,interrupt:true,when:s=>s.hit},
    {name:'wave',priority:1,loop:false,duration:.8,events:[{at:.4,id:'wave'}]},
    {name:'free',when:()=>true}]}
})
const actor = make((event,state,cycle,layer)=>queue.push({event,state,cycle,layer}))
const sampler = createPoseSampler(clips,parents.length)
const view = createAnimationInspector(host,make.layers) // 仅开发工具
actor.play('arms','wave')
actor.step(1/60,{speed:3})
actor.sample('body',sampler,pose,{fps:60})
view.update(actor.inspect())
```

- 状态按 priority 降序、同级按声明顺序，未提供 when 时用输入与状态名直接匹配。无匹配保持原状态。建议条件表末尾提供默认项。dt、duration、fade 为秒，仅状态时间受 rate 影响。每个逻辑步每层至多切换一次。play 请求非循环动作，stop 取消覆盖，正常选择在下次 step 恢复。interrupt 同级或更高可打断。回调仅入队。inspect 与采样均不推进时间。
- 片段表按句柄索引，每段提供 n 和 data。单段可覆盖 frame，以位移或玩法进度为准。sampler.cell 按左下、右下、左上、右上四片段混合。compilePoseTransitions(parents,regions) 使用分层相同的 branches 和 bones，建议区域互斥。每个实例 step(pose,controls) 输入各区的 state 与目标 weight，中断取该区上次显示姿势。切人或跳时 reset。
- createPosePipeline(parents,{layers,contacts}) 接收 compilePoseLayers 返回的工厂和按名称索引的 {tip,...接触配置}。step(pose,dt,{inputs,adjust,targets,model}) 按分层、局部调整、声明顺序接触执行，返回 weights 与 hits，最后由项目蒙皮。每帧从新姿势开始。
- timeline 的 createTrackCursor 每人每轨一份，step(track,source,{duration,loop,absolute,serial,start},marker,window) 复用 compileTrack。source 和 duration 单位一致，absolute 表示未折返的累计循环时间。重播递增 serial，跳时超出 maxCycles 默认两圈时只重新定位。倒放由项目同时反转标记和源帧。音色与真实命中由项目决定。
- 检查器接收 make.layers 和 inspect() 快照，可切层、点选条件、回放历史数据，用 dispose 移除。无 DOM 环境可只用快照。验证见 tests/controller.test.js、tests/inspector.test.js 和 tools/kyoto-living/motion.test.js。

**0.34.1 · 骨骼分层与接触 IK**　动画入口增加 `compilePoseLayers`、`createContactIK`。沿用 `mixPose` 和双骨求解，旧调用无需改签名。骨架与素材由调用方提供。见 tests/pose-layers.test.js。

```js
import {compilePoseLayers,createContactIK} from '@astra/engine/animation'
const player = compilePoseLayers(parents,{
  arm:{branches:[shoulder],fadeIn:.12,fadeOut:.18},
  gaze:{bones:[[neck,.35],[head,.65]],priority:1,mode:'additive'}
})
const mix = player() // 每个角色独立创建
const reach = createContactIK(parents,wrist,{offset:[0,0,.07],axis:[0,0,1]})
mix.step(base,dt,{arm:{pose:gesture},gaze:{pose:delta,weight:.8}})
const hit = reach.step(base,dt,{point,normal,pole},{position,rotation,scale})
```

每帧先采样新的 base，按优先级从小到大原地覆盖或叠加，同级按声明顺序。父表按父先子后排列。branches 从所列骨向下继承，bones 只覆盖指定骨，数字表示全权重，[骨号, 权重] 支持渐变与 0 排除。未选骨保持原样。pose 是独立的全骨局部姿势，additive 传平移差和局部旋转增量。dt 和淡入淡出以秒计，时长表示走满 0 到 1 的时间，缺层淡出上次姿势。weights() 查当前权重，reset() 立即清空。

接触排在混合后、蒙皮前。每肢单独建实例，point 是接触点，pole 是可选肘膝引导点，省略则沿原动作弯曲。offset 是末端骨到接触点的局部向量。传表面外法线 normal 时末端局部 axis 指向表面，也可改传绝对四元数 orientation。变换缺省为模型空间，传入世界平移、xyzw 旋转和正数统一缩放时，point、pole、normal、orientation 都按世界空间处理。逐帧更新目标，传 null 按原目标淡出，reset() 立即中断。fadeIn / fadeOut 默认 .12 / .16 秒，已有动作曲线时设为 0 并传 weight。未生效返回 null。reachable 仅表示骨长允许，point 和 error 为当前混合后实际点与残差。换目标时可设 maxTurnRate（弧度/秒）限制三个局部关节的转速。传 extensionAxis 指定手指伸直方向，目标超出臂长时在 relaxDistance 模型单位内放松到前臂方向。二者默认关闭，精确装备挂点不增加滞后。仍须由调用方检查障碍、关节限位、支撑、物体表面与手指姿态。

**0.33.0 · 路径平滑**　`@astra/engine/navigation` 增加 `smoothRoute(points, accept, {passes:3})`。输入二维坐标对，保留首尾及步数。项目用 `accept(from,to,endIndex)` 验证每条替换边的净空和事件条件。已有网格寻路接口不变。见 tests/smooth-route.test.js。

**0.32.0 · 媒体播放**　`@astra/engine/audio` 新增 `createMediaPair(music, speech, {level, duck})`，调用方提供两个独立媒体元素和音量。用 `score(url)` 播放循环背景音，收到 `blocked` 后在用户手势中调用 `score()` 重试。用 `speak(url)` 替换当前语音，播放时压低背景音，`stopSpeech()` 立即恢复。旧请求返回 `superseded`。退出时 `dispose()` 移除监听，URL 由项目管理。已有空间混音接口保持兼容。验证见 tests/media-pair.test.js。

**开工先查已有成果。** 运行 `node tools/astra.js study 关键词`，与 `npm run search` 的公开接口互补。日式城镇用 `node tools/astra.js study town --strict`，在本机复看寺前町再施工。见[成果复用与视觉回归](docs/reuse.md)。

**[引擎结构与文档导航](docs/engine-overview.md)**　按职责查找 35 个公开入口、源码、示例、资源边界与验证命令。当前版本以 [package.json](package.json) 为准。

**0.31.0 · [布料与风场能力总览](docs/cloth.md)**　布料支持重力下垂、运动惯性、固定缝边、胶囊接触和双面受风。[共享风场](docs/wind.md) 提供持续风、阵风和建筑遮挡。清洲已将衣袖、下摆、旗帜、植被和炊烟接入同一风场。运行 `node examples/cloth-wind.mjs` 可独立复查。

0.30.0 在[分层注视](docs/focus.md) `@astra/engine/focus` 增加 `createAttention()`。按对象、优先级和持续区间维护注意力，逐步更新目标位置，再用 `createFocusTracker()` 分配眼、头、上身和全身转角。

0.28.0 增加 [布料约束](docs/cloth.md) `@astra/engine/cloth`。用 `createCloth({limits,links})` 创建独立布片，`step(dt,targets,capsules)` 接收秒、世界坐标 XYZ 目标点和可选胶囊体。零限距随动固定。切场调用 `reset`。模型选区、姿态和渲染由调用方提供。

0.27.0 增加 `@astra/engine/fire`。通过 elements 和 navigation 组合可燃表面、湿度、风向传播与救援调度。场景提供材质参数、寻路与表现，详见[元素反应](docs/elements.md)。

0.26.0 在独立的 `@astra/engine/mesh-sweep` 提供 `sweepCylinderPath(points, radius, height, triangles)`，用于离线路线净空审计。points 为非空数组，每项是直立圆柱底面中心的 XYZ，Z 向上，半径与高度为正，路径分段直线插值。triangles 是每面 9 个连续数的同尺度 XYZ 数组，双面、含边界及退化线点。返回 Int32Array，每段 −1 为无相交，非负值为输入顺序首个相交面编号，单点测静止。采用浮点几何，接触边界应留业务余量。仅测实体与面相交，不给首次碰撞时刻，不判断封闭体内部、支撑、踏步或通行策略。按路线建树，逐面访问，适合批量验收。逐帧视线沿用 mesh-query。

0.25.0 增加 `@astra/engine/mesh-buffers` 的 `compactIndexedTriangles(indices, attributes)`。用于静态三角网格，索引为无符号 8、16 或 32 位数组，属性按名称传入等顶点数的非交错 `{array, itemSize}`。仅去掉未引用顶点，按原编号升序重排，保留索引宽度及每角属性位模式，不合并接缝。返回 indices、attributes、count、changed。无空洞时复用输入，否则各属性只返回数组和宽度。调用方保留归一化等元数据、材质、原始包围盒和绘制顺序。勿用于依赖原顶点编号、外部变形目标或实例属性的管线。

0.24.0 提供独立的 `@astra/engine/mesh-query`。静态模型用 `createMeshQuery(vertices, indices, {stride, first, count, include})` 构建一次三角形包围盒树，多实例共用。顶点以 XYZ 开头，stride 按数值个数计，默认 3。first 和 count 按索引项计。include 可按原三角形首索引偏移过滤。输入预期为同尺度有限坐标，构建后可释放原数组。将线段两端逆变换到模型空间后用 `cast(A, B, maxT)` 查询。双面最近交点返回插值比例 t 和原索引偏移 offset，maxT 默认 1。无交点返回 null。忽略退化面、零长、共面和相对近乎平行的线段。bytes 只计常驻类型数组。镜头半径、透空材质、实例筛选与遮挡策略由调用者选择。

最新变化见[运动稳定性与美术交接](docs/stability.md)。`@astra/engine/stability` 提供 WebGL 2 多重采样、显存估算和按像素过滤细缝、条纹的 GLSL。运行 `npm run search -- 闪烁` 查实际导出。项目从自身锁文件选择引擎，样段按实际能力接入。

## 既有资源管线

**0.21.0** 增加[美术资源与天气](docs/art-pipeline.md)。`@astra/engine/budget` 按共享键统计分段下载与纹理存储，`@astra/engine/pose-codec` 压缩、还原骨骼姿态，`@astra/engine/weather` 处理地表水雪融冻和雨滴波场。0.21.0 支持接近半周旋转的浮点保留轨道，旧解码器需升级。运行 `node --test tests/budget.test.js tests/pose-codec.test.js tests/weather.test.js` 可独立复核。均为可选子入口。

[ResourceLibrary 公共资源库](ResourceLibrary/README.md) 与引擎共用工作区。动作、建筑和其他公共资源按内容版本单独交付。

**[WebGL 2 三维元素反应实验场](examples/elements/index.html)**　克隆仓库或下载 ZIP 解压后，用支持 WebGL 2 的 Chrome 或 Edge 双击打开 `examples/elements/index.html`。单文件离线运行，无需安装依赖或启动服务器。点「近景」观察冰板裂纹、灯笼倒影、火焰和蒸汽，也可以用滚轮缩放。材质接口见 [surface-fx](docs/surface-fx.md)。

打开后自动演示。按 **1–6** 或点下方图标选择元素，点击石阵施法。试试点燃左边的油池、泼水灭火，再冻结右侧水面、用雷电测试传导。按 **WASD / 方向键** 移动，右键指定目的地，触屏从行者身上拖动。空格暂停，**R** 重置为自由操作，点「播放演示」重新观看。详见[示例实现与测试](examples/elements/README.md)。

面向浏览器的轻量三维运行时。使用原生 ES 模块与 WebGL 2。运行时代码没有第三方依赖。工程使用 Node.js 22.14+ 与 npm，当前用 Node 24 验证。

**0.19.0** 新增 @astra/engine/input 的 createGamepadReader。每个输入上下文保留一个读取器，每帧调用一次，依据活动状态选设备。调用方在 changed 或 disconnected 时清空旧按键，自行决定暂停与映射。0.18.0 新增[轮廓简化、实例分簇与按画面误差选页](docs/detail.md)。0.17.1 新增[地块划分、拼装和门态查询](docs/settlement.md)。[公共资源工具 1.1.0](docs/resource-kit.md) 独立管理内容版本与动作选段。0.16.0 新增地表薄膜与体积着色器。0.15.0 提供异步资源池。0.14.0 提供独立的风浪斜率纹理和水面光照。0.13.0 新增[自然环境与建筑渲染](docs/environment.md)。[七景示例](examples/environment/index.html)包含松林、雪原、秋野、海滩、甲板、町屋和灯火大厅。延续 0.12.0 的[地形高度场与秋野示例](docs/meadow.md)、0.11.1 的[固定步、输入、动作采样、扫掠与导航](docs/standard-runtime.md)和 0.10.0 的[双视角 3C](docs/controls.md)。接手战斗项目先读[粒子、元素反应与实战验证](docs/fx-next.md)和[战斗操作与界面验收](docs/combat-controls.md)。

运行时还包含 0.9.0 的[生命周期曲线](docs/curves.md)、0.8.0 的[序列帧采样与离线图集工具](docs/flipbook.md)、0.7.0 的[多轨特效与材质标记](docs/effects.md)、0.6.0 的[技能、元素与粒子时间线](docs/elements.md)，兼容 0.5.0 双骨 IK 和 0.4.0 空间音频。参见[综合品质提升进展](docs/quality-progress.md)和[引擎与试验场景分工](docs/engine-plan.md#试验场景如何进入游戏)。

## 异步资源池（0.15.0）

从 `@astra/engine/resources` 导入 `createResourcePool({load,budget,bytes,dispose})`。同键的 `acquire(key)` 各返回一个持有句柄，共享 `promise`。加载器接收键和 AbortSignal。每个调用方负责处理 promise 拒绝，使用结束后调用该句柄的 `release()`，重复释放安全。未完成时最后一次释放会发出取消信号，迟到的结果会被丢弃并清理，失败后可重新申请。

预算为非负安全整数，单位为解码后字节。默认读取结果的 byteLength，可用 bytes(value,key) 指定。超出预算时按闲置先后清理，仍被持有的项可暂时超额。默认预算 0，正大小资源不保留闲置副本。dispose(value,key) 应同步且不抛错。stats() 返回 entries、idle、bytes。close() 拒绝新申请并清理闲置项，已有句柄仍需释放。URL 与文件格式、解码、上传、可见性和重试策略归调用方。旧子入口兼容，无须迁移未使用此机制的场景。

## 接手一个任务

1. 读 [AGENTS.md](AGENTS.md)，运行 `npm run search -- 粒子` 或 `npm run search` 列出真实导出。
2. 从 [独立示例](examples/embers.html) 查看相机、发射器、实例化绘制和释放。示例可在本机用 `python -m http.server 8080 --bind 127.0.0.1` 启动后访问 /examples/embers.html。
3. `npm test` 只需 Node。完整检查前先按 [视觉品控说明](tools/qc/README.md) 安装 Python 测试依赖。`npm run check` 增加品控自测、包清单校验和临时项目离线安装测试。它不会启动浏览器或批准游戏发布。
4. 批量生产、跨项目复用和长期任务的预算与验收约定见 [引擎与 AI 开发规划](docs/engine-plan.md)。

## 通用知识库

- [历史城镇与日式街道地编](docs/town-study.md) · [离线图册（仅本机）](input/town-study.html)。以日本战国城下町为例，按地形、町割、沿街建筑和港町布置查找七个开源项目、源码入口与考古资料。仅供研究，未接入运行时。

## 在外部游戏使用

首次接入时，确认目标目录没有同名包，再在引擎运行 `npm pack --pack-destination <已有的游戏vendor目录>`。游戏端运行 `npm install --offline --ignore-scripts ./vendor/astra-engine-0.14.0.tgz`。保存包与 lock 文件，后续使用 `npm ci --offline --ignore-scripts`。升级先更改版本号，保留旧包用于回退。禁止覆盖已用版本。不要直接让游戏跟随引擎的工作目录。

## 公共战斗动作库（CombatStudy）

在引擎仓库外解压 `CombatStudy.zip`，用 `Animations.csv` 按动作原名查找文件、帧范围和时长。当前快照共 163 条，含攻击、施法、移动和待机。下表链接指向各自的上游项目，汇总包和索引由本地整理，素材不随 npm 包发布。

| 来源与文件 | 内容 | 在 Blender 中查看 |
| --- | --- | --- |
| [KayKit Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47) · `KayKit/Knight.glb` · CC0 | 76 条。对比单手、双手共持一把武器、左右手各持一把武器 | 通过 glTF 2.0 导入，选中 `Rig`，在动作编辑器搜索 `Melee_Attack_Chop`，依次查看 `1H_`、`2H_`、`Dualwield_` 三个版本 |
| [Cat Prisbrey 类魂动作库](https://github.com/catprisbrey/Cats-Godot4-Modular-Souls-like-Template) · `Cat/MannyAnimations.blend` · 见 `Cat-LICENSE` | 87 条。对比左右手施法、轻重攻击和弹反 | 打开文件，选中 `Armature`，在动作编辑器切换 `MagicCastL` 和 `MagicCastR` |

**招式时序单独查表。** `ER-Timing.csv` 根据[《艾尔登法环》社区招式数据](https://github.com/kideuler/Elden-Ring-Calculator/blob/main/data/attacks.json)整理，覆盖 424 种武器、136 组招式。按武器、握持方式和招式筛选。例如弯刀（`Scimitar`）双武器 `L1 1` 先左后右，第 26 帧可接招，第 28 帧可闪避。按 30 fps 换算，空白表示数据缺失。版本见 `ER-attacks.json` 的 `meta`。这些帧数与上面两套原创动作没有逐条对应关系，库中不含法环原版动画或特效。

**轻击、重击与蓄力。** 另见 [Gres 的 Humanoid SoulsLike Animations](https://opengameart.org/content/humanoid-soulslike-animations)（CC0）。本地补充包 `CombatStudy/Gres/Gres-Combat.zip` 独立于上面的 163 条索引。先看 `Sword-Comparison.mp4`，再查 `Clips.csv`。7 个 GLB 含 90 个源攻击片段及 28 个带 `Full` 标记的拼接预览。直剑 `SS` 分主手 `Main`、副手 `Off`、双手共持 `TH` 和双武器 `DW`。拳套 `FW` 没有 `TH` 组。

在 `GLB/SS_TH.glb` 里对比 `SS_TH_Light_Attack_01`、`SS_TH_Full_Heavy01` 和 `SS_TH_Full_Charged01`。需要按输入控制蓄力时，按原片段组合 `Start → Heavy` 或 `Start → Charge → Charged`。这些动作按 60 fps 采样，保留根骨位移。若游戏已应用根运动，避免再叠加同一段突进。

**接入 Astra。** 各套素材已在 Blender 5.2 验证加载，骨架不同，尚未逐条验收。游戏侧先核对骨骼映射、根运动和握点，再按实际动作设置 `animationGraph` 的命中事件与转场条件。动画总时长、可接招时间和可闪避时间应分别记录。

## 动画与接触约束（0.5.0）

缺少精确抓握或踏步动作时，先采样并混合已有姿态，再对手腕或脚踝施加局部修正，最后更新蒙皮。用末端骨索引沿父表找到连续三关节，左右肢分别创建，逐帧复用。

```js
import { createLimbIK } from '@astra/engine/animation'
const reach = createLimbIK(parents, wristIndex)
reach(pose, wristTarget, elbowPole, {weight: contactWeight})
```

父表根为 −1。pose 是每骨 xyz + xyzw 的局部平移和单位四元数。目标和引导点都用骨架模型坐标。目标指末端骨原点，握把或鞋底的接触偏移需先扣除。全权重时保持原末端模型朝向，也可传 orientation 指定模型四元数。越界按骨长截断，权重 0–1 在局部旋转上混合，原地改写三骨旋转并返回 pose。每次从新采样的基础姿态开始。重复动作可按相位预烘焙。非均匀缩放、扭转辅助骨、关节限位、手指和躯干平衡不在此求解器范围内。

深雪行走时让角色根跟随承重地面，脚踝只在摆动阶段增加抬高量。落脚标记驱动表面压实和飞溅。[无素材接触示例](examples/surface-contact.js)展示如何分别采样地面、覆盖层和接触事件。运行 `node --test tests/limb.test.js tests/surface-contact.test.js` 检查手脚约束、踩踏与粒子预算。示例留在仓库中，未加入 npm 导出。

## 动画图与混合（0.3.1）

```js
import { animationGraph } from '@astra/engine/animation'
const create = animationGraph({
  initial:'move/idle',
  states:{'move/idle':{duration:1,loop:true}, turn:{duration:.5,events:[{at:.25,id:'mid'}]}},
  edges:[{from:'move',to:'turn',when:x=>x.turn,fade:.1},
         {from:'turn',to:'move/idle',when:(_,p)=>p.ended}]
})
const player = create(event => console.log(event.id))
player.step(1/60, {turn:true})
```

图可复用。每个模拟步先检查一条最高优先级的可用边，同级按声明顺序。from 可为叶子、路径前缀或 *，to 为叶子。exit 是当前周期最早退出秒数。进入新状态后推进时间并按顺序发送所有经过的标记（含零点和循环边界）。中断丢弃原状态未来标记。回调只入队，避免重入。previous 是淡入时冻结的来源状态与秒数，weight 是目标权重。调用方提供有限的小步长，按模拟时钟推进，独立决定渲染频率。

mixPose(out,a,b,weight,mask,additive) 对每骨局部 xyz 和单位四元数 xyzw 插值，可选逐骨 0–1 权重及相对增量模式。blendCell(out,tmp,[左下,右下,左上,右上],x,y) 在一个网格内双线性混合，输出、暂存区和输入分离。twoBoneIK(base,target,pole,upper,lower) 在同一坐标系返回关节与末端位置，调用方转换为骨旋转。animationLOD(size,降序阈值,上次等级,滞回比例) 按屏幕尺寸给出从 0 开始的等级。deformationThresholds(逐级递增的模型空间误差,像素预算) 返回每单位长度对应的投影像素密度阈值，配合 animationLOD 使用。误差统计和屏幕投影由调用方提供。模型导入、贴图与 GPU 蒙皮由渲染适配层负责。

```js
import { createFX } from '@astra/engine/fx'
const fx = createFX({ capacity: 256, seed: 9 })
const source = fx.spawn({ rate: 60, life: 1, speed: [0, 0, 2] })
fx.update(1 / 60)
source.stop() // 存量继续消散。destroy() 立即清空该实例
fx.dispose()
```

浏览器用打包器、import map 或内嵌模块解析上述包名。每个模块都可独立嵌入。Z 轴向上，时间单位为秒。场景共用一套帧调度。FX 为 CPU 固定步长模拟，单次补算上限 0.25 秒。容量满时舍弃后来粒子。instances() 返回复用内存的视图，每粒子八个浮点数，依次为三维位置、半径和 RGBA。精灵在不透明通道之后绘制，透明排序、点光和碰撞由上层另行处理。shadowMap 占用当前纹理单元，绘制后恢复默认帧缓冲，调用方需设置下一通道的视口。

引擎包不含游戏素材、具体玩法、模型工具或历史工程。

## 角色制作与装配（离线试验）

[角色工具](docs/portrait-study.md) 可从立绘或头像拟合面部，用表情参考图制作形变，在外部预览器中装配头颈、[独立发型](docs/portrait-study.md#独立发型)和上半身装备。可导出带动画的半身 GLB，也可单独导出发型供另一头型重建。服装分割只提取可见图像，可穿戴部件使用三维模板。

工具保留在 `tools/`，不随 npm 运行时包发布。使用前请看[验证范围](docs/quality-progress.md#角色装配验证)和[接入计划](docs/engine-plan.md#角色装配如何进入运行时)。

## 风浪与水面光照（0.14.0）

`@astra/engine/water` 提供 Z 向上的水面材质。与 `waterPass` 独立，可接入有自身高程和遮挡的地表。使用 `createWaveField(gl,createProgram,{unit:0,resolution:256,seed:1357,spread:.82,period:2.9})`，工厂取自 `@astra/engine/webgl`。分辨率可选 128、256、512，spread 是方向半角（弧度），period 是每个重复区间内 8 个波长对应的周期（秒）。`waveSpectrum(options)` 返回两组各 32 个方向、相位与频率。频率与波数平方根成正比，用于视觉模拟。

在场景绘制前调用 `field.update(seconds)`，返回并绑定 RGBA8 斜率纹理。相同时间复用先前结果。更新时占用指定 2D 纹理单元、程序和视口，关闭深度、混合、剪裁和面剔除，返回默认帧缓冲。后续通道设置自己的状态。销毁时调用 `field.dispose()`。

在片元着色器中插入 `waterSurfaceGLSL`。用 `astraWaterNormal(field,uv,dFdx(uv),dFdy(uv),wind,strength)` 取得世界法线，wind 为非零水平风向。先于水域分支计算 UV 导数。传入单位向量，`astraWaterFresnel(n,eye)` 返回反射率，`astraWaterGlint(reflect(-eye,n),sun,roughness)` 返回直射反光强度。水深、流向、遮蔽、反射环境与色彩由调用方提供。

## 水面与流场（0.2.0）

`@astra/engine/webgl` 的 `waterPass` 在屏幕空间合成水平水面。适用 Z 向上、能看到水面的正交或透视相机。场景颜色缓存在 RGBA8 纹理中，A 是水面效果权重，陆地和遮挡物写 0，开放水域写 1。清屏时 alpha 设 0。太阳使用单位方向向量。时间由调用方以秒传入，相同参数可重复绘制。

```js
import { waterPass } from '@astra/engine/webgl'
const water = waterPass(gl, {
  field: new Uint8Array([210,128,255, 128,190,48]), width:2, height:1,
  bounds:[-10,-5,20,10], unit:4
})
water.begin()
gl.clearColor(.18,.31,.44,0)
gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
// 绘制场景，地表着色器输出 vec4(rgb, waterWeight)
water.draw({matrix:camera.matrix, sun, level:0, time:seconds})
// 只推进波纹时重复 draw。场景、尺寸或机位变化后重新 begin 并绘制场景。
water.dispose()
```

- 可省略流场，默认无定向流动。field 为紧排 RGB8，bounds 为首行起点与带符号的世界宽高，负高适配由北向南排布的数据。沿纹理两轴的速度为 (RG − 128) × velocityScale，默认比例 1/127。离岸距离为 max(0, B − shoreZero) × shoreScale，默认零点 0，比例 1/64。waveSize 控制波纹的世界尺度。deep 和 shallow 为 0–1 RGB 数组。
- begin(width,height) 默认取绘图缓冲尺寸，绑定带深度的目标并开启深度测试。draw 的 amount 为 0–1，target 默认是画布，输出目标与缓存同尺寸。此通道占用 unit 起连续三个纹理单元，绘制后深度和混合关闭、VAO 为空，下一通道需设置自己的状态。
- 可把 `noiseTexture(gl,seed)` 返回的可重复、含 mipmap 的纹理传给 grain，共享地表和水面噪声。该函数占用当前纹理单元，纹理由创建者释放。省略 grain 时由水面自行创建和释放。dispose 可重复调用。

## 空间音频（0.4.0）

新增独立导出，原有模块的接口不变。调用方持有 AudioContext，在用户手势中创建或解锁它。声音用 AudioBuffer 数组注册。坐标轴由听者位置和单位右向量确定。使用三维距离衰减、立体声定位与低通滤波，不提供耳廓模拟。

```js
import { createAudioMixer } from '@astra/engine/audio'
const mix = createAudioMixer(context, {capacity:24, impulse})
await mix.unlock()
mix.register('click', buffers)
mix.listen([1,2,3], [1,0,0])
mix.ambience(.2)
mix.volume('ui', .7)
mix.play('click', {position:[2,2,3], group:'ui', limit:4, range:20, priority:3})
```

impulse 为可选的混响脉冲响应。每帧调用 listen 更新听者。play 固定发声点，默认以听者位置为原点，range 为截止半径，obstruction 为 0–1 遮挡量，volume 和 pitch 为倍率，variation 为随机比例。相邻播放轮换样本。limit 为本次请求的分组上限。超额时优先保留高 priority 和清晰的近声。未解锁、无样本或遭裁剪时返回 false。stats 报告播放、裁剪和池使用量。pause 和 unlock 暂停和恢复整个上下文，clear 停止当前声源，dispose 释放混音图，上下文由调用方关闭。spatialMix(position,listener,right,range,obstruction) 也可单独使用。

离线工具不随运行时打包。tools/soundbank.py 使用 NumPy、SciPy、SoundFile。传入源目录、独立输出目录、--license 来源授权说明，可用 --export 正则筛选并输出峰值受限的 RMS 归一单声道 Ogg 和试听页。索引记录相对路径、格式、文件 SHA-256、单声道峰值及 RMS（dBFS）、频谱重心、能量包络和相似组。频带比按幅值谱统计。聚类不判断版权或语义。容器单列。tools/materials.py 使用 Pillow，将同名组 *_diff_1k.jpg、nor_gl、arm、disp 打为 WebP JSON，基色按 sRGB 读取，其余按线性数据读取，高度写入 ARM 的 alpha。来源与授权随项目留存。

## PC 整街审计与可玩样板

[建筑生产现状和本机入口](docs/engine-overview.md#建筑生产的现有边界) · 本机完整记录见 `docs/pc-town.md`。

0.23.0 的 @astra/engine/terrain 增加 createFloorSampler。用实际三角形在建筑局部坐标取最高可达面，脚底和门槛可共用。离线分账运行 python -B tools/artifact_audit.py 文件 --out 报告.json，追加 --previous 上次.json 对照。样板、素材和审片记录与引擎包分离。
