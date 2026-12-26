# 历史城镇地编研究 · 日本战国城下町

[打开离线图册（仅本机）](../input/town-study.html) · [环境与建筑渲染](environment.md) · [引擎与内容的分工](engine-plan.md#二所有权与依赖)

**先确定年代和能从史料定位的地物，再让程序填充未知区域。** 例如复原一条从城门通往渡口的街道，先固定城门、旧河道和渡口，再按道路两侧的可用进深划分宅地。新的随机种子可以改变店铺组合，但应保留已知路口和宅地边界。

本条目供跨项目选型。图册收录一处考古复原和七个 GitHub 项目，共 15 张图。下载仓库后可离线打开，点击图片放大。下表区分在线演示实截和作者发布的图片。尚未在 Astra 中实现或验证整套生成流程。

## 按地编问题查项目

| 要解决的问题 | 参考项目与直接入口 | 可以借鉴的做法 | 使用限制 |
|---|---|---|---|
| 城郭、街道和农地如何依地形分布 | [Machitsumugi](https://github.com/Liesegang/machitsumugi) · [在线生成](https://liesegang.github.io/machitsumugi/) | 按城下町、门前町、宿场町、港町等类型组织路网和用地。支持手改、保存 JSON 和按年代回看 | 实截为虚构水杜市，种子 `minato-2026`，4 × 3 km，1650 年共 111 栋。时间轴最早到 1650 年 |
| 建筑轮廓怎样变为町屋、仓库和院落 | [Edo](https://github.com/CaDs/edo) · [world.js](https://github.com/CaDs/edo/blob/main/web/world.js) · [街景演示](https://cads.github.io/edo/web/?hour=9.5) | 用地块面积和用途选择形制，按建筑类型区分木格栅、灰墙与围墙。对照人眼高度和俯瞰两种实截 | 以现代东京道路和建筑轮廓演绎江户。面积阈值是作者的造型规则，无法证明历史地界 |
| 码头、石阶和建筑怎样贴合岸线 | [潮待ち Shiomachi](https://github.com/aiimpl/shiomachi) · [构件生成](https://github.com/aiimpl/shiomachi/blob/main/bake/port.py) · [沿岸排布](https://github.com/aiimpl/shiomachi/blob/main/web/src/port.js) · [演示](https://aiimpl.github.io/shiomachi/) | 从港湾向陆地采样高程，沿岸排布町屋和仓库，检查建筑前后高差。构件制作和落位分开 | 江户港町。图册前两张为实截，调整相机并隐藏船体后仍留有船影 |
| 怎样快速预览街区密度和屋顶轮廓 | [Citymesh](https://github.com/proofgauge/citymesh) · [生成器](https://github.com/proofgauge/citymesh/blob/main/src/citymesh/generator.py) · [预设](https://github.com/proofgauge/citymesh/blob/main/src/citymesh/presets.py) | Python 与 NumPy 按种子生成街区，`kyoto-machiya` 可输出 GLB 或 OBJ | 作者预设图。规则网格适合比较体量，历史旧街仍需重画 |
| 如何用檐口、篱笆和远景引导视线 | [道猫 Michi-Neko](https://github.com/c1t1zen1/Michi-Neko-The-Cat-Philosophers-Path) · [在线场景](https://c1t1zen1.github.io/Michi-Neko-The-Cat-Philosophers-Path/) | 从街道视角观察前景遮挡、路尽头地标与转角的关系 | 作者截图。风格化京都固定场景，供构图参考 |
| 弯路两侧如何摆楼并排除占地冲突 | [Agent JP Citygen](https://github.com/junya-tashiro/agent-jp-citygen) · [曲线道路示例](https://github.com/junya-tashiro/agent-jp-citygen/blob/main/examples/city/curved_300.json) | 先确定道路和路口，再用保守的矩形占地检查放置空间，报告未放下的建筑 | 现代街道。宣传图以 Unreal Engine 渲染，仓库提供 Blender 生成。未支持地形高差与异形地块自适应 |
| 如何衔接街面、门洞和可进入店铺 | [Sakuragaoka Station](https://github.com/Kenton-GMI/sakuragaoka-station) · [布局源码](https://github.com/Kenton-GMI/sakuragaoka-station/blob/HEAD/src/world/layout.js) | 道路、地块与交互点使用同一套坐标，商铺、住宅和道具分别构建 | 作者截图。现代商店街固定场景，供动线与入口辨识参考 |

七个仓库在整理时均标注代码采用 MIT 许可。复用前按实际版本核对许可和署名，另查图片、字体、地图与第三方素材的授权，尤其是 [Edo 数据来源](https://github.com/CaDs/edo/blob/main/ATTRIBUTION.md)。图册用于内部查阅，未引入外部项目源码、运行时依赖或游戏素材包。

## 从考古资料提取布局约束

**先分清道路宽度、宅地面宽与建筑尺寸。** [一乘谷朝仓氏遗址复原街区](https://ichijo-dani.com/site/townscape)沿约 200 米道路，依发掘出的墙基与础石复原武家宅邸、工匠町屋。对照[福井县立博物馆的遗址说明](https://asakura-museum.pref.fukui.lg.jp/site/walk)，可做一段有考古依据的尺度试验。

| 当地资料 | 地编时怎样使用 |
|---|---|
| 一段南北道路宽约 4 米，路面铺实碎石 | 先画行走面，再处理沟、围墙和檐口。不要套用现代车道宽度 |
| 当地规划以约 30 米为基准，密集町人宅地面宽 6～9 米、进深 12～15 米 | 用于该地区町割，即沿街划分宅地。预留庭院、井和通道，避免建筑占满整个地块 |
| 工坊、店铺混排，城户入口有遮挡视线的折转 | 检查从城外能看到哪里，以及行人转弯后能否辨认店铺。同行业不必强制成街 |

**清洲的年代边界。** 复原 1560 年清洲时，应优先看旧五条川两岸的遗构、主郭和町屋分布。三重堀大改修属于 1586 年地震之后，不能直接套回信长时期。一乘谷可用来比较尺度，清洲本地证据优先。参见[清须市发掘简报第 6 页](https://www.city.kiyosu.aichi.jp/shisei_joho/koho_kiyosu/back_number/koho2021/kohokiyosu_202107.files/zentai.pdf#page=6)、[名古屋大学《清洲城下町的变迁》](https://www.nul.nagoya-u.ac.jp/assets/file/search/collection/NU_collection/zuroku_201005.pdf#page=16)和[爱知县发掘报告目录](https://maibun.com/DownData/report_detail.php?SID=0000023)。

## 从布局到可行走场景

1. **固定历史地物。** 每处地物记录年代、来源和可信程度，区分本地确证、异地类比和程序补全。让手工修订能在重新生成后保留。
2. **先分地，再放建筑。** 按街道方向确定临街面，扣除路口、排水沟、岸线与禁建范围。空间不足时保留空地并记录原因。用种子重放同一份布局，检查宅地交叠、背水悬空和入口朝向。
3. **分别检查俯视和步行。** 俯视核对河道、城门、街区与史料的关系。步行核对沿街檐口、门洞净宽、狭巷转角、相机遮挡以及从城门到店铺的连通性。
4. **接入前查现有能力。** 先用 `npm run search -- terrain`、`environment`、`navigation`、`geometry` 和 `resources` 核对当前导出，再查项目锁包。可分别评估地面采样、环境批绘、网格寻路、碰撞与分区资源回收。历史参数、地块规则和建筑构件归内容项目。对已验证且可独立测试的通用机制，再按[同步规则](engine-plan.md#引擎与项目同步规则)决定是否提炼。
