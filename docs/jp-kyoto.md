# 京都 · 京之町与二条新御所 · 天正十年

[本轮交接与建筑破坏方案](jp-structure-handoff.md) · [桶狭间战场研究](jp-okehazama.md)

[街道美术与开放世界性能复用指南](town-rendering-lessons.md) 汇总寺前町至京之町的验证方法、实测范围和迁移注意事项。

[京之町 R19e · 分区阴影与连续帧时间](kyoto-ahead.md) 复测四条街六次往返、本能寺、鸭川飞行与步行。新增双分区阴影预绘，记录换区前后 17 个时刻和逐帧耗时。

[京之町 R18f · 整城绘制与帧时间](kyoto-fast.md) 保留地表细节和倒影，重排模型与地形缓冲，去掉实墙后看不见的提交。四条街 720p 两次往返均约 60 帧，其他机位单列。

[京之町 R17d · 倒影与路肩](kyoto-stream.md) 沿用多轮距车辙，在四条街心、摊位路边和鸭川对比湿泥、路石和倒影。包含同一路程两轮性能对照。

[京之町 R16a · 多轮距车辙](kyoto-axles.md) 用四组轮距和多条短轨迹生成左右轮印。四条主街前行约 5.6 米看交叠，继续至 11.2 米看断续。

[京之町 R15c · 街面车辙](kyoto-traffic.md) 增加湿泥起伏、退水痕迹和路边细物。沿用原有城镇与自由移动。近看用四条主街向前约 11 米，低头横穿至摊位侧。

[京之町 R14d · 水岸与地表](kyoto-banks.md) 保留原地图轮廓，调整自然池岸、湿泥和浅滩碎石。沿用 R13d 控制与全部 78 个机位。

[京之町 R13d · 雨后的路](kyoto-soil.md) 沿用 kyoto-gallery，另存带地表分块、湿泥和浅水的可走整城。与火灾分支独立。

## 通用火灾与居民响应 · 0.27.0

[本堂](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/本堂火势.html) · [井边跟拍](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/井边救火.html) · [町屋](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/町屋火苗.html) · [西街](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/西街救火.html) · [高清](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/京之町高清.html) · [压缩](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-elements/京之町压缩.html)

本机 kyoto-elements 使用 Taikou3d 的 0.27.0 安装包。通过[通用火灾模块](elements.md)把原有表面、反应队列和空间索引接到 3,887 个建筑占地、61 口井。F 飞行后点「点燃最近建筑」，按相机水平位置找距离最近的建筑中心。救火开关从同一初始时刻重算。看救火会重置到本堂，跟拍镜头有预设切换时间。旧 kyoto-plume 保留作视觉基线。

同一风向和 98 秒时长，统计至少着火一次的建筑数，包含起火点。数字为当前玩法参数下的结果。

| 起火点 | 无救火 | 有救火 | 投水命中 |
|---|---:|---:|---:|
| 本堂 | 43 | 29 | 6 |
| 门外町屋 188 | 58 | 1 | 1 |
| 西街町屋 76 | 50 | 35 | 16 |

node audit.cjs 在原有 84,975 处放置、408,082 个路线采样外，以每秒 60 次检查三种起火点的居民根节点，未发现阻挡或小于 0.53 米的人员间距。初次只按最近井选人漏掉南门，后改为在起点 125 米内至多选五口井，每井附近至多四人。人员会尝试撤离危险墙根，这次修改将本堂有救火的累计栋数由 25 改为 29。实际人群、建筑损坏回写和离城持久化仍未接入。门窗与梁柱共享建筑燃料，石瓦未作逐件热传导。引擎只处理状态和表现参数，具体体积着色器、人物造型和材质表留在预览。

高清 2,239,650 字节，压缩 651,697 字节，解包后恢复高清文件。Chrome 离线检查同一第 31 秒的 91 个原机位，768 × 432。81 对 PNG 相同，另 10 对单通道最大差 3/255。井边、南门、柱廊与町屋另做动态时刻抽查。RTX 4060 Ti、1920 × 1080 压缩版七段定点与两段移动各段平均 59.5 至 60.2 FPS，帧间隔 P95 为 16.8 ms。固定镜头复用静态街景，移动时使用 72% 内部分辨率与远景裁剪，近景体积火最多 13 处，远景使用简化火烟。未覆盖所有建筑、天气与任意人群规模。

## 本堂火势 · 固定火源与体积火焰

[本堂柱廊](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-plume/本堂火势.html) · [井边救火](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-plume/井边救火.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-plume/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-plume/京之町压缩.html) · [本机说明](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-plume/README.md)

旧版火焰的高、宽和中心随同一个波形变化，导致整片放缩。kyoto-plume 保留既有事件节拍、井位与居民。新增 89 至 91 号机位。柱、梁、屋顶、地脚分别使用四种流动方式。主火体固定，内部密度随空间和时间变化。共享噪声场新增约 1 MiB 的 GPU 纹理。细焰、烟和火星仍使用面片。首版檐下有亮带，细节偏软，已分开火簇、调整强度并加入局部光照。未做物理流体求解或全城全天候验收。保留上一版供对照。

高清 2,223,060 字节，压缩 648,795 字节，解压还原哈希相同。13 组 1152×648 专项 RGB 一致。91 对 768×432 整城截图中 82 对 RGB 一致，7 对最大单通道差 1，另两对分别差 2 和 16。node plume-test.cjs 复核第 18 秒起 120 帧的主火位置与尺寸，另测两条时间线，峰值 5,068 个实例，预算 6,144。事件、路径、索引和 npm run check 通过。未改引擎包。

初次全景复查发现火焰深度占用第 15 号纹理单元，导致其他街区树干与暖帘错色。现复用后处理已绑定的深度，并增加纹理绑定回归。与 kyoto-kindling 原机位相比，索引 53 的树林 RGB 一致，索引 17 的暖帘最大单通道差 1。旧错误留档在 VH91、pkVP91。最终证据见 kyoto1582 下的 HDPlumeFix、pkPlumeFix、fixed91、pkfixed91、fix-bench.log 和 fix-match.log。

压缩版在 RTX 4060 Ti 无头 Chrome，1920×1080 实时运行。柱廊 5 秒平均 60.0 FPS，侧望 3 秒 60.1 FPS，阶前 3 秒 59.8 FPS，屋后 5 秒 59.9 FPS，飞越 3.45 秒 59.9 FPS，横移 1.6 秒 60.2 FPS。沿用固定背景缓存及移动时街景 72% 宽高。HonnojiFire60.mp4 为四镜头固定步进采集，864 帧，14.4 秒，1080p60，无声。

## 町屋火苗 · 屋后近景

[直接看第 21 秒屋后](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-kindling/町屋火苗.html) · [从水井跟看](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-kindling/井边救火.html) · [高清版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-kindling/京之町高清.html) · [压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-kindling/京之町压缩.html)

kyoto-kindling 保留上一版 88 个机位、居民行动与元素反应。町屋主火按建筑放置的缩放和基座定位。两侧墙根各安排 32 个候选位置，另有檐下火苗、起伏的细火舌、近地火星和局部焦痕。水命中时细火先从落点周围减弱。小火苗仅参与表现，未新增独立延烧节点。极近侧看火焰仍可能露出面片。第一版测试火脚过齐，第二版焦痕投到了地面，最终版按世界高度限制焦痕并软化火脚。原研究保留。

高清 2,215,854 字节，压缩 646,786 字节，解压哈希与高清相同。88 对 768×432 整城机位中 74 对 RGB 相同，其余 14 对最大通道差值 1。另有 10 对 1152×648 火场截图 RGB 相同。本机 kyoto1582 留存 preK、TryK、TryL、HDFireTip、pkFireTip、EH88、pkEP88、k-equal-final.log 和 tips-profile.log。KyotoFlames60.mp4 为 60 Hz 固定步长的四段实景取样，1920×1080、738 帧、12.3 秒，无声。

压缩版在 RTX 4060 Ti 无头 Chrome 的 1080p 实时测试中，屋后 5 秒平均 59.8 FPS，全景 5 秒 60.1 FPS，自动跟看 13 秒 60.0 FPS，飞越 3.45 秒 59.7 FPS，横移 1.6 秒 59.8 FPS。沿用下面的移动降档、定点背景缓存和测试范围。引擎版本与锁包未变。

## 旧版记录 · 修复纹理单元冲突之前

旧版数值仅供排查，kyoto-plume 的入口已经指向上文修复版。

旧版火焰的高、宽和中心随同一个波形变化，导致整片放缩。kyoto-plume 保留既有事件节拍、井位与居民。新增 89 至 91 号机位。柱、梁、屋顶、地脚分别使用四种流动方式。主火体固定，内部密度随空间和时间变化。共享噪声场新增约 1 MiB 的 GPU 纹理。细焰、烟和火星仍使用面片。首版檐下有亮带，细节偏软，已分开火簇、调整强度并加入局部光照。未做物理流体求解或全城全天候验收。保留上一版供对照。

高清 2,222,919 字节，压缩 648,739 字节，解压还原哈希相同。13 组 1152×648 专项 RGB 一致。91 对 768×432 整城截图中 80 对 RGB 一致，10 对最大单通道差 1，另 1 对差 5。node plume-test.cjs 复核第 18 秒起 120 帧的主火位置与尺寸，另测两条时间线，峰值 5,068 个实例，预算 6,144。事件、路径、索引和 npm run check 通过。未改动引擎包。

压缩版在 RTX 4060 Ti 无头 Chrome，1920×1080 实时运行。柱廊 5 秒平均 59.9 FPS，侧望 3 秒 60.1 FPS，阶前 3 秒 59.9 FPS，屋后 5 秒 60.1 FPS，飞越 3.45 秒 59.5 FPS。仍沿用固定背景缓存及移动时街景 72% 宽高。kyoto1582 下的 pkOldPlume、volA、volB、volC、HDplume、pkPlume、VH91、pkVP91、plume-bench.log 和 vp.log 留作复查。HonnojiPlume60.mp4 为四镜头固定步进采集，864 帧，14.4 秒，1080p60，无声。

## 居民救火 · 水井与六栋町屋

[打开井边救火](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-brigade/井边救火.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-brigade/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-brigade/京之町压缩.html) · [操作与复建](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-brigade/README.md)

kyoto-brigade 继承下方 kyoto-fire 的整城与火场，旧入口保留。专用入口从第 14 秒自动跟看。新增 85 至 88 号机位。「从头看」从本堂起火开始。「救火」开关可对照有无人干预的同一时刻。居民按预设路线在井和町屋间往返两轮。每桶水有独立落点和时间。第一桶令该栋火势下降，并推迟尚未传出的延烧。第二桶使屋身和屋顶转湿。第 25 秒有救火时 1 栋町屋起火，关掉救火时 3 栋起火。第 74 秒 12 桶全部命中，6 栋全部扑灭。未接入正式角色系统、战斗或存档。

本机保留 84,975 个放置项。高清 2,210,908 字节，压缩 645,439 字节，解压还原哈希一致。原有路线 408,082 个位置通过。居民根节点按 60 Hz 采样 17,907 点，未被场景碰撞阻挡，未发现两人中心距离小于 0.53 米。人物为程序化模型，未验证全身、手指或桶的碰撞。首次检测出现的井口、库房与回程挤占已修正。

压缩版，无头 Chrome，RTX 4060 Ti，真实浏览器时钟。各定点取样 3 至 5 秒。自动跟看 13 秒，按 W 从井巷全景飞越街区 3.45 秒，按 D 从屋后横移 1.6 秒。数据在 kyoto1582 的 rescue-live.txt、rescue-full.txt。

| 输出 | 五处定点平均 FPS 范围 | 自动跟看 | 飞越 | 横移 |
| --- | --- | --- | --- | --- |
| 1152×648 | 59.9–60.2 | 60.0 | 59.8 | 60.0 |
| 1920×1080 | 59.9–60.1 | 60.0 | 59.7 | 59.8 |

测试限定本能寺街区、默认天气与这些机位。固定镜头复用街景深度和颜色，背景云、树叶与水面倒影同时冻结。火光、粒子、人物及水流每帧绘制。移动时街景宽高降至 72%，降低远景和倒影细节，停下恢复。可用 steady 查询参数关闭移动降档。未做全城、长时、雨雪或低端显卡的稳帧验收。Astra 0.26.0 已有元素、反应、粒子及双骨 IK 足够支持本次研究，未变更引擎或项目锁包。

两版同时刻复查 88 个机位，768×432，76 对 RGB 完全一致，12 对单通道最大差值 1。另有 9 对 960×608 的动作与火势截图完全一致。检查了专用入口、暂停、跳时、干预开关、窗口缩放及重播。证据位于本机 kyoto1582 的 full88、pk88、FinalHD、pkFinal、br-match-full.log 和 open-well、open-throw。仓库检查 npm run check、场景索引严格检查、事件测试和路径检查通过。保留原有晨昏光照，远景和檐下偏暗。

## 事件分支 · 本能寺之变与门前延烧

[本堂庭前](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fire/本能寺之变.html) · [门前町屋](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fire/门前町屋.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fire/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fire/京之町压缩.html) · [操作与构建](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fire/README.md)

沿用 kyoto-gallery 完整场景，接入已锁定的 Astra 0.26.0 元素状态、反应队列与粒子池。事件专用效果包含屋身和屋顶分层、飞灰、烟焰、场景局部照明与潮湿、焦黑变化。79 至 84 号观察，时间条回看。门前第 21 秒起火。第 31 秒执行「汲水救町」，门前 6 栋转为受保护，寺内 7 处仍在燃烧。可提前保护，也可重播。影响范围按关卡安排，并非历史复原。未接入正式关卡、NPC、倒塌、伤害或存档。

本机整城高清 2,181,632 字节，压缩 638,059 字节，还原哈希相同。Chrome 两版在第 31 秒以 768×432 复看 84 个机位，69 对 RGB 相同，14 对最大通道差 1，壕桥一对最大差 5。另查 11 对近远景和 10 对操作过程，最大通道差分别为 3 和 2，未逐像素一致。早版高空浓烟遮蔽、天际接缝明显，已降低烟量、换俯瞰方位并调整天际雾色。旧山岭遮挡仍在。素材留在本机，kyoto1582 下留档 hfB、hfC、hfD、pkD、fh84、pk84、hdEvent、pkEvent 和 Honnoji.mp4。视频由压缩版固定步进采集，含 5 次取景，333 帧，20 fps，无声。

无头 Chrome 及 RTX 4060 Ti，1152×648，门前町屋各约 4 秒，事件版在第 0 秒暂停时约 19.5 FPS，第 35 至 39 秒动态燃烧约 18.2 FPS。两段均含事件着色器。非正式长时性能结论。浏览器关闭时有 GPU 命令缓冲警告，场景运行时未记录错误。25 条既有路线 408,082 点检查和事件逻辑测试通过。尚未做全城任意火源传播和低端设备验收。

## 当前预览 · 清水寺塔畔与经堂连廊

[直达塔畔 75 号](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/塔畔连廊.html) · [奥之院 61 号](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/清水寺巡礼.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/京之町压缩.html) · [构建和复查](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/README.md)

旧版直接在坡上摆了两段平地木廊，柱础悬空、端头敞开，主路线又从旁经过。新布局沿坡补石础、立柱、贯木和斜撑，塔侧木廊以两端石阶接回西侧主廊。北侧另设经堂折廊，释迦堂向东让出 5 米，弁天池回程经横向石阶过廊。此为场景设计推演。M 选「塔畔回廊」38.9 米或「经堂折廊」84.85 米，76 至 78 号查廊内、转角和北路。弁天池现在走 8 段约 114.54 米。保留旧主线与逆行。

初版在弁天池回程和登舞台处遇栏杆与柱子阻挡，复查又发现东廊下阶后约 12 厘米落差。已打开横道、移柱、补平落脚处。脚本独立核对 52 处柱脚、12 段廊面、6 处石阶及端栏。负例临时抬高柱础、移位廊板、反转石阶均被检出。25 条路线共 408,082 个简化通行采样点通过。验收新廊时应同时检查承重构件落点、开口对应的去向、碰撞与步行面，并从坡下复看。

高清 2,151,027 字节，压缩 630,342 字节，展开哈希一致。两版 Chrome 实走主线、逆行、北路和两条支路。78 机位和 15 项补图中 81 对 RGB 一致，7 对最大通道差 1，另 5 对差异位于右上小地图。塔侧另录 26 个角度，部分试探机位落入墙体或树冠，以南侧、坡下、廊内和出入口互查。压缩版奥之院转镜 13 帧未见草地穿板。旧版观景位遮挡仍在。未做全城逐构件或历史复原验收。留档 kyoto1582 下 pkSideOld、hdSideF、pkSideF、hiG、pkG、gallery-pairs.log、gallery-fix.png。引擎与游戏锁包未改。

## 上版 · 清水寺奥之院木台修正

[直达 61 号](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-deck/清水寺巡礼.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-deck/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-deck/京之町压缩.html) · [复现与构建](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-deck/README.md)

旧版木台与地形同时到达 24.20 米，小幅转镜会交替显示木板和草地。现在只下切台下过高的地形，板厚 21 厘米，板底留空至少约 12 厘米。两端加石门槛。本堂和奥之院分别调整殿前廊板与外接木台的接缝，保留站立高度和原机位。奥之院复用殿身和瓦顶，去除原来穿出木台的梯栏。未改引擎或游戏锁包。

独立采样台下地形 30,125 点，低于 30 厘米板面间距的点从 16,878 降为 0。原有 23 条路线共 406,803 点通过。Chrome 实测 61 号回身小幅转镜 13 帧，旧压缩版每帧穿板，新高清和压缩版均未复现，另查 63 号反向。正逆巡礼、北路、落地、门与小地图运行通过。局部转镜检查不代表整城任意位置都无闪烁。

高清 2,145,826 字节，压缩 628,991 字节，展开哈希与高清相同。基础几何缓冲从 188,919,132 增至 189,170,940 字节。试做独立殿身时曾达到 207,898,668 字节，已弃用。以上不含其他内存。74 机位与 15 项补图中 74 对 RGB 一致，9 对最大通道差 1，1 对差 2，另 5 对差异在右上小地图。旧机位遮挡仍在。留档 kyoto1582 下 pkBefore、hdSlim、pkFixed、HDfloor、pkFloor、deck-pairs.log 与 floor-fix.png。

## 上版 · 清水寺双舞台与溪谷

[奥之院栏前](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-precinct/清水寺巡礼.html) · [高清整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-precinct/京之町高清.html) · [压缩整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-precinct/京之町压缩.html) · [构建与验证](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-precinct/README.md)

“清水巡礼”从坂口登山，过轰门走西廊，进入本堂外阵和正面舞台，从东廊到奥之院，沿南坡下到音羽瀑布、柱下和茶屋。主线 33 段约 436 米。M 可选反向全程，或从仁王门后分出 112 米的弁天池北路回到轰门前。两座木台的脚下高度为 23.31 与 24.20 游戏米。61 号停在奥之院木台上，62 号退到檐下，63 号看北端，64 至 68 号看外阵、反向与崖脚，69 至 74 号看池庭、全景、门廊与参拜。19 处建筑布置中部分配殿沿用既有原型，内阵及多数附属房屋没有室内。基于现存格局近似推演，尚待美术评审。

整城高清 2,144,599 字节，压缩 628,612 字节，还原字节相同。23 条路线共 406,803 个简化通行采样点。本机 Chrome 固定步进，两版均跑完正反主线与北路，复测后退、前行、飞行落地、两处关门、小地图和路线切换。74 机位加 15 项补图，89 对中 68 对 RGB 一致，16 对最大通道差 1，5 对差异限于右上角小地图，未达到全帧逐像素一致。留档 kyoto1582 下 HDvalley、pkValley 和 valley-pairs.log。旧 52、54、57–59 号在新地形下有遮挡或不再对准目标，保留旧坐标对照。试版 courtA 有栏杆顶饰悬空、柱下灌木遮挡，后续修正。未经长时间帧率、全场逐面碰撞和历史考据验收。

## 清水寺全境复核 · 以下为南岭旧版诊断

现版只解决了原截图位置能落脚的问题，尚未通过整体空间和建筑验收。不要将第 57 号当成奥之院舞台。按 `kyoto-okunoin/otowa.js` 的 `otShelf` 和 `ridge.js` 的 `outlook`，两者平面相隔 40.15 游戏米，后者高 11.42 米。巡礼经 y=686 绕过奥之院木台，绕到南岭固定转向。本堂仍按整栋阻挡，不能从外阵穿到舞台。旧版保留作对照。

根据[寺方境内图](https://www.kiyomizudera.or.jp/map.php)、[参诣路线](https://www.kiyomizudera.or.jp/read/音羽山ワンダーランド)和[本堂构造记录](https://online.bunka.go.jp/db/heritages/detail/145428)，拟先重排清水坂门前、仁王门后分路及轰门汇合处。回廊接外阵，正面双翼围合舞台。沿山腰串起释迦堂、阿弥陀堂、奥之院，在奥之院前沿回望，沿坡下到其下方的音羽瀑布，从崖下回城。现存本堂及奥之院为 1633 年重建，空间参考与 1582 年复原须分开。

对照[用户提供的视频](https://www.bilibili.com/video/BV1ngdWYSEfj/)约 20–34 秒的横移与后退、38–45 秒的檐内外转换、48–51 秒的崖下仰视。关闭自动转向，检查双向步行、侧移和退入院内时的建筑轮廓、山林遮挡与柱脚接地。保留原机位复测，先高清后压缩。本机评审页为 `kyoto1582/kiyomizu-review.html`，沿用旧版截图，未施工。

## 旧版对照 · 清水寺观景步道

[直达步行视角](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-okunoin/清水寺观景.html) · [整城压缩](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-okunoin/京之町压缩.html) · [整城高清](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-okunoin/京之町高清.html)

第 57 号在另设的南岭望向本堂，58 至 60 号看山径与反向全景。清水巡礼经东侧登岭，停留约 5 秒看本堂后折回音羽瀑布。第 53 号仍是离地 23 米的飞行预设，南岭抬高后绝对高度随之变化。

[京都市景观资料](https://www.city.kyoto.lg.jp/tokei/cmsfiles/contents/0000339/339942/04kiyomizudera_matinami.pdf#page=2)将奥之院列作观看本堂的视点。根据用户截图与旧场景的多视角特征匹配，估计游戏坐标约为 (1380, 735.5)。旧地面约 10.03 米，现为 34.20 米，眼高 1.61 米。步行直接使用山体三角网格高度。山脊轮廓和路线为游戏推演，未作实地测绘。

两版均实测巡礼 30 段、栏边停留、键盘后退和走回、飞行落地及老路线。21 条路线共 401,507 个简化通行采样点。高清 2,137,517 字节，压缩 626,850 字节，恢复字节一致。Chrome 固定步进 75 对画面中 61 对 RGB 相同，12 对差一级，另两对差异仅在右上小地图。中间版 lookA 遮挡、lookB 坡面和回头弯坡度问题保留记录。终版见本机 spurHD、pkSpur、oku-pairs.log。未测试长时间帧率。

## 山寺初版 · 清水寺与音羽山

[离线压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-otowa/京之町压缩.html) · [高清版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-otowa/京之町高清.html) · [构建与复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-otowa/README.md)

点“清水巡礼”从清水坂出发，经仁王门、轰门、西侧接廊登舞台，从东侧下到音羽瀑布，沿崖下返回。平面约 363 米。第 53 号看三重塔、舞台、奥之院与谷底的关系。48 至 56 号看山门、堂塔、接廊、取水处、柱架和山势。8 和 23 号保留原相机预设，位置高度和视线随新地形调整。

参考清水寺的[境内图](https://www.kiyomizudera.or.jp/map.php)与[历史介绍](https://www.kiyomizudera.or.jp/history/)。现存舞台高约 13 米，本版前缘中央到地面约 13.21 米。以石阶连接塔院、经堂与本堂台地，东西接廊联系舞台，坡地向南降入林谷。采用现有木作与程序化构件。山势、堂塔配置和尺寸为游戏化推演，未逐栋复原天正十年。部分配殿共用模型，水流为静态造型，堂内未开放，栏杆与通行使用简化碰撞。

- 高清 2,131,961 字节，压缩 625,374 字节，完整页面解封与高清一致。基础网格和地形缓冲约 268 MiB，上版约 240 MiB。8 号机位高清记录约 404 万三角形，上版约 289 万。仍未测本版长时帧率和进程峰值。
- 21 条路径共 400,515 个采样点通过。两版均在 Chrome 推进真实移动函数走完巡礼 20 段，末点距起点小于 0.02 米。原有两处闭门、飞行、地图和草木返回检查通过。固定帧步进 1280 × 720 比较 68 对截图，55 对 RGB 完全相同，8 对最大差 1，其余 5 对差异均在右上角小地图区域，最大通道差 71。小地图按实际时间间隔刷新。保留 ravine、spire 的遮挡、屋顶穿插和台地问题记录，终版见本机 hillHD、pkHill 和 otowa-pairs.log。未做独立发行验收。

## 双地标版 · 二条新御所与本能寺

[离线压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-courts/京之町压缩.html) · [高清版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-courts/京之町高清.html) · [构建与复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-courts/README.md)

继续用同一张五区地图。机位 38 至 42 看二条全景、南门、内门、龙跃池和御殿车寄，47 从池东回看水亭。21 看本能寺全景，43 至 46 看壕桥山门、钟楼方向的本堂、东院和堂前。靠近各自南门按 K 或点开关，步行时先离开门扇范围。小地图仍跟随相机。

- [京都市考古资料馆讲座](https://www.kyoto-arc.or.jp/news/s-kouza/kouza213.pdf#page=1)是二条庭池及本能寺内外石垣壕沟的参考。[出土鬼瓦](https://www.kyoto-arc.or.jp/news/leaflet/380.pdf#page=2)启发了轮宝装饰。桥位、墙线、门楼造型、衔接方式和织物纹样为美术与玩法推演。二条采用本能寺之变时期的新御所。
- 二条南门接院墙，前院向西折过内门，御殿仍可进入。东廊通水亭。本能寺正面过外桥、穿山门到本堂，东院用内桥连接。两座南门开闭独立。二维通行测试按 5 厘米扫墙，以 25 厘米四邻域查绕行，关闭时门外均不能绕进院内，开启后可达。20 条原有路线 396,861 个采样点通过。尚无部队寻路、破门、战果或本能寺事件。装饰未逐件做碰撞，内门不单独开关。
- 高清 2,112,260 字节，压缩 621,128 字节，解封后与高清页面逐字节一致。静态实例 83,901 个。基础网格与地形缓冲合计约 240 MiB，未计纹理、渲染目标和 CPU。未重测整机峰值或帧率，仍沿用郊野版的近景管理。
- 本机 Chrome 1280 × 720 固定步进，47 对机位和 7 对界面、行走与闭门画面，43 对 RGB 相同，另 11 对最大通道差为 1。两版均实测 K 关门、按钮开门、门线阻挡和恢复、小地图、循路及植被折返。首轮 testB 暴露本堂屋脊悬空，testC 俯瞰可见底板穿出，palaceHD 的池东机位被树干遮挡，保留中间记录。终版见本机 gardenHD、pkGarden、garden-pairs.log。以上为本机研究验证，未做独立发行验收。

## 郊野版 · 洛中西郊与五区野地

[离线压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fields/京之町压缩.html) · [高清版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fields/京之町高清.html) · [构建与复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-fields/README.md)

32、33、34 号机位在洛中西郊同一位置，以低飞、步行和高空看向西北。位置由截图残留的横坐标和小地图中的路口、田块推定。35 号在田埂旁，36 和 37 号在洛西和洛南。保留河岸版全部机位、渲染与相机小地图。

- 依据[京都市地形资料](https://www.city.kyoto.lg.jp/gyozai/cmsfiles/contents/0000320/320136/15shiryou15.pdf#page=3)和[佛教大学对室町战国时期西京的研究](https://www.bukkyo-u.ac.jp/institution/research/report/20171001-13232.html)，保留开阔平地与农田，加入缓坡、洼地、林丛和小径。场景地块、种植和高程均为设计推演。地图 x 从 −190 到 −90、y 从 −90 到 10，每 5 米采样，441 点最大高差由 0.158 米变为 2.336 米。两条新小径按不超过 0.5 米的间隔采样，最大纵坡约 3.5%。20 条旧路线简化通行检查仍通过。田沟主要用材质呈现，未做灌溉仿真或装饰物逐件碰撞。
- 高清 2,089,466 字节，离线无损封装 616,041 字节。静态实例 83,355 个。只有近处草木、石头按 12 米格随相机生成并移除，至多保留 17 × 17 格。植被分区表约 3.49 MiB。整城及远景没有流式装卸。远距离植被密度下降，快速飞行仍可能看见切换。未测整机峰值与长时帧率。

- 本机 Chrome 1280 × 720 固定步进复看 37 个机位和 5 个带界面的画面，共 42 对。35 对 RGB 完全相同，7 对有通道差一级。由 32 号转到 36 号再返回，近景缓存恢复为 87 格、482 个绘制实例。中间版的着色器重名、可见性作用域、灌木编号越界已修复。保留 moss、sprig、dale 失败记录，最终记录为 fieldHD、pkField、field-pairs.log。

## 河岸版 · 鸭川与相机小地图

[离线压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-river/京之町压缩.html) · [高清版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-river/京之町高清.html) · [构建与复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-river/README.md)

用 28 至 31 号机位看北望四条、南望五条、西岸浅滩和合流处。地图固定北向，红箭头与扇形标示相机位置、朝向和水平视野。起飞后随高度扩大范围。点击小地图或按 M 看全图和路线，H 隐藏界面。初版入口和下方内存数据保留作对照。

- 原先按地形顶点二分水陆，鸭川沿 5 米格网出现阶梯。这版从河道曲线、宽度和到岸距离计算水线，桥下限制偏移，沿岸增加浅水、湿沙、碎石和草木。小地图和三维地形共用河道。局部水色边缘有细微扰动，通行判定按基础水线。20 条路线的 396,861 个采样点通过简化碰撞检查，尚未逐件检查装饰阻挡。
- 高清 2,078,307 字节，压缩 613,217 字节，还原的完整页面与高清字节一致。两版均有 71,842 个渲染实例。新增河岸距离场在构建地形时暂用 32 MiB，小地图底图按 RGBA8 估算约 15.4 MiB。未另测本版进程峰值，仍由全图生成实例。

- 两版在 Chrome 以 1280 × 720 固定帧步进复看。31 个机位中 17 对 RGB 相同，14 对存在少量通道值相差一级。另测舆图、鸭川带小地图、四条街面和循路四对截图，RGB 均相同。两版均通过飞行位移、方位切换、点击地图、M 和 H 的交互检查。记录见本机 streamHD、pkStream 和 bank-pairs.log。

## 甲案三维初版

[四条高清](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-hd/京之町高清.html) · [离线压缩](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-hd/京之町压缩.html) · [构建与复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-hd/README.md)

本次在甲案上做连续五区。二条入口用 ?entry=castle，町入口用 ?entry=town。二者共用同一张地图。F 飞行，Q / E 降升，M 选路线，H 净景。当前只做空间和渲染，未接大地图跳转、具名 NPC、营业功能、攻城或事件。两版均留在原本机研究目录。无新增解包或引擎发布。

- 高清文件 2,066,317 字节，SHA-256 为 `9fb5e16d0118796e270cd1e4ca2fe1656e6a765fe588a37bb2400773274a5d28`。复用寺前町及清洲渲染、地表、木作、店面、资源释放代码。五区用 3,886 处规划占地生成，57,787 个渲染实例含树木、摊位和构件。金阁、悬造舞台、寺堂屋面等为现有工法下的原创推演，仍有多处寺院共用主体、院内空旷、远景切换和岸线锯齿问题。深草一处附屋北移 14 米让出参道。
- 压缩文件 609,898 字节，SHA-256 为 `57ef507a6d2cda20dd016b32fd9b3ffb55955383ea26ef128b743c446c34c6d1`。还原比对含布局、烘焙、渲染、纹理与控制的完整高清页面。舆图在三维页内，外置甲乙规划工具不属于任一版运行依赖。压缩日志的 map 1 是兼容清洲旧格式的一个占位字节。
- 本机 RTX 4060 Ti，Chrome 1280 × 720、4× MSAA。初轮在加载期提前推进时钟，首轮差异记录 compareKy.log 保留。第二轮从首个回调固定步进，27 个机位逐一复看，24 张 RGB 相同，另外三张共 15 个通道值相差一级，舆图另测相同。参考 finalHD、pkFinal、compareFinal.log。两版均使用相同的远景分级。不能由打包无损推断建筑史实或美术验收通过。
- audit.cjs 沿 20 条预设路线取 396,861 个点检查简化碰撞和桥面。未做人物胶囊逐三角形扫掠，装饰、家具、门扇等有穿越风险。试走前复核起点、终点、过门、过桥、转身和坡面。
- 切换城市时重建页面，pagehide 释放 WebGL 对象。京都启动时生成全图实例和地面，按视锥、距离分级和地形格绘制，阴影跟随相机更新。三维没有按街区流式装卸。基础网格与地形缓冲京都 207.5 MiB、清洲内存版 263.8 MiB，均不含纹理、天空、渲染目标和 CPU 运行数据。后续若做流式，先对比同屏密度与共享资产，测高速穿区、镜头折返、切城峰值与长期驻留。

## 1080p 进程内存复测

同一个独立 Chrome 进程组、RTX 4060 Ti、同一标签页，交替打开清洲西桥、京都四条，全部是各版常规入口。ram.cjs 与 ram.py 约每 120 毫秒采样工作集及进程私有提交量。峰值从导航前至观察到就绪后 600 毫秒取样，约 5 秒列为就绪后第 4 至 5 秒附近中位数。另在开发工具主动执行 JS 回收后取 0.8 秒中位数。下表均为工作集合计，单位 MiB，包含浏览器与共享页重复计量，不能当作独占物理内存或 GPU 显存。

| 加载顺序 | 加载采样峰值 | 约 5 秒 | 主动回收后 | 就绪秒数 |
| --- | ---: | ---: | ---: | ---: |
| 清洲西桥 1 | 1647 | 1592 | 1538 | 12.2 |
| 京都高清 1 | 1729 | 1516 | 1341 | 4.8 |
| 京都压缩 1 | 1524 | 1403 | 1348 | 7.6 |
| 清洲西桥 2 | 1445 | 1384 | 1347 | 8.0 |
| 京都压缩 2 | 1569 | 1312 | 1237 | 7.4 |
| 京都高清 2 | 1597 | 1482 | 1351 | 2.5 |
| 清洲西桥 3 | 1524 | 1447 | 1338 | 8.1 |

京都高清及压缩版均为 207.5 MiB 网格缓冲。清洲内存版为 263.8 MiB。主动回收后京都的 JS 堆使用约 54 至 65 MiB，清洲约 9 至 24 MiB。京都两版均保留约 28.7 MiB 的 V8 外部存储，清洲约 16.4 MiB。样本较少，启动顺序、编译缓存和回收时点都会影响结果。空白页前后工作集为 717.3 与 878.0 MiB，私有提交量为 348.8 与 1003.6 MiB。未确认残留来源，不能据此宣布零泄漏。原始记录见 ram.jsonl、rss.csv、ram-report.txt。仅脚本采样使用本机 psutil，无运行时新增依赖。

## 规划图与证据
本机实景查看「京都实景复测.html」。仓库外的本机目录在用户主目录下的 `.codex/visualizations/2026/12/28/01a2ba2c-291e-7a23-8077-776def7d0c89/kyoto1582/`。优先打开「京都五区.html」和「五区营造说明.html」。保留原两岸版「京都.html」和「京都营造说明.html」供复查跨度、史料及第 49 版建筑图册。

## 五区行路图

两案均保留原洛中、洛东街巷，扩至 5,200 × 4,400 游戏米。五区用于导览，界线、山势、田块、道路及院落均有设计推演。甲案 3,886 处建筑和附屋，乙案 3,831 处。不能将其换算为历史户数或具名 NPC 数。

- 洛北经西阵至金阁寺，取[鹿苑寺](https://www.shokoku-ji.jp/kinkakuji/about/)临池关系。洛西经太秦到岚山、天龙寺和大堰川，按[渡月桥沿革](https://ja.kyoto.travel/tourism/single01.php?category_id=8&tourism_id=2682)把过河点视作推定。洛南经东福寺、深草至伏见稻荷大社，避用 [1589 年楼门](https://inari.jp/sp/map/spot_02/)。
- 每案 20 条预设路线，37 个门前或路口节点。自选最短路与预设绕行分开计算。浏览器检查脚本为同目录 check-five.cjs，每案遍历 1,332 对不同起终点。生成顺序为原两岸版数据、five.py、weave.py。
- 256 米分格只针对二维图中的树木、田地和宅地明细。三维复测与边界见上文。不得以规划图轮廓作美术验收。

## 原两岸版

### 地理校对

图西为洛中下京及二条一带。洛西大部分在图外，不能拿河两侧的房屋数代替洛东、洛西的历史面积。[京都市町组资料](https://www2.city.kyoto.lg.jp/html/somu/rekishi/fm/nenpyou/htmlsheet/toshi16.html)与[洛中洛外图研究](https://www.hi.u-tokyo.ac.jp/personal/fujiwara/rakutyugaisetsu.html)用于判断聚落关系。屏风不提供等比例测绘。

以[旧本能寺址碑](https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/na054.html)、[松原桥](https://www.mapion.co.jp/phonebook/M07006/26105/L0666082/)和[清水寺本堂](https://rakuyo33.info/12.htm)三个现代标志点校正东西间距。按北纬 35° 经差每度约 91.3 公里估算，两段分别约 1.36 和 1.44 公里。旧五条桥取[松原桥一线](https://ja.kyoto.travel/tourism/single02.php?category_id=9&tourism_id=2164)。游戏内对照寺域中心和桥轴，西段 548 米。初稿东段仅约 380 米，修订后约 579 米。南北距离、街坊和院门另按游戏需要取舍，不能据此复原 1582 年街道或人口。

东岸增加[六波罗](https://www2.city.kyoto.lg.jp/html/somu/rekishi/fm/nenpyou/htmlsheet/toshi09.html)、建仁寺寺地、六道辻与八坂塔。避免直接替入 1633 年重建的[清水寺本堂](https://www2.city.kyoto.lg.jp/bunshi/bunkazai/isan-d.htm)或后来的[德川二条城](https://nijo-jocastle.city.kyoto.lg.jp/introduction/highlights/nenpyo/)。[妙觉寺](https://www2.city.kyoto.lg.jp/somu/rekishi/fm/nenpyou/htmlsheet/toshi15.html)、旧本能寺和[二条殿](https://www2.city.kyoto.lg.jp/somu/rekishi/fm/ishibumi/html/na041.html)分开布置。

### 取舍与验收边界

| 1,440 × 800 游戏米 | 甲 · 四条通市 | 乙 · 双市里巷 |
| --- | --- | --- |
| 商业和动线 | 沿四条找铺，西洞院向南至寺门 | 绢药近二条，旅宿与米铺近桥，增加寺西门 |
| 建筑占地数量，含附屋 | 994，东岸 198 | 951，东岸 191 |
| 公井及接街巷 | 61 | 55 |
| 妙觉寺至本能寺 | 351 米 | 359 米 |
| 六波罗经六道至八坂塔 | 473 米 | 597 米 |

两案共取 53 种原型。沿用清洲规划工具的选材、轮廓和画图方法。洛东已有占地可对照，二条城场景记录与清水寺关卡名不等于已取得整组可用建筑。用 O35、O33、O34 分别检查悬造大殿、三重塔和五重塔的占地，源单位暂按 1∶1。无新增解包。甲案优先验证方向与连续街面，乙案验证多入口和绕行选择。图上通路只检查建筑包围盒、路网、井巷和各案 19 处店宅门前通道，实际门向、坡度和三维净空仍需复查。
