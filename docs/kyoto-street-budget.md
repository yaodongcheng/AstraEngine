# 京之町路人 · 统一头模和四槽装配的容量试验

## r161 · 统一骨架后的动画分级

当前入口为 `node tools/astra.js study kyoto-human-motion --strict`。先读[人物复盘](kyoto-character-lessons.md)和[逐轮数据](kyoto-actor-audit.md#r161-跨项目接入与复测)。以下 r157 及更早章节记录当时的管线。战场的 58 个矩阵槽沿用 56 个源索引和两个持物挂点，双方现在都在 68 骨层级求姿势。

与 r157 相比，r161 单页从 146,946,202 减到 143,991,054 字节，居民包、索引、语音另计。54 人分级采样命中 5,970 / 8,094 次。准备时间正序从 1.2 到 1.0 ms，反序重跑从 0.6 到 1.2 ms。两版反序帧间隔中位数均为 16.7 ms。下次改缓存或分级阈值时，保留正反序、整景 GPU 计时以及 144 组近景与 24 组街道复核。

## r157 · 阴影与水面倒影独立分级

用户要求继续按 Nanite 思路优化，另问 Mass AI 属于哪一层。[实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/京之町.html) · [全机位](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/近景与街道复核.html) · [分项记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/comparison.json) · [54 人原始采样](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/lock-b/54-54.json)

沿用 r155 人物、主镜头、骨架、表情、材质与四槽换装。原人物包和分级索引摘要一致，页面增加 2,460 字节。未接入旧头或改换装备。京之町使用当前街道的湿地覆盖、光照矩阵和单张骨骼纹理。太阁野战的角色绘制器使用 58 骨步兵布局，不能直接替换这里的人物。此轮在京之町验证，未修改引擎公共接口、锁包和太阁实物。

- 在原有 25 米投影半径内，对画外人物按背光方向扫过包围球，检查光线是否能穿过主镜头或反射镜头的视锥。给阴影过滤另留 12 厘米。两个镜头都接收不到时跳过骨骼采样与绘制。保留所有画内人物的原投影规则与精度。
- 主镜头、阴影和水面共用一份姿态，分开提交实例。倒影仍以 r155 主镜头名单为上限，结合湿地掩码、反射矩阵和实际反射缓冲区尺寸选择脸与衣装的索引，分辨率约为主画面的三分之一。检查人物、试穿、对话沿用原精度。未实现虚拟几何分页或三角簇光栅化。
- 参考 [Epic MassGameplay](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-gameplay-in-unreal-engine) 的模拟与表现分级。此轮只在表现层跳过无接收者的投影和对应姿态，street-people.js 仍按原步长推进队列、避让、交谈、行动与时间。54 人街口仍模拟 54 人，平均准备 39.63 份姿态。没有引入低频 AI、共享动作相位或切换身份。

Chrome WebGL2，RTX 4060 Ti，1280 × 720。每档同一路线、名单、装备和模拟时钟，预热 60 帧，连续 121 帧核对各人坐标、角度、动作名与片段时间。三档主镜头可见数和三角形逐帧相同。表内汇总三个绘制阶段的角色提交量。

| 人数 | 每帧三角形 r155 → r157 | 减少 | 每帧绘制调用 | 帧间隔 P95 ms |
| --- | ---: | ---: | ---: | ---: |
| 18 | 1,620,864 → 1,311,979 | 19.1% | 481 → 434 | 16.8 → 16.8 |
| 36 | 3,157,178 → 2,600,030 | 17.6% | 850 → 770 | 16.8 → 16.8 |
| 54 | 4,545,536 → 3,572,743 | 21.4% | 1,032 → 884 | 33.5 → 50.0 |

54 人主镜头平均 1,325,907，阴影 1,893,721 → 1,137,216，倒影 1,325,907 → 1,109,620。街口湿地覆盖较广，掩码没有减少 121 帧内的倒影人数，倒影收益来自分级。记录中 views 的列为主镜头、倒影、阴影、反射人数、投影人数、模拟毫秒。r155 的两次颜色绘制使用同一列表，按各半记录，投影人数缺测。最初启动页面两次超时，保留新一轮完整复跑。54 人整帧中位数均为 16.7 ms，首轮长帧变多。几何削减比例不能直接换算为帧率。

### GPU 交叉计时

两轮分别按 r155、r157、r157、r155 顺序启动，取每次最后 160 组原场景 GPU 查询的中位数，单位 ms。每轮均按前两次、后两次相邻配对，表格统一写为基准 → 候选。第一轮启动与生成对照总览部分重叠，第二轮单独启动，其他应用负载未锁定。[第一轮原始查询](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/gpu/) · [第二轮](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/gpu-b/)

| 轮次 | 人物倒影 | 人物阴影段 | 人物三段合计 | 整景七段合计 | 平均帧间隔 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 一 正序 | 1.105 → 0.942 | 5.157 → 5.734 | 8.688 → 8.965 | 16.583 → 16.800 | 18.98 → 19.07 |
| 一 反序 | 1.090 → 0.926 | 4.333 → 2.846 | 7.206 → 6.435 | 14.864 → 13.609 | 16.67 → 16.67 |
| 二 正序 | 1.083 → 0.934 | 5.203 → 4.348 | 8.195 → 7.064 | 15.088 → 14.107 | 18.70 → 19.44 |
| 二 反序 | 1.081 → 0.928 | 1.509 → 2.412 | 4.617 → 5.094 | 15.532 → 15.702 | 16.67 → 16.67 |

倒影四对均下降约 14%–15%。阴影段还包含骨骼准备、提交和可能的 GPU 等待，r157 将湿地覆盖计算提前到了人物准备前。不能将该段当成纯阴影光栅化耗时。整景有两对回升，未验证稳定提帧。后续优先分离覆盖计算与投影提交的等待，并用不同日照角度、水位检查动态投影。三次独立的启动尝试曾超时，完整锁时对照与两次交叉计时另行完成。生成报告时一次重复写入被独占创建保护拦截，沿用先完成的报告，浏览器复核了 168 组原图链接。

### 画质与行为

三档街景对照 r155，24 组有 13 组 RGB 一致。11 组有差异，最多 3,893 像素，单通道最大差 19/255。较大的变化集中在湿地倒影，见 [54 人跟拍基准](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/lock-b/54-full-follow.png) 与 [候选](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/lock-b/54-54-follow.png)。三个档位的近景、试穿与谈笑原帧均一致。

单人近景另以 r120 为基准。54 张正面、36 张双侧、耳后、背面、眨眼和微笑均 RGB 一致。54 张全身中第 50 人有 70 像素最大通道差 1/255，其余完全一致。未见新增脸部损耗。第 31 人露头皮等既有问题仍在，未覆盖所有动作组合、光照或水位。[五次名单切换、36 次换装恢复与 93 步变焦](../ResourceLibrary/reference/studies/kyoto-cast-local/r157/wardrobe.json)均通过。

### 切镜失败与复测

r156 在跳过画外投影时也跳过了 LOD 滞回更新，谈笑的几何统计未通过断言。[俯视原帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r156/lock-b/54-full-high.png)与[失败帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r156/lock-b/54-54-high.png)有 2,072 个像素变化，最大通道差 77。r157 先维护原有分档历史，再决定是否需要骨骼。复测同机位差异为 16 个像素，最大通道差 1。

沿用下方 r155 的环境和本机原件，在未使用的编号下运行。

```powershell
$v = 'r157a'
node --test tests/shijo-lod.test.js
node --max-old-space-size=5000 tools/face-fit/street-lod.cjs $v views
node tools/face-fit/street-trial.cjs $v lock-b 54,36,18
node tools/face-fit/street-close.cjs $v
python -B tools/face-fit/street-compact-report.py $v lock-b
node tools/face-fit/street-proof-close.cjs $v
node tools/face-fit/street-lod-check.cjs $v
node tools/face-fit/street-gpu.cjs $v gpu
node tools/face-fit/street-gpu.cjs $v gpu-b
```

## r155 · 按路人名单与四槽穿戴加载贴图

用户要求「继续性能优化」。r154 的 18、36、54 人档均上传整套纹理。r155 根据实际装备和人脸映射加载当前名单用到的材质，镜头外仍在场的路人保留纹理，避免转身和切特写时补图。沿用原来的贴图分辨率、几何分级、材质、骨架、动作和匿名人物。未启用旧头模，未更换中性头。

[本机实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/京之町.html) · [168 组近景与街道对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/近景与街道复核.html) · [逐帧记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/comparison.json) · [切换与回收](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/wardrobe.json)

| 人数 | r154 人物纹理 | r155 人物纹理 | 减少 | 驻留资源组 |
| --- | ---: | ---: | ---: | ---: |
| 18 | 672.36 MB | 389.51 MB | 42.1% | 125 |
| 36 | 672.36 MB | 539.13 MB | 19.8% | 195 |
| 54 | 672.36 MB | 612.26 MB | 8.9% | 222 |

- 以十进制 MB 计，按上传的像素格式、尺寸、各级 mip、压缩衣料实际数据估算。r154 原计数器按 4/3 近似 mip 链，得到 672,361,368 B，按同一套逐级算法复算为 672,360,152 B。r155 复用 Astra budget.textureBytes。一个织丰衣料组含三张纹理。数字不含驱动对齐、浏览器解码缓存、其他场景显存或进程内存。
- 装配后排除已被清洁面部映射替代且无引用的 174、175、176 号图。52/20、65/24 号共用图源和纹理。68/23 号源图相同，上传尺寸不同，仅合并源文件。法线着色只采样 RG，改用 RG8，保留两通道的原始精度和 mip。完整运行文件（页面、人物、LOD、六个语音文件）由 269,354,619 减为 265,455,427 B，低于 r120 的 266,831,476 B。其他可选贴图仍打包在本机，按需上传不会等量缩减下载。几何缓冲保持 100,409,622 B。
- 切人数或装备时先准备缺少的贴图，再一起发布穿戴和材质，最后删除无引用纹理。多次变更按顺序执行，解码失败释放本批已准备的资源。使用京之町自己的装配映射与原浏览器 WebGL2 管线，未修改引擎接口、游戏锁包或依赖。

### 实机、代价与保留问题

Chrome WebGL2，RTX 4060 Ti，1280 × 720。三档各 121 帧对照 r154，人物名单、装备、可见、提交、绘制次数、三角形、档位与实例一致。24 组街景中 20 组 RGB 完全一致。另与 r120 对比 54 人正面、全身及六类人物双侧、耳后、背面和表情共 144 组，125 组完全一致。两项最大单通道差均为 1/255，没有看到新增近景损耗。尚未覆盖所有动作、穿戴排列和硬件。

实机从默认档切至 18 → 36 → 54 → 18 → 54，同档的字节数与组数均恢复。9 人四槽共 36 次换件后恢复原面数和纹理字节数，93 步变焦通过。上调人数需要等待缺图解码，18 → 54 一次约 3.11 秒，期间继续绘制旧名单。54 → 18 一次约 1.2 ms。切换时可暂时同时持有两套名单的并集。

另在 18 人档通过四个选择框连续切换并恢复三套衣装。三次换套准备时间约 39、104、41 ms。换前、换后、复原共九对 PNG 与 r154 字节相同。换装专项在等待选项完成时固定模拟时钟，不能当作连续帧耗时。见[男装](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/cold/r155-1.png)、[女装](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/cold/r155-4.png)、[换装记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/cold/r155.json)。儿童换红衣时膝部穿插仍然存在，见 [r154](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/cold/r154-7.png) 与 [r155](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/cold/r155-7.png)。保留该组合供服装适配复查。

首次三档跑图与其他检查部分重叠，r155 首帧比 r154 慢。单独按 r154、r155、r155、r154 交叉复测 54 人，首帧分别为 16.63、9.55、9.50、10.27 秒，整景 GPU 中位数为 14.57、15.14、13.69、13.94 ms，平均帧间隔均约 16.67 ms。[单独复测原始数据](../ResourceLibrary/reference/studies/kyoto-cast-local/r155/gpu/)保留。首帧受缓存和机器负载影响，未证实稳定提帧或启动加速。

复测沿用 r149 小节的环境变量与本机原件，另需 r154 成品。使用未占用的输出目录。

```powershell
$v = 'r155a'
node --test tests/shijo-resident.test.js
node tools/face-fit/street-lod.cjs $v resident
node tools/face-fit/street-trial.cjs $v lock-b 18,54,36
node tools/face-fit/street-lod-check.cjs $v
node tools/face-fit/street-map-check.cjs $v
node tools/face-fit/street-close.cjs $v
python -B tools/face-fit/street-compact-report.py $v lock-b
node tools/face-fit/street-proof-close.cjs $v
node tools/face-fit/street-gpu.cjs $v gpu
```

## r154 · 精简蒙皮数据，复查 54 人近景

用户要求「继续优化性能，同时检查近景的时候美术表现是否有损耗」。保留 r152 的全部 LOD 索引、切换阈值、骨架、动作、四槽、贴图和材质，继续使用 r120 原街道人物。没有引入被否决的旧头模，没有把全库中性头当成动态绑定。这次只改京之町的装配与绘制路径，未改引擎接口或游戏依赖。

[实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/京之町.html) · [168 组原帧对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/近景与街道复核.html) · [逐帧差异](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/comparison.json) · [构建清单](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/lod.json)

| 项目 | r152 | r154 |
| --- | ---: | ---: |
| 相对 r120 完整包的增量 | 4,964,461 B | 2,523,143 B |
| 人物几何缓冲 | 119,058,454 B | 100,409,622 B |
| 人物纹理估算 | 672,361,368 B | 672,361,368 B |
| 54 人街口每帧人物三角形 | 4,545,536 | 4,545,536 |
| 54 人街口每帧人物绘制调用 | 1,032 | 1,032 |

构建时只剔除整块网格全零的尾部权重槽和无数据的四分量表情字段，逐顶点回读校验所有有效关节号与 Float32 权重。保留帽子适配使用的原顶点步长。上传前恢复原 4/8 路布局，434,944 个刚性顶点使用恒定权重。刚性权重和零表情字段分别节约 6,959,104 与 11,689,728 字节。各遍次按照原绘制次序复用相邻的纹理绑定和材质参数，阴影仅在透明测试需要时更新贴图。计量是人物几何缓冲的字节数，未测整个进程的显存峰值。

### 原始近景与全身

Chrome WebGL2，1280 × 720，同一时钟、机位、人物和衣件。每张独立核对人物提交、可见人数、调用、实例和三角形。逐像素比较原帧 RGB。

| 机位 | 参照 | 完全一致 | 最大单通道差 |
| --- | --- | ---: | ---: |
| 54 人正面 | r120 | 51/54 | 1/255 |
| 54 人全身 | r120 | 43/54 | 1/255 |
| 六类人物左右侧、耳后、背面、眨眼与微笑 | r120 | 34/36 | 1/255 |
| 18、36、54 人各八机位 | r152 | 15/24 | 1/255 |

前 144 组共 710 个像素变化，单帧最多 80 个。单独对比 r153 和 r154 两轮独立拍摄的 r120，原版自己有 26 组共 576 个像素变化，单帧最多同为 80 个，最大单通道差同为 1。三档街道另有 259 个像素变化，每档连续 121 帧绘制统计一致。未见可辨认的新增近景损耗，不能宣称每帧相同，也没有覆盖所有换装组合和 49 段动作的每一帧。

原有问题仍可见。第 31 人前额发束露出头皮（[r120](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/close/r120/30-front.png) / [r154](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/close/r154/30-front.png)），第 28 人头巾与头发相交，颈部有色块（[r120](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/close/r120/27-front.png) / [r154](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/close/r154/27-front.png)）。本次保留供后续单独修正。

### 54 人帧时间复核

独立统计街口连续 181 帧的整景 WebGL 调用。五类状态设置（bindTexture、activeTexture、uniform1i、uniform1f、uniform4fv）合计从 [r152 的 2,293,935 次](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/calls/0-r152.json)降至 [r154 的 717,097 次](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/calls/1-r154.json)，平均每帧约 12,674 → 3,962 次，减少 68.7%。期间 drawElementsInstanced 均为 227,365 次，不能把状态设置的降幅套用到绘制次数或整帧时间上。另在实景复测三档人数、9 人四槽共 36 次更换再恢复及 93 步往返变焦，[日志](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/wardrobe.json)保留。

在同一机器上交叉运行 r152、r154、r154、r152。每轮用场景原有七段 GPU 查询的合计中位数。正常设置取第 241 帧前最后 160 组查询，解除测试进程限帧时取第 481 帧前最后 160 组。按相同模拟时钟逐帧对照可见、提交、绘制调用、三角形与实例数。

| 运行条件 | r152 首轮 | r154 首轮 | r154 次轮 | r152 次轮 |
| --- | ---: | ---: | ---: | ---: |
| [正常设置](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/gpu/)整景 GPU，ms | 16.49 | 14.84 | 17.37 | 17.65 |
| 正常设置平均帧间隔，ms | 21.20 | 16.67 | 70.74 | 73.05 |
| [解除限帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r154/uncapped/)整景 GPU，ms | 16.66 | 29.05 | 16.32 | 14.52 |
| 解除限帧平均帧间隔，ms | 47.21 | 79.57 | 26.75 | 17.57 |

正常设置两次配对的整景计时均有所降低，解除限帧两次都更高。同版重复测量的帧间隔大幅波动，部分时段与图版检查重叠。保留原始记录，不以本轮计时推断稳定的帧率增益。

### 失败与复测

r153 直接把变长蒙皮流交给分支着色器。144 组中 142 组出现差异，部分像素通道差达 33/255。[实拍记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r153/close/r153/shots.json)保留。该版人物相关区段计时下降，但整景 GPU 中位数从 13.44、14.04 ms 增至 15.90、15.83 ms。首次解除限帧的 241 帧复测中，查询只返回 117 组，未达到 160 组，未采纳。r154 恢复原始着色器，解除限帧时采样延长至第 481 帧，保留末尾 160 组查询。

依赖与 r149 相同，另需 r152 实景。选择未使用目录。

```powershell
$v = 'r154a'
node --test tests/shijo-skin.test.js tests/shijo-lod.test.js
node tools/face-fit/street-lod.cjs $v compact
node tools/face-fit/street-trial.cjs $v lock-b 54,36,18
node tools/face-fit/street-close.cjs $v
python -B tools/face-fit/street-compact-report.py $v lock-b
node tools/face-fit/street-proof-close.cjs $v
node tools/face-fit/street-lod-check.cjs $v
node tools/face-fit/street-gpu.cjs $v calls
node tools/face-fit/street-gpu.cjs $v gpu
node tools/face-fit/street-gpu.cjs $v uncapped
```

## r152 · 共享衣件和身体分级

用户要求「继续做 LOD」。沿用 r149 全套街道、小店、54 名路人原脸与四槽，给头发、头具、衣装、身体和鞋履增加几何分级。保留原顶点、材质、表情、68 骨与 49 段动作，手持物仍用原网格。没有接入 r145 的中性头，没有使用已否决的头模。本轮改动留在京之町研究工具，使用现有 detailLevel，未变更引擎接口或游戏锁包。

[可换装实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/京之町.html) · [三档八机位原帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/街道LOD对照.html) · [统计](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/comparison.json) · [换装及变焦](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/wardrobe.json)

| 街口人数 | r120 无几何分级 | r149 面部分级 | r152 全身分级 | 相比 r149 减面 | r149 → r152 绘制调用 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 18 | 3,837,634 | 3,274,058 | 1,620,864 | 50.5% | 432 → 481 |
| 36 | 6,964,932 | 5,953,223 | 3,157,178 | 47.0% | 756 → 850 |
| 54 | 10,049,699 | 8,571,576 | 4,545,536 | 47.0% | 910 → 1,032 |

本轮直接比较 r149 与 r152。Chrome WebGL2，RTX 4060 Ti，1280 × 720，按固定模拟时钟逐档对照街口连续 121 帧。表中单位为每帧人物提交三角形和调用次数，含主画面、反射和阴影。各帧身份、穿戴、可见与提交人数、实例总数、面部档位与面数一致。r120 引自 r149/lock-c 历史对照，三档 r149 逐帧 trace 均与本轮重跑一致。54 人相比 r120 总减面 54.8%。其中本轮每帧衣装减少 217.6 万、发束头具 87.9 万、身体 63.3 万、鞋履 33.8 万。

### 分档与代价

- 衣件按同一人脸投影估计值超过 20、40 像素分别进入中、近档，面部仍为 24、64。各自保留 16% 回差。每件共用装备按档位在同一实例缓冲内分段，主画面与阴影分别维护可见列表，反射复用主画面列表。试穿、特写和近处交谈对象使用原精度。用 bodyLod=0 关闭全身扩展，faceLod=0 关闭整组分级。
- 离线简化考虑法线、UV 和骨骼权重。窄发片允许边界变化，衣件锁边。低于 1,800 三角形的小件和导入的多片叠层下装用原网格。其余简化不足 4% 时复用原档。新增索引使用 16 位差分和 gzip，共享原顶点与蒙皮，离线逐个回读校验。
- 相比 r149，包增加 2,214,199 字节，人物几何缓冲增加 4,085,544 字节，纹理仍为 672,361,368 字节。54 人准备阶段均值由 0.654 增至 0.728 ms。整帧中位数两版均约 16.7 ms。降低几何开销不等于减小安装包。没有累加 r146 的固定穿戴收益。

### 54 人 GPU 复核

实景内置 split 计时器使用 EXT_disjoint_timer_query_webgl2。按 r149、r152、r152、r149 顺序启动独立页面，固定步进，同一机位、名单、帧数与实例总数。每轮到第 241 帧取最近 160 组已返回的计时结果。下表是各轮中位数，单位为毫秒。人物相关用时为每帧 skinShadow、skinMirror 和 skinMain 之和再取中位数，包含各自区段内的其他操作。

| 顺序 | 版本与原始计时 | 人物相关 | 阴影与准备 | 反射人物 | 主画面人物 | 整景 GPU |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | [r149](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/gpu/0-r149.json) | 9.28 | 3.75 | 1.94 | 3.88 | 15.57 |
| 2 | [r152](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/gpu/1-r152.json) | 6.98 | 3.30 | 1.11 | 2.63 | 13.46 |
| 3 | [r152](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/gpu/2-r152.json) | 6.95 | 3.52 | 1.11 | 2.48 | 14.30 |
| 4 | [r149](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/gpu/3-r149.json) | 9.65 | 3.47 | 1.94 | 4.47 | 15.78 |

两次配对中人物相关阶段分别下降 24.8% 和 28.0%，整景 GPU 分别下降 13.6% 和 9.4%。阴影区段没有稳定下降。只代表本机这一路径，不能推断其他硬件、镜头或实际帧率收益。

### 实机复看与失败

- r150 全部锁边时发片远档仍有 334,896 / 443,340 三角形。r151 放宽发片边界，但大范围简化衣物带来新问题。[逛市右侧裙摆色块](../ResourceLibrary/reference/studies/kyoto-cast-local/r151/lock-c/54-54-market.png)与[跟拍右侧下装穿插](../ResourceLibrary/reference/studies/kyoto-cast-local/r151/lock-c/54-54-follow.png)保留为失败证据。未采用 r151 每帧 370 万面方案。r152 收紧误差、提前回到原精度并排除叠层下装，[逛市复查](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/lock-b/54-54-market.png)与[跟拍复查](../ResourceLibrary/reference/studies/kyoto-cast-local/r152/lock-b/54-54-follow.png)中上述明显破绽消失。
- 24 组共 48 张原帧。特写、试穿、谈笑九组 RGB 相同。其余 15 组存在差异，最多 49,356 像素变化，单通道最大差 177/255。36 人逛市左侧人物腰部空隙在两版均存在，仍需单独处理衣件配合。没有签收所有动作和光照下的视觉等效。
- 实机更换 9 人四槽共 36 次，复原后面数一致。首次变焦测试误写只读 paused，改为点击实际暂停按钮。固定路人姿态，通过滚轮从焦距 15 到 61 再回 15 共 93 步，面部远中近由 46/8/0 到 20/20/14 再回 46/8/0，起止面数一致。验证档位响应，未验证每帧切换均不可察觉。

复测沿用下节环境变量，需本机 r120、r146 名单和 r149 实景。选择未使用的输出目录。

```powershell
$v = 'r152a'
node --test tests/shijo-lod.test.js
node tools/face-fit/street-lod.cjs $v body
node tools/face-fit/street-trial.cjs $v lock-b 54,36,18
node tools/face-fit/street-lod-check.cjs $v
python -B tools/face-fit/street-lod-report.py $v lock-b
node tools/face-fit/street-gpu.cjs $v
```

## r149 · 路人面部几何 LOD

用户提醒「远处的没必要占用面部那么多性能」。r120 的 faceDetail 只减少远景表情计算，a.gear 分支检查穿戴时不会走早期模型的远近网格分支。r146 固定穿戴试验也沿用全部出场人物原脸。本次在完整的 r120 可换装街道上补几何分级。继续使用当前 54 人原脸，不使用已否决的旧头模，不将 r145 的中性头当作动态绑定。r146 的首批容量收益不能累加到此处。

[实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r149/京之町.html) · [三档八机位对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r149/街道LOD对照.html) · [统计](../ResourceLibrary/reference/studies/kyoto-cast-local/r149/comparison.json) · [换装](../ResourceLibrary/reference/studies/kyoto-cast-local/r149/wardrobe.json)

| 街口人数 | 每帧面部三角形，原版 → 分级 | 面部减少 | 全部人物三角形减少 | 人物绘制调用减少 |
| --- | ---: | ---: | ---: | ---: |
| 18 | 669,651 → 106,075 | 84.2% | 14.7% | 10.5% |
| 36 | 1,331,345 → 319,636 | 76.0% | 14.5% | 11.7% |
| 54 | 1,924,412 → 446,289 | 76.8% | 14.7% | 13.5% |

- 以投影高度近似人脸像素，使用街景已有的 Astra detailLevel。靠近时超过 24 像素进入中景，超过 64 像素进入近景。远离时保留 16% 的回差。面部包括脸皮、牙齿、眼球和睫毛。近景保留原始索引，试穿、特写、直接对话和谈笑近处主体优先原精度。中远景使用保留边界并考虑法线、UV 与下颌字段的简化索引。最远档保留脸和眼球，略去牙齿、睫毛。未简化发束、服装、道具。
- 主画面、反射和阴影复用同一档，同行实例按最近者保留精度。按人物缓存四槽穿戴，换脸、换体型和换件时更新。共享原有顶点、绑定、表情、纹理，保留 68 骨和 49 段动作。运行时不需要简化库。离线生成器使用本机 Taikou3d 的 labs/front 里 three 附带的 MeshoptSimplifier，脚本核对摘要。可用 MESHOPT_SIMPLIFIER 指向相同文件。未新增引擎依赖。
- Chrome WebGL2，RTX 4060 Ti，1280 × 720。以原 r120 实物为对照，逐档取街口 121 帧，按所有人物绘制遍次的实际索引数乘实例数统计，含阴影和反射。逐帧核对身份、出场人数、可见数、提交数与减面差额。54 人档平均人物准备 0.836 → 0.639 ms，同时包含装配缓存收益。整帧中位数均为 16.7 ms，P95 均约 16.8 ms，不能推断帧率提升或节省同等比例 GPU 时间。
- 三档各八个机位共 48 帧。近景、试穿、谈笑九组 RGB 一致；其余 15 组存在差异，单帧最多 5,133 个像素变化，最大单通道差 120/255。没有签收运动中完全无跳变。实机另切换三档人数，9 人每人四槽各换一次再恢复，36 次均恢复原面数。54 人完整包增加 2,750,262 字节，几何缓冲增加 2,596,440 字节，纹理驻留不变。不能把降面称为包体缩小。
- r147 首次运行在初始化人物比例之前读取 k，首帧报错。r148 修复后实测谈笑镜头 54 个投影人物都用原精度，详见 [r148 记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r148/lock-b/54-54.json)。r149 缩小强制近景范围，此帧改为远 37、中 13、近 4。可用查询参数 faceLod=0 禁用新索引与穿戴缓存对照。下一步应单独测试毛发衣装、连续变焦、低端设备和远景纹理驻留。

复测需 r120 原街道和 r146/sizes.json 名单。选择未使用的版本目录。下方配置沿用本机 fit-deps-1，原材料和结果留在本机。

```powershell
$root = 'D:/Astra/ResourceLibrary/reference/studies/kyoto-cast-local'
$env:PYTHONPATH = "$root/fit-deps-1/py"
$env:PW = "$root/fit-deps-1/node_modules/playwright-core"
$v = 'r149a'
node --test tests/shijo-lod.test.js
node tools/face-fit/street-lod.cjs $v
node tools/face-fit/street-trial.cjs $v lock-c 54,36,18
node tools/face-fit/street-lod-check.cjs $v
python -B tools/face-fit/street-lod-report.py $v lock-c
```

## r146 · 首批装配与中性头存储

r146 是本机独立实验。用户要求先推送捏脸成果，再评估路人包体和性能。已推送的 study/kyoto-face-fit-r145 对应 acbca9c。本次没有更改原版街道、路人名单、游戏锁包或引擎运行时。

## 决策

先按实际出场人物与四槽穿戴加载资源，将备用物品留给换装时加载。常驻 18 人时收益最大。54 人几乎用完整个居民库，下一步应优先研究贴图和远景复杂度。统一脸用于控制身份、复用绑定和生成更多路人，单靠统一点序无法减少街景绘制次数。

| 固定出场 | 首批文件 MB | 延后数据 MB | 文件合计 MB | 人物几何 + 贴图 MB | 减少 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 原包，任一档 | 266.83 | 0 | 266.83 | 784.74 | — |
| 18 人 | 183.35 | 83.50 | 266.85 | 500.61 | 36.2% |
| 36 人 | 229.76 | 37.08 | 266.84 | 670.60 | 14.5% |
| 54 人 | 260.50 | 6.33 | 266.83 | 765.98 | 2.4% |

MB 取十进制。每档单独与原包比较，不能把三份实验页同时打包。原包计京之町 HTML、residents.js 和六段语音，含街道、共享骨架、49 段动作、织丰原套及其他依赖。每档保留原始序号，另存 cold.json 存放延后字段，逐字段重组核对。实验中的固定步长注入每页另少 17 字节，容量表统计注入前的场景。gzip 仅作传输估算，按文件 level 1 压缩并原样计语音，原包 190.68 MB。人物驻留按原渲染器 geometryBytes 和 textureBytes 统计，含贴图缩放和 mip 估算，不含场景本体、帧缓冲、驱动、临时解码、骨骼调色板和阴影图，不能当作整机显存测量。见[逐档字节数](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/sizes.json)和[延后字段归属](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/breakdown.json)。

## 沿用与拆分

- 实机基线是 r120，用现表排除了历史与具名人物。沿用 r90 的实际 54 张脸、35 件外来衣装、六个体型和原始四槽选择。r119 是单人近景，r133 是七人研究，r145 是中性拟合检查，均不能作为 54 人原场景的性能基线。禁用头模没有参与。
- 原版 shijoRoster 负责分配身份、体型、染色和兼容装备，shijoAttach 拼接材质索引，shijoWorn 判断遮蔽和穿戴。streetBatch 已按部件实例化。Taikou3d 的 38 组历史衣件及 Astra 0.37 的 compileAssembly 可借鉴目录、挂点和覆盖关系。战斗顶点布局、骨表和材质与街景不一致，本次没有把历史服装或人物加入路人池。
- 同一份身份及装备清单筛选主画面与阴影共用的部件，保留关联的眼图、法线、遮蔽和道具。按人物缓存已穿部件，身份、体型、四槽改变时重算。固定实验页只验证起始装束，未实现加载备用件、切换时的原子替换和离场回收。尚不能用它取代可自由换装的 r120。
- 18 人档可延后的头具约 26.54 MB、衣鞋 17.91 MB、未出场人物及身体约 36.39 MB。54 人档为 2.31、1.37、0 MB。另有约 2.65 MB 在三档都没有当前材质引用，需复查换装和备用着色路径后才能删除。归属按实际 wear 及材质索引，包括头具槽关联的发件。原包贴图、法线和织丰压缩纹理的编码文本约 190.94 MB，占 71.6%。此值包含 Base64 开销。

## 单独核算捏脸

按原街道 54 个实际身份逐一匹配 r145 的第一个模型槽，全部有参数，8 套仍采用眼裂估算初值。对照只比较同一份中性结果的不同表示方式，保留各自法线、UV 和精度。

| 中性网格表示 | 字节 |
| --- | ---: |
| 54 份独立坐标 + 共用索引 + 法线与 UV | 8,505,589 |
| 54 份系数 + 共用模板 + 法线与 UV | 6,336,947 |
| 若再携带完整双精度稠密权重矩阵，另加 | 18,536,438 |

分别压缩每条二进制流，位置及属性为 float32，索引为 uint16，参数为 float64，模板包含原始压缩字段。按需从模板推导 650 列权重，54 份参数重建的最大坐标差低于 0.00000006 米。[计算记录](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/positions.json)中的耗时是本机 Python 单线程探针，不代表游戏端。节约约 2.17 MB 只适用于这个中性几何对比。未计算新增运行时、绑定、眨眼、表情、眼球、附件和贴图的迁移成本。没有把此值叠加到装配表。r120 原脸自带绑定与表情字段，实际压缩后 Base64 流为 15.62 MB，口径不同。

直接切换统一头模会把街道 54 张脸从 511,158 面提高到 566,892 面，增加 10.9%。按起始穿戴所有人物各画一次、暂不计道具和多遍渲染，头面增加量约占当前全身面数的 1.18%。同拓扑也仍需处理逐人形状、UV 和材质差异。建议身份创建时一次求解并缓存，近景保留高精度，远景单独验证低细节版本。不要每帧重算 650 组系数。

## 实机结果

[全部 144 帧对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/街道对照.html) · [首轮](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/ab-a/comparison.json) · [锁时反序](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/lock-b/comparison.json) · [锁时正序](../ResourceLibrary/reference/studies/kyoto-cast-local/r146/lock-c/comparison.json)

RTX 4060 Ti，Chrome WebGL2，1280 × 720。每轮每档各跑完整和固定装配两页，均用 r120 原脸。人群按每帧 1/60 秒推进，真实帧间隔按浏览器回调时间计算。街口跳过 60 帧，采 121 次人物准备和 120 个帧间隔。核查街口、铺前、俯看、跟拍、逛市、近景、试穿与谈笑。三轮身份、起始四槽穿戴、可见数、提交数、人物绘制次数、面数与实例计数相符。没有实测 r145 动态头模的帧率。

| 锁时正序 lock-c | 人物准备均值 ms | 整帧中位数 ms | 整帧 P95 ms | 首帧就绪 s |
| --- | ---: | ---: | ---: | ---: |
| 18 人 | 0.376 → 0.351 | 16.7 → 16.7 | 16.7 → 16.8 | 15.92 → 7.16 |
| 36 人 | 0.598 → 0.445 | 16.7 → 16.7 | 16.7 → 16.7 | 9.47 → 8.89 |
| 54 人 | 0.832 → 0.614 | 16.7 → 16.7 | 16.8 → 16.7 | 9.50 → 10.20 |

首轮人群时钟一致，环境随启动进度变化，全部 24 对实拍出现差异。54 人固定包当次整帧 P95 增至 33.3 ms。第二轮锁定场景帧号并反过来先跑固定装配，运行期间有其他计算负载，36 人固定包和 54 人原包分别出现 116.7 和 249.9 ms 的 P95。第三轮再锁时正序复测。两轮锁时共 48 对，44 对 RGB 相同，余下 4 对都是俯视各 1 个像素通道最大相差 1/255。没有将它们标成完全一致。启动时间受页面解析、缓存和机器负载影响。三轮不足以断言提帧或稳定的启动加速。

## 复测

使用本机 fit-deps-1，先核对 r120 的文件摘要、角色表、骨权重和全槽选项。为新一轮选择空编号并保留旧图。三次实机运行依次启动，避免多组 Chrome 争用 GPU。

```powershell
$root = 'D:/Astra/ResourceLibrary/reference/studies/kyoto-cast-local'
$env:PYTHONPATH = "$root/fit-deps-1/py"
$env:PW = "$root/fit-deps-1/node_modules/playwright-core"
$env:OPENBLAS_NUM_THREADS = '1'
$v = 'r146a'
node tools/kyoto-actor/shijo-pool-check.cjs r120
node --max-old-space-size=5000 tools/face-fit/street-pack.cjs $v
node --max-old-space-size=5000 tools/face-fit/street-pack.cjs $v audit
python -B tools/face-fit/street-heads.py $v
node tools/face-fit/street-trial.cjs $v ab-a
python -B tools/face-fit/street-verify.py $v ab-a
node tools/face-fit/street-trial.cjs $v lock-b 54,36,18
python -B tools/face-fit/street-verify.py $v lock-b
node tools/face-fit/street-trial.cjs $v lock-c
python -B tools/face-fit/street-verify.py $v lock-c
node tools/face-fit/street-proof.cjs $v
```
