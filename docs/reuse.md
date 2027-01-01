# Astra 成果复用与视觉回归

**人形骨架先查[统一母版约定](kyoto-actor-audit.md#所有人形共用同一母版含-taikou3d)。** 京之町与 Taikou3d 均以 UE4 小白人的 68 骨为标准，在 Astra 运行。既有 JP56 是源资产格式。复用《阵前》的骨骼纹理、取帧与分级机制时，保留母版骨序、层级、局部轴、参考姿势与逆绑定。不得以已有战场格式反向指定主骨架。

处理 NPC 表情、注视或口型时先看 [NPC 对话表演复用指南](npc-dialogue.md)。`node examples/focus.mjs` 可独立演示交谈对象的维持与恢复，本机动态资料用 `node tools/astra.js study 持续注意力` 查找。

先运行 `node tools/astra.js ledger 弃用` 查看专题退回记录。可用 `node tools/astra.js ledger face-01/v5` 追查旧头模影响的单人和整城入口。文件齐全、技术测试通过和旧页可运行都不改变退回结论。[退回记录维护方法](governance.md#退回与弃用)

京之町人物先读[人物与千人场景整合交接](kyoto-living-handoff.md)。用户已否决 `face-01/v5` 头模，R49 首页及 R64 实验页只供技术联调和历史对照。核对实际加载的头部、身体、服装和动作来源。选型时对照《阵前》《烬关》成品与共享渲染代码，先查分件与骨架，再判断可复用范围。

京之町多人与店铺交互先用 `node tools/astra.js study --id kyoto-living --strict` 找到[市井百景](kyoto-living.md)。从完整街道进入、跟人、交易、离区后重访，再在工坊排查动作和遮蔽。优先从本机 index.html 进入，核对页面底部版本号和实际查询参数。R32 的 living 包括三扇活动门所在的铺面、扩充工作台、装束和参拜。R34 另开 yoke、deskLens，R35 另开 showers、locks、complexion。R39 使用 market 组合，包含随身伞、按货名配色、显式面部索引、隐藏原发分段及主动提交命令。R38 单独打开 headRanges 会破坏脸部显示。对照入口和原始测量的查询参数须一起保留。这些试验均非发行功能。单人 N、O 仍由 kyoto-actor 单独管理。多人的短测不替代室内、夜间或长时连续跨区验证。

本规则覆盖引擎、资源工作区和本机研究。把查找已有成果的工作放在开工前。由执行者完成，不要求用户记住版本号或再次指出样板。

## 一次开工怎样核对

1. 运行 `node tools/astra.js status` 和 `node tools/astra.js study`。后者列出已登记入口、代码、使用范围与缺件，可用短关键词筛选。另用 `npm run search -- 关键词` 查公开接口。两者都只是入口。检查工作树、最近的交接、实际锁包、未提交样段与素材索引。找不到结果就换词、查目录和调用者。
2. 运行最相关的较好版本与当前入口，记录可重放位置。渲染任务须亲眼看实景和运动，其他任务复跑已有行为。区分用户已认可的具体效果、技术测试、候选和被退回的方案。较新的版本不能自动替代已确认基准。
3. 第一次改动前用一段话报告选定的现成入口、直接保留的能力、要改的地方、已知风险和复测路径。默认扩展原实现。需要换技术时，复现原实现的具体障碍，保留失败与同条件对照。整体方向的决定按用户已有授权执行。
4. 在相同目标上回归原机位、路径和依赖。跨场景可检查同类细节，但不同场景不能据此宣称等效。未复看的项目写明缺口。新结果与旧结果并存。交接时按[总账说明](governance.md)更新所属文档和 tools/studies/ 下对应专题的入口、关键词与认可范围，补缺失和漂移测试。不得为了让检查通过而重置指纹。

## 日式城镇施工

`node tools/astra.js study town --strict` 保留旧整组检查，含清洲各候选及京都历史对照。按用途补跑 `study --id temple-barrel --strict`、`study --id pc-contact --strict` 等。核查普通文件和已有 SHA-256，未固定哈希的路径仅查存在性。非零退出先查明缺件或漂移，保留原版。普通引擎测试不依赖私有资料。此命令不检查像素、运动或实际接入。另见[清洲 A 案施工记录](jp-kiyosu-construction.md)。

| 先运行的实物 | 近看与复测 | 保留的代码 |
|---|---|---|
| [寺前町商屋](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/playable/Town.html?clean&light=0#shop) | 瓦当、挑檐、门槛、布帘、台面、库存和近处投影 | pc-town/src/house.js、town.js、temple.js、craft.js |
| [南街固定视角](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/playable/Town.html?clean&light=0#walk) | 看车辙、沟槽、积水、树影、开口与远景层次。#walk 锁定镜位，去掉片段回随行后另走路线，检查眼位变化 | site.js、light.js、street.js、foliage.js |
| [V21 南街桶箍](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v21/Temple.html?clean#barrel) | 选 PC 标准，确认机位为 barrel，拖动并核对视角变化。PC 整街的固定机位截图不能替代本项。检查竖缝、桶箍、斜看与转动闪烁。V21 木桶动态稳定获确认，整街和清洲仍须分别评审 | house.js 的 joinStaves，light.js 的细缝过滤，锁包 stability 与多重采样 |
| [清洲井院样区](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-court/清洲桥市.html) | 复看 17 至 20 号飞行机位，再按 R 看米铺。核对院门、取水路、料棚与车辙能否从地面连到房屋。沿岸复查桥头和栈桥。保留[前版](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-a/清洲桥市.html)供评审 | kiyosu-court 的 court.js、land.js、grade.js、soil.glsl、finish.glsl 和 player.js |
| [清洲米铺前街](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-road/清洲桥市.html) | 21、25、27 号看阴影、日照和斜光。G 同机位切换路面。对照开关两次巡路的眼高，表层细节不改变通行与镜头 | kiyosu-road 的 road.js、road.glsl、player.js 和 check.cjs |
| [清洲桥东入市](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-market/清洲桥市.html) | 逛市看 7 处，29 至 31 号查看米铺、柳井屋与座的招牌和货物。32 至 36 号复查棚架、踏板、树影、屋顶、路口。保留原路线与路面开关 | kiyosu-market 的 market.js、signs.js、merch.glsl、road.js、road.glsl 和 player.js |
| [清洲井院东空地](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-earth/清洲桥市.html) | 复看商街外的地面。37 至 48 号观察踩踏、湿泥、墙脚碎石、草簇和浅车辙，按 G 对比。新场景同时验主街、支路和随意选取的空地，防止只在展示机位保留细节 | kiyosu-earth 的 earth.js、earth.glsl、cover.glsl、land.js、place.js、build.py 和 check.cjs |
| [清洲城町双入口](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-jo/清洲城町入口.html) | 规划底图。49 西桥、50 馆前桥、56 前庭、62 城町全景、63 城郭俯瞰。保留闭门主馆与前庭空地作对照 | kiyosu-jo 的 stronghold.js、grade.js、player.js、entries.py、check.cjs 和 entries-check.cjs，见[城町关系](jp-kiyosu-entries.md) |
| [清洲前庭与主馆](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-yard/清洲城町入口.html) | 性能对照原版。复跑双入口和町内路线，67 草靶、69 置盾、70 弓架、74 城主间、76 俯视、79 木刀架。点「巡场」检查棚间通路、台阶、门槛、候见处与内门 | kiyosu-yard 继续使用 kiyosu-jo 布局与寺前町工艺。保留 drill.js、audience.js、painting.js、地表与室内着色、行走检查。三图保留施工前的场地数据 |
| [清洲行走性能](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-speed/清洲城町入口.html) | 当前候选。沿用原版全部机位和路线。重点核对 3、15 米铺门内货物，50 馆前桥倒影，63 俯瞰屋瓦和树冠，巡场至 74 城主间。保留整段帧时间与转头对照 | kiyosu-speed 以 kiyosu-yard 为固定输入。复用 tiles.js、filter.js、sight.js、lod.js 和 batch.js 前先核对网格、实墙与着色器，见[施工记录](jp-kiyosu-construction.md) |
| [清洲内存优化版](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-life/清洲桥市.html) | 440,283 字节，双入口。核查城町往返、快速切换、退出重进与 WebGL 资源释放。普通入口测内存，另用 ?check 测碰撞 | [构建和复测](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-life/README.md)。保留原打包版、性能版和寺前町参照。不要转码保存二进制 HTML |
| [清洲离线单文件](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/清洲桥市.html) | 439,701 字节，含双入口图。对照对象为完整 kiyosu-speed。先核对两个文件逐字节还原，再复拍 81 个机位、18 组旧路面和 6 张运动相关图 | [构建和复测](../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/README.md)。保持文件名，二进制 HTML 禁止用文本编辑器转码保存。保留开发入口与 V21。缩小磁盘占用不等于降低显存 |

**清洲反例。** 初版读了能力表，却另建简化渲染器，以裸模型、均匀地表、方形桥栏和稀疏陈设代替已有表现。用户明确退回。A 案地块选择仍然有效。清洲按规划重排，复用寺前町现有工艺和光照。禁止把原寺前町换名当作清洲，也不能把低精度替代品标作高清原件。

本机参考和第三方研究内容不打包、不随仓库上传。视觉验收仍按 [QC 说明](../tools/qc/README.md) 和[对比原则](engine-plan.md#对比真实性)执行。
