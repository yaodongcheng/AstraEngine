# 通用捏脸 · 第一阶段研究

## 阶段结论与交接

用户在查看 r145 全库对照后反馈「目前可以勉强接受了」。将 r145 作为下一轮中性脸对照基线，保留全部失败样本。认可范围限本轮静态外观，未扩大到表情、换装、随机人群、独立挑战或正式游戏。r128 和 face-01/v5 及其衍生继续排除。

| 范围 | 已验证 | 尚待验证 |
| --- | --- | --- |
| 统一头模 | 自有库 0046 点序，5,414 点、10,498 面。Trimesh 与 SciPy 求解，Blender 检查中性自交 | 眼睑厚度、口腔接触、下颌和颈部接缝 |
| 七人实验 r133 | 成年男女、老年男女及两名儿童可用 10 个滑杆和种子重放。蒂法独立对照，不作基底或随机来源 | 表情下的眼角和唇齿、儿童轮廓、独立挑战的近景细节 |
| 全库核查 r145 | 248 套造型和 300 槽逐项登记。拟合 240 套，包含历史组 72 套。171 份独立参数网格中性自交为零 | 8 套缺少可用输入，73 套使用眼裂估算初值。3 套斜侧重合率下降，整脸平均 P95 略升 |
| 游戏接入 | r133 保留 68 骨、49 段动作和四槽换装。实测范围见下文 | 将 r145 眼睑参数带回编辑器，复查眨眼、说话、转头和衣领。再核对 Taikou3d 战斗骨表、顶点布局、材质与 LOD |

ICT-FaceKit 与 MPFB2 已做局部实验。FLAME 仍缺可核验的 2023 Open 模型。当前采用自有库统一点序，尚未提炼公共运行时接口或发布引擎包。Git 保存研究工具、测试、目检记录和复测说明。本机角色库、研究依赖、几何缓存、检查页和实拍留在 ResourceLibrary，单独检出代码无法打开本机对照页。

## r145 · 可见眼区与内嵌眼球

用户要求继续检查全库，尤其是历史人物。沿用 general-1.1.0、r133 的统一头模、r141 参数与 r142 原机位。没有改现有骨架、动作、材质资产和四槽换装，没有启用被否决的头模。独立挑战、六人编辑器和随机池保留在 r133。本轮没有把历史身份加入随机池，也没有改游戏依赖。

[逐人对照原头、r142 和本轮](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/全库核查.html) · [正面](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/修正对照.jpg) · [斜侧](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/斜侧对照.jpg) · [耳后](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/耳后对照.jpg) · [未解决样本](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/问题样本.jpg) · [斜侧下降与整脸偏差](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/斜侧退步与整脸偏差.jpg)

RTX 4060 Ti、Chrome WebGL2，在同一京之町中性检查身模上实拍 1,228 帧。逐页检查 9 张缩略图版，重点样本再看原尺寸。历史组 34 个名称、72 套造型、89 个槽，包含传说和待核身份。每套检查正面、斜侧、左右侧与耳后。其余造型查正面和斜侧。总计 248 套、300 槽，240 套、291 槽有拟合。沿用下文的 8 套失败，未借脸。73 套的眼裂初值仍依赖估算。

| 按有拟合的主造型等权统计 | r142 | r145 |
| --- | ---: | ---: |
| 全库正面可见眼区交并比 | 77.31% | 91.95% |
| 全库左右 30° 平均交并比 | 77.79% | 89.82% |
| 历史组正面交并比 | 82.05% | 92.64% |
| 历史组左右 30° 平均交并比 | 82.80% | 91.21% |
| 历史组双向较大 P95 均值 | 5.37 mm | 5.35 mm |
| 全库双向较大 P95 均值 | 9.38 mm | 9.52 mm |
| 中性皮肤有非邻接面相交的独立网格 | 0 / 171 | 0 / 171 |

- [复现 r142](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/retest-143/captures.json) 后，确认部分 J2 眼区误用黑色覆盖层。根据连通块、相对位置、直径和 UV 分离头内双球，沿用原始贴图。原头和拟合列同步修正 37 套兵士、2 套路人、8 套未具名造型。逐三角面核对拆分前后的坐标、法线、UV 和绕序。旧图保持原样。
- [r143 试拍](../ResourceLibrary/reference/studies/kyoto-cast-local/r143a/probe/captures.json) 整片眼睑前移过多。[r144](../ResourceLibrary/reference/studies/kyoto-cast-local/r144/sight.json) 搜索步长覆盖面积基准，内外眼角参数失效。修正后每眼记录 10 个上、下睑高度和 3 个纵深参数。用 0.5 mm 正面深度栅格优化遮挡，限制翻面和局部位移。由基底、650 组三轴系数、唇间隙、口腔仿射与眼睑参数重建，未保存逐点位移补丁。[171 份复算](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/verified.json) 最大坐标差小于 0.00000006 m。
- [眼部测量](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/sight.json) 使用独立 0.25 mm 正交网格，每侧 40 × 28 mm，左右 30° 不参与拟合。两版网格都配本轮识别出的同一原眼球。正面双眼均值无下降。斜侧下降 3 套，分别为本多忠胜 0592、1972 和 J1 0806。此数值只描述可见范围，无法评价神态、视线、整脸相似度和透视画面。
- 保持上轮整脸口径，75 套 P95 上升、18 套下降、147 套相同，仍有 115 套达到 10 mm。内嵌眼球的 47 套中 46 套上升，组均值由 12.78 增至 13.45 mm。[补充诊断](../ResourceLibrary/reference/studies/kyoto-cast-local/r145/outer.json) 仅对这 47 套、21 份独立输入在两轮同时剔除眼球面后重新采样，其余面保留，较大 P95 均值均为 10.14 mm。该值不替换原统计，也不能证明局部几何等效。
- 兵士 0947 和 1429 能看到虹膜，街区儿童 npc150_00 和老人 npc311_00 两眼开合更接近原头。玛利亚 0872 下眼睑仍有尖角，1919 老者眼下破碎，部分耳后和颈部仍有接缝。优先复核眼睑内层与眼球的实际穿插、眉睑边界、鼻翼和颏下。此轮未验证全库表情、眨眼、装备、动作和游戏运行。

另在 r145b 重新扫描、提取和求解，output 下 557 个文件与 r145 逐字节一致，未重复拍摄。240 套中有 239 套的眼睑参数发生变化，其中 188 套使用了分区纵深调整。页面 P95 标签按报告的四位小数比较，显示到两位时可能看似相同。

复测依赖本机 r133 基底、r141 几何和 r142 实拍。使用新编号保存结果。下方旧版命令仅作归档。

```powershell
$root = 'D:/Astra/ResourceLibrary/reference/studies/kyoto-cast-local'
$env:PYTHONPATH = "$root/fit-deps-1/py"
$env:PW = "$root/fit-deps-1/node_modules/playwright-core"
$env:OPENBLAS_NUM_THREADS = '1'
$env:PYTHONIOENCODING = 'utf-8'
$v = 'r145a'
if (Test-Path "$root/$v") { throw '请选择未使用的编号' }
python -B tools/face-fit/test-aperture.py
python -B tools/face-fit/catalog.py $v
python -B tools/face-fit/catalog-refine.py $v
node tools/face-fit/catalog-stage.cjs $v
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/face-fit/catalog-audit.py -- "$root/$v"
python -B tools/face-fit/catalog-verify.py $v
python -B tools/face-fit/catalog-sight.py $v
python -B tools/face-fit/catalog-outer.py $v
node tools/face-fit/catalog-capture.cjs $v views all
node tools/face-fit/catalog-gallery.cjs $v $v
node tools/face-fit/catalog-proof.cjs $v
```

## r142 · 双眼、鼻唇和耳后优化

用户要求「继续优化」。保留 r139 的 248 套造型、300 槽与全部机位，继续使用 general-1.1.0 和 r133 已锁定的统一点序、灯光及京之町检查身模。未动游戏骨架、动作、四槽装配、七人编辑器、独立挑战和随机池，未使用退回头模。全库仍在研究阶段。r139 页面与原始图版继续保留。

[逐人原头 / r139 / 本轮](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/全库核查.html) · [正面对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/修正对照.jpg) · [耳后对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/耳后对照.jpg) · [未解决样本](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/问题样本.jpg) · [实时检查台](../ResourceLibrary/reference/studies/kyoto-cast-local/r142/检查台.html)

| 沿用 r139 主造型口径 | r139 | r142 |
| --- | ---: | ---: |
| 算出参数的主造型 | 240 / 248 | 240 / 248 |
| 中性非邻接面相交，独立网格 | 17 / 171 | 0 / 171 |
| 中性非邻接面相交，主造型 | 26 / 240 | 0 / 240 |
| 历史组双向较大 P95 均值 | 6.33 mm | 5.37 mm |
| 全库双向较大 P95 均值 | 10.03 mm | 9.38 mm |
| P95 ≥ 10 mm | 117 | 115 |

P95 为每套取双向较大值后按主造型等权统计，包含口腔面，重复造型也计入。按未格式化的报告值比较，240 套中 158 套降低、60 套上升、22 套不变。历史组 51 套降低、18 套上升、3 套不变。坂田金时两套由 5.25 升至 7.76 mm，斋藤道三三套上升约 2.16 mm。可在状态筛选中直看上升项、双眼分图及消除相交的造型，旧备注留在详情内。P95 上升只说明几何采样结果，不代表外观一定变差。

### 本轮改动与反例

- 复现 r139 的 88 帧后核查实际索引。前田利家 0574、1981 和芦屋道满 0655、2088 的眼球访问器边界跨两眼，各图元却只索引单侧。检查实际索引、左右符号及球径，再将双侧材质各自送入图集。大谷吉继（名待核）0856 也保留了双侧眼图。前田利家的灰白眼取自原件，r139 原头列也有缺眼问题，本次原头和拟合列同时修正。
- 97 套主造型使用同源 UV 对应。按 UV 邻近、空间距离和法线核对匹配，反求同一基底系数，保留原图集的接缝方向。柴田胜家 0562 鼻尖黑斑和多组耳轮黑块消失。异源脸按局部耳廓坐标采样，头顶缝在上传时只分离必要的纹理角点，不改形变点序、位置或三角面数量。家康头顶黑线已消失，耳后仍有细缝。
- r140 首轮口腔内层没有跟随同源脸移动，浓姬 P95 增至 10.55 mm。保留 [r140a 抽查](../ResourceLibrary/reference/studies/kyoto-cast-local/r140a/probe/captures.json) 和 [4 份残余相交](../ResourceLibrary/reference/studies/kyoto-cast-local/r140/contacts.json)。r141 在原有 650 组三轴系数外记录唇缘间隙和 4×3 口腔仿射参数，按离唇缘的距离衰减，重合缝点同步。浓姬回到 5.21 mm，仍高于 r139 的 4.53 mm。全量按系数重建，最大坐标差小于 0.00000006 m。验证见 [逐网格结果](../ResourceLibrary/reference/studies/kyoto-cast-local/r141/verified.json)。
- 街区人物按口腔贴图上下缘定位唇缝，避免在鼻下凹陷处误判。npc107_01 的中心高度从 −66 调到约 −90 mm。J1 短下颌调整搜索区域，排除独立射线异常。0828、0830 口腔后壁不再穿出下颌，0834 嘴部尖角消失。仍能看到部分鼻孔偏暗、颏下亮边和领口穿插。玛利亚 0872 眼白过多、npc150_00 与 npc311_00 两眼开合不一，兵士 1429 眼区过黑。73 套眼裂仍靠估算。后续优先实测眼睑与双球接触、颈部材质及动作时的唇面碰撞。

当时使用 r141 几何和 r142 实拍，生成核查页依赖已留存的 r139/review.json 和旧帧。旧轮次是归档证据，不可覆盖。r142 不代表游戏接入或美术签收。

## 日式角色库全量核查 · r139

用户补充「人不够全，你要把当前的日式角色库的人，尤其是历史角色，都弄进来检查看看」。本轮范围为 ResourceLibrary/characters/jp-sengoku 的 general-1.1.0 角色表。保留 r133 七人编辑器与独立挑战，保留京之町骨架、动作、四槽和渲染管线。排除 face-01/v5 及衍生，r128 与历次错图只作失败对照。没有将历史人物或独立挑战加入随机池。

[全库核查](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/全库核查.html) · [历史组全表](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/历史组全表.jpg) · [问题样本](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/问题样本.jpg) · [实时检查台](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/检查台.html) · [逐槽记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/review.json)

默认显示历史组，按库内名称、别名、编号、衣装与问题筛选。图鉴是原套装预览，后两列是同机位原头和参数脸。历史组有正面、斜侧、左侧、右侧、耳后，其他组有正面与斜侧。点开卡片可读网格编号、与其他造型共用的输入、双向误差及目检备注。关联槽保留到各自的目录与入口。相同输入才共用实拍。原件列也有材质或衣领问题，不能把它当作原游戏完整角色画面。

| 角色表分类 | 主造型 | 含关联槽 | 有参数脸的主造型 | 眼裂估算 | 有相交 | 双向较大 P95 ≥ 10 mm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 历史人物 | 72 | 89 | 72 | 8 | 4 | 1 |
| 普通路人 | 66 | 73 | 65 | 12 | 16 | 54 |
| 兵士 | 39 | 41 | 39 | 37 | 1 | 37 |
| 未具名造型 | 67 | 93 | 60 | 16 | 5 | 22 |
| 特色人物 | 4 | 4 | 4 | 0 | 0 | 3 |
| 合计 | 248 | 300 | 240 | 73 | 26 | 117 |

历史组有 34 个不同名称，保留传说人物与 9 套身份待核造型。玛利亚和玛丽亚按原表分列。织田信长有 5 套，丰臣秀吉有 4 套。72 套共 53 份归一化脸皮输入，计入眼球和材质后为 70 种。不同造型数不能代表不同人物数。全库 690 个模型入口、2,568 个清单文件的大小与 SHA-256 已核对。300 槽中 291 槽算出参数，206 种展示输入含未拟合部件。只在本机保存输入、派生数据、图与报告。

**跨组复查**　状态选「与历史组共用脸皮」可看 J1-a10_0850 与石田三成、J2-a01_0619 与 KOUSEN、J2-a01_0640 与丰臣秀吉。三套归一化脸皮各自匹配对应的历史组输入，不据此更改身份。仍以原表分类为准。

**实拍复核**　r139 重拍 1,228 帧，Chrome 检查原图鉴解码、筛选、详情切角和全部图版引用。逐板查看历史组四张、其余五张。前田利家 [0574](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/views/31-正面-src.jpg) 和 [1981](../ResourceLibrary/reference/studies/kyoto-cast-local/r139/views/32-正面-src.jpg) 在原件列已出现单眼黑洞。当前只读网格 32，须核对 33 至 35 的分层材质，不能把检查台缺失推断为原角色设定。兵士 39 套仅 16 份脸皮输入，37 套眼裂估算，需单独验证小眼裂、闭眼与重复造型。

**实测口径**　r138 的 inventory.json、sources.json、verified.json 和 contacts.json 为几何实物，r139 直接引用 r138/streams。Trimesh 按双眼间距 64 mm 对齐。用 r133 的 J2-a11_0046 点序及基底，约束初始位移，眼裂检出失败时上下搜索 2 至 8 mm，仍失败时明确标记模板眼缘估算。独立从 650 组三轴系数重建 171 份网格，每份 5,414 点、10,498 面，最大坐标差小于 0.00000006 m。双向各采样最多 3,000 点，区域过滤后最少 2,640 点，口内等区域会影响 P95。10 mm 仅用于排查。Blender BVH 检出 17 份中性网格有非邻接面相交，复用后涉及 26 套主造型。

**视觉判断**　仍未达标。信长 0559 眉峰和短须可辨，耳尖却发黑。家康 0858 后脑中缝断裂。柴田胜家 0562 鼻尖有黑斑。玛利亚 0872 眼白暴露过多，P95 达 15.10 mm。秀吉 2001、2018 和坂田金时 0613、1855 各有 4 对面相交。大谷吉继（名待核）0856 的独立双眼共用第一张眼图，异色未复原。npc107_01 鼻唇撕裂，P95 达 25.84 mm。npc186_00 唇缘锯齿明显。优先重做眼睑约束、唇面防穿插和跨 UV 岛的鼻翼、耳轮、后脑投射，再复查儿童颈根与原身模绑定。

**失败留存**　r134 初筛缺配对，r135 初次求解有大面积失败。r136 街区虹膜偏黄，恢复街区材质分支。r137 [误取头盔](../ResourceLibrary/reference/studies/kyoto-cast-local/r137/views/199-正面-src.jpg)，r138 取回 0595 的网格 11。r138 [特色人物图集错位](../ResourceLibrary/reference/studies/kyoto-cast-local/r138/views/296-正面-src.jpg)，该版临时核查页的四条修正说明指向后续版本。r139 两列同时修正四套图集分区并全量重拍。J2-a01_0646、0854、1606、1613 是面甲，2067 和 2075 是角盔或面具，J1-a10_0826 缺眼球，npc200_00 是无五官头壳。保留原部件，不借脸补齐。

**边界**　Chrome WebGL2 使用 RTX 4060 Ti，在 r133 京之町检查身模上锁定中性头和光照，隐藏独立发束、睫眉、胡须、头具与口腔附件。无配对双眼的部件按高度居中。头部刚性跟随检查骨骼，儿童也使用统一衣领。未逐槽装配原发饰、衣甲、口腔和表情，未验证实战动作、四槽穿插或人群性能。七人专项的独立绑定与表情结果不能外推到全库。未修改公共包、游戏依赖和项目角色池，Taikou3d 仍待提炼和游戏内回归。

复测使用下文相同本机依赖和 r133 基底。选择两个未占用编号，分别作为几何目录和浏览器展示目录。保留中间目录供实时页按需读取。

```powershell
$root = 'D:/Astra/ResourceLibrary/reference/studies/kyoto-cast-local'
$env:PYTHONPATH = "$root/fit-deps-1/py"
$env:PW = "$root/fit-deps-1/node_modules/playwright-core"
$env:OPENBLAS_NUM_THREADS = '1'
$geom = 'r141'
$view = 'r142'
python -B tools/face-fit/catalog.py $geom
python -B tools/face-fit/catalog_fit.py $geom
node tools/face-fit/catalog-stage.cjs $geom
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/face-fit/catalog-audit.py -- "$root/$geom"
python -B tools/face-fit/catalog-verify.py $geom
node tools/face-fit/catalog-stage.cjs $geom $view
node tools/face-fit/catalog-capture.cjs $view views all
node tools/face-fit/catalog-gallery.cjs $geom $view
node tools/face-fit/catalog-proof.cjs $view
```

## r128 退回后的复查

用户对上一版的明确反馈为「不行 不达标 继续」。r128 只作失败对照，取消候选资格。初始要求保留骨架、动作、四槽和材质，蒂法独立留出，排除 face-01/v5 及衍生。此次保留已核过来源的 0046 点序作配准输入，替换上次求解和绑定结果，重点重查眼裂、唇面、鼻翼与双侧。原模板已有的 77 对非邻接三角形相交全落在口部。r128 原睫毛与新脸皮调用的闭眼分支不同。保留每轮图与测量，不从技术通过推断外观验收。

依据本次用户指令「基于自有日式角色库」「保留现有骨架、动作、四槽换装和材质成果」「蒂法作为独立的高精度挑战样本」。[人物复盘](kyoto-character-lessons.md)和[逐版审计](kyoto-actor-audit.md)记载了试装与否决范围。

- 沿用 r120 的六个市井槽位、68 骨、49 段动作、头具/上身/下身/鞋及 r119 的近景、发根与材质。只试验中性面部几何与绑定接口。排除 face-01/v5 及衍生，历史和具名人物不进通用池。
- 对照用户提供的 r96 面部，仅作独立评估。排除其余 FBX 部件、模板、参数基和随机身份用途。保留原件不动。
- 核对来源为远端 study/kyoto-shijo-portrait-r119 的 7ff958a。本机 main 有并行修改。三份专项文档、shijo-import.py、shijo-closeup.cjs 开始时与独立检出的上阶段逐字节相同。
- 开工时 Taikou3d 的 labs/front 与 labs/emberfall 沿用 0.19.0 和各自 build.py，主项目 0.35.0。共享 character-render.mjs 用独立骨表、24 浮点顶点和 ARMH 材质，不能按京之町 12 浮点布局、头骨索引直接装配。先验证同一套中性位置，再分别映射权重、单位和挂点。

## r133 · 复查入口

[退回版、当前参数脸与原件](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/新旧对照.html) · [参数与精修全机位](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/对照.html) · [同表情原件与参数脸](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/paired/表情.html) · [实时操作](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/京之町.html)。本机研究，未通过美术评审。新旧页只做相同裁切，点击可看完整帧。两版表情有动作时相差，另用 review.cjs r133 paired expression 在暂停街景下补拍原件与参数脸 84 帧。

**实机结论**　RTX 4060 Ti，核看 168 张中性帧、84 张固定表情帧、六个种子和七人各三次表情实拍。挑战样本的鼻翼亮块、嘴角下坠及闭眼时的眉下折叠改善，眼周仍偏暗，下颌与颈部的明暗过渡不同。男脸耳廓偏大，成年女鼻翼仍有亮点。老年男原件也露齿，参数版的唇形和牙齿间距仍有差异。双童下颌偏尖，内眼角闭合时有小三角，舌面偏亮。发后遮挡部分仍缺去发检查。下一步按眼角拓扑拟合内外眦，分开验证牙、舌与唇部的运动范围，补耳廓锚点和未参与调参的独立身份。

[切换复测](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/play/play.json)　市民六人四槽各切换一次再恢复，成年男核对 49 段动作名与帧推进，沿用下文试穿探针。18/36/54 人档各 120 帧约 60 fps，P95 均为 16.8 ms，可见 14、27–28、37–39 人。统计几何 121,477,723 字节，纹理 707,313,906 字节。仅六人和独立挑战接入，未跑全城换脸。交接时引擎、Taikou3d 与三个实验场由并行工作更新至 0.37.0，Pal4Dos 为 0.33.0。本研究未发包或迁移游戏调用。

### 口部和眼周复查

同一 0046 点序上，先按原 238 列算粗配准。第二层的 412 列来自模板前脸密采样与两耳，按表面方向剔除背面候选，约束眼裂和唇缝。面积受限时仅投影造成翻折的控制方向，再检查全脸。独立验证按原面积门槛从 650 组三轴系数重建。肤图、投影 UV、着色法线和五官附件仍依赖各自原件。精修另存残差，不计入参数重建。挑战样本仍单独读取。

- r129 修正睫毛与脸皮动作分支，分离上下唇。老年男性仍有 12 对相交，双童各 1、3 对，部分面的投影面积小于原验算门槛。两次静态页加载超时。[张口方角](../ResourceLibrary/reference/studies/kyoto-cast-local/r129/play/6-mood3.jpg)。
- r130 将同位分 UV 的 46 对口腔边界点与外唇共同求值。相交归零，但[中性露齿](../ResourceLibrary/reference/studies/kyoto-cast-local/r130/views/6-正面-param-day.jpg)、[方角](../ResourceLibrary/reference/studies/kyoto-cast-local/r130/play/6-mood3.jpg)仍在。接缝检查本身不能证明活动形态合理。
- r131 减小唇间距，补测嘴角位置并在两端逐步合并上下唇的下颌权重。[张口复测](../ResourceLibrary/reference/studies/kyoto-cast-local/r131/play/6-mood3.jpg)方角改善，[女童张口](../ResourceLibrary/reference/studies/kyoto-cast-local/r131/play/5-mood3.jpg)口内大块肤色。静态拍摄超时。r132 进一步用弧线约束闭合边，并复查口内分区。

- r132 从儿童脸缓冲区筛回每人 1,894 个独立口内三角形，复用原蒙皮、UV 和材质。该附加绘制只用口内索引，仍上传完整顶点流。口腔阴影误覆盖嘴角，产生[黑边与白边](../ResourceLibrary/reference/studies/kyoto-cast-local/r132/compare-0.jpg)。r133 限定在模板唇内侧并避开儿童原来的提亮标记。

### r133 静态配准

沿用下方 r128 双向统计口径。每格中位数 / P95，毫米。精修仍非默认。

| 试装槽 | 参数→原件 | 原件→参数 | 精修→原件 | 原件→精修 |
|---|---|---|---|---|
| 成年男 | 0.28 / 4.96 | 0.29 / 6.21 | 0.22 / 5.08 | 0.24 / 6.21 |
| 成年女 | 0.25 / 6.92 | 0.28 / 8.10 | 0.20 / 6.87 | 0.22 / 8.21 |
| 老年男 | 0.32 / 6.86 | 0.35 / 7.92 | 0.24 / 6.89 | 0.27 / 8.04 |
| 老年女 | 0.24 / 4.40 | 0.25 / 4.50 | 0.19 / 4.63 | 0.20 / 4.56 |
| 男童 | 0.28 / 5.09 | 0.26 / 3.86 | 0.20 / 5.34 | 0.18 / 3.83 |
| 女童 | 0.29 / 5.06 | 0.27 / 4.11 | 0.19 / 5.36 | 0.19 / 4.10 |
| 独立挑战 | 0.27 / 5.52 | 0.27 / 6.55 | 0.21 / 5.65 | 0.20 / 6.52 |

14 张中性网格按原 BVH 口径未见相交。挑战脸与成年男性等样本的反向 P95 仍比 r128 差，不能用中位数代替。口内表面参与部分距离统计。未测逐帧连续碰撞。

[重建抽测](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/probes.json) · [自交检查](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/intersections.json) · [捏脸重放](../ResourceLibrary/reference/studies/kyoto-cast-local/r133/edits.json)。七人每张脸在 46 对接缝处核对中性位置、四个下颌与面部字段、八个表情权重。调用浏览器同一编辑模块，六位市民各试 417 至 448 共 32 个种子及 10 个滑杆的正负极值，312 次无反向面、接缝位置一致，最小投影面积比 0.0778。未对 312 个变体逐个跑 BVH。

复测沿用下文环境，在空白编号上依次运行 inputs.cjs、detail.py、verify.py、Blender audit.py、check-detail.py 与 stage.cjs。detail.py 已含粗配准，不先运行 fit.py。再运行 review.cjs 编号 views、play.cjs 编号 play、compare-views.cjs 编号、gallery.cjs 编号 views。新旧页另需本机保留的 r128 原帧。所有实物只留研究库。

## r128 · 退回版历史入口

[三列对照与全部 168 帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/对照.html) · [四条市实时捏脸](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/京之町.html) · [挑战样本图版](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/sheet6.jpg) · [种子 418](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/play/seed1.jpg)。只在保有研究素材的本机打开，目录下的页面、资源、录像和报告不入包。对照页按左右、耳后、背面、斜侧、正面、灰模排列。照片点击可看整帧。实时页左上选六名街坊之一，点「捏脸」调十个局部形变或输入种子。右下原有衣装与表情入口保留。

**阶段判断**　统一顶点顺序、离线参数重建与实机换头可复测。视觉仍未达标。六个年龄与性别名称沿用原试装槽，未对无年龄记录的其他居民推断年龄。仍需在新的独立身份上评估泛化。挑战样本在每轮冻结控制基后才求系数，不进入模板或随机池。看过挑战结果后改过通用约束，不能声称是从未看过的盲测。

### 实际数据流

1. inputs.cjs 读 r120 的中性绑定网格和 r96 的面部。锁定页面、居民包、脸和角色表摘要，核对现表 176 条资格及模板 ID。使用已对齐的市井坐标，单位转为毫米，以眼高为零。未从 FBX 或原始扫描重新估计姿态。选用六人之外的 J2-a11_0046，取 part 1，不含活动眼球、发片、衣物。r121 候选 0044 的 20,908 面在 0.01 毫米近点合并后只有 10,553 个不同三角形，未作为模板。
2. fit.py 在模板外层确定空间控制点，另设口内刚性平移和双侧眼睑控制。总计 238 组三维系数，模板 5,414 点、10,498 面。按眼裂、鼻尖和四条纵剖面中的唇缝约束，排除口腔、耳缘与眼唇附近的自由吸附。邻近三角形候选按距离和法向筛选，分级正则化拟合。颈部另按成人和儿童收束。精修继续用邻接平滑的单人残差，限制翻转与每轮最大步长。每次检查所有模板三角形相对于原法线的有向面积。
3. verify.py 从模板、系数、体型及安装眼高重建七份参数坐标，检查与运行时缓存的逐点偏差小于 0.0001 毫米。页面用已烘焙的中性坐标和法线，两条绘制路径均切换实际网格。材质 UV 从精修几何到目标表面投影，眼球、口腔配件、发型、衣服来自原件。灰模只去掉皮肤着色。不能拿带颜色的外观证明仅凭系数重建了纹理或眼睛。沿用京之町头颈骨与表情流，重算眼睑偏移，儿童另用 shijo_child.neck_weights。模型 54 原件沿用 r119 自适应细分，统一头不加此细分。
4. 编辑器在参数网格上叠加十项局部形变，按面积法线变化修正原法线。种子限定 uint32，六个槽位分别以自身为基础生成变化。改变衣装不消耗脸部随机数。4,096 个种子的系数向量无重复，不代表 4,096 张肉眼可辨的新脸。尚未建立按年龄分组的统计模型、近重复剔除或全身随机组合。编辑页同一套控件一次只编辑一人，换人恢复基准。

### 测量与目检

[双向表面报告](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/results.json) · [剖面射线](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/probes.json) · [相交三角编号](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/intersections.json)。每方向按三角形面积、种子 417 采样，取横向 ±79、前向大于 42、相对眼高 −115 到 65 毫米内的 3,000 点。对侧查完整皮肤最近三角形。儿童剔除标记的独立口内面，成人仍含部分口内表面。此区域不覆盖全颅和后颈，不能跨人推断美术名次。

每格为距离中位数 / P95，单位毫米。最后一列为参数、精修两种几何的非相邻相交面 **对数**。

| 试装槽 | 参数→原件 | 原件→参数 | 精修→原件 | 原件→精修 | 相交对 |
|---|---|---|---|---|---|
| 成年男 0014 | 0.52 / 4.95 | 0.54 / 5.67 | 0.17 / 5.97 | 0.19 / 7.41 | 77 / 195 |
| 成年女 0038 | 0.39 / 7.00 | 0.42 / 8.04 | 0.16 / 7.83 | 0.18 / 8.78 | 79 / 182 |
| 老年男 0042 | 0.56 / 6.61 | 0.59 / 7.91 | 0.20 / 6.79 | 0.22 / 8.79 | 86 / 160 |
| 老年女 0040 | 0.45 / 4.55 | 0.45 / 4.49 | 0.15 / 5.06 | 0.16 / 4.93 | 77 / 151 |
| 男童 0828 | 0.73 / 5.66 | 0.71 / 4.21 | 0.17 / 3.89 | 0.15 / 3.00 | 81 / 228 |
| 女童 0830 | 0.71 / 5.64 | 0.69 / 4.36 | 0.15 / 4.06 | 0.15 / 3.29 | 81 / 225 |
| 独立挑战 r96 | 0.66 / 5.66 | 0.68 / 6.49 | 0.15 / 4.66 | 0.16 / 6.11 | 77 / 216 |

- 14 份中性网格都没有原法线反向或面积缩至不足原来 5% 的面。Blender BVH 逐对排除共享 0.1 毫米量化位置的相邻面。模板已有 77 对相交，仍需区分内部接触、贴合面与可见穿插。精修对四个成人的 P95 反而更大，且七人相交对均增加，保留为实验对照，不默认启用。挑战脸精修相对参数的位移 P95 为 2.45 毫米，最大 4.75 毫米。
- 另以双颊、左右额部、下巴与鼻梁六条前向射线核对深度，未把这些射线当成求解标记。蒂法下巴偏差从 2.329 到 0.519 毫米，鼻梁从 1.408 到 0.319 毫米。仍缺独立人工解剖标注与牙齿、眼球在动态中的净空报告。
- 目检可见嘴角偏低、鼻孔边缘脏点、眼睑和睫毛配合不齐，男脸耳缘外扩，儿童的嘴和轮廓仍有成年模板痕迹。大部分头发遮住耳后，需另查隐藏头发视图。先修眼口分区、口腔接触和耳周 UV，再扩到同组近邻和留出集。挑战样本须持续与 r119 同机位、同表情、同光照比，未通过参考图肤质或身份相似度验收。

### 外部方案与失败保留

- [Trimesh](https://trimesh.org/trimesh.registration.html) 5.2.6 与 Rtree 1.4.1。0046 对成年女 0038，首轮 Amberg 奇异矩阵，Sumner 把独立内层移向后脑，反向 P95 达 28.67 毫米。[初次记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r122/initial-controls.json)与 initial-sumner.npy 留存。锁定小连通片重跑后 Amberg 仍有 6 面反向，Sumner 为 0，反向 P95 分别 10.25、10.71 毫米。[复测](../ResourceLibrary/reference/studies/kyoto-cast-local/r122/controls.json)含以下两项。最终求解器使用 Trimesh 的几何、射线与距离，另用 SciPy 实现受约束的控制点拟合。
- [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit/tree/da5f95a607f5e6b37755b38d3385d7f2853732e5) 中性模型 26,719 点、12 个材质组。按眼球中心对齐，面部 6,698 个区域内顶点到 0038 的单向中位数 / P95 为 2.92 / 10.25 毫米。验证 identity000、eyeBlink_L 的顶点数和分区，可测变化覆盖 9,409 / 2,709 个面部点。未把 ICT 映射到市井骨架。
- [MPFB2](https://github.com/makehumancommunity/mpfb2/tree/894957c40086d0751655c05fd75554014d186503) 读取 19,158 点的 base.obj，实算下巴高度和鼻宽增量，各改变 555、448 点。只验证数据层，没有安装插件或将其形变直接套到日式头模。
- [FLAME 官方下载](https://flame.is.tue.mpg.de/download.php)转至登录，本机研究库和下载目录未找到可核验的 Open 模型。待有明确来源的 2023 Open 模型后用同样六人和独立挑战补测。未用其他版本代替。
- r122 首次自由精修在儿童耳部触发全局限步，两名儿童残差为零。r123 页面因 JavaScript 断句错误加载失败。r124 [儿童领口](../ResourceLibrary/reference/studies/kyoto-cast-local/r124/views/4-左侧-param-day.jpg)和[挑战嘴唇](../ResourceLibrary/reference/studies/kyoto-cast-local/r124/views/6-正面-param-day.jpg)异常。r125 两儿童有 9、7 面反向。r126 改为分区限制与儿童权重，但颈部太细。r127 [后领穿出](../ResourceLibrary/reference/studies/kyoto-cast-local/r127/views/1-背面-param-day.jpg)与[闭眼](../ResourceLibrary/reference/studies/kyoto-cast-local/r127/play/6-mood2.jpg)留存。r128 收束后领并限制精修步幅，[同机位后领](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/views/1-背面-param-day.jpg)未见前一版色块，自交仍在。

### 实机与重建

[切换和短测](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/play/play.json) · [全部实拍索引](../ResourceLibrary/reference/studies/kyoto-cast-local/r128/views/review.json)。RTX 4060 Ti、无界面 Chrome WebGL2。每人各拍六角度三列日光、两角度三列灰模，另拍七人三种表情和六人种子变化。成年男逐段核对 49 段片段名与帧推进。原试穿菜单只暴露 8 段，余下 41 段由探针在临时菜单补入。并未逐段播完或逐人穷举。每人每槽一次切换再还原，共 24 次。1280×720，预热 50 帧各测 120 帧，18/36/54 人档各约 60 fps，P95 16.7/16.8/16.8 ms，可见 14、27–28、37–39 人。几何及纹理统计 120,796,384 与 707,313,906 字节，未含全部显存。只有原试装槽接入新网格，不能推出 54 张新脸或全城成本。

本机 Python 3.12、NumPy 2.5.2、SciPy 1.17.1、Blender 5.2.1、Playwright Core 1.66.1。外部文件限研究目录 fit-deps-1。ICT-FaceKit 与 mpfb2 分别直接存放 compare.py 引用的原名文件，按对应 Git blob 核对。目录编号示例以 r128 表示，重跑须改用未占用编号。

```powershell
$root = 'D:\Astra\ResourceLibrary\reference\studies\kyoto-cast-local'
$env:PYTHONPATH = "$root/fit-deps-1/py"
$env:PW = "$root/fit-deps-1/node_modules/playwright-core"
$env:OPENBLAS_NUM_THREADS = '1'
node tools/kyoto-actor/shijo-pool-check.cjs r120
node tools/face-fit/inputs.cjs r128
python -B tools/face-fit/compare.py r128 "$root/fit-deps-1"
python -B tools/face-fit/fit.py r128
python -B tools/face-fit/verify.py r128
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/face-fit/audit.py -- "$root/r128"
node tools/face-fit/stage.cjs r128
node tools/face-fit/review.cjs r128 views
node tools/face-fit/gallery.cjs r128 views
node tools/face-fit/play.cjs r128 play
node tools/astra.js study --id kyoto-face-fit --strict
```

**提炼判断**　算法仍绑定市井姿态、颈部、眼睑和材质。先在 Astra 研究工具中保留独立形变试验和测试，本专项未改公共包、游戏锁包或发布。待目检和绑定验证后单独提炼通用权重求值与法线更新。Taikou3d 的进度文档已记录重查入口。

**并行进度**　交接时主项目和引擎已由其他工作更新至 0.36.0。三个实验场也在处理依赖，曾出现 status 未识别其 ../../vendor 相对路径的提示。捏脸研究页仍锁定 r119 实物，不能以主项目版本号推断已接入。
