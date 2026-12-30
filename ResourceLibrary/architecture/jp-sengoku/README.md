# 战国日式建筑

## 京之町市井生活

[人物资产与千人场景交接](../../../docs/kyoto-living-handoff.md) · 首页留在 R49，R64 为独立构建。旧头模已否决，仅供技术对照。历史样段和受限研究素材保留在本机。

[R21 本机评审首页](studies/kyoto-living-r21/index.html) · [进度、复现与限制](../../../docs/kyoto-living.md)。整城多人候选独立于 R19e 和 R20，原始图集、拟合数据、实机录像和成品留在本机。以首页所列版本核对入口，以逐次 sources.json 和测试报告核对实测。人物美术待评审。

## 建筑清查与城镇选材

第49版确认 **445 个独立原型**，其中 47 个仅有地图缩景。保留本版作选材基线。原型数不代表可直接发布或已通过近景验收的数量。

- [清洲城町阶段总结](../../../docs/jp-kiyosu-progress.md)　A 案已完成双入口样区、单文件打包和首轮内存复测。含构建命令、验收边界与下一步。

- [清查结论与复算方法](../../../docs/jp-building-census.md)　八个来源、跨源去重、组合还原、未决项和图册定位。
- [逐栋选材手册](../../../docs/jp-building-guide.md)　按 11 组查全部 445 个编号、名称、来源、单体与组合、尺度和变体。
- [从建筑到城镇](../../../docs/jp-town-layout.md)　清洲与一乘谷资料、UE5 布局方法、手工样段和整图验收建议。

本页的 studies、junction 与外部项目链接仅供已配置本机研究目录的工作区使用。[引擎公开能力与交付边界](../../../docs/engine-overview.md#建筑生产的现有边界)另见引擎说明。

[返回公共资源库](../../README.md) · [首个项目的城镇交接书](../../../../AstraProjects/Taikou3d/docs/design/ASTRA-TOWN-HANDOFF.md)

## 寺前町阶段总结

**同范围的体积对照是 V06 和 V07。** V08 起改为程序化重建一段街道。V12 的 84,828 字节不能用于计算整座高清街区的压缩倍率。下表 MB 按十进制计。

| 样本 | 内容与范围 | 实测口径 |
|---|---|---|
| [V06 高清街区](studies/temple-street-v06/README.md) | 沿用 [V04 手工布局](studies/temple-street-v04/README.md)，南北两门原点相距约 109 m，西门至东亭约 128 m。含 79 处建筑主体，共 703 处摆放 | 去重后的场景响应体合计 1,559.184 MB。实例展开约 834 万三角面，分 1,479 个选层单元、377 个精细页 |
| [V07 同景压缩](studies/temple-street-v07/README.md) | 恢复同一批摆放和几何精度等级。17 个机位的主视图模型面数与 V06 相同 | 同口径 167.387 MB，减少 89.3%。材质转码和几何量化有损，亮度 SSIM 平均 0.9748，最低 0.9403。贴图分配估计仍约 1.35 GB |
| [V12 程序化样段](studies/temple-street-v12/README.md) | 细地形网格 12 × 40 m，两门相距 39 m。门内 6 间商屋，门外另有 2 间及远塔等布景。网格尺寸不含两侧建筑纵深和远景 | 独立 HTML 84,828 B，包含生成代码、着色器、运行时和天气。没有重建整套原街巷 |
| [V13 人物走街](studies/temple-street-v13/README.md) | 沿用程序街段。近街 6 家首层有通行检测。主店实测跨槛、跑进跑出、换装、室内遮挡与天气 | 独立 HTML 73,410,766 B，已内嵌 Base64 人物合包。单文件尺寸与二进制合包不可相加 |

### 角色和动作

- [秀吉五套造型](../../characters/studies/hideyoshi-lossless/README.md)从 134.59 MB 原始带蒙皮 GLB 到 74.38 MB 独立包总和，再到 54.91 MB 共享合包，比原件减少 59.2%。保留导出精度，五套均可逐字节还原。25 组绑定姿态静态机位逐像素相同。实播形变、衣摆与原作材质表现另验。
- 道馆 20 组共 2,722 条身体和武器轨道，按轨道分别 gzip 后由 240.40 MB 降到 84.55 MB，减少 64.8%。姿态有量化，最大局部旋转误差约 0.003446°。寺前町实播待机、前走、前跑三段。不能按这组比例推算全动作库。
- [Astra 美术管线](../../../docs/art-pipeline.md#城镇与角色的复用边界)划分了公开接口和样段职责。当前可复用分簇、资源池、预算、姿态压缩、动画 IK、地表演算和空间查询。角色归档格式、建筑生成配方、鞋底与机位调校仍在本机研究阶段。

下一轮若要验证完整街区的程序化体积，按 V06 的建筑清单、街巷、地标与 17 个镜位对齐，分别列共享生成器、独有资产、室内、布局与人工修正。先核对覆盖率和近景差异，再测全包、首次进入、峰值显存和连续走街。角色优先换一套不同结构的重甲和一名足轻，分开测单人首载与多人复用。所有研究素材留在本机。

## 当前美术方向

[寺前町 · 13 藤吉郎](studies/temple-street-v13/寺前町·藤吉郎.html) · [操作、来源与复测](studies/temple-street-v13/README.md)。本机样段将秀吉五套无损造型与待机、行走和奔跑接到 12 引擎版。按 1 随行，C 调整时刻与地表。仅供本机美术研究。

[寺前町 · 12 引擎版](studies/temple-street-v12/寺前町·引擎版.html) 使用 Astra 0.21.0 的地表融冻与雨滴斜率场，原版留作对照。[通用美术接口与验证方法](../../../docs/art-pipeline.md)。

[寺前町 · 12 深雪街景](studies/temple-street-v12/寺前町·阴晴雨雪.html) · [满雪前后与六档厚度](studies/temple-street-v12/深雪对照.html) · [实测](studies/temple-street-v12/README.md)。直接打开为 60 cm 积雪。保留 11 版供对照。

[寺前町 · 11 时间与地表](studies/temple-street-v11/寺前町·阴晴雨雪.html) · [控制与验证](studies/temple-street-v11/README.md)。在四种天气间保留积水、积雪和冰层。支持全天调时、气温、降水强度、地表厚度及连续融冻演示。

[寺前町 · 10 阴晴雨雪](studies/temple-street-v10/寺前町·阴晴雨雪.html) · [四景同机位](studies/temple-street-v10/四景同机位.html) · [天气来源和实测](studies/temple-street-v10/README.md)。以 09 为基础，在同一条街上按 T 换天气，L 换日照。

[雨霁 · 09 瓦面与泥地](studies/temple-street-v09/雨霁.html) · [与 08 同机位对照](studies/temple-street-v09/同机位审片.html) · [近景说明](studies/temple-street-v09/README.md)。数字 1 至 4 依次看瓦面、车辙、路肩和积水。Astra 离线实时样段，待美术审核。

程序化近景审核 [雨霁 · 08 独立单文件](studies/temple-street-v08/雨霁.html) · [同机位审片](studies/temple-street-v08/同机位审片.html) · [生成与验证记录](studies/temple-street-v08/README.md)。以 06 为基准，先审主商屋与街段。另保留 [07 压缩装配](studies/temple-street-v07/README.md)。

本机待审 [寺前町 v06 · 雨霁](http://127.0.0.1:8806/) · [启动服务](studies/temple-street-v06/启动寺前町.cmd) · [步行路线、截图与实测](studies/temple-street-v06/README.md)。从南街沿商铺步行到钟亭，查看路面排水、树根和铺面衔接。保留 [v05 分簇与全精度对照](studies/temple-street-v05/README.md) 和 [v04 手工布景与材料清单](studies/temple-street-v04/README.md)。[v02 建筑细节](studies/temple-street-v02/index.html)已获认可。街区和实时画面待审，确认后再研究生产。

按[建筑任务书](../../../docs/resource-library.md#四第二条调用链--建筑)先手工布置带材质的高精街景。以《鬼武者》洛东商屋、《仁王》钟亭 `n1:a17_0256_MODEL_6` 为近景对照。寺前街 v01 在本机 `studies/temple-street-v01/`，只读引用原件。样片待评审。程序化生成须在相同镜位和光照下达到至少同等品质。研究预览与输入均不随代码和发行包分发。

## 历史回归样例

已登记原创町屋构件配方 `architecture/jp-sengoku/machiya` 1.0.0，依赖 `materials/jp-sengoku/finishes` 1.0.0。物理对象归库，游戏只锁内容版本。局部米制，原点是地坪中心，+v 朝街。外观参数覆盖两种开间格栅、两种下屋、挂杆、石脚、沟沿、院界和瓦脊。游戏提供木纹、墙灰、布料等本机图集、细部绘制与店铺用途。未接收第三方研究网格和贴图。

[用法、备份与测量](../../../docs/settlement.md) · [清洲实走图册，仅本机](../../../../AstraProjects/Taikou3d/docs/.local/kiyosu-017/index.html)。此处 packages/1.0.0 是按锁生成的参数候选，含清单 2052 字节，不能单独渲染一座城。历史布点、演员和事件留在游戏。
