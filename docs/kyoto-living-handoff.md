# 京之町 · 人物资产与千人场景整合交接

2026-12-30　Astra 0.27.0，研究起点 `0382738`。用户已清除持续任务。下一会话使用普通模式，本次交接不启动开发，也不发布引擎或内容包。

## 先看什么

[本机评审首页](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 对应 [R49 留档](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/reviews/r49-film.html)。按 WASD 行走，鼠标观察，L 查看町人录，X 招呼，M 看地图，H 隐藏界面，F2 切换评审工具。实测覆盖自由行走、访店、追踪、工坊和原图页等入口。网页内的外观说明保留当时状态，旧头部现已被否决。

完整时序、复现参数、历史失败见[专项日志](kyoto-living.md)。下文相对路径从 `ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/` 进入。R21 是目录代号。R49 是首页版本，R60 是有昼夜火警报告的一轮，R64 是此次最后构建。各轮参数不同，不能把实验成绩合成一版。清单可用 `node tools/astra.js study --id kyoto-living --strict` 检查。无本机素材的检出会报告缺件。

## 人物资产与复用边界

用户在原任务第四节明确要求保留有价值的骨架、动画、材质和测试设施，上一阶段的程序化人体和服装未获认可。晨间复盘明确否决旧头模。21:39 决策直接沿用 N 版，遗漏了战场共享管线的前置对照，也没有把替换头部设为独立验收项。取消单人美术签收门槛只授权并行研发。下次需按 [AGENTS.md](../AGENTS.md#选用资产与长时任务复核) 分开核验。

| 项目 | 实物与结论 | 后续边界 |
| --- | --- | --- |
| 头部 | R49、R64 标准页的 `sources.json` 都指向 N 版角色页 SHA-256 `072cd6489a6678bc13bbaab8b3392cba705c6a128586c85eecadcd9a17ae12ed`。旧构建从 `kyoto-life-r20/face-01/v5/` 取标准 `view02/head-webp.glb` 或原图 `head.glb`。多人构建见 [build.cjs](../tools/kyoto-living/build.cjs)。8 组 468 点拟合仍用旧网格 | **已否决**。仅供联调、复现和对照。京之町未换入仁王头模 |
| 身体与装备 | 沿用 N 版人体及工作服，新增分件、遮蔽和 30 套装配，可在整城工坊切换 | 装配逻辑可复用。人体、衣摆、手脚和握具仍待替换或评审 |
| 骨架与绑定 | Astra 68 骨，Z 向上、米制。已有逆绑定、挂点与局部重定向验证 | 独立保留技术成果，不预设所有来源都必须压进 68 骨 |
| 动画 | 姿态图、接触、表情、职业动作和交接事件已接入本机候选 | 尚未将战场动作库移植到京之町，急转滑步、接物、衣物穿插未解决 |
| 材质 | 自有图集、肤色、发须、布纹、湿痕与光影试验 | 暗室和发际仍有问题，技术检查不构成美术签收 |
| 生活与性能 | R19e 完整城镇中模拟 758 名经营者、82 名常住及 865 名流动人物。四条八店和异街样本可交互 | 1,705 是逻辑人数。尚未逐一走访所有经营者，也没有 1,705 人同屏的实测 |

## 后续实测与失败记录

| 版本 | 已核对的本机证据 | 结果和局限 |
| --- | --- | --- |
| R39 | [72 组矩阵](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/full.html) · [78 机位三版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/cameras.html) | RTX 4060 Ti、4×MSAA，720p、1080p 各 36 组。1080p 营业时 200 人集中与全城分散 GPU P95 为 15.01、11.94 ms。全城营业可见峰值 69。第 58 机位地面细节有差异。保留早期 O 版 216.7 ms 卡顿 |
| R42–49 | [买绢、携带、收纳及旧档](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r49/details.html) · `r42/{walkfilm,bridgefilm,fabricfilm,relayfilm}/京之町.webm` | 四段无声录像已回放。R49 跟拍有 121 张，约 131.57 秒成交、218.50 秒放下。演示途中跳到 16:30。只核这一户，出铺和门帘前仍会挡镜头 |
| R47–51 | [衣料索引对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r51/cost.html) · `r51/{standard,spans}/report.json` | 40 组工坊姿势记录一致。R51 共用索引节省 561,528 B。1080p 四轮关、开、开、关，200 人营业 GPU P95 为 16.80、16.36、16.19、16.52 ms，跑动为 17.62、17.52、17.48、17.69 ms。跑动仍超预算，提交次数上升 |
| R52–54 | [两次送货步行](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r54/letters.html) · [库存与回执](../tools/kyoto-living/errand-book.md) | 阿菊两次交付，弥七三次。分别从两家柜台起步，约 89、140 秒领印。R52 久等后草鞋售罄，R54 为已接差事保留最后一份。接单前仍可能售罄 |
| R57 | [过桥与跟拍对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r57/compare.html) · `r57/orders/report.json` | 天气日光系数最大单帧变化 0.935 降至 0.00368。镜头至居民线段与树干相交 4.53 降至 0.60 秒，门帘遮挡仍在。快速 X、B 后未接单，撤单按钮隐藏导致超时，保留失败 |
| R58–59 | [归档复核](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r60/audit.json) · [足锁复算](../tools/kyoto-living/plant-report.md) | R24–60 中 35 份可读清单，R33 单页，34 对中 R58 街区逻辑不同，禁作双档对照。R59 两档复核通过。4,677 对固定接触的滑移 P95 从 1.319 降至 0.459 mm，扩大回放后急转仍有约 46.7 mm 峰值 |
| R59 | `r59/{direct,buffered}/report.json` | 同一青物差事分别步行 170.48、174.24 米，均领印。相机距同高度行人中心不足 0.30 米的采样为 236/5,379、0/5,477。仅一条路线，两次独立运行 |
| R44、R50、R59–60 | [窄门复盘](../tools/kyoto-living/district-alarm.md) · [R60 夜间录像](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r60/nightfilm/京之町.webm) | R44 夜间发生重叠，R50 夜间 17 人中 7 人未出店。R59 夜间 16/16 出店，31/31 越过 24 米。R60 夜间 17/17、32/32，白天 4/4、28/28。明火分别在 32.41、37.81 秒消失。按键瞬间的名册不同。夜间录像约 39.74 秒，自动回放采样 27 次 |
| R61–64 | `r61` 至 `r64` 下两份 HTML 与各自的 `sources.json` | 三列矩阵上传、折扇香囊草鞋托盘、工坊回城参数、快速接单校验已构建。矩阵与托盘有单元测试。**未完成这四版的实机回归**，未证明性能收益、柜台穿插改善或 R57 故障消失 |

## 下一会话先做的对照

晨间仅核对了源码、打包数据和本机研究清单，尚未完成下列跨场景运行验收。Taikou3d 只读。先对照本机实际成品，不从实验场目录建立运行时依赖。

1. 从 Taikou3d 的 `labs/front/candidate/index.html` 复看野战和攻城，另看 `labs/emberfall/candidate/index.html`。沿 `labs/front/{prepare.py,actors.js,army.js}`、`labs/emberfall/{cast.js,company.js,footsteps.js,winch.js}` 与 `src/web/shared/character-render.mjs` 对照实际调用。两套战场共享 56 骨及两个装备挂点。主装配五档 55,344、9,475、5,001、2,190、963 三角面，烬关复用第 1、2、4 档。战场近景全模上限和动作降频不可直接充当城市预算。
2. 本机仁王研究第 11、17、18 篇及 `export/nioh2/{heads,people}` 有一代足轻 `a10_0802` 的研究线索、二代 15 份静态头部样本和四份带蒙皮人物。12 为农民候选，14 匹配随从，34 与 36 的士兵匹配并列，48 身份未定。四份整身 GLB 未内嵌动作。区分静态几何、蒙皮、动作和已验证的角色身份。仅有本地路径的受保护素材只读研究。适配按用户实际提供的素材和许可范围执行，原件和衍生成品不入 Git。
3. 先比较 Three.js Y 向上与京之町 WebGL Z 向上、关节映射、权重、绑定姿势、脸部辅助骨和共享动画的取舍。给出实物对照、允许使用的资产清单与阻碍。建议先确认选型，再在原城做单人近景、运动和室内外对照，确认外观后再批量验证。暂不扩展玩法。

## 复核命令

在仓库根目录执行。工具源码和测试可独立检出。整城重建、归档对照和回放需要本机 R19e、R20、火场、图集及研究记录，Git 不提供这些输入。历史版本直接复看原页，当前源码重建使用全新目录。不要覆盖历史报告。

```powershell
node tools/astra.js study --id kyoto-living --strict
node --test tools/kyoto-living/*.test.js tools/kyoto-living/*.test.cjs tests/studies.test.js
$o = 'ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21'
node tools/kyoto-living/pair-audit.cjs $o 59 60
node tools/kyoto-living/plant-verify.cjs rig=r59 clip=r59/plant --pair
```

重现失败对照用 `node tools/kyoto-living/pair-audit.cjs $o 24 60`，预期退出码 1 并列出 R33、R58。归档校验值针对当时的文件。入库前清理了 `district.js`、`underdress.js` 等文件末尾空行，重建页面另记哈希，不回填历史清单。

后续实机优先复跑 `letter-ledger` 的快速按键、`wares-view` 的回城与 `body-probe` 的矩阵对照。基于[日志中的复现起点](kyoto-living.md#复现起点)设置 `$pw`、`$t`、`$o`、`$run`，确认新目录名不存在后运行。

```powershell
node "$t/build.cjs" $o $run both
node "$t/inspect.cjs" $pw "$o/$run" orders 'light=0&quarter&bundle&hour=10.9&wander&errands&letter=fan&wares&fastKeys' letter-ledger
node "$t/inspect.cjs" $pw "$o/$run" tray 'light=0&quarter&bundle&errands&wares&fit&motion=交接&suit=rice&tray=fanTray' wares-view
node "$t/inspect.cjs" $pw "$o/$run" normal 'light=0&quarter&bundle&fit' body-probe
node "$t/inspect.cjs" $pw "$o/$run" packed 'light=0&quarter&bundle&fit&affine' body-probe
```
