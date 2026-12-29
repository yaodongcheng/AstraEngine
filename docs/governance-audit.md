# Astra 专项治理 · 第一阶段审计与决策稿

2026-12-29，Windows 本机，Node 24.14.1。Astra `main@45ce15c` 加开工工作树，Taikou3d `946d97a` 加工作树，只读。本文是一次有时间边界的审计，后续数值应从现场重算。未改变契约、指纹、研究登记、游戏、锁包或发布状态。

**建议先解决“一个结论究竟对应哪份文件、哪项用途、哪次验证”。** 当前运行时分层可以继续用。最容易丢失的成果在 Git 外，最容易误判的接入在锁包与已生成页面之间。先让既有工具能区分这两类问题，再讨论提炼和迁移。没有证据支持全量重构、强制四个入口同版或整库入 Git。

## 1. 决策摘要

| 优先级 | 本轮直接证据 | 建议决策 |
|---|---|---|
| 最高，影响继承 | 临时导出 Astra HEAD 后 `check` 159 项，`study` 4 条。开工现场为 167 项、9 条。Taikou3d HEAD 声明引擎 0.21.0，现场为 0.27.0，当前 tgz 和屋瓦分页源码尚未跟踪 | 交接分列可从提交恢复、工作树独有、本机受限三类。并行成果由原专项审查，保留原件。不要据本机全绿宣称克隆可复现 |
| 最高，影响选版 | 现场包与本机 32 份源码一致。干净 HEAD 的 3 份源码与同号包字节不同，另有 2 份元数据差异。已定位为 6 个 CR 字节 | 以已锁归档为消费依据，保留旧包和精确比较。新增版本发布前从干净输入验证，禁止同号重打替换 |
| 最高，影响质量 | `town` 漏检 12 个引用页面。测试副本缺这 12 项仍严格成功。游戏现存候选与外部 BLOCKED 报告哈希相符 | 明确逐路径义务和按用途的检查集合。质量报告绑定候选，不能从工具自测、锁包或旧发行推断当前候选通过 |
| 高，影响落地 | 主项目源码有 20 个子入口的直接引用。现存世界页只有 12 条引擎映射，且缺当前构建脚本要求的 stability、timeline。研究火灾已实跑，游戏主源码未见同一调用 | 分开显示声明、安装、调用、产物、实测、签收。按实际任务重验命中的入口 |
| 高，影响查找 | 建筑 studies 48 个目录。查询“人物”“秀吉”“天气”“物理”“水体”均无研究命中。“火灾”仅返回 town | 按用途拆检索结果，保留旧别名、历史对照和跨领域依赖。先补高风险漏项 |
| 中，影响维护 | 游戏 28 条未勾选，只有 16 条符合四段写法。资源库自身约 1.43 GB，展开外部链接可见约 125 GB，内容锁仅覆盖选用对象 | 待办归项目维护。集中查询并提示失效证据，避免复制一套任务表。资源先查清单，昂贵复核按需做 |

### 现场与历史的分界

- [package.json](../package.json) 是 private 的 ESM 包，0.27.0，32 个子路径，32 个 `src/*.js`，动态导出按模块累计 94 项。这里的交付是本地不可变 tgz，不指公开 npm 发布。工作树 `status` 默认成功，`--strict` 返回 1。只发现一个活跃游戏仓中的四个 npm 入口，不能据此推断已有第二款独立游戏验证。扫描排除规则见 [project-status.js](../tools/project-status.js)。
- Git 历史中 `e32665b` 固化 0.11.1，`e5a7792 → fe5fbad` 对应城镇提炼和 0.17.1 修正，`96d8d79` 整合至 0.26.0，`a64070c` 保留清查，`cb709db` 保留清洲工具与寺前町参照，`45ce15c` 接入 fire。不能从整合提交反推每个符号首次可用版本。
- 开工时已有 5 个修改文件（战国建筑 README、jp-okehazama、reuse、studies 和其测试），15 个未跟踪文件（桶狭间四文、野营说明、五份 pc 专项、野营测试与四个工具文件）。新测试含登记 5 项、野营 3 项。未把这些进展归入已提交版本。游戏也有并行修改，含声明、锁、进度和源码。
- [能力边界审计](capability-audit.md) 是 0.10.0 时的讨论和旧探针，[资源交接](resource-library.md) 是任务书，[引擎规划](engine-plan.md) 含未来设计。当前以 [结构导航](engine-overview.md)、实际包、[资源执行记录](resource-kit.md)、调用点和同一候选证据复核。README 的外部安装示例仍写 0.14.0，不能用作默认版本指令。

## 2. 能力地图

**读法**　以下 32 项都在本机 0.27.0 包内。每个名称直接对应 `src/<名称>.js`，可用 `node tools/astra.js search <名称>` 查符号。测试列省略 `tests/` 和 `.test.js`。T 为 Taikou3d，W 为其 `src/web/`，L 为其 `labs/`，S 为 [本机 studies](../ResourceLibrary/architecture/jp-sengoku/studies/)，PC 为 S 下的 `pc-town/`。表内项目路径代表源码或构建证据，研究路径代表样段。没有逐项授予游戏验收或用户认可。

| 领域与子入口 | 有效能力及限制 | 回归、复用位置与接入证据 |
|---|---|---|
| 图形 core | 帧调度、轨道相机、太阳方向，宿主管主循环 | runtime，examples/embers.html，W/view.html 和 world/world.js |
| webgl | 着色器、阴影、精灵、噪声和流场水面通道 | water，W/world/world.js、towns/moat.mjs。通道间状态由场景接管 |
| stability | 多采样、显存估算、按屏幕像素过滤细缝 | stability，W/world/world.js → settlements.js 的 astraDetailWeight，寺前町 V22。不能修复真实裂缝 |
| environment | 批量环境几何、太阳阴影、雾、天空、局部灯光 | environment，examples/environment，W/world/miniatures.js。布景仍由调用方提供 |
| terrain | 高度场及三角面落脚采样，两者用途不同 | terrain、floor，W/towns/ground.mjs 用前者，PC/grid-floor.cjs 用后者。游戏特殊地坪仍见 plan.mjs |
| water | 波谱、斜率和水面光照，海流另见 webgl | wave-field，W/world/world.js、towns/moat.mjs，反射与遮挡由场景实现 |
| weather | 水雪融冻周期、雨滴波场 | weather，寺前町 V12、PC/src/weather.js。烬关雨雪另有 Y 向上适配，正式街区未证实 |
| surface-fx | 水油薄膜、冰裂与体积材质 GLSL | element-lab，examples/elements/passes.js，独立浏览器测试。未见主源码直接引用 |
| 模拟 simulation | 固定步、可重放随机、事件轨迹 | standard，examples/fixed-motion.js，W/sim/world.mjs、sortie/view.mjs。存档和战果归游戏 |
| timeline | 标记、循环和跨窗检测 | standard，T/src/combat/duel.mjs。保留各场景窗口和同刻裁决 |
| input | 指令缓存、摇杆、触发器和手柄读取器 | standard、gamepad，W/career/map.js、sim/interaction.mjs。实体手柄另验 |
| controls | 双视角、跟随与锁定 | controls、standard，W/kiyosu/street.js、sortie/view.mjs。遮挡、自动构图仍需近景验证 |
| motion | 转向、速度、插值、槽位与加权选择 | standard，T/src/ai/encounter.mjs 用 createSlots，W/world/travel.js 用 turnTowards。策略归游戏 |
| 空间 geometry | 线段最近点、胶囊扫掠、平面相交 | standard，T/src/combat/blade.mjs、W/sim/world.mjs。接触候选与命中结算分离 |
| navigation | 加权格网寻路与空间分桶 | standard、fire，W/world/travel.js、sortie/rules.mjs，京都取水。现阶段没有通用导航网格或完整群体 AI |
| mesh-query | 静态三角网格树、双面线段最近交点 | mesh-query，PC/entry-cast.cjs、src/sight.js。材质过滤和相机半径另判 |
| mesh-sweep | Z 向上圆柱路径离线净空复查 | mesh-sweep，PC/path-sweep.cjs。返回输入顺序首个相交面，不提供首碰时间或支撑 |
| settlement | 地块、连接、地基、局部坐标和门态空间 | settlement，examples/settlement.mjs，W/towns/plan.mjs、sortie/rules.mjs。史实规划与建筑美术不在包内 |
| 性能 detail | 轮廓简化、实例分簇、屏幕误差、细节分页 | detail，examples/detail.mjs，W/towns/machiya.mjs → roof-pages.mjs。已用于瓦件，未证明整街高精分页完成 |
| mesh-buffers | 保留属性位模式，移除静态未引用顶点 | mesh-buffers，[PC 上传计量](pc-surface.md)。未见主绘制缓存接入，不套用依赖原编号的蒙皮等数据 |
| resources | 异步共享、引用释放、取消和闲置预算 | resources、detail，W/world/surface.js 与 towns/roof-pages.mjs。加载协议、GPU 资源回收回调归调用方 |
| budget | 共享键传输与纹理字节核算 | budget，T/tools/art-budget.mjs。估算不能代替峰值驻留实测 |
| 人物 animation | 图、混合、采样、根运动、姿势写入、双骨 IK、LOD | animation、limb、standard，W/world/map-cast.js、shared/character-render.mjs，T/src/combat/duel.mjs。换骨架需重验 |
| pose-codec | 骨骼姿态编解码，近半周旋转需匹配解码端 | pose-codec，T/tools/art-budget.mjs，PC/build.py。主地图播放器仍需格式迁移验证 |
| curves | 生命周期曲线编译与采样 | curves，L/elements/curve-editor.js、atlas.js |
| flipbook | 精灵图集帧、插值与边缘 | flipbook，tools/flipbook.py，L/elements/atlas.js。世界预览按需嵌入 |
| 战斗 fx | 粒子发射、生命周期、预算 | runtime、effects，examples/embers.html、W/view.html。照明和伤害另验 |
| effects | 多轨效果与拖尾 | effects，T/src/combat/effects.mjs 用 createTrail，L/elements/spells.js |
| abilities | 施法阶段与技能投送 | elements、standard，examples/elements/lab.js、L/elements/world.js。战斗规则留给消费者 |
| elements | 地表、状态、反应队列与覆盖场 | elements、fire、standard，元素实验场、L/elements、L/emberfall 及京都。不能从游戏文件名 elemental 推断接入 |
| fire | 延烧、湿度、外观、响应者与救火 | fire，tools/kyoto/incident.js 注入 elements、navigation 提供的函数。京都独立实跑，未证实正式 NPC、离城存读、战损回写 |
| 音频 audio | 混音、距离衰减、声像、低通、并发裁剪 | audio，W/sim/interaction.mjs 与三实验构建。样本和事件归游戏，保留阵前与烬关不同选源 |

**跨模块边界**　[入口策略](../tools/policy.js) 约束独立导出，组合依赖经参数与宿主装配，不能只画 import 图。典型链为火灾接表面、反应、空间索引，屋瓦接 detail 与 resources，角色接 animation、地面、碰撞和游戏骨架。完整刚体物理、自动整城高保真重建、建筑承重倒塌、统一战斗裁决和通用 AI 均未发现公开入口。[组件实验](component-study.md) 有刚体、局部导航、减面等隔离证据，[演出研究](cinematic-study.md) 保留评估。勿把外部组件评估算成引擎依赖。

### 包外能力及实物

| 责任位置 | 当前可复用成果 | 边界和下次复核 |
|---|---|---|
| [资源工具](../tools/resource-kit/) 1.1.0 | index、cli、motion、preview。登记、锁定、验证、选段、导出、备份恢复与局部重定向。T/tools/world-motion.mjs、L/elements/build.mjs | 主项目和 elements 的 8,366 B 包、安装与工具文件相符。历史 20 组 2,524 条、3661 双段和 198 对来自[执行记录](resource-kit.md)，本次核锁，未重演全部动作 |
| 角色与美术 | [portrait](portrait-study.md) 的拟合、材质、毛发、绑定，tools/materials.py、soundbank.py、audition.py、flipbook.py，examples/surface-contact.js | 离线工具及接触示例。半身试验、五套无损容器、56 骨街景适配各有不同依据。第二骨架和不同武器布局到来时重验颈肩、持物、权重、换装、显存 |
| 开发和诊断 | tools/astra.js、project-status.js、studies.js、policy.js、locked_engine.py、audit-resources.js、artifact_audit.py、motion_review.py | 导出、锁包、资源来源、体积、运动诊断分别查。运动指标和误差诊断不能批准发布 |
| [视觉品控](../tools/qc/README.md) | gate_core、browser、meter、metrics、report 与外部独立契约 | 现有门禁针对按编号切景的 WebGL 2 页面。其他渲染路径要先验证适配，不能把这次 156 景报告外推至战斗、京都或整款游戏 |
| 专项生产 | tools/kiyosu 的打包和生命周期，tools/kyoto 的注入、火焰与路线复测，工作树 tools/field-camp 的构件与占地 | 前两组已跟踪，后者为并行工作树。三者保留在工具层。依赖的布局、模板和资产不都在 Git 内 |

## 3. 研究实物与复用选择

分两次统计普通文件逻辑长度。首次遍历包含三个指向工作区外原件的 Windows Junction，另用跳过目录联接的遍历复核自身文件。单位为字节，未跨目录去重，父子目录不能相加。未全量校验原始材料。Git 仅跟踪资源根、animation、战国建筑三份 README，input 与 preview 无跟踪文件。

| 层次 | 文件数 | 逻辑字节 | 继承判断 |
|---|---:|---:|---|
| ResourceLibrary 跳过外部链接 | 1,499 | 1,432,200,158 | 126 个 HTML。研究资料、索引、内容对象混存，目录总量不等于游戏成本或可发布量 |
| ResourceLibrary 展开三处链接 | 191,538 | 125,017,801,625 | 210 个 HTML。含外部原件，不能算引擎仓的占盘量或备份 |
| 其中 architecture/jp-sengoku/junction 含链接目标 | 190,041 | 123,585,607,970 | 原件在其他目录。默认扫描只列链接及可达性，显式查证时只读访问，禁止递归写入。逐文件全哈希不宜放入每次开工 |
| 同级 studies | 1,444 | 1,229,331,851 | 124 个 HTML，48 个直接子目录，39 个有 README |
| 其中 pc-town | 326 | 232,648,742 | 25 个 HTML，含历史基准、可玩版、审片与工具。按用途选 |
| input | 437 | 1,132,869,080 | 含自然场景对标、参考图、town-study.html、桶狭间 308 个文件。部分是不可由仓库独立重建的源件 |
| preview | 2 | 464,432 | Astra-V3.html 和历史品质说明，只作旧对照 |

用 [内容 CLI](../tools/resource-kit/cli.js) 实读 T 的 `resources.lock.json` 26 项、446,056,340 B，`architecture.lock.json` 2 项、1,373 B，均成功。records 下为动画 25、人物 1、建筑 1、材质 1。前两类标 local，后两类标 distribute。工具范围标记不扩大素材授权。两份锁与库中 28 份记录同量，锁覆盖的是所选资源，不覆盖上述研究树。恢复演练仍缺跨机证据。

### 按工作目的选起点

| 工作 | 先看与保留 | 不可错认的边界 |
|---|---|---|
| 建筑选材和历史规划 | [清查](jp-building-census.md)、[选材](jp-building-guide.md)、[镇规划](jp-town-layout.md)、[布局审计](jp-layout-audit.md)、[城镇研究](town-study.md)。按清查文档定位 book49a，用 PC/census.py verify 复算 | 本轮 445 原型，361 有单体，84 必须组合，224 变体，14,647 处摆放，638 条待判。47 个纯缩景。不能从条目数推断可进入或美术合格数 |
| 寺前町 22 代 | [稳定性](stability.md) 保留 V06 带材质高清、V15 计量、V07 压缩与 V08 程序商屋对照、V12 融冻、V13 角色进店、V17–21 细节迭代、V22 公共接口接入 | 明确用户认可的是 **V21 木桶移动稳定**。复验它时选 PC 标准与 barrel。V22 是复用路径。不能把空街约 500 KB、压缩还原、整街与角色天气混为同一范围 |
| PC 人物与商屋近景 | [商屋](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/playable/Town.html?clean&light=0#shop)、[南街](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/playable/Town.html?clean&light=0#walk)、[桶箍](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v21/Temple.html?clean#barrel)。PC/baselines/first-pc、second-pc 保留。人物原件看 characters/studies/hideyoshi-lossless，再看 PC/build.py | 本机 [整街](pc-town.md)、[接触](pc-contact.md)、[镜头](pc-camera.md)、[表面](pc-surface.md)、[底册](pc-library.md) 均未跟踪。一号仍阻塞，七、九、十号小腿与立面、四号帘柱需复查。镜头候选有遮挡代价，未选作默认。V13“下一步进一间店”的旧建议已被部分推进 |
| 清洲 11 目录 | [A 案](jp-kiyosu.md) → court、road、market、earth、jo、yard。plan 是图上规划。[性能与打包](jp-kiyosu-construction.md) 以 yard 为对照、speed 为开发候选、pack 为单文件 439,701 B、life 为回收验证 440,283 B | [退稿原因](reuse.md) 是简化渲染器、裸模型、平地与稀疏陈设，A 案布局仍可用。性能版远景有别，打包等价需以 speed 为原件。保留 81 机位、18 组旧路面、6 张运动相关图。未签收整景，未接全国地图 |
| 京都 14 目录 | [路线](jp-kyoto.md) 依次保留 hd、river、fields、courts、otowa、okunoin、precinct、deck、gallery。常态城景选 gallery。fire、brigade、kindling、plume 是火情演进对照，当前延烧与取水选 elements | 南岭 57 号不能冒充奥之院舞台。保留木台共面、连廊断裂和悬空的修正前后。3,887 建筑、61 井为专项记录。临时响应者与正式居民有别。[烧穿及坍塌](jp-structure-handoff.md) 仍是设想 |
| 桶狭间与野营 | [研究](jp-okehazama.md) 下 input/okehazama/index.html 为地图，pass 为双方视线，relief 为回援与兵力推演，[field](../input/okehazama/field/index.html) 为三维环境。field/build.cjs 已调用 [野营适配](jp-field-camp.md) | 现代高程与关卡假设。24 种构件、布面、占地圆与高差可复用。依赖京都 fields 模板和本机数据。平面警戒、兵力、实战、碰撞均不能从阵门画面推断 |

**依赖断点**　PC/build.py 读取游戏安装的 11 个公开子入口、人物 five.hys、控制与视线等文件。town 的指纹不能还原这些输入。角色审片自述用 0.21.0，当前游戏为 0.27.0，重新构建必须先锁定配套输入。PC 可玩 Town.html 为 56,503,221 B，V21 Temple.html 为 497,051 B，二者目标不同。tools/kyoto 与 S/kyoto-elements 有成对脚本，按换行及首尾空白归一比较 16 对中 12 对相同，另有空白、路径和版本断言差异。归一只用于寻找重复，不能替代精确指纹。工具应标清可编辑源和冻结样本，不能批量覆盖。

## 4. 游戏同步、产物与验收

### 锁版本能说明什么

1. 主项目 `vendor/astra-engine-0.27.0.tgz` 为 70,272 B，SHA-256 为 `b5532b093cf20a9720816623261f6d98ac8497397d01795e8b24917816a93f62`。用 [locked_engine.py](../tools/locked_engine.py) 另核四入口归档、安装包和各自全量导出。主项目 32 个安装文件匹配现场，三个实验各 24 个匹配各自归档。三个 0.19.0 的 SHA-512 相同。
2. 0.19.0 与现场共有的 24 个子路径里只有 terrain 源码字节变动。旧版缺 budget、pose-codec、weather、stability、mesh-query、mesh-buffers、mesh-sweep、fire。实验候选中抽查到的模块均不含 terrain。保留旧版有现实依据，待消费新增能力、共同缺陷或实际路径变化再做升级对照。不能保证所有旧输入兼容新行为。
3. 从 `git archive 45ce15c` 建立隔离目录，直接跑其中的 status 指向 T，发现同版差异 input、mesh-query、terrain。比较归档、工作树和原 tgz，每个源码及 package.json 各多一个 CR，README 多两个，去 CRLF 差异后全同。[属性](../.gitattributes) 指定 LF。工作树和 HEAD 离线试包分别 70,272 与 70,257 B，展开 185,998 与 185,992 B。两个 check 均能过。**不改已发包、不放宽字节检查**。保留精确归档，下一版用干净输入打一次，再从该归档安装验证。
4. T 的 `src` 下 JS、MJS、CJS、HTML、PY 扫描字面量 `@astra/engine/<入口>`，去重 20 个，逐类核查见能力地图。工具、实验、字符串替换和跨入口装配另看。这个数只作定位，不能当作 20 个正式功能或计算接入率。T/tools/project.mjs、integration.mjs、reuse.mjs 已有归属、依赖和复用分析，宜复用其结论。跨仓检查默认只读，不自动执行游戏代码。

### 实物抽查

从现存 HTML 解析 importmap，逐项解出引擎 data URL，与 T/vendor 的 19 份历史引擎包同名模块逐字节比较。表中为 SHA-256 前 12 位，匹配集合只描述这些模块，不能唯一倒推构建版本、页面新旧顺序或是否执行了某条分支。

| T 下的页面 | 哈希前缀 | 观察 |
|---|---|---|
| release/index.html | c4be2d4cec62 | core、webgl、fx 三项整体仅匹配本机 0.1.0。保留历史发行，不自动更新 |
| dist/index.html | 8241aeb9c31d | 3 项均匹配 0.27.0，也匹配多个旧包。与当前候选哈希不同 |
| dist/world.html | acb0ff19ecd0 | 12 项整体匹配 0.17.1、0.18.0。terrain、input 不同于 0.27.0。T/tools/world_preview.py 当前还会装配 timeline、stability |
| dist/sortie.html | 8051f33dfcc9 | 9 项中 terrain 与 0.27.0 不同，整组匹配本机 0.18.0 至 0.22.0 的已查包 |
| dist/journey-dojo.html 和 labs/elements/candidate/index.html | 39ea97dcd811 和 bb51a1dd012a | 均有 14 项，与 0.19.0 和 0.27.0 均相同。不能只看引擎字节证明道馆行为同步 |
| labs/front 和 labs/emberfall 的 candidate/index.html | f6e79abd869c 和 e947ded6facc | 构建器有直接嵌入，补查完整模块的 Base64 字节，分别命中 7 和 4 个本入口模块。仅作存在证据 |

**外部 QC**　读取 `D:/AstraQC/Taikou3d/latest/report.json`，2026-12-26，候选全哈希与现存 T/candidate/index.html 相同（前缀 `8df7540c3bdd`），状态 BLOCKED，未请求发布。156 行均有 pixels 失败，5 行 floorPass，21、139 另有 sun 失败。此为既有报告，未重跑或替换。它只约束对应候选，不给当前源码、其他入口或旧发行下整体验收结论。

### 28 条未勾选事项逐项归并

定位按本轮 T/docs/PROGRESS.md 行号，未来按调用点和主题重找。另有 11 条已勾选，含手柄、动画选段、稳定性、天气局部接回和资源池。未勾选中 16 条含三个竖线，11 条无分隔，1 条只有一个。不能只解析四段而丢掉其余 12 条。下表每条只算一次，未回写或关闭任何项目待办。

| 行号 | 当前判断 | 重查条件与动作 |
|---|---|---|
| 7 | 引擎与京都样段完成，正式火灾待接 | 本能寺或第二城启用前，验证居民、水源不可达、开关救火、离城返回和任务后果 |
| 77、361 | 资源池已有，切店与整片解码两种使用情形 | 新带材质布局或第二町前先比 PC/src/store-tour.js 与 W/kiyosu/sho-town.js，测并发、换页旧画面、显存回落及上下文恢复 |
| 79、208、214 | 门面、台阶、路径净空共用一套复测，仍被实际接触缺陷阻塞 | 先复查一号无路、门槛、小腿、下阶与转向。区分支撑、净空与角色穿插，合并路线，保留三类断言 |
| 83、319 | 镜头构图和屋面遮挡相关，验收对象不同 | 恢复跟随或新增室内前，用不同身高、帘布、柱子、相邻屋面及手动快转同轨复测 |
| 87 | 已有 mesh-buffers，游戏侧收益未证 | 新静态 GLB 存在空洞时比较实际上传字节、门洞、拾取与剖切。无收益就保留原路径 |
| 210 | 编解码工具已测，运行时格式未迁移 | 人物格式变化前对照根位移、换招、持物、加载与显存 |
| 215、218、231、251 | 同一角色生产链，分别是落脚衣摆、容器、骨架布局和减面。受单一骨架或少量网格限制 | 第二骨架或独立资产布局到来时同批测试重甲、足轻、槽位、权重和异格式，避免把样段映射写进引擎 |
| 219、233、305 | V11 融冻进度指向已过时，306 已记 V12 接回。街区天气、两坐标系和雪面联动仍未闭环 | 复用 weather，验证同时间风向、暂停存读、六档雪厚和 60 cm 路线。仅更新已完成子项 |
| 298、329 | 调度与跨区战果有关联，军令、权属、重复结算属于游戏 | 第二战区或持久化前做同刻接触、在途恢复、重复战果。没有独立需求前不建通用日程系统 |
| 302、303、304 | 城镇规则已接，瓦件已分簇。不能再笼统写“未接入分簇”。V05/V06 整街页、反射、原件近景和峰值仍欠 | 扩街前校核许可、同镜位细节、疾跑回望、缺页、帧耗与峰值。保留原版作对照 |
| 307、365 | V08 商屋与 206 布店是历史验证路径 | 新建筑先看 PC 及 V21/V22，第二布局再核屋面、门洞和构造通用性。旧版只作局部对照 |
| 313 | Three 倒影衔接仍属项目 | 第二个相同渲染路径前测首入、暂停、上下文丢失和显存 |
| 339 | 单册翻页已有实现，缺跨装订需求 | 出现第二装订或连续翻页时看 W/career/volume.js 与 career-volume.test.cjs，暂留游戏 |
| 374、375 | 地形差量上传与压缩纹理是独立性能研究 | 美浓 312 批为待办原口径，先重测再决策。另做植被透明、换层、转码和跨设备测试 |

没有足够依据整条关闭其中任何一项。近期先修复证据与检索误判，恢复城镇施工时优先做门槛和遮挡验证。其余按触发条件排队，避免把 28 行换算成 28 个引擎功能。

## 5. 现有检查的盲区与复现

### 严格模式真实行为

现场 `node tools/astra.js study --strict` 和 `study town --strict` 都返回 0，各项 missing、changed 为空，五个主 candidate 实际存在。以下是检查器的漏报风险，并非指现场真的缺这 12 个页面。

- [studies.js](../tools/studies.js) 第 201–210 行按整条 JSON 子串搜词。检查集合仅为 entry、去掉查询与片段的 views、files、fingerprints 的键。candidate 只另算存在布尔值。[astra.js](../tools/astra.js) 第 169 行只认零命中、missing、changed。实际受保护程度随是否恰好有指纹而变。存在性使用 existsSync，目录冒充无指纹文件也不能识别。
- 工作树 9 项中，town 的检查结果对象有 92 个顶层字段，实际检查 72 条去重路径、54 个哈希。另有 12 个页面字段游离在集合外，含 candidate、entrance、packedCandidate、memoryCandidate、yardCandidate、priorKeep、castlePlan、previousCandidate、marketCandidate、roadCandidate、courtyard、layoutCandidate。相反，京都旧页面指纹也会影响只想查木桶的任务。
- **反例实跑**　在唯一系统临时目录复制 package.json、tools 下 astra.js、studies.js、policy.js。用 inspectStudies 枚举上述检查集合，按原路径复制有指纹的原字节，在无指纹位置建占位文件，未复制上述 12 页。运行原 CLI 的 `study town --strict` 得到 candidatePresent=false、missing=[]、changed=[]、退出 0。对首个桶狭间条目只提供两份文档路径，省略 input/okehazama/index.html，`study 预警试算 --strict` 同样返回 0。未改原件或判定器。pass、relief、field 的候选因已列入指纹，不能把结论外推给它们。
- 首条桶狭间登记和 [测试](../tests/studies.test.js) 有意区别共享文档与本机地图。修正时要保留干净克隆可查文档的能力。对“运行地图”必须验证页面，对“阅读方案”可明确列本机缺件。对登记对象做缺件断言之外，还需测 CLI 退出码。当前 `study AI` 还会命中 town、okehazama-pass、okehazama-field、environment，说明路径和英文子串影响相关性。

### 复用与重叠的判断

| 观察 | 判断和具体处理建议 |
|---|---|
| project-status.js 比对 vendor 完整性、安装版本以及同版源码。locked_engine.py 还解包逐项比安装文件。T/tools/project.mjs、labs/army_build.py、tools/kyoto/inject.cjs 又各自检查不同部分 | 校验规则已具备统一测试条件。优先在现有工具间共用合成夹具和失败分类，再评估共用实现。补旧版安装文件、内容工具、空入口、包冲突、纯换行与实际行为差异。保留各构建器的嵌入适配 |
| T/src/web/kiyosu/collision.js 的 hit 手算局部坐标和圆对墙，towns/plan.mjs 已用 settlement，floorHeight 又有明渠、踏石和主馆特殊规则 | 复用候选是局部坐标与接触基础运算。先对照轴向、旋转、边界相切和门开关。不得用通用网格扫掠直接替换游戏通行策略 |
| W/world/surface.js、towns/roof-pages.mjs 已用资源池，W/kiyosu/sho-town.js 仍走 GLTF/Draco 整片加载，PC 已有切店原型 | 第二片区接入先复用资源池。可以独立验证的增量是异步切换、迟到结果、取消与释放顺序。只有跨渲染器需求成立再增接口，材质选择和 Three 上传留在适配层 |
| PC/src/weather.js 注明来自烬关，V12 与 PC 均用 createRainSlopes。京都工具与样段也有同源副本 | 提取前先比同一时间、风、坐标轴和暂停。气候演化先走 weather，色调和场景参数留项目。冻结样本允许重复，活跃实现应标注来源、生成命令和差异 |
| field-camp/survey.cjs 的地面回调和占地圆已有独立合成测试，kiyosu/lifetime.js 也有回收测试 | 已达到离线工具或专项复用级。优先给其他布局复用并对比网格结果，暂不把模板、日式参数和内容发布到 src |
| 本机 PC/census.py 7,233 行，T/src/web/sim/chronicle/runtime.mjs 1,417 行，Astra src 最大 environment.js 411 行 | 首要风险是汇总脚本跨职责、共享注册表冲突和隐含依赖。保留 census 历史重放路径，新增来源先分离读取与判定并复算同一账。游戏按自己的归属工具治理。没有理由仅按行数拆运行时 |

## 6. 治理方案，待审阅

### 一份查询结果，分开维护事实

沿用 astra.js 命令、studies 登记、resource-kit 和项目 PROGRESS。建议总账是由这些来源合成的查询结果。只维护程序无法推断的用途、决策、依赖与验收依据。避免每个版本重新抄写导出和所有项目状态。

| 事实 | 权威来源 | 后续实现建议 |
|---|---|---|
| 稳定 ID、分类和功能 | 公开子路径、工具相对路径、研究 ID 与旧别名 | 能力沿用包名和子路径。研究按专题分小文件，保留统一读取函数。用关系连接“使用”“由其生成”“对照”“替代于某用途”“退回” |
| 可复用版本、依赖、当前可达性 | exports、源码、实际 lock、归档及安装文件、研究输入清单、内容锁 | 按消费入口计算可用符号，分列项目版本和工作树版本。读不到归档时显示未知。不要从版本号大小推断安全性 |
| 最佳实现、适用范围、反例、认可范围 | 专项原文的精确章节、文件与机位、明确决策来源 | 每个用途单独选起点。例如木桶验收选 V21，接 stability 选 V22，整街人物选 PC。缺认可证据标“未记录”。退回只影响当时那条方案 |
| 验证、实际使用、缺陷和下一步 | 测试命令及结果、调用路径、候选摘要、独立报告、游戏待办 | 证据至少带对象、方法、范围、时间、结果与重查条件。一次通过只覆盖该对象。保留失败和部分通过，不自动销项 |

**成熟度用多列**　形态可为研究设想、技术原型、可运行样段、可复用工具、已按版本交付的引擎能力。视觉地位另列历史、候选、按用途确认的基线、退回及原因。接入另列声明、安装、源码调用、已生成、实际运行、正式流程与回写。验证分技术、视觉、独立 QC、用户认可，注明适用范围。研究可同时是局部视觉基线，发布的 API 也可能零正式接入。没有证据时保留未知。

### 后续阶段的最小交付与停止条件

1. **第二阶段，先解决找得到。** 将现有 town 作为兼容入口，内部拆分寺前町工艺、PC 人物接触、清洲开发与包、京都常态与火灾等。保留旧查询和指纹，另给精确主题检索。把动作、音频、人物、水体、天气、物理评估、战斗、营地和 QC 加入检索。通用查询返回少量首选、可直接打开的位置、保留项、禁用项、限制和复测命令。验收时 32 个入口均可反查，当前 9 个研究 ID 仍可解析，48 个目录都有去向或明确待判。干净仓可读，受限实物单列本机状态。
2. **第三阶段，先保护证据再做版本升级。** 统一登记路径和角色，区分共享必需、本机重放必需、可选历史参照。查询、检查和打印使用同一依赖集合。保留现有全量严格检查，补按用途验证，明确声明未查范围。把两次漏报、目录冒充文件、子入口漂移、旧版安装污染、无关主题损坏、哈希错误、带查询和片段路径、干净环境、离线消费者覆盖差距加入回归。检查器不写指纹。status 增加结构化输出，按入口报告归档、来源、调用和产物，保留原严格模式语义。项目待办只做聚合与失效提示，旧行照收。新包按发布身份一次构建，回退同时恢复代码、锁和内容，不替换旧包。
3. **第四阶段，无上下文演练。** 只给任务与干净仓，另在有本机资料的环境重复。要求能找对 V21/V22/PC、能识别火灾尚未入正式流程、能区分战场推演与看景、能从旧锁判断 API 缺失、能看出世界页与源码不一致。挑一项已有导出在临时独立消费者做真实复用，再复跑历史命令及负例。记录定位耗时、命中与漏报、错误升级、越界写入、未验并列。任何把用户认可外推、缺件误报成功或改坏基线的案例均阻止阶段通过。

**新会话交接建议**　将来只在 README 和 AGENTS 保留短入口。开工按意图查 search、study、status，再读任务相关代码和实际成品。交接时由工具依据 Git 变更、入口和测试结果生成差异摘要，提示缺少依赖、重查条件或决策记录。仅对本次有变化的事实补录，用户认可、拒绝原因、许可、正式验收和指纹变更须有原始依据。禁止自动写回其他仓、覆盖基线、自动审批或把扫描缓存当作来源。本阶段未实施这些改动。

## 7. 复查清单与限度

从 Astra 根运行。完整检查会在唯一临时目录离线装包。项目路径和研究实物须在对应工作站可达。下列命令用于复查，不能批准发布。

```powershell
node tools/astra.js status
node tools/astra.js status --strict
npm.cmd run search
node tools/astra.js study --strict
node tools/astra.js study town --strict
node tools/astra.js study 桶狭间 --strict
npm.cmd run check
node tools/resource-kit/cli.js check ../AstraProjects/Taikou3d/resources.lock.json
node tools/resource-kit/cli.js check ../AstraProjects/Taikou3d/architecture.lock.json
node tools/kyoto/fire-test.cjs
node tools/kyoto/plume-test.cjs
```

- `npm run check` 工作树 Node 167/167，临时 Git 快照 159/159，均零跳过。Python QC 自测 13、运动 2、序列帧 1，包清单、临时安装与源码快照均通过。快照范围为 src、examples、tools、tests、docs 和根文件，不递归覆盖资源库、input、preview 或其他仓。tests 下能找到 32 个入口的引用，指明的是引用范围。离线消费者脚本静态导入 26 个，未直接导入 controls、water、resources、mesh-query、mesh-buffers、mesh-sweep，不代表这些模块没有单测。
- 单跑 tools/test_artifact_audit.py 3 项、tests/portrait_test.py 4 项通过。tests/assets_test.py 首次因缺 SoundFile 无法加载，仅向唯一系统临时目录安装 SoundFile 0.13.1 后 2 项通过。无永久依赖变更。
- 运行 tests 下 surface_fx_browser.py、water_browser.py、wave_browser.py 均通过。首次将源码 index.html 交给七景和秋野的单文件测试，分别得到 unexpected view count 与 loading。按[环境文档](environment.md)从 T/vendor 离线安装 0.13.0 到临时目录，用 examples/meadow/standalone.js 生成两个单文件后七景 108 视图通过，秋野 reversals 约 0.0859%，motion 约 1.744。生成器只接受历史锁，不能写成 0.27.0 兼容验证。
- 本机 Chrome 离线 960×600 实看 PC/shop 的瓦口、门槛、布帘、桶与车，walk 的车辙、积水、树影与街深，V21 PC 标准 barrel 拖镜前中后三帧可见构图变化。PC/src/street.js 的 lockView 会锁定 #walk，按 W 眼位不变。去掉片段后才复测随行进店方向的连续移动，不能算完整南街步行。另看元素实验场、今川阵门、秀吉青年。清洲与京都第一次等待仅见加载，等实际出帧后复查 life 西桥与京都 elements 本堂柱廊。
- 京都专项脚本返回 fail=0、408,082 个采样点和 84,975 处摆放，三处起火比较开关响应，烟焰 120 帧与四类轮廓测试通过。book49a 的 verify 退出 0。未对全部 124 个研究页面、原始素材、所有机位、设备、手柄、听感、帧耗、存档、游戏回写、跨机恢复或独立发布做全面复验。

**本阶段止于审阅。** 以上方案不改变现行规则。未实施总账、工具改造、项目迁移或后续阶段演练。
