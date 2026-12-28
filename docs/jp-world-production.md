# 从开放世界的生产方法到清洲的街道

[清洲双案与阅读顺序](jp-kiyosu.md) · [历史边界](jp-kiyosu-history.md) · [空间数据与引擎审计](jp-layout-audit.md)

## 先决定哪些关系不能交给随机数

把旧河道画到馆东，或者让货物必须穿过居馆才能到铺面，生成再多细节也得重做。清洲需要先定河岸、堤脊、来路、宅门和回路，再用现成整栋决定每排能容纳几户。若转角放不下，允许留作井边或卸货余地。本次用两套手绘道路骨架、一致的库和一处共用铺院检验了这种工作方式。下面涉及其他游戏的内容来自公开资料，没有运行这些游戏进行同轨测试。

## 技术调查与选择

### 同一个 City Sample 的两条生产路径

Epic 原版的 [Houdini 建城流程](https://dev.epicgames.com/documentation/unreal-engine/city-sample-quick-start-for-generating-a-city-and-freeway-using-houdini?lang=en-US)以 Curve 指定边界，City Layout 引入干道和分区，City Zone 改变区内建筑高度分布。路口距离、过短的道路等需要创作者校正。生成的数据再经[引擎导入流程](https://dev.epicgames.com/documentation/unreal-engine/city-sample-quick-start-for-generating-a-city-and-freeway-in-unreal-engine-5?lang=en-US)处理几何与点云。[项目说明](https://dev.epicgames.com/documentation/unreal-engine/city-sample-project-unreal-engine-demonstration?lang=en-US)把预制资产、程序化派生数据与运行时系统区分开。收益是改干道能带动下游更新。代价是维护坐标、属性、依赖版本、烘焙、导入和人工覆盖。官方举例，小城导入可低于十分钟，大城可超过四十分钟。这是示例导入时间，不能外推成这里的生成耗时。

新版 [City Sample PCG](https://dev.epicgames.com/documentation/unreal-engine/city-sample-pcg-for-unreal-engine?lang=en-US)在 UE 内构建，支持不平地面、曲线道路、植被和建筑子图。形状语法沿样条或多边形排列模块，装配数据引用已有网格。分区把结果落到可独立管理的对象。示例 128 m 分格解决管理粒度，拿来切清洲会把同一座院落的前后门切开。建议按街坊拥有实例，渲染分页另按可见范围切分。

[PCG 节点](https://dev.epicgames.com/documentation/unreal-engine/procedural-content-generation-framework-node-reference-in-unreal-engine)提供采样、差集、密度筛选、自剔除等操作，[分层生成](https://dev.epicgames.com/documentation/unreal-engine/hierarchical-generation?lang=en-US)让不同段在不同网格粒度运行。适合先从低地扣除建筑和道路，再按岸线距离布草木。随机点发生重叠后随便删掉一个，对草丛有用，对门楼会切断院路。把重要建筑放在硬约束层，最后一层植被只能读其禁放区。

| 方法与原理 | 适用与失败情形 | 清洲的取舍和成本 |
|---|---|---|
| [Parish 与 Müller](https://people.eecs.berkeley.edu/~sequin/CS285/PAPERS/Parish_Muller01.pdf)的道路生长。全局目标提出延伸，局部限制处理水面、相交和就近吸附 | 大面积扩城时能接续既有路。以人口强度作唯一吸引会抹掉旧渡、干湿边界与私院 | 用南北来路与桥市作手指定起终点。候选折线成本可取距离、坡差、涉水、拆宅与转向代价之和。未经指定的过河边直接禁用。成本中等，难点是交叉分段和保留老路 |
| [Chen 等人的街道场](https://www2.cs.uh.edu/~chengu/Publications/streetModeling/street_modeling.html)用张量场描述主、次方向，沿场追踪道路，可用画笔局部调整 | 河湾、等高线和成片同向屋敷。多个方向交界会产生短边、锐角或过于工整的街格 | 将来仅在新增片区建议走向。清洲核心用可编辑折线，保留丁字口与断头路。实现和调试场编辑器成本高，暂缓 |
| [Vanegas 等](https://www.cs.purdue.edu/cgvlab/www/resources/papers/Vanegas-Eurographics-2012-Procedural_Generation_of_Parcels_in_Urban_Modeling.pdf)研究街块细分，直骨架可将边界分配给临街地域，再按宽度、长宽比、面积与临路过滤 | 规整围合街块效率高。死巷、尖角、背靠湿地和多面临路要单独决定正面 | 先把道路加宽裁去，剩余面按临街边切条。双面街坊先分前后进深，转角留整院。现在只排直段，接缝空地保留。鲁棒多边形拓扑比切直段贵 |
| [交互式布局研究](https://cs.stanford.edu/people/eschkufz/docs/siggraph_11.pdf)把通行、接近、朝向和视觉关系写成代价，产生候选供人选择 | 室内研究可借评价方式。直接把软分数用于建筑会允许穿墙换美观 | 门净空、地脚、禁放、场地依附和锁列为硬约束。可行解中再扣邻栋同款、过大退界、挡标和绕路分。局部枚举加有限回溯成本可控，整城全局联解昂贵 |
| [Bethesda 模块化关卡分享](https://www.gdcvault.com/play/1022930/-Fallout-4-s-Modular)将套件与迭代关卡并行组织 | 统一接口便于互换。每段都对格会抹掉历史接缝 | 复用铺院、门墙接点和货物作业带。整屋原件不拉伸。高成本在校验连接尺寸与背面，回报在跨街复用 |
| 地形与环境 | 高程影响路与基座，井和沟影响院界。全区压平后贴一条蓝线会产生倒坡和门槛悬空 | 先保留洼地与排水出口，沿路采纵剖，平台分级，植被在可用带内做群落。此次等高线为设计面，沟为意图线，尚缺沟底纵坡和洪水位 |

### 在 Astra 中怎样落地

首轮用离线编图产生可读清单。浏览器只读几何和逻辑关系，载入时不重新抽签。几个决策有自然的停止条件。

1. 锁定年代、水岸拓扑、出入口与地标。让设计者移动路段，预览失去街面的院、断路、变陡的地脚及需要重做的镜头。先处理红线，再计算宅地。
2. 每个场地记录稳定街段、侧别、起止里程。先放人工指定的门院和转角，按原型面宽与挑檐反求开间组合。外接框只作粗筛。遇到凹口与连檐，改测分层多边形及开门扫掠。失败保留候选和原因。
3. 按街坊、巷、宗地、角色分开派生随机序列。人工指定来源、朝向、标高和禁放区分别锁定。移动一段街只更新邻接面、其服务路及受影响的视线。若破坏已锁院门，报出冲突供人选择，禁止静默重排全街。
4. 后院附屋、棚、晾晒面属于同院。沿道路生成地表和排水，按门槛截断沟边，留桥板。植被按水、阴影和踩踏分布，给转角保留回望口。最后加载网格、拍地面镜头和统计手工调整。
5. 对新街坊做留出验证。记录初排可用率、改动宗数、返工分钟、近重复、粮仓至装卸点绕行、门口无路和遮挡位置。先比较人工样段，再决定哪种约束能写进引擎。

本机已有 Python 几何工具和浏览器足够完成两案。暂缓购买 Houdini 或迁移 UE。当同一处弯道反复需要手修、跨项目的道路拓扑和编辑历史成为主要成本，再用同一街坊、工时和修正清单比较工具。现有[七个项目的研究](town-study.md)仍可补充街景、地面视点与港町细节，年代各异。

## 七个游戏能给这张图什么

下表左列分别是创作者或开发者公开说明，右两列是本项目的推演和可推翻它的检查。没有把成品印象当作某家内部算法。

| 资料及观察 | 直接落实 | 哪种现象说明设计无效 |
|---|---|---|
| [《刺客信条：影》探索设计](https://www.ubisoft.com/en-gb/game/assassins-creed/news/4GKS1MvpHS3f7ebKWfxHmt/assassins-creed-shadows-deep-dive-into-exploration)把辨认街区、城和寺社与观察点关联。[美术团队资料](https://quebec.ubisoft.com/en/assassins-creed-shadows-artblast/)可对照区域表现 | 以低桥、馆前空地、寺前折角做三次重新定位。桥上先认水和橹，近处才看门。清洲无需高塔俯瞰 | 站在桥东只有标牌能说明方向。要调整遮挡、屋脊或路肩，避免给每个目的地加塔 |
| [《对马岛之魂》世界创作](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/)用单一突出自然元素和风的响应强化地区记忆 | 河岸柳草、社林独树、寺后深色树带和东田低平稻作各占一段，过渡处混合两类，视线终点留白 | 遮去文字后，田野和寺后仍像同一块随机树林 |
| [Team Ninja 谈《仁王》](https://www.videogameschronicle.com/features/interviews/team-ninja-nioh/)说明历史取材。[《仁王 3》藤田访谈](https://en.merlininkazani.com/nioh-3-interview-with-masaki-fujita/)谈开放区域和从远处引起注意的视觉变化 | 结合本地一、二代原件，比较从远处发现屋顶、近处辨识门向、侧面发现回路的三个阶段。院内用料棚遮住部分后门 | 从铺前就看穿作坊全貌，或转过棚只见封墙。两者都要重新放棚，不能删通道 |
| [宫崎英高谈《只狼》](https://stevivor.com/features/interviews/hidetaka-miyazaki-on-sekiros-level-design-verticality/)强调移动方式与垂直关卡共同设计 | 平原行人依靠桥面、堤顶、岸坡和门槛产生分层。低岸上望和堤顶回看必须能辨认同一仓门 | 只有爬上屋顶才能看见目标。此时优先降低遮挡或移动观察点 |
| [Warhorse 创意总监访谈](https://80.lv/articles/kingdom-come-deliverance-an-interview-with-daniel-vavra)谈实地历史环境与工具，[早期问答](https://www.gamebanshee.com/news/113645-kingdom-come-deliverance-q-a.html)按实际穿越时间比较尺度 | 门槛与屋不缩，缩短没有选择的田路和重复河湾。全图既测最短路也测绕馆和访寺，两案同速 | 为减一分钟把铺院缩得搬不了料，或把直线距离当行走距离 |
| [《荒野大镖客 2》美术总监访谈](https://www.fastcompany.com/90345889/most-creative-people-2019-rockstar-north-aaron-garbut)把居住者与其物品纳入房屋细化 | 先问谁从哪里送原料、谁取水、货从哪扇门出去。O52 北面陈列、井边留空、N13 避雨、N32 南向出料。只要空间后果，不开发经济模拟 | 货堆在唯一入院的缺口，水桶和燃料混在同一动线上 |
| [《巫师 3》环境团队访谈](https://80.lv/articles/world-building-of-witcher-3)谈先规划地点、再补路径和植被，还曾因关键地点被遮挡而重做地貌 | 在 07 路线上先测山门的出现区间，再给转角定檐线与树冠。历史约束更强的河岸优先保留 | 若视线只有从俯视图才能成立，先改可移动的棚、树和视点 |

### 需要额外购入《刺客信条：影》吗

**本阶段不需要。** 现有资料足以把观察、地区识别和尺度问题写成试验。最紧迫的不确定性来自本库房屋的实尺、门槛、混合材质和人在街角能看到什么。购买参考游戏也无法确定清洲旧河道或修正这些原件。若人工街段验收时仍无法判断长街的转折节奏，才值得考虑一次有明确问题的对照。选同样在河畔、桥市、寺前的路线，关闭界面，记录第一次发现地标、失去视线、重新认出、折返耗时。只需正常游玩观察。
