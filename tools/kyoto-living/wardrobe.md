# R21 装配、穿插与体积检查

## 购绢、系绢与回屋存放

R44 用 `?bundle` 启用第七个装配参数。R62208 山下阿绢购得的三卷细绢始终复用一件 `bolt`，保留三个卷芯、原来的两处窄带和七种货色的共享顶点。腰带另外接入一副 `tazuna` 绢绳。两圈绳沿卷芯的外切线绕过整捆，中心对准左右 101 毫米处的窄带。皮耳、竹扣随腰带的骨盆和第一节脊柱权重运动，绳圈与松结跟随货物，扣上的短绦连接两组挂点。装束面板不列单独的绳扣选项。

| 新增绢绳 | 顶点 | 三角形 | 顶点与索引字节 |
| --- | ---: | ---: | ---: |
| 近档 | 1,110 | 1,680 | 100,080 |
| 中档 | 590 | 792 | 51,984 |
| 远档 | 224 | 264 | 19,296 |

系绢和解绢各 1.45 秒，在动作中点显示或撤去绳扣。绳扣是整件切换，未单独模拟打结。佩戴时 `suit.packed='bolt'`，双手可以操作另一挂点上的折伞。双手从腰上取回货物，放下时沿用 `purchaseItem` 的实际交存时刻切换到后室独立物件。交易、推车、救援、挑担、手动工具与卧席优先，避免在同一货物挂点提交两份工具。具体收纳时序由行程模拟控制。

### CPU 对照

用 [R44 冻结页面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r44/sources.json) 的内嵌装配、动作、货色和模拟代码。复测走原有道路和店铺，跟随 R62208，12 Hz 共 245 秒，10:54 起步，第 6 秒降雨，第 181 秒将模拟时间调整至 16:30，第 183 秒放晴。

- [路线记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bundle-r44/bundle.json) 2,940 个时刻均检查伞与货件归属。购入后，每次检查只有一件细绢由手、腰带或存放点持有。第 158.83 秒系绢，159.50 秒扣绳，160.25 秒松手，170.75 秒开伞，219.50 秒解绢，220.17 秒撤绳，221.92 秒交存。后室最终记一次存入。
- 从双人交接结束到放下，连续采样 1,016 个近档姿态，绳扣显示的 728 帧均接触腰带。[三档分段回归](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bundle-r44-lod/bundle.json) 每档 395 个姿态，三档共 1,185 个，783 次绳扣贴带。两轮都未检出指定衣装、双袖、发髻、伞面或伞杆穿卷、穿绳。允许腰扣接触腰带及双手握持时的卷端接触，原手掌和指部采样点未进入卷筒主体。
- 逐条检测双方三角形的边与对侧表面，伞面随铰链开合，卷筒内部深度按原尺寸计算。面部用中性模型，手部按原 N 网格，远景也使用同一手部几何。没有测表情、实际远景绘制频率、全身自交或帧间连续相撞。地图 CPU 模拟把演员地高设为零，落货点却有世界高度。回放只为交存动作的临时姿态副本补足地高，默认演员与木地板等高。另用局部地板高出脚底 62 和 90 毫米的情形检查。实景以渲染记录为准。
- [初版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bundle-a/bundle.json) 的腰扣穿到内衣，开伞时双袖穿过绢卷。修改皮耳两端和固定权重，动作侧抬高握点并绕开绢卷。[第二次路线](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bundle-c/bundle.json) 发现让路时右手深入卷面约 56 毫米，也暴露了后室 CPU 地高偏差。[中远档试验](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bundle-e/bundle.json) 仍有指尖进入圆筒，补上握持时的指姿后通过上述复测。旧试验原始值及代码保留在 `bundle-a` 到 `bundle-g`。

```powershell
node tools/kyoto-living/wardrobe-check.cjs --distinct --rites --yoke --locks --parasols --bundle
node --test tools/kyoto-living/textiles.test.js
node tools/kyoto-living/wardrobe-bundle.cjs --candidate=r44 --city --hot --dense --strict --json
node tools/kyoto-living/wardrobe-bundle.cjs --candidate=r44 --all --store --strict --json
```

## 正坐与盘坐的前裾

R40 加入 `?lap`，默认关闭。复看早期 `i/fit/mounted-front`、`mounted-side`、`r27/brush/hands7` 与 `r3/suits`、`r4/suits` 后，这轮先处理长裾、重裾和行袴共有的膝前折断。正坐时布面由小腿突然切到大腿，盘坐时两脚相叠，前裾却卷向腹部。原裁片、三档网格、18 浮点顶点、染色流及绢卷均保留。关闭时着装生成函数与下摆着色代码分别和 R39 完全相同。

`wardrobeDrapeGLSL(true)` 在蒙皮后读骨盆和双小腿的矩阵，按高度、两腿方向及裾边原始位置算出下垂、折回和落掌的局部压痕，再沿弯曲的膝面修正法线。仅作用于已有下装且无卧席的演员，骨盆低于 516 毫米才进入修正。没有新网格、动画标记或额外提交。此法按当前姿势控制形状，不求解布料与身体的连续碰撞。

### 实拍与修正

主机用 [seams.cjs](seams.cjs) 固定 R40 同一个城市与工坊机位。[原版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r40/seated/report.json) 与 [开启版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r40/lap/report.json) 的动作、时间、分件、精细度记录逐项一致，两份报告的错误数组为空。逐对复看 48 组膝部画面，每组装束和动作有八张。前四张为 1.30、1.55、1.85 和 2.10 秒，后四张均为第 4 秒。

| 帧名 | 工坊 | 观察 |
| --- | --- | --- |
| knee0–7 | 梅染盘坐 | 下摆遮住了大部分深色胫衣。第 1 帧足袋仍穿过两道浅色滚边。 |
| knee8–15 | 藍染正坐 | 突出的楔角变为弧面，横向暗块收回。保留右边窄长的内裾拼缝。 |
| knee16–23 | 藍染盘坐 | 斜衽随双腿铺下。第 17 帧有一小块白色足袋穿过深蓝布。 |
| knee24–31 | 梅染正坐 | 正前和斜侧的膝面圆顺，前裾贴地。侧面膝后仍有原来的硬折。 |
| knee32–39 | 浅葱盘坐 | 短行袴保留脚踝开口，低角度仍能看到胫衣。 |
| knee40–47 | 浅葱正坐 | 裾口折断收敛。原有绀布前挂从两掌下方露出窄条，前挂和行袴的层次仍需复查。 |

[早期样本](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-b/lap.json) 曾完全遮住正前方胫衣，但同时增加鞋与衣裾的相交边。后续中远档也曾有少量新增相交，保留在 `wardrobe-audit/lap-a` 到 `lap-h`。R40 首次实拍所用衣装源码以 `f22f830e` 开头。[第 1 帧](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r40/lap/knee1.jpg) 的问题在 CPU 也能复现，梅染鞋裾相交边由 208 增至 268。第二版 `19f90473` 只在盘腿收脚时用足背托起下摆，骨盆高 174 至 363 毫米时渐入渐出，托起量还受裁片高度和原有权重限制。逐对复看 [R41 同机位](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r41/lap/report.json) 全部 48 组膝部，[梅染](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r41/lap/knee1.jpg) 和 [藍染](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r41/lap/knee17.jpg) 收脚时的白色穿插均已消失，浅葱在第 33 帧足背上方抬起。正坐与盘坐定姿未见新增差异，浅葱的前挂窄条仍在。

### 复测与限制

R40 动作和衣装从本机 [lap-r40-source](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-r40-source/) 读取，先核对发行记录中的 SHA-256。默认试验固定 R39 动作。以下命令的 `--r40` 使用冻结的 R40，`--next` 使用当前衣装加 R40 动作。两版都将关闭和开启的结果写至标准输出，分别用 `--actor=0` 和 `--actor=1` 复测两个盘腿方向。网格三档共用完整骨骼矩阵，CPU 结果不包含远景动作抽帧、世界变形、光照或像素着色。

```powershell
node tools/kyoto-living/wardrobe-lap.cjs --r40 --all --mixed --window --sight --quick --actor=0 --json
node tools/kyoto-living/wardrobe-lap.cjs --next --all --mixed --window --sight --quick --actor=0 --json
node tools/kyoto-living/wardrobe-lap.cjs --next --all --mixed --hands --sight --actor=0 --json
node tools/kyoto-living/wardrobe-lap.cjs --next --item=kasane --stages --transition --mixed --hands --sight --quick --actor=1 --json
```

- [过渡试验](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-r40-trials/) 按 1.40 至 1.80 秒每 50 毫秒一次，三种裾、三档、两个盘腿方向共 162 个样本。相对关闭状态，鞋裾相交边增加的样本从 83 个降至 0 个。80 毫米和 100 毫米试探幅度均有效，采用较小值。[第二版归档](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-next/) 中两份 `window-*.json` 的数值与 80 毫米试验逐项一致。
- [方向一](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-next/static-0.json) 与 [方向二](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lap-next/static-1.json) 包含 36 组坐定对照。只统计前裾指定区域、静止长度大于 8 毫米的边。累计 16,620 条，其中拉伸超过两倍的从 1,311 条降至 0 条，最大倍率 8.025 降至 1.920。鞋面与衣裾双向相交边累计 6,019 条，前后相同。这包含被遮住的边和脚踝处原有贴合，不能据此宣称无穿插。
- 近档方向一，每个机位在膝前取 11,480 条射线，先遇到胫衣的正前方射线，长裾从 1,555 降为 384，重裾从 560 降为 8，行袴从 3,274 降为 1,678。这个窗口只投射衣裾、胫衣和鞋，不是实拍像素计数。
- 以原 N 网格绑定高度 850 毫米以下的腕、指边近似掌指，和衣裾相交的边从 11,330 条降到 698 条。重裾近档正坐的最小垂距从 −48.289 到 +0.237 毫米。远档重裾正坐仍有 −8.452 毫米，远档长裾盘坐有 +22.441 毫米离布。这里未加入前挂、外褂或袖口。
- 正坐和盘坐按 30 Hz 各采样 8 秒，另抽测打盹、行走、奔跑、蹲下、坐凳、起身和带席侧卧。后六项前裾采样点位置与关闭时一致。动作中仍需留意急弯。正坐重裾方向二的最大单帧位移从 16.248 增至 34.762 毫米。36 组坐定中，几何法线和着色法线相背的小三角面数由 611 增至 1,143，单组相背面面积占比最大值从 19.4% 降至 5.0%。细褶高光和低档手指间距留待复看。

## 蛇目油纸伞

R38 用 `?parasols` 启用第六个装配参数。工坊动作“撑伞”和七名行旅共用第 64 骨上的一把伞。主骨长 573.394 毫米，滑套相对握点由 95 移到 463 毫米，短撑接在握套上方 52 毫米处。用伞轴、主骨和短撑的铰接三角形推得每根的转角，同步转动法线。第 49 号是顶点形变标记，变形后纸面用 30，竹骨用 37。油纸、留白同心环和靛边共享折线，闭合时加强骨间内折。开度采用 `size.w` 的小数部分，4096 级逐值回读，理论滑套量化误差上限 0.045 毫米。

| 档位 | 竹骨 | 顶点 | 三角形 | 顶点与索引字节 | 全开半径（毫米） |
| --- | ---: | ---: | ---: | ---: | ---: |
| 近 | 36 | 4,842 | 6,446 | 425,976 | 556.176 |
| 中 | 24 | 1,609 | 1,810 | 137,568 | 555.862 |
| 远 | 12 | 629 | 718 | 53,904 | 555.862 |

收拢后最大半径 59.91 毫米。沿用原来的显隐、遮挡和光照流程。三度笠、菅笠、阵笠、头盔、长兵和其他背负优先。随身携伞的行旅从入场就着绾袖、侧结和伞绦，未替换手选服饰。手持阶段 `suit.prop` 是 `parasol`，抵达目的地收拢后按 `a.parasol.back` 挂向腰后。到 `back===1 && stowed` 时仍在 `suit.items` 中保留相同分件，归属为 `suit.parasol==='back'`，空出手部工具槽。卧席不挂伞。

- [初版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-a/result.json) 的 20 个动作样本中，2 帧横髻碰伞，9 帧左掌碰短撑，10 帧垂袖穿杆。对照 [R37 侧面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r37/shadow/view1-3.jpg)，开伞中段伞边扫过头部。动作改向前倾，短撑上移后[第二版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-b/result.json) 仍有垂袖与伞杆相交。
- [绾袖版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-c/result.json) 的 5 名女性在挂背后半程碰到宽锦带后结。[偏移试验](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-offset/result.json) 要多推至少 70 毫米到身侧并往后挪，导致离背太远。[第四版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-d/result.json) 保持挂点，锦带改偏左扁结，加绦带和开口伞钩。[三档交替抽测](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-e/result.json) 368 个姿态未检出衣物或发件相交。
- [R38 内嵌版 CPU 回放](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/parasol-r38/result.json) 检查 7 位行旅与 9 个头具或发式替换组合。近档 368 姿态中，324 个有右掌与握杆接触，R60608 一次伞钩触杆。未检出其余采样衣物、中性头部或发饰边线穿过伞具。几何检查重建顶点变换，不含反向边线、逐帧脸型表情或所有时间插值，不能代替 GPU 实拍。手指和掌面由动作专项另测。
- R38 全城逻辑固定 10:54，12 Hz，6 秒开始降雨，跟随 R62208 共 139 秒。七人共 11,676 个时刻，手持 11,350 次、背挂 326 次，未出现同一人丢伞或重复提交。R62208 在 6.25 秒开伞，109.333 秒收，110.667 秒整理行装，111.833 秒挂好，117.583 秒补给，127 秒采购，136.667 秒交接。此项只检查装备归属和选择，未测帧耗或每次遮挡后的实际像素。

```powershell
node tools/kyoto-living/wardrobe-check.cjs --locks --distinct --rites --yoke --parasols
node tools/kyoto-living/wardrobe-parasol.cjs --fleet --styles --back --candidate=r38 --city --json
node tools/kyoto-living/wardrobe-parasol.cjs --fleet --styles --back --candidate=r38 --lod --json
```

## 发际、分缝与折尾

[R27 近景记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r27/roots/report.json) 中 p0 与 hige-side 没选独立发件，沿用 N 的齐发际与尖鬓。q4 则属于原有朱绳高髻。R35 开启 `?locks` 时，选中原有五款仍沿用其发髻和发饰，并按分缝重建额前、耳前和后脑发束。未指定头具时男性补 `motodori` 折尾，男性 3 号脸或年满 56 岁补 `shiro` 低束，女性补 `maru`。手选清空仍显示 N 原发。发件归头部单槽，随第 6 号骨骼变换，发根和额前细丝沿用第 36 材质。关闭开关后，对照卸担版逐数组检查了 76 件三档数据及预设。

- [R35 CPU 对照](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/locks-r35/locks.json) 在中性表情下按发根着色位移与 8 种脸型拟合。三档五款共 14,520 次额前径向采样，发根与额头相距超过 4 毫米的样本由 2,229 降至 33。包含新增两款时，20,328 次里有 33 次向外超过 4 毫米，54 次向内超过 4 毫米，全距 −4.606 至 +4.365 毫米。此值描述贴合程度，不能直接推断漏光。七款各配首选脸型，共 24,192 条冠部射线均有遮挡，47,586 个耳侧采样未测出发片遮盖。
- 汗巾与三种笠下保留原发。宽度 0.955、1、1.089 三档头型，各测三档几何。原汗巾在窄头型检出 11 个突出点，最深 2.267 毫米。加密周向分段并放宽后，汗巾最小余量 1.331 毫米。四件 1,201,910 次抽样未见突出。兜巾、兜盔整头遮发，只核对互斥。未覆盖帽绳、全部三角形内部、表情与活动中的穿插。
- R35 城内开场 200 人里 5 人补独立发件，整城逻辑人口 1,705 人中 138 人补发件，其他既有槽位、货物与衣色不变。若按统一近、中、远档提交装具，三角形数分别增加 4.6%、6.2%、1.4% 与 10.5%、13.0%、4.8%。七款发件的顶点和索引共 4,601,424 字节，较原五款多 1,605,600 字节。以上不含基础身体和 N 发件，无法换算为实际帧耗。
- 复看 [R35 工坊近景](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r35/both/report.json) 中 p0、q0、hige-side、p4、q4、p6、p3、q3 及 [单独启用发型](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r35/locks/report.json) 的 p3、q4、p6。男款折尾和朱绳高髻已能区分收束方向，额前光带减弱。霜鬓的大块亮条、男女近似的尖鬓和 p6 眉上几缕钩状短丝仍需细化。
- [发丝第二版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/locks-b/locks.json) 将亮条拆成 44、12、0 根灰白丝，仅 `shiro` 近、中档增加 792、120 个三角形，总计多 84,672 字节。对三顶点平均染色亮度达到 0.43 的部分，近档单个三角形最短高的中位数由 2.185 降至 0.732 毫米，95 分位由 4.202 降至 2.648 毫米。此值只估算几何宽度，实际亮度随着色、朝向和镜头变化。低髻额前细丝相对发缘的最大下垂从 9.211 缩至 6.411 毫米。近档低髻、高髻、男折尾两鬓末梢的中位高度分别上移 8.384、5.642、5.060 毫米。原发际、冠部、耳侧与帽巾采样结果保持不变。人口和装束成本仍采用 R35 开场。复看 [R36 近景](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r36/roots/report.json) 的 p3、q4、p6，霜鬓白条已细化，高髻侧鬓收短，低髻额前仍可见数根钩状短丝。

```powershell
node tools/kyoto-living/wardrobe-locks.cjs --city --strands --json
node tools/kyoto-living/wardrobe-check.cjs --locks --distinct --rites --yoke
```

## 卸担、静置和回程

`?yoke` 只为已分配担具的脚夫编译 `poleRack`。原工坊挑担件、预设、R21030 竹笼和 R32 存档保持原状。杆身挂 64，后箩挂 66，前架挂 67，货物独用 65。后箩为空，前架托面局部中心 [.193, .760, .735] 米，架底 .436 米。装具三档 5,582、2,056、760 个三角形。托架与本人共用姿势，停放后渲染层只另绘制空担。担架不加入手选栏。卸下后按原有双手和交接路径提交同一货物，夜宿与睡眠屏蔽。开关关闭时保留原来双箩内的固定布团，作为对照。

- [初版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/yoke-a/yoke.json) 检出右腿穿入前托板、货件碰腿和躯干、斜撑与取货相撞。收短近侧板并上调悬架后，[第二版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/yoke-b/yoke.json) 仍有 24 个样本在向左抽出时碰索。另一条试验中木札袋圆底高于托面 0.147 毫米，初设的 0.1 毫米检查失败。保留原有物品网格，现逐档记录底面误差和检测向下穿透。托板缝隙也曾恰好对着中心探线，已移动竹片。
- [工作树](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/yoke-c/yoke.json) 及 [R34 内嵌版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/yoke-r34/yoke.json) 改用远侧横梁和中央双钩。按 6 种货、3 档、每种 13 步，托架向人一侧平提抽出时未测到边线穿插。为排除有意接触，离面测试抬高 0.5 毫米。六类货分别对 R10020 卸担动作采样 32 帧，共 192 帧，未再检出架与货、货与腿或躯干相交。卸担末端和起担首端的同一时刻对比，货物最大三点差由 39.12 毫米降至小于 0.001 毫米，12 个交界均如此。
- R34 按实际 11 人和各自开场货物重测 198 个姿势，6 名携木札等布包者在 1.9、2.0 秒右袖触货，R46311 在 3.1 秒终止姿势右袖触杆。其余原衣袖、前挂、行袴、腿和躯干样本没有检出交叉。手和握把之间有预期接触。身体与装备只测身体边线穿过装备表面，不能据此排除反向交叉、细节穿透和帧间问题。
- R34 路网回放 12 Hz，R10020 在 37.00 秒卸担，40.08 秒留空担进店，52.67 秒靛布交给老板，63.42 秒起空担，66.50 秒回到挑担姿态。11 人共 8,789 个身份时刻、66 次交接中采样，未检出装具所有权冲突。这里检查的是演员提交项和停放状态，镜头可见性、脚下地形与实绘批次数须另测。

```powershell
node tools/kyoto-living/wardrobe-check.cjs --distinct --rites --yoke
node tools/kyoto-living/wardrobe-yoke.cjs --candidate=r34 --contact --city --fleet --json
```

## 寺前短手珠与互礼

`wardrobe(human, distinct, rites)` 第三项开启时才编译独立的 `juzu`。渲染入口用 `?rites`，装配缓存加入 `a.rite?.kind`。诵念取 `chant`，工坊动作取 `诵念`。互礼不添手持物，原有颈珠、背负、预设、手选覆盖保留。交易、岗位、搬运、购买、灯笼、推车、救火和卧具优先。手珠只在诵念或显式选择时出现，收手后解除挂载。未模拟从衣内取出或收纳，不主张切换时视觉连续。

24 粒手珠绕线切向排布，主珠下接铜束与两股朱绦。左手提第 0 颗，右手捻顺时针第 3 颗。握持支点见 `part.pinch.hold` 和 `part.pinch.roll`，在 ik_hand_gun 局部坐标下为 [0, .37, 1.02] 和 [.031113, .37, 1.003891] 米。持珠半径 6.72 毫米，三档保持相同受力面，其他珠和绦穗逐档减面。近、中、远档分别 3,698、2,046、1,076 个三角形。三档原始索引和顶点共 390,864 字节。

- [初版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-a/rites.json) 远档右食指与目标珠表面最大径向差 2.839 毫米。两颗受力珠统一加密并扩大半径 0.12 毫米后，三档左手全程和右手拈动稳定段均为 0.167 至 0.702 毫米。三档共 4,032 条从珠心发出的射线命中曲面，另测 25 项装配状态。距离取原 N 各指内最接近目标珠心的顶点，沿其与珠心连线求到实际三角面的差值，单位为局部姿势毫米。没有直接求整片皮肤的最短距离。
- [第二版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-b/rites.json) 单向检查发现收手时手珠与袈裟、行袴各有两帧相交。[加密采样与双向检查](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-c/rites.json) 共 63 帧，袈裟 3 帧、行袴 5 帧，原衣袖和颈珠未命中。双向检查中手珠边按三角形重复计，交叉次数不能直接解释为独立穿插数。
- 城区以 R29 城市和现用 district 运行，天龙寺 R61902 于 6.133 秒进入诵念、21.967 秒恢复，475 次采样有手珠。祇园社 R60003 和 R60204 的 214 次互礼采样都为空手。模型接触试验另用 R61902 同身份的 15.8 秒手势和 10 秒工坊手势，在局部坐标系按 12 Hz 采样。时间因线路规划和相机而异。
- 传入 `--candidate=r30` 后直接从锁定候选取 wardrobe、livingRig 和 marketLife。原 N 体网格仍由本机 motion-bed.cjs 读取。[R30 实际候选](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-r30/rites.json) 同样保留上述收手缺陷。
- [翻腕版 c71c37d1](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-dm/rites.json) 改为手珠随左手从掌内翻出。行袴交叉消失，26 名有寺院终点的僧侣中仍有 20 人珠绦碰袈裟。[左肘外展版 f2cc1749](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/rites-em/rites.json) 保持同一手珠，26 人共 1,620 个近档姿势未检出颈珠、袈裟、行袴交叉。R61902 另测原衣袖和躯干衣料共 63 帧也未命中。姿势样本来自实际身份和诵念时长，覆盖动作前后各 0.8 秒内的 30 Hz 采样和若干中间时刻。各指对目标珠的最近顶点径向差，左侧 0.393、0.548 毫米，右侧稳定段 0.167 至 0.702 毫米。其余手指及珠间碰撞由动作端另查。

```powershell
node tools/kyoto-living/wardrobe-check.cjs --distinct --rites
node tools/kyoto-living/wardrobe-rites.cjs --city --json
node tools/kyoto-living/wardrobe-rites.cjs --candidate=r30 --city --json
node tools/kyoto-living/wardrobe-rites.cjs --city --travelers --json
```

## 四条人流与整城装束对照

通过 `?distinct` 开启稳定搭配。四条开场对照用 `?people=200&light=0` 和 `?people=200&light=0&distinct`，整城去掉 people。衣装选择只读取原有身份和固定职业，不读取当前任务、天气、时刻或货物。保留所有头具、发式、负载、体型、肤色、染色和预设编号。原有手选、指定预设、工坊动作、掌柜、甲胄、女性装扮、蓑衣与已经穿了外衣或长下装的人保持原方案。原来只有腰包或基础装的人可以增配晒布重领、生成麻脚绊。劳动者可以加短前挂，部分人复用行袴或短褂。行袴和前挂避开腰包，短褂避开背负。

对照锁定 R27 内嵌城市、模拟和原装束，替换项用同一帧同一批人的服装选择。R24 开场的相机、天气与时长直接取本机性能文件。每秒采一次，共 13 次。近处人员按水平视锥内、距眼位 20 米内的角色中心筛选，近邻要求两人相距 4 米以内。同一对人在不同采样时刻多次出现会重复计数。装配统计忽略工具和摆件，保守轮廓再忽略腰包、发型、胡须、鞋、脚绊和窄领。没有剔除遮挡或测试像素可见性。

|同身份对照|人数|增配人数|装配种数|保守轮廓种数|原躯干和下装|三档装具总三角数增幅|
|---|---:|---:|---:|---:|---:|---|
|四条压测|200|58|77→101|49→59|92→70|5.2% / 6.7% / 7.2%|
|四条压测开场 20 米内|40|16|33→36|30→33|21→15|8.4% / 10.9% / 11.7%|
|整城|1705|311|181→268|76→89|652→564|2.5% / 3.7% / 3.9%|
|整城流动者|947|311|144→228|69→82|472→384|4.7% / 6.8% / 7.1%|

三角数假设人人同档提交全部装具，包含工具，不含主体、剔除、多次绘制或实测帧耗时。新增三件三档总计 169,656 字节顶点和索引。四条 1,946 个近邻样本里，同装配 16→10，同保守轮廓 34→15。整城同机位 215 个近邻样本里，同装配 3→0，同保守轮廓仍为 3。主机复看重点为 R10070 前挂与重领、R10130 和 R10166 行袴、R10190 原装、R10000 脚绊和 R10012 重领。背后看 R10012 和 R10000 仍易相似。压测与真实整城职业占比不同，压测足轻武士密度不能推及全城。

首次重置两遍城市时，路径规划毫秒预算曾导致同一采样近邻数 67 与 68 不同。现对照逐帧共用模拟，并存下 CPU 计时读数。早期 [survey-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/survey-a/survey.json) 分开保留。正式 [survey-b 记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/survey-b/survey.json) 已按归档时钟回放并逐字节一致。带开关和关闭时均测试身份、手选、卧具和任务切换，增配者共核对 3,321 次任务切换。发现 R21030 在有卧具但休息权重尚为 0 时能重新挂上竹笼，已让卧具屏蔽优先。

[三档边线检查](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/survey-b/geometry.json) 检查正反两面边线与三角面的交叉。初版木箱在 0.25 秒穿过前挂 94 条边，收紧后 0.49 秒另有 46 条。调整大腿蒙皮权重后，每档 40 个连续搬箱采样没有再命中。头领、前挂及行袴与竹篓包袱未检出相交，新三件与白米、素绢、竹笼、青菜在给出、暂放和接收三帧未检出相交。腰包与前挂、行袴的负面对照仍命中 7,454 和 3,916 条边。该检查不覆盖所有肢体、原内衣和动作间帧，必须另看近景。

本机运行以下命令。首项可去掉 `--timing` 重新采样。发丝根新增负值只占近档 38 条额前发丝的末位，保留原来 0 和 1 语义。离线体积试算加了六级负值的精确回读。

```powershell
node tools/kyoto-living/wardrobe-survey.cjs --distinct --timing=ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/survey-b/survey.json
node tools/kyoto-living/wardrobe-distinct.cjs --json
node tools/kyoto-living/wardrobe-check.cjs
node tools/kyoto-living/wardrobe-scalp.cjs
node tools/kyoto-living/wardrobe-size.cjs
```

## 手持账簿、笔锋和袖肘

[旧工坊](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/p1/tailor/记账.jpg) 在侧向几乎只有一道白边。[R26 近景初版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r26/brush/hands7.jpg) 能看清纸面，但第二列压在竖线上，右手没有收住笔，左拇指有洞。[R26 商铺](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r26/shopbook/work12.jpg) 的掌柜右肘也穿过外衣。下列 [ledger-b 记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-b/manifest.json) 与 R27 的 wardrobe.js、motion.js、render.js、levels.js 同哈希，但记录使用 R24 静态街区和归档时工作树中的 district.js。因此 90 秒计数仅作为本轮 CPU 回放，不能外推为 R27 整城实拍统计。服装代码 SHA-256 为 `7ae0007e17d78e54551d6e8bf71094d1fbd279004b1f3a08e4cc9dbb00f3fbef`。

- 左手捧线装册，右手执竹笔。两半册板、侧边纸层、四处书线、折页、题签、印记和笔毫均为程序建模。册挂 ik_hand_l，笔挂 ik_hand_r。工坊“记账”7 秒一轮，1.45–5.45 秒写两列“入三十二文”，其余时段完成起落与开合。墨迹、笔尖和动作事件读取同一条 13 笔的手写路径。账面金额及“五月十日”“五月十一日”是**道具演示题字**，与模拟日期、店铺交易和库存无关。暂未做案上铺册、逐页翻阅或逐笔对账。
- [几何与轨迹](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-b/wardrobe-ledger.json) 在原衣物遮挡整数后记录 6 位开合和 9 位笔画进度。遮挡值 0–511 逐一遍历，共 16,777,216 种组合经 Float32 往返均一致。材质 45/46/47 在顶点阶段还原成纸张与织物，合页旋转包含法线。对同一版 13 笔几何，用早期 7 位进度和非线性显墨对照，近中远三档最大墨迹前缘距离从 2.236、4.257、10.218 mm 降至 0.444、0.444、0.422 mm。该值是沿每段中心线采样的 CPU 估计，屏幕深度精度和像素覆盖须另看实景。笔尖标记与轨迹的三档共 723 组采样最大偏差低于 0.0002 mm。活动笔画中心在 78 mm 纸面上，各档起笔前均藏于纸下，结束后全部可见。三档分别 2,936 / 1,379 / 599 三角，原始流合计 373,104 字节。
- 90 秒晴天 10:54 回放，十处固定工位中大商家、座、米铺、旅宿、绢铺、青物、铁匠铺、药铺实际出现持册动作。按 30 Hz、近景姿态累计 4,910 个持册样本，内含 88 个提前收册样本，1,533 个笔锋接触样本。轨迹对位最大差 0.000233 mm。18 段写完，4 段提前结束，观察终点另有 2 段未完。全城掌柜另按 1 Hz 查装配，339 位曾出现账册，不等于同时可见人数。
- [指尖](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-b/wardrobe-fingers.json) 仅封左右五指的末端环。检查原始网格、UV 末行、骨名、半径、关节权重和重复缝点，分别按四档实际抽稀的环追加 84 / 32 / 18 / 18 个三角，合计 1,824 字节索引。保留原点位、UV、材质 3、区域和权重，仅平滑 114 个末圈法线。十指末端四档共 1,320 条探针由全漏降为零。十动作 22,800 个三角测得最小面与顶点法线点积 0.972，未跨指连接。
- [内肘](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-b/wardrobe-elbow.json) 单独把完全藏于袖中的 594 个前臂顶点改为上臂、前臂过渡，不影响腕部、手掌和五指。四档 128 个手臂姿态中，朝前、朝后和外侧的 31,008 条探针未被袖子遮挡的次数从 4,048 降到 73。记账的 17,442 条从 3,626 降到零。其余 73 条来自提桶，55 条穿过袖口，18 条仍待目检。近肘后侧裁片与前臂边的相交从 1,243 降至零，前侧内褶从 817 降到 227。其他动作单列的前侧仍由 46 增至 64，不能据此宣称完全无穿插。
- 首次失败保留在 [竖线与墨迹重叠](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-lines/manifest.json)。[ledger-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-a/manifest.json) 在体积估算时因旧 4 位材质偏移不能容纳新编号而中止。现改用固定 16 项映射表，将空闲 40/41 的位置分配给 46/47，逐顶点反解原编号，只用于体积估算。原着色和实际上传仍走原始流。

复测用 `node tools/kyoto-living/wardrobe-ledger.cjs --city`、`node tools/kyoto-living/wardrobe-fingers.cjs`、`node tools/kyoto-living/wardrobe-elbow.cjs`。完整归档用 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --ledger`。

## 竹笼送取的实物连续性

后续[送货](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r22/pack/move8.jpg)及[取货离店](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r22/pack/move27.jpg)已由主代理实拍，均可辨识为有盖绑绳竹笼。

[旧街上实拍](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r19/pack/move4.jpg)、[送货进店](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r19/pack/move8.jpg)、[取货接手](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r19/pack/move27.jpg) 记录了同一份竹笼订单被表现成一担布和木箱的过程。脚夫的角色规则曾盖过在途货名，且竹笼未登记独立网格，进店后走了木箱兜底。当前版 [hamper-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/hamper-a/manifest.json) 的 wardrobe.js SHA-256 为 `8154af477c3d51378ce94607141f303e7476c1b6ff483409ca214cda8f3f8cdd`。

- 竹笼使用原有挑担竹材和绳材，重新排布为圆角矩形的编篾侧壁、盖、束边、双缚和扣结。实物编号为 `hamper`，握姿沿用 `crate`，绑在 ik_hand_gun，支承面低于中心 146 mm。首轮在途、街上、进门、暂放、交接、返程、短时采购与柜台展示都按同一货名取件。真实订单优先于工坊遗留手持选项。明确选择挑担动作及其他货物沿用原规则，其他货物出入店时仍可能切换挑担。
- [R21 路线回放](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/hamper-a/wardrobe-hamper.json) 加载 R21 静态布局和归档所列街区脚本，10:54 晴，目光位置跟随 R21030，30 Hz 共 96 秒。初始 1,705 人中有一位非车运的在途竹笼脚夫。2,881 次取样含第零帧，原本 762 次挑担和 795 次木箱都改成了竹笼，空手 1,324 次。29.80 秒向旅宿交货，73.93 秒从荒物铺取货，90.57 秒回到街上。两笔交易的 108 帧始终只归一方提交，含 11 帧由给方提交的柜台暂放。8 种状态分别存档再读，持物一致。
- 三档各测双侧 42 条射线，对应行走、柜台和直接递交三种握持深度，侧壁相对原木箱的偏差为 −0.965 至 +1.846 mm。各档另测 675 处底面和盖面，底面统一为 874 mm。[交易检查](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/hamper-a/wardrobe-exchange.json) 覆盖 32 项商品，1,536 组装配和 216 组双人世界坐标转换。后者最大顶点误差 0.000048 mm，所有商品中最大支承面偏差 0.147 mm。另在旧 r8deskb 布局作 90 秒交易回归，观察 492 对交易、480 对完成、24 对涉及竹笼。只检查几何、装配与状态连续性，未测每根手指穿插或 R22 实景。三档新增 7,728 / 2,868 / 744 三角，原始流增加 709,416 字节。

运行 `node tools/kyoto-living/wardrobe-hamper.cjs` 重放这一条路线。完整取证运行 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --hamper --exchange`。使用本地归档，不改旧证据。

## 发髻、胡须和围领贴合

[近景旧图](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r9d/portraits/q2.jpg) 可见发髻硬折、耳前粗线与围领顶下巴。[R20a 近景](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r20a/portraits/q2.jpg) 和 [高髻](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r20a/portraits/q4.jpg) 是迭代中间版，耳前横向贴图拉伸、前额短束锯齿仍明显。[comb-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-a/manifest.json) 保留与 R21 一致的 wardrobe.js，SHA-256 为 `92ed481b29ac4c5fdb7826f1290f5cde9b937cd649330992dc579cc6a78cfc05`。对照为 [R17 原版](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-before/manifest.json)。

- 沿用原来的五种发式和两种胡须编号。重新分配发际线、鬓角遮片和耳后发束，三种髻使用不同的扭转方向，新做弧梳、簪头、抹色和束带。胡须按上唇边缘改为分束生长。围领沿颈根回折，前低后高，内外收边插入原衣。八件合计三档原始流从 2,883,840 增为 3,482,688 字节。
- [头面接触](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-a/wardrobe-coiffure.json) 使用 8 种中性脸形，额前 14,520 处径向距离的平均绝对值从 4.788 降到 1.537 mm。向外露出超过 4 mm 的点从 6,860 降至 264，向内埋入超过 4 mm 的点从 5 增至 203，最深 5.196 mm。上唇 1,216 处胡根平均绝对间距从 2.050 降至 1.417 mm，最深 5.697 mm。未计说话、表情与个体头宽。
- 三档围领各用 13 个动作时间点、8 份脸形，探测下巴相交样本每档从 104 降到 0。外缘与原衣的交叉数均为零，内侧收边各有 202 / 130 / 80 条边压入原衣。[头顶与耳廓检查](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-a/wardrobe-scalp.json) 另用较早的 handoff-a 对照，当前版 17,280 条头顶射线无漏点，33,990 个耳廓采样均未被发壳遮挡。[卧具回归](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-a/wardrobe-bedding.json) 已适配 16 秒循环，261 组取样均保持地面挂点，使用完全铺开的席与固定枕面，不代表卷边过程。
- 原有检测拒绝新加入的枕头材质 44，失败记录留在 comb-before。现仅允许卧具枕面使用 44，另校验范围和 root 挂点。初版鬓束末端宽度归零引起退化面，现保留 0.6 mm 的束尖。早期灰须局部 UV 超出 1，已约束在束片内。后两项为开发时发现并修复的错误，未保留单独图像。

运行 `node tools/kyoto-living/wardrobe-coiffure.cjs` 核对当前源与 R17 贴合差别。完整取证用 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --coiffure --scalp --bedding`。上述 CPU 复测不替代整城实拍。

## 第十轮卧席、枕面与侧卧着装

旧版夜间 [掌柜跪坐](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r11clip/day/stage7.jpg) 和 [后室休息](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r11clip/day/stage9.jpg) 作为现场对照。新 [bedding-b 归档](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bedding-b/manifest.json) 对应 wardrobe.js 的 SHA-256 `7701e804e99444207385352362116aa0d025c8d635d9d2b760233646a26c1049`。用 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --bedding` 复跑。只核对卧具与穿戴可运行 `node tools/kyoto-living/wardrobe-bedding.cjs`。

- 复用 fixture 地面挂点。卧具绑定 root，骨盆下沉或平移时保持原位。人物实例的世界位置、朝向及地板高度须由场景保持稳定。工坊选“侧卧”，街区用 a.bedding 启用卧具，a.lying 只驱动动作。宽度 0.914 m，纵向从 −0.902 m 至 +0.942 m，局部 +Y 为枕端，均乘角色体宽系数。建议四边再留 8 至 10 cm。席面约 12 mm，枕心在 (0, 0.662) m，中心顶面 98 mm，纵向双裁片包边。高度乘角色身高系数。蔺草编纹、深色包边与麻色布枕由原生程序几何和现有织物着色构成，属于场景设计。
- 睡前卸下硬帽、漆梳与发簪、兵器、甲胄、背负、钱袋、披肩、外袖和草鞋，保留内衣、布袜、腰带及原有长裾或袴。手持栏清空。结束后恢复原装配，工坊手选卧席后改为坐凳动作或锻打也会恢复对应工作物件。盘坐仍然打盹，避免双腿直接扫出席外。30 套预设均核对装配和起身恢复，另通过 [2,100 组单件换装](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bedding-b/wardrobe-check.json)。
- [卧具接触记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bedding-b/wardrobe-bedding.json) 使用三档几何，工坊每 0.25 秒采样一次，另对正坐与盘坐各输入 11 个侧卧权重，共 213 组。root 均为单位矩阵。每档 4,232 条向下射线未发现低于 10 mm 的席面。衣物及头部按可见裁片并集、三种头宽与五种发式分别取样，逐顶点结果为局部坐标。重裾原始最低点为 −136.17 mm，席面补偿后最低 13 mm，横向摊开上限从 117.93 mm 减至 57.21 mm。5,157 个边缘附近低位采样点对席面的最小净距为 14.40 mm。正坐转卧中衣摆一度悬出席边，工坊全程 X 最低 −0.513 m，侧卧停稳后为 −0.418 m。所有低位点都在 13 mm 以上或恰好贴合。
- 枕面逐点比较用 2 mm 网格筛选，再按对应位置对卧具三角面发射射线。宽横髻压入枕面最深 30.06 mm，施加发束局部柔压后约 8.00 mm。所有组合低于枕面超过 12 mm 的采样点从 1,004 降到 0。窄头短发在远档仍有最多约 1.84 mm 间隙，保留复看。未包含面部个性形变、衣物自相交、室内净空、GPU 画面或世界坐标稳定性验收。
- [bedding-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bedding-a/) 的席纹 UV 纵坐标超出 0 至 1，紧凑编码试算中止。改为四段独立织纹后通过。卧具各档 2,370 / 804 / 222 顶点，3,358 / 1,134 / 274 个三角形。三档共增 301,704 字节，当前 70 件合计 13,353,948 字节。[紧凑格式估算](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bedding-b/wardrobe-size.json) 中卧具为 96,516 字节，线上绘制未切换编码。

## 第九轮台面验收与工位

归档 [inspect-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/inspect-a/) 对应装配源码 SHA-256 `5adee518e818038b5bea74811ed4643d8938ade8d8934872ba12d4bc6c973e85`，复跑 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --inspection`。旧 [米铺离场画面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/rice/depart.jpg) 中白米已摆上柜台，掌柜又在过道拿出第二个米俵。[青物离场画面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/greens/depart.jpg) 中也多了一筐芜菁。按 R10 记录中的活动和展示物名称、假定工作权重为 1 重新装配，旧记录有 7 次米袋重复及 12 次额外菜篮，新规则均为空手。该对照不重绘原画面。

已上柜的货物仍由 render.js 负责。验收时双手不挂工具，inspectionProp 和 inspectionBase 提供原物件与真实托底高度。工作台固定米斗、布卷和菜筐仍在原处。锻打只拿小槌，台面沿用店内已有砧板。研药保留手持药杵和药钵。工位或验收的动作优先于手持栏手选，其他服装槽保持。普通工作时也不再复制当前柜面商品的同款包装。

[90 秒记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/inspect-a/wardrobe-inspection.json) 使用 R10 静态碰撞、归档对应的日程与动作，晴天 10 时 54 分，米铺观察位，每秒 30 次。10 店共 27,000 个店主时刻，含柜面展示 4,840 次、手部验收 1,023 次、工位操作 5,211 次、走向工位 1,590 次。未出现相同包装重复挂载。另核对 240 组手持覆盖，抽查 1,243 帧蒙皮矩阵有限。白米 3 次、素绢 1 次、青菜 1 次、铁钉 2 次验收后结束。米铺首笔交接从第 20.50 秒到 22.30 秒，21.63 秒货物转入店主一侧，22.30 秒转为柜面绘制。掌柜第 22.63 至 27.43 秒空手验收，29.63 秒才拿出账册。该记录采用水平地面，未证明手掌接触精度、桌面遮挡和 GPU 显示效果。P1 的 24 个旧工作槽另在旧布局测量，与这里的固定工位任务区分。

## 第八轮固定背负与肩带

归档 [back-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/back-a/) 对应装配源码 SHA-256 `d6cbcce5a2a1b8382c462d525715c396144dea6bd7bf489a0ce72227b657f1cc`，复跑 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --carry --exchange`。R8b 青物店脚夫 R10040 在 [交接](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8b/greens/hands12.jpg) 时没有背篓，[交货后](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8b/greens/after.jpg) 和 [离店](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8b/greens/depart.jpg) 又有背篓。旧逻辑每逢手持货物、交易或采购状态切换就隐藏背负。本轮按固定岗位、衣着和手选配置确定，常规脚夫全程背空筐，挑担者与车夫固定不背篓。背负不再随交货、购货、回家、提灯和恢复存档切换。R10 的 [交接](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/greens/hands12.jpg) 和 [交货后](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/greens/after.jpg) 已可见持续背篓，R10 装配哈希为 `6a63a15a881c4261f57825252a979a6f8faf45effdc2f06dd5275ea026693b8a`，该实拍不能替代 back-a 的末版肩带视觉核验。

- [固定背负测试](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/back-a/wardrobe-carry.json) 覆盖 1,705 名角色，123 人背竹篓、177 人背包袱、31 人披蓑衣。25,575 组身份状态与 2,250 组换装覆盖均保持背负一致。青物店视角整城 60 秒，4,397 个初始或变化状态，按同一序列比较 lantern-b 和本轮，背负变化次数从 159 降到 0。交接三阶段分别保留默认、指定包袱、清空背负读档，9 次均继续运行 3 秒并完成交接。另有 15,336 次旁人读档装配核对。90 秒交接回归共 26,651 对装配，含 4,448 人次背篓、3,803 人次包袱和 1,629 人次蓑衣，手持货物始终只有一件。
- [旧肩带](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/back-a/wardrobe-carry-before.json) 与 [改后](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/back-a/wardrobe-carry-after.json) 比较。将绕过袖筒的旧肩带分接前后腰带，背部贴合曲面筐壁，减少端头在筐内露出。按 R8b 原 107 个交接事件的角色位置与柜台挂点、当次动作和身材回放。另取提灯等六种活动各 12 个相位。179 次姿态对竹篓和包袱分别强制试穿，每件肩带对袖子的边线命中 1,866 次降至 0，对钱袋绳环 90 次降至 0。两件各有 12,172 次腰带连接、276 次衣身接触，刚性载荷对衣身边线命中为 0。接触总数上升，保留的是固定连接区的相交。未测所有配饰间碰撞、柜台环境穿插或低档动态布料。

## 第七轮巡夜提灯

归档 [lantern-b](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-b/) 的装配源码 SHA-256 为 `abbf88d7e93399c654a87f6c3945168d568a898257c07d87b84666a7291c58db`。前次 [lantern-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-a/) 在运行中遇到 motion.js 变动，末尾哈希校验失败，原文件保留。下方数字全部取自第二次。复跑命令为 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --lantern --scalp --exchange`。

- 巡夜、报更、查铺等由日程请求提灯。交接、货物、购物、推车、救火和劳动工具优先。保留原本背负的弓枪与腰刀。提灯共用木桶的持握坐标 [0.264, 0.069, 0.739] m 和 ik_hand_gun，握杆下方 285 mm 为光心。纸面 part 42、内芯 part 43，另含竹肋、暗菱纹、上下漆框和金属提梁。灯芯置于纸内，纸面显光由渲染器控制。以 `ward.lanternLight(a,a.palette)` 取得光心世界坐标，未持灯时返回 null。
- [提灯数据](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-b/wardrobe-lantern.json) 覆盖六类动作、三种身材、三个装配档，各抽 90 个时刻。4,860 次检查中，光心与蒙皮纸面顶点平均位置的最大距离低于 0.000008 mm，离脚底平面最低约 543 mm。去除 UV 重合的封口列后计算顶点均值。数据为 CPU 双精度计算，不能用作实际 GPU 精度声明。
- r8deskb 城图静态碰撞、当次日程和水平地面，21.30、0.22、4.10 和 10.90 为游戏十进制小时，第三场有雨。每场独立重置并运行 20 秒、每秒 30 次。前三场分别有 33,496、34,488、33,641 次角色持灯请求，均装配提灯，白天请求为零。三场各覆盖 130 名曾经持灯的角色，其中 18 名有夜巡排班，另含在途旅人，人数未按相机和时刻过滤。无同时持水桶或交易包裹的情况。未测试坡地、明暗效果、投影和实际画面。
- [体积记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-b/wardrobe-size.json) 中灯笼 L0 至 L2 分别 3,294、1,142、398 个三角形，缓冲 203,328、77,496、26,160 字节。全库 69 件、30 套，单件换装 2,070 次。合计全精度几何 13,053,300 字节。CPU 试编码 4,149,610 字节，不含 N 人物、场景和其他共享资源。
- [交接回归](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-b/wardrobe-exchange.json) 使用本轮日程与动作，90 秒内见 502 笔，其中 488 笔走完全程，26,717 个双方同帧样本包含 198 个柜面暂放，全部单件。采购或取货完结的 443 笔出柜首帧仍持同一商品。姿势比对最大托底偏差仍为 0.147 mm。与第五轮渲染和调度依赖不同，按各自 manifest 区分。

## 第六轮发际与耳廓

复看 [R3 横髻](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/portraits/q2.jpg)、[R3 高髻](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/portraits/q4.jpg)、[R4 高髻背面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r4/suits/akane2.jpg) 与 [低髻侧面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r4/suits/ume1.jpg)，耳后旧发片遮住耳廓，颈后平切并伸出。沿用五种发式、头骨、肤色、簪和发髻。按 N 头部与双耳的实测范围重画耳后弧线、后颈双尖与短鬓。主发片第一圈在原 18 浮点流的 lid.z 存 1，第二圈及其他发束为 0。仅 part 36 读取该值作发根过渡，不允许按眨眼位移。压缩试算复用刚性发片的空骨权重，实际上传格式不变。

归档 [nape-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/nape-a/) 的 wardrobe.js SHA-256 为 `07a03aa4d5486fcdd449707946e7d720bc24430ff7590c4c0cc4f6ddd113394f`。[实测数据](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/nape-a/wardrobe-scalp.json) 对照 handoff-a。同一 N 中性头部、五发式、三档共 3,360 个后颈发根位置，发片与头表面平均绝对径向差从 29.67 mm 降到 1.76 mm，当前范围 −1.48 至 4.99 mm。耳廓每毫米侧投 33,990 个方向，外层发片先于耳廓命中的次数从 11,841 降到 0。冠顶 17,280 条射线在合并内层头部后无穿透。发根过渡宽 4.69 至 7.67 mm。三档相对前版新增 3,480、580、55 个三角形，均为五款合计。运行 `node tools/kyoto-living/wardrobe-scalp.cjs` 或在归档命令追加 `--scalp`。未覆盖面部表情形变、耳部纹理和 GPU 阴影。零遮耳只反映该投影网格。

## 第五轮交接货物

归档 [handoff-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/handoff-a/) 含源码、哈希和 [原始交接记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/handoff-a/wardrobe-exchange.json)。装配源码 SHA-256 为 `00ac596112b97f104ff572449f877837ecb22a672331aab2904293f22b194af7`。用 `node tools/kyoto-living/wardrobe-exchange.cjs` 复跑或 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --exchange` 保留快照。前置对照使用 Q4 简化的室内路线，未能重现新柜台摆放，原检查因柜面采样不足失败。改用 district-map.cjs 读取 r8deskb 的静态碰撞、门道与货柜布局，配当次 district.js、motion.js 和本地导航模块。并行调度修改期间的初跑为 479 笔，以下引用落盘时复跑的 481 笔。

沿用三个 LOD 原有的五款货物和 ik_hand_gun 绑定。双方读取同一件商品对应的 exchangeProp、exchangeTool 和 exchangeBase。以握持参考点 [0, .37, 1.02] m 为准，木箱、米俵、绢卷、布包和菜筐的托底分别低 146、151、100、107、120 mm。交接中忽略工作工具、手工覆盖和背包背篓。给方负责暂放阶段的模型，成交时收方接管。无柜台时跳过暂放。城中脚夫在街上保留挑担，在店内及交易中改为双手捧货。采购者短时携物由 purchaseItem 指示，不引发再次送货。工坊单人演示和玩家交易保留原入口。

- 合成检查覆盖 32 种在售商品，含 1,536 组双方持物互斥，15 个几何层级共 7,359 个索引引用的不同顶点。两端体型、站高和朝向不同的 180 组静置/切换姿势，逐点比对共 88,308 次，最远分离 0.000048 mm，最大托底误差 0.147 mm。
- 以米铺内观察者视角、晴天 10 时 54 分、每秒 30 次运行 90 秒。观察到 481 笔独立交接，含 439 次采购、39 次送货和 3 次取货。467 笔直接交付、14 笔有柜台。25,482 次双方同帧装配含 154 次柜面暂放，全部恰好有一件。466 笔在窗口内走完全程，427 笔采购或取货的出柜首帧仍保留同一商品。R10000 白米送货处于第 20.40 至 22.17 秒，21.17 秒上柜，21.53 秒转归掌柜。时间为采样帧首末。
- 该检查采用平地站高。单件归属只核对装配提交和挂点，未涵盖手指穿插、真实地形、逐像素可见度和玩家第一人称交付。CPU 的握持位置误差不包含 GPU 大世界坐标精度。

## 第四轮商户、町人与坐姿

最新服装源码对应 [bias-c2](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-c2/)，末轮数字与实拍版本区别见本节末尾。下列主表记录 R3 所用的 bias-b。

2026-12-29 复看 Q4 的 [街道](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q4/profile/moving.jpg)、[后背](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q4/dusk/settling.jpg)、[绢铺](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q4/work/hands3.jpg) 和 [打盹](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q4/sit/pose17.jpg)。角色染色已有差异，行人的上衣长度、裸露的灯笼裤、腰带及头顶布结仍成组重复。Q4 为调整前的实景。第四轮新增的衣件仍须逐套实机复看。

沿用 N 衣身、旧骨架、16 个槽和预设 0 至 23。用几何裁片添加长羽织 haori、短褂 hifu、披巾 katakake、斜衽重裾 kasane。长短褂从腰间的侧缝分出袖笼，后片在中缝把两腿的影响减至零，长羽织在近中档保留背纹。披巾跟随肩部抬升，重裾的左衽跨过前中线，连同内层保留到远档。新增预设按顺序为 nando、kuri、susuki、ai、koke、akane。街上角色按固定身份值、年龄和职业选取款式。49 岁起减少垂袖是本次造型选择，手选预设不受影响。这些为自制款式，没有使用外部人物原件。

运行 `node tools/kyoto-living/wardrobe-audit.cjs 新目录名 --shops --p1 --belt --fold`，将新目录名换为未用过的小写英文、数字或短横线组合。原始数据见 [初稿 bias-a](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-a/) 和 [修订 bias-b](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-b/)。修订版 wardrobe.js 的 SHA-256 为 `f48a0f7cc48fbd4cc56b48c72e1a70ed9bdeb8fa59a61e98231bf1ee4d3a80c0`。每个目录的 manifest.json 列出生成时依赖。全量 30 套与 68 件共 2,040 次换装，八店 24 个工作动作都有对应物，原 24 套的序号保持一致。

### 同居民集的重复情况与开销

[对照脚本](wardrobe-fold.cjs) 在 Q4 同一布局上用当次 district.js 重置后取 1,364 名角色，两侧分别以 counter-belt 版和当次版本装配。单套身份按部件 ID 排序，忽略染色、面容、手持物和部件遍历顺序。重复对数为同套任意两人组合之和。总引用与三角形是假设所有人都在同一档，不包含 N 身体与脸，也不等同街头可见数、绘制调用、包体或显存。

|口径|第三轮|第四轮修订|
|---|---:|---:|
|不同装配数|73|154|
|单套最大人数|218|54|
|同套角色对数|65,126|15,785|
|随身件引用次数|4,412|3,848|
|所有人都用 L0 的三角形|10,324,476|9,766,578|
|所有人都用 L1 的三角形|3,833,631|3,496,227|
|所有人都用 L2 的三角形|1,812,654|1,470,345|

独立生成器为 68,327 字节，单文件 gzip 28,544 字节。68 件共享几何的三档顶点与索引分别占 7,768,800、3,274,308、1,420,644 字节，合计 12,463,752 字节，比第三轮增加 1,012,800 字节。试编码 3,961,108 字节，运行时仍按全精度提交。更多搭配可能增加分批绘制次数，需另看真实帧率。

### 接触、漏片与限制

- [折叠验证](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-b/wardrobe-fold.json) 与 motion-repose.cjs 相同的 101 个时刻，含落座和重新起身。两个角色、正坐、盘坐、打盹、行走、奔跑、蹲下、坐下共七种动作，八件下装、足具和披挂各取三档。32,531,898 次顶点采样中原始负高度 401,323 次，包含足底浮点级微差。重裾正坐最低 −151.209 mm，长羽织盘坐最低 −132 mm。按 wardrobeDrapeGLSL 的 CPU 对应计算后负高度 0 次，二者最低均为 3 mm。修正基于实际蒙皮高度，在局部空间增加褶皱和水平展开，足底限制在局部零平面。未测非平整地面、布片互碰、法线、实时 GPU 浮点误差及视觉突跳。
- 两种外衣的三档后缝共 136 对位置、颜色与权重抽查一致。60,480 条覆盖射线在组合内层后没有射穿空白。三款下装与两种腰带共 152,064 个方向样本中，源三角形上沿超过 940 mm 的上部外翻为零。腿部抬高时的下方交叠仍保留在 [腰带记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-b/wardrobe-belt-current.json)。
- 披巾初稿对 N 底衣的边线交叠 4,112 / 45,475，修订后 182 / 45,475，剩余 5 帧在衣袖处。修订后长羽织 869 / 90,625，短褂 795 / 81,750，重裾 3,454 / 186,300。统计包含正常贴合，各件单独测试时 N 足袋和绳结依然可见。初稿和修订间 motion.js 也有变化，不能将比值改变全部归因于裁片。后续应优先复看座与大商家的袖笼、药铺披巾、绢铺斜衽、旅宿长裾，以及六款新装正侧背、行礼、步行、正坐与盘坐。未按这些画面完成最终美术验收。

### R2 与 R3 实拍复看

核对 [R2 来源](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r2/sources.json) 与 [R3 来源](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/sources.json)。R2 的 wardrobe.js 为 `39d72cb3d1f010fc01e0f8a5d4839f5cb6e3be57680ef1140fe9df841f72b704`，已有第二次袖笼和披巾修改，早于修订后缝。R3 的衣件对应 bias-b。两轮 [R2 工坊](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r2/suits/) 和 [R3 工坊](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/) 各 36 张均已逐张复看，分辨率 1280 × 720，MSAA 4。每套 0、1、2、step 分别为正面、侧面、背面与迈步，另各有两套的正坐和盘坐双视角。不同截帧的光影、面部与动作细节也会变化，不作逐像素等效声明。

|机位|R2 观察|R3 观察与余项|
|---|---|---|
|nando 四面|前襟系绳和双层门襟清晰，[后中缝下缘](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r2/suits/nando2.jpg) 左右有台阶|[背面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/nando2.jpg) 中缝和金边接齐，圆纹清晰。步行时门襟随抬腿打开，腰侧收得较急|
|kuri 四面|栗色短褂可见黑色门襟与细缘，背面有同样的错边|短褂转为橄榄调，中缝连续，袖根仍显鼓|
|akane 四面|与 kuri 同为栗色短褂，搭配短行袴|[背面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/akane2.jpg) 已呈朱色，与短袴分层更清晰。正面右下角仍有窄暗线|
|susuki 与 koke 各四面|披巾和钱袋、宽带均可分辨，前后悬出胸背，肩尖上翘|[侧面](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/susuki1.jpg) 仍偏硬。koke 的背带结偏方，未改带结|
|ai 四面与四张坐姿|斜衽清晰，下角几乎与底缘相接，正坐侧面膝盖前方有尖折|[迈步](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/aistep.jpg) 时门襟随腿弯曲，正坐仍见尖折，[盘坐](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/ai盘坐side.jpg) 时可见足袋与内衬|
|ume 四面与四张坐姿|梅染衣身、袖缘和下摆颜色连续，盘坐时足袋上方出现深色内衬|[盘坐](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r3/suits/ume盘坐.jpg) 开口仍比 ai 大，下摆正坐有棱角，修正地面并不能模拟完整布料碰撞|

另抽查 R2 shops 的 hands1、2、3、5、6。大商家包裹、绢铺绢卷和旅宿被褥清晰。座和药铺两张手中空着，[报告](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r2/shops/report.json) 中对应工作权重为 0.269 和 0.350，均低于 0.4 持物阈值。故岗位映射 24 / 24 不能推定每张工作截图都有持物。

### 末轮披巾与重裾

R3 后仅调整 katakake、kasane。披巾边缘按前后垂坠量向内弯，压边沿实际裁片插值。重裾增加斜向褶、卷边、较高的下角与暗红反衬。第一轮 [bias-c](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-c/) 运行途中 motion.js 从 ffea0a89 变为 adff5c4f，末尾摘要核对失败，保留该目录并排除该次数据。重新运行的 [bias-c2](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bias-c2/manifest.json) 通过前后源码核对，wardrobe.js 为 `648a52a1f93e8d826098bd8d30ae1a27ee154e53adf21923dd244a71ee40e190`。

- 30 套、68 件、2,040 次换装与居民组合数保持不变。三档随身件总三角形分别为 9,779,578、3,504,547、1,470,345。三档共享几何合计 12,487,056 字节，比 bias-b 多 23,304 字节，额外开销全在 L0 和 L1。预热编译的生成器为 69,544 字节，单文件 gzip 29,078 字节。
- 32,912,264 次模拟蒙皮顶点采样的负高度由 426,524 次降至零，重裾正坐原始最低 −148.165 mm，折叠后为 3 mm。组合覆盖抽测 60,480 条射线无穿空。披巾边线与袖子交叠为 220 / 45,475，较 bias-b 多 38 条，分布在 8 帧。重裾为 3,626 / 194,950，单件探测包含未隐藏的 N 足袋和腰绳。上述均为 CPU 统计。R2 与 R3 画面不包含本次改动。

## 第三轮柜台和持物

2026-12-29 本机第三轮保留 [Q2 岗位](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/counter-q2/)、[货物更新](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/counter-cargo/) 和 [腰带复测](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/counter-belt/)。最后一组的 wardrobe.js 摘要为 `533da965ca1573cf91d0e7acf7393eca4740c25a036b5e215c4a66ae09e12197`。新建目录运行，历史目录均不可覆盖。

```powershell
node tools/kyoto-living/wardrobe-shops.cjs
node tools/kyoto-living/wardrobe-sight.cjs
node tools/kyoto-living/wardrobe-belt.cjs --earlier
node tools/kyoto-living/wardrobe-belt.cjs
node tools/kyoto-living/wardrobe-audit.cjs ('shop-' + (Get-Date -Format yyyyMMddHHmmss)) --shops --p1 --belt
```

岗位表中的三列对应 district.js 三段轮班。店铺动画和道具布置均沿用 68 骨，木札、盘碟、药包挂手骨，双手包裹、竹筐和寝具挂 ik_hand_gun。复用动作的通道见 `suit.tool`，实际物件编号见 `suit.prop` 和 `suit.selected.tool`。动作根据 `a.suit.prop` 补拭布、托盘倾斜、检视扇骨与绢样。木札已由单层改为三层。普通衣袖新增随绑定姿势走的织纹，米俵增加纵绳与绳结，包裹上盖改为平面投影。

|铺面|岗位一|岗位二|岗位三|
|---|---|---|---|
|米铺|核斗持米斗|点米袋托米俵|记账持账簿和笔|
|座|验货看木札|翻检账册|点数持铜钱木盘|
|大商家|称量持钱盘|核账持账簿和笔|检查系绳包裹|
|绢铺|展绢托三卷|理布托三卷|验色看三色绢样|
|纸扇铺|检竹扇骨|理纸看扇面|收折扇|
|药铺|研药用钵杵|分拣持草药盘|包药持纸包|
|旅宿|拭台用麻布|整理折被|登记持账簿和笔|
|青物|分拣持芜菁笼|理菜托竹筐|称量持芜菁笼|
|马店另测|理鞍持革缰|备料托草俵|查缰绳|

- [岗位与交易测试](wardrobe-shops.cjs) 核验 N1、P1 整城页面中实际 handTool 的固定 SHA-256，再比较同一任务表。正常工作时八店从 14/24 岗持物改到 24/24。N1 十张 counter 摄于招呼状态，日志中 greet 均大于 0.999。问候有意空手。当前规则在 work 大于 0.4 且 greet 不超过 0.1 才持作业工具。高于 0.03 的 restWeight 自动收起，保留搬运状态。
- 按 P1 铺面在 Node 调用当前 district.js，地面取平、无水。180 秒内 60 秒时见 23 岗，120 秒时见 24 岗。八次购买、一次取货、一次送达走实际 trade 与 tick，记录问候、交接包络、扣账和复工。采购和取货时由柜主持物，送货由来客持物，成交清除方向。最后一次重放中八店与马店共取得 92 个有方向的 NPC 交接时刻，送货 32、采购 60，均为单端持物。这里统计帧数，当次未采到 NPC 取货。送货人的货种优先于编号回退，白米用俵，素绢用卷，青菜用筐，小件装包裹，易碎器皿用箱。推车空手，指定脚夫保留担具。
- [手持遮挡](wardrobe-sight.cjs) 用 27 岗、五个动作时相、三机位，合计 405 组。机位距参考人 2.4 m，高 1.58 m，正面及左右约 39.5°。26×26 射线按各物件投影范围采样。在命中物件的射线中，自身未挡住的最低比例为正面约 81%，侧面 70%。包含当前衣层与原头壳，排除其他人、店内陈列、HUD、表情与头发透明，不代表屏幕读图率。单独的岗位动作检查另取 324 个姿态。
- [腰带对照](wardrobe-belt.cjs) 针对 Q3 旅宿背面，裙顶收进腰带后跟随腰椎。两件下装、两款腰带、四档索引、33 个姿态，共 101,376 条配对射线。来自 940 mm 上方裁片的遮挡从 19,831 降至 0。原先 182 条未能同时打到两层，改后 0。保留 718 条奔跑或坐姿时下层抬腿遮挡，最高来自原高 868 mm 的裁片。视线重叠不能直接判为几何相交。
- 末版 16 槽 64 件，24 套和单件共 1,536 组替换。三档顶点依次为 82,059、33,736、14,983，三角形 107,500、43,571、18,507。合计 11,450,952 字节，离线试编码 3,633,028 字节。24 套基本衣装共享 35 件共 8,648,064 字节，不计按状态启用的道具。旧轮次的数字均按当时版本保留。
- 逐张复看 N1 的 counter0 至 9、Q2 的 task0 至 9、Q3 的 task0 至 8。Q2 的多张手部低于画面，Q3 看清了包裹、绢样、扇骨、研药、芜菁与草料，另有店主背向走动。见 [Q3 纸扇](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q3/work/task4.jpg)、[Q3 青物](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q3/work/task7.jpg)、[待修腰带原图](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q3/work/task6.jpg)。Q3 的衣装哈希为 74e849f9 开头。后续米俵、包裹、草编和腰带改动需按新哈希复拍。衣物、腕部与器具仍有接触或穿插。交接在状态切换时换件，未制作连续道具从手移到柜面的物理过程。拭台无柜面碰撞求解，绢卷并未真实展开，称量也没有称重模拟。

## 第二轮衣形与织纹

2026-12-29 22:22 本机研究。第一轮数据保留在后文。第二轮基线是 [weave-p1](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/weave-p1/)，针对 P1 实拍的修订记录见 [weave-p2](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/weave-p2/)。P2 是分件归档名，不等于同名整城构建。命令为 `node tools/kyoto-living/wardrobe-audit.cjs 场次 --p1`，其中场次替换为未用过的小写英文字母、连字符、数字组合。额外参数调用本机首轮 P1 模块，严格校验 SHA-256 后与当前动作共用，仅复测米铺、革围裙和竹篓。

- [衣形](wardrobe.js) 的 `wardrobeTailor(vertices,input.pieces,2)` 在解码 N 身体后执行一次。保留顶点、索引、UV、分件和双骨权重，按版片位置调整交领、衣襟、腰部压褶、肘窝与卷边，再用有限差分重算法线。追加长袖按同一层的插值轨迹缝两道袖缘。长裾与行袴按真实高度分配织纹。改造开关只针对 N 基础身体。
- [织物](wardrobe-material.cjs) 套在原有 material.cjs 输出外层。0 返回原始代码，1 使用交领与织纹采样修正，2 再叠加领边明线、下摆青海波纹及近景法线扰动，不加贴图。整城 P1 查询参数 `plainCloth` 同时关闭织物和 N 衣形，保留该版所有附加件。P1 已见 Chrome 实机图，其他版由整城主线单独评审。
- [接缝对照](wardrobe-seams.cjs) 解码真实 N 页面，10 个姿态、4 档索引合计 42,240 对射线。P1 衣片前后同缝偏差小于百万分之一毫米，未新增未命中，刚性探针未中外衣从 128 降到 127。下摆 123 条均命中原裤片，锻打右肩 4 条经领口打到头颈。另按真实衣片中心重测，保留全部差异。该项不含面部变体、alpha、所有帧或独立部件穿插。垂袖和两种长下装另用三档 50,400 条替换件覆盖探针一并检查。
- 工坊专用矮凳和方砧在 fixture 槽，绑 root，显式坐下、起身和锻打启用。坐面 389 mm，砧面 963 mm。木桶改挂 ik_hand_gun。第二轮 16 槽、51 件、24 套，1,224 组换装，216 个工具姿态样本。P2 共 10,112,376 字节，试编码 3,209,660 字节，24 套引用 35 件合计 8,569,536 字节。统计口径同下，未使用试编码。
- P1 复看米铺和梅染的 weave、sleeve、front 等画面，见 [米铺腰带遮挡](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/p1/tailor/rice-weave.jpg)、[垂袖滚边](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/p1/tailor/ume-sleeve.jpg)、[竹篓离背](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/p1/tailor/porter-side.jpg)。P2 修正系带后，按相同 25 帧比较，前挂上沿被自身遮挡从 750/1,150 降至 0/1,150，革围裙保持 0/1,150。竹篓向前 14 至 16 mm，补竹框与双垫。下垫中线至背部测距约 4 至 21 mm，上垫约 7 至 11 mm。L0 篓身和背垫未检出交叉，腋下背带仍在 21 帧与袖相交，需结合动画检查。蓑衣、肩胴、腰袋和手指交叠仍保留在记录中。P1 近景男性袖口内沿偏暗，方袖纹理在肩部拉伸，工具及基础布料后续再查。

## 第一轮

2026-12-29 22:05，0.27.0 本机独立研究。入口是 [wardrobe.js](wardrobe.js)，与 [motion.js](motion.js)、[render.js](render.js) 和 [fitting.js](fitting.js) 共用。旧 R20 不改。新加部件由几何程序、尺寸和配色生成，沿用 N 的 68 骨、衣装、脸部、发丝和地图光照。未引入其他游戏的着装模型、图像或动作，未发布。美术待评审。

## 运行和复查

从 Astra 根目录运行。基础装配与体积统计只需要仓库工具和 Node。衣片接触、覆盖与归档命令依赖本机 R20 的 N 版、cut-m.cjs 与 workwear.png。输出目录已存在就拒绝写入。

```powershell
node tools/kyoto-living/wardrobe-check.cjs
node tools/kyoto-living/wardrobe-size.cjs --bench
node tools/kyoto-living/wardrobe-contact.cjs
node tools/kyoto-living/wardrobe-coverage.cjs
node tools/kyoto-living/wardrobe-audit.cjs ('repeat-' + (Get-Date -Format yyyyMMddHHmmss))
```

[最终检查原件](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/checked/) 保存每档每件及 24 套的体积和增量、手持和换装断言、相交分解、覆盖探针、版本摘要与本轮工具快照。上级的 first、layers、armor-tools、porters 保留前几轮的探针或失败数据。不同轮次的动作、三角形和探针有变化，不据接触条数直接推算美术改善百分比。

主会话负责 Chrome 实测。工坊建议依次看米铺核斗、绢铺展布、药铺研药、纸扇铺展扇、脚夫挑担、武士行礼与奔跑。女性町人的正面、侧面、背面和移动要检查发际线、腰带、袖口、步幅和足袜。切换手甲与长袖、长裾与胫甲、漆面与胡须、背篓与和弓，查看冲突提示。带回四条后再查光照、阴影、倒影和转身。i/fit 是较早的实机评审，曾见发束高光过宽、梅染袖缘断续，之后调整发束、袖缘和衬里。最终脚本检查没有替代同版本整城复拍。

## 装配规则

- 8 类职业各 3 套，15 个槽位共 49 件，单件 3 级。主身体远处第 4 档复用配件第 3 档。所有部件以 mm 编写、m 上传，+Y 向前、Z 向上。全精度每顶点 18 个浮点数，两骨权重和为 1。共用一套矩阵纹理，箱袋、绢卷与扁担用 ik_hand_gun，挑担两箩分挂 ik_hand_l/r。
- 角色按职业、性别和稳定编号派装。读取真实业务对象的类型和 special，只对八家重点商户定制。米铺穿前挂，座配围领和短发，大商家配短尾和灰髭，绢铺用梅染与垂袖，纸扇铺有编绳袋，药铺戴白头巾，旅宿配高髻，青物用横髻和浅色足袋。对照真实铺面位置核对过八种不同组合。身份与商户持久性由 district.js 负责。玩家的工坊指定套装优先。
- dress(a,overrides) 按槽名覆盖，空字符串卸下。返回的 suppressed 给界面提示。角色的 outfit、overrides、活动、角色资料变化时刷新 suitKey。a.handTool 取返回的 tool 后再采样骨架。推车优先，店主迎客暂停常规持物，脚夫 R10020 搬运时使用扁担。
- 参照 [衣装图鉴](../../docs/costume-atlas.md) 所列织丰按槽、头具遮发与整体区域覆盖，核看 Taikou 兵种表、LivingWorldNpcs 的普通士兵拆件和后颈重复处理。仁王一代普通足轻研究中的 a10_0802 不据总面数判定单件成本。二代人物分析中衣下可能没有连续皮肤，不能假设去掉衣片仍有完整躯体。以上均只读。
- N 有 42 张独立衣片。保留原始顶点编号，用区域索引整片遮蔽。掩码位 1 钱袋、2 结绳、4 腰带、8 裤片、16 草鞋绳、32 鞋底与足袋、64 小袖躯干、128 袖、256 下摆。64 保留给将来的封闭上衣。头发、胡须独立遮蔽。身前后与领子始终保留。没有制作可独立脱去衣装的身体或完整内衣层。

## 最终技术数据

基础检查通过 1,176 组预设与单件组合，12 类手持共 216 个姿态样本。技术断言含位置有限性、法线长度、骨索引、权重范围、单槽互斥、恢复原件及角色职业匹配。范围见 [装配测试](wardrobe-check.cjs)。

|附加几何|顶点|三角形|全精度字节|试编码字节|减量|
|---|---:|---:|---:|---:|---:|
|L0|70,092|92,640|6,158,304|1,957,680|68.21%|
|L1|27,825|36,514|2,441,568|775,584|68.23%|
|L2|10,641|13,777|931,476|295,482|68.28%|
|合计|108,558|142,931|9,531,348|3,028,746|68.22%|

- 本表仅算部件顶点与索引。24 套常规装束合计 75 次引用，按件、按档共享 35 个不同部件共 8,134,656 字节。假设按套复制为 15,370,344 字节。其他件按职业、动作或手选启用。单套增量按目录先后首次引用计，详见 [逐件表](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/checked/wardrobe-size.json) 的 parts、presets、newParts、increment。单一装束选择 JSON 字节只是引用示例。
- 实际内嵌的是生成器。独立 wardrobe.js 43,031 字节，独立 gzip 18,237 字节。解码后几何串联 gzip 3,430,395 字节，试编码串联 gzip 1,765,109 字节，两项仅作诊断。真实总包另计 N 主体、脸、贴图、骨架、动作、渲染、浏览器和全城依赖。解码总和与驱动显存分开核查。
- [离线量化](wardrobe-size.cjs) 按 20 字节顶点和 16 位索引写入，回读量化属性检查误差。位置有符号 16 位，1/8192 米，法线三分量各 8 位，材料 4 位，UV 各 16 位，两骨各 8 位，权重 12 位，sRGB 各 8 位。九组姿态采样最大静态误差 0.104 mm，摆姿后 0.138 mm 以内，法线约 0.382° 以内。同布局只用 8 位权重时最大位移偏差 1.133 mm 以内。运行版未使用试编码，GPU 耗时或显存收益须另测。当前依旧在预热时生成全部档位，按实际提交上传。
- 48 件时调整了编译缓冲与法线累加，调整前后逐件、逐档、逐字节 SHA-256 均为 86e8405f3b5e586bc0873c98fceeb1f3984ce4c6d7c5e3ed08a08d7f04ec3f9d。同一工作站 Node 24.14.1 两组五次计时分别为 118.271、103.716、82.119、91.983、83.600 ms 和 65.799、44.353、50.024、44.831、38.778 ms。后续新增挑担与覆盖修复，49 件单次 67.751 ms。各项不作为浏览器帧率或长期峰值。

## 漏片和相交

[覆盖脚本](wardrobe-coverage.cjs) 先核 49 件部件的槽位与遮挡属性。13 个可能替换整片或整发的件，合计 50,400 条方向射线，覆盖三档、头顶或身体多个高度和静立、行走、奔跑、行礼、记账。其余 36 件只叠加、隐藏胡须、袋或绳，不切主体。初次发现白头巾接近头顶的 9 条射线、长裾与行袴 12 和 11 条、腰带 75 条未命中。补帽顶封口、膝部衬层并加宽带下缘后，发际仍有 105 条需由 N 额头接住，腰带下缘奔跑时 5 条须由长裾或行袴接住，两种下装分别复核。无下装替换时保留 N 腰带。按此组合，抽样射线没有完全穿空。未测所有角度、脸型变化、表情和材质透明，对整件密合性不作保证。

[运动接触脚本](wardrobe-contact.cjs) 使用实际 N 衣片三角形、当前动作蒙皮与 createMeshQuery，统计 L0 部件边线向可见衣片发出的相交。早期围巾及念珠分别命中 3,625 与 6,252 条边，末轮调整后两件 25 帧中均未命中。蓑衣仍有 4 帧接触袖腕。甲胄接袖、腰袋贴带、袖与肩、手指握物存在交叠，桶侧胴在 337,425 条边线中有 15,150 条相交，米箱在 2,112 条边线中有 4 条碰拇指。结果包含有意搭接，不能按条数直接判为穿帮。此法漏检反向交叉、部件互穿、面部、头发、透明片和非采样帧。继续排查应以正侧背连续实机画面为准。
