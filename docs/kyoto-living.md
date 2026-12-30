# 京之町活人城市 · R21 持续研发

[人物专项最新交接](kyoto-actor-audit.md#本轮交接与经验) 已在完整 R19e 单人页验证 11/14 头脸、织丰衣装和统一骨架。复看从 r13 的 CMU 02_01 开始。r15 用 CMU 02_02 试验步频，日式前走原轨尚未接入。下方 R65b 及早期记录描述各自版本，整城居民外观尚未替换。

2026-12-30　[R65b 完整京之町骨序实测](kyoto-actor-audit.md) 按用户最新纠正，只在 Astra Engine 中运行与验收。UE4 小白人用于定义骨架标准。新技术页在 `kyoto-living-r21/r65b-rig`，旧首页未动。已统一 68 根骨的名称、层级和顺序，仍用 N 参考姿势。R65 的正坐、盘坐缓存失效已修复，R65b 两页各 40 组工坊对照通过。旧头模已否决，保留作历史技术对照，新人物外观尚未接入。

2026-12-30　[单骨架整合准备](kyoto-actor-audit.md) 完成 UE4.26 模板元数据核对、指定目标重定向及 GPU 读回试验。旧骨架与模板有 54 个序号不同。保留旧成品，未换绑、未在 UE 播放或开展千人性能验收。

2026-12-30　[人物与千人技术审计及新候选](kyoto-actor-audit.md) 已复跑 R49、R60、R64 及两套战场。用户指定全员共用同一份 UE4 Mannequin 骨架。11/14 已在完整 R19e 独立单人页实跑，68 骨顺序与层级对齐，参考姿势仍待对齐。旧头模排除，R60 保留回归对照，R64 只通过本轮短程检查。外观确认前不切换居民系统。

## 2026-12-30 交接结论

**旧头模已被用户否决。** 下文按时间保留原始实验记录。历史页面中的「待评审」不适用于旧头模。技术基线可以复用，人物外观替换仍未完成。原持续任务已结束，下轮使用普通会话。先看[人物与千人场景整合交接](kyoto-living-handoff.md)，再选资产和骨架。

- [本机首页](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 冻结在 R49，可查整城、工坊、录像和历史性能。R54–R64 为独立实验，详见[后续实测与失败记录](kyoto-living-handoff.md#后续实测与失败记录)。R64 仅完成构建和部分专项测试。
- 技术目标已打通 R19e 整城生活原型，尚未完成千人战场管线移植、头部替换、最新版本全量性能回归或独立视觉验收。仅本机研究，Git 保存工具、记录和测试。下列旧阶段表不作为当前验收结论。

## 启动记录
2026-12-29 21:36 开工。0.27.0，0382738 加工作树既有人物实验。不得重建覆盖任何历史输出。仅本机研究，其他工程只读，美术待评审。新版本放 ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/ 下，工具放 tools/kyoto-living/。

## 清单、依赖和阶段验收
入口为 [市井百景 · 本机评审](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html)。离线 Chrome 打开。每次更新前保留带版本号的 reviews 存档。本机研究产物不随仓库分发。
|编号|前置|交付和复核|状态|
|---|---|---|---|
|A|无|查总账、工作树、锁包、研究原件与许可，实开寺前町三机位和运动、R19e、图鉴、N 双版与对照录像、O、D 多人|首轮已复看|
|B|A|锁 R19e 输入与 68 骨，核坐标、逆绑定、重定向、IK 与挂点。完整城中实物角色移动、职业、玩家反馈、实时数据|链路可玩，重定向限已测类型|
|C|B|三层人口、真实铺位注册、8 店与全部可确认的店主、20 居民、50 流动、持久身份关系、分时目标、寻路缓存和避让、室内外、桥与异街复用|首轮已跑，异街扩展中|
|D|B|分件与材质、身体遮蔽、互斥、换装、24 套、权重与穿插、近中远、工坊与整城共用，正侧背检视|工坊可操作，穿插仍有缺陷|
|E|B|动作图、起停转向、接地、持物劳动、社交、眼神口型微表情与近景皮肤，手脚接触与动作连拍|初版实拍，转弯与握物待改|
|F|C D E|八店进出接待、打断恢复、排队交易、库存与交接、同伴交谈、回家闭店与重访、跟随、昼夜、雨棚水迹车辙、火灾与救援|店铺、交货、救火已实测，其余继续复验|
|G|B C F|GPU 蒙皮、动作共享与分层、实例化剔除、资源回收。720/1080 4×MSAA，0/1/10/30/50/100/150/200、离屏/高峰/火灾。静止、动画、行走、避障、营业、玩家穿行快转和跨区长测。CPU/GPU 分项与低帧、显存、进程内存、原始与增量包体|未完成|
|H|各轮|整城手动动线与原机位对照、录像、失败及复现，入口汇总所有场景与报告。专项、check、study、status、handoff，核对差距后继续|未完成|

每轮区分实现、技术测试、浏览器验证、实际可玩、美术评审与本人认可。单项无进展约半小时换路线，一小时归档转项。约每 45–60 分钟和关键交付点追加记录。未签收、不推送、不发布。

## 工作日志
- 21:36　Goal 激活。开工 status 与归档核查见 Taikou3d 0.27.0、三处 labs 0.19.0。kyoto-actor、kyoto-life、costume-atlas 与桶狭间等均有既有未提交文件。本轮从独立目录扩展。保留 N 版 1080p GPU P95 约 16.46 ms 及 O 首测 216.7 ms 卡顿，不以重测抵消。
- 21:39　A 已复看。Chrome 离线，RTX 4060 Ti、4×MSAA。根目录 shop/walk/barrel/barrel-turn、motion 三帧、r19e 三帧；baseline.json 对应 atlas、compare、movie 前后、n/native/o 原景和近景与启步、d 商街和店铺。D 当前 923 个逻辑人但仅 15 骨。N 含工作服、独立发束、睫毛、口腔、68 骨，其整套面数 170,746。沿用 N 的两个归档页提取数据并校验原哈希，沿用 D 商铺与推车，不采用 D 人体。FF 只查 refs.json，仁王一代只查动作总库和模型索引，二代只查人脸蒙皮/人物导出结构，织丰、太阁和 LivingWorldNpcs 参照衣装图鉴与拆件经验，无外部受保护角色导入。
- 21:47　B 已在浏览器跑通。a/walk 加载失败，原先按发片数推断顺序不成立，改为解析联通三角形。b/walk 已能自主活动、跟随送货人、按 W 入店、X 应答，截图和 report.json 见对应目录。b 误把图集绑在单元 14，树叶透明度失效，c 改用每通道重新绑定的 11。b 的 970 人含 96 个用途未确认的市札点，不作正式商户数。
- 21:51　c/visits 实走八店、异街马店、再访米铺，均获得相应店主响应，重访 visits 增加。counter9 有送货人挡脸，后续改侧柜。第八家是具招牌和陈列的青物，马店不在四条。d/fit 工坊 24 套、四视图、五表情、应答、关节/材质、四级索引、拖动与九个动作实拍。仍有袖口穿插、发髻过整、女装同裤形、手握工具和视线偏移，后续版本单列。
- 21:54　e/pilot，758 店主与 114 名常住及流动角色，合计 872。1280×720 与 1920×1080 的 0、78、全量固定机位各 6 秒、4×MSAA。全量可见峰值 69，平均均 60.00 FPS，GPU P95 分别 16.97 / 19.22 ms，超过 16.67 ms 的 GPU 读数 30 / 61；AI P95 4.7 ms。异步 GPU 样本按完成序号去重，取样窗口边缘有查询延迟，不能与当帧 CPU 逐行配对。未达稳定预算，非完整矩阵。
- 21:57　F 火灾试接。f 和 f1 的源码插入锚点错误，f2 人物逃跑但零时长首帧过早释放火场、镜头又被 go(0) 重置，不算通过。g 修镜头，h 等到物理首步再判定回收，已看到米铺货架起火、体积烟与灯光。待追踪水源、救援和恢复。

- 22:00　h/alarm 按 0.1 秒物理步记录实际水源，2 名赶赴井边并取水，R10001 于第 321 步泼水，323 步火熄，最多观察到 27 人逃散。没有证明建筑蔓延。i/fit 复看多套正侧背及七种劳动。j/portraits 新增四张原创面孔，合计 8 组 468 点，含女性与老人，正侧面和 18 张动作连拍。保留脸部颈部偏硬、握把不自然问题。详见 tools/kyoto-living/motion.md、wardrobe.md。
- 22:06　k/walk 实拍，绢铺自动近景构图失效，保留 silk.jpg。k2/multi 与 legacy 同镜位 720p 各 12 秒，122 次湿脚，AI P95 4.5 → 0.8 ms，接触峰值 8.2 → 0.1 ms。保留玩家近身原高精场，增加有容量上限的远脚波包，峰值 17，未溢出。l/partition 与 shared 分开人物投影和绘制清单，1080p GPU P95 21.66 → 16.59 ms，末帧主景同为 1,130,060 人物三角形，阴影 923,362 → 516,810。另有反射环境 P95 12.73 → 3.88 ms 差异，不能把全部收益算给人物。
- 22:11　m/diary，1,364 名逻辑人物含 758 经营者、82 常住、524 流动。L 町人录、选择/跟随/还原、时间天气、桥、交接可见。21 时米铺关门，清晨切回白日有 5 次规划失败。恢复记录再跟随 R10000，delivery4→5 交货，米铺库存 0→1。桥上旅人遇雨时仍在过桥，未证明他已避雨。m/reel/京之町.webm 21.3 秒实机连续画布录制，回放到结束，8 个检查点。人物碰撞、室内偏空和工具穿插未通过视觉验收。
- 22:14　n1/visits 依次按 W/X/S 进入八店、马店、米铺重访，10 次均与目标一致，米铺记住 2 次，先前挡脸不再出现在这次重访。n1/motion 七段完整支撑脚移动很小，不能忽略不完整片段里车夫转弯有约 62 mm 偏移。n1/labor 21 张展示挑担、锻打、起身等动作，手腕和工具接合还需处理。n1/matrix 两档分辨率常态矩阵启动，评审首页首版 reviews/n1.html，共 69 项相对入口文件存在性核验。待跑浏览器首页、原图对照、性能分项、显存、跨区长测与第二轮全场。

- 22:21　开工约 45 分钟。n1/matrix 全部 18 档固定机位 8 秒常态样本写入、出 n1/report.html。整城 1364 人可见峰均 70，720p 与 1080p 平均帧率均约 60，GPU P95 13.68 / 16.92 ms。200 人高密度可见峰 195，GPU P95 16.86 / 17.91 ms。1080p 零人仍为 17.87 ms。n1/memory-1920.json 全城浏览器组专用显存 750 MiB，跨区个别采样 788 MiB，关闭城市场景后 3.5 秒仍有 512 MiB，空白启动 80 MiB，不写成完全回收。n1/home 已实拍桌面和窄屏首页，窄屏表头挤压，已修模板待复看。p1/tailor 61 张、p1/labor 21 张均复看，袖领纹理改善，前挂白线、腕部截面、竹篓贴合待修。下一步复核雨棚、异街和原图入口，补不同运动模式矩阵，处理室内与交易。

- 22:30　n1/full.html 汇总常态 18 项和静止、动画、行走各 18 项，共 72 项。5 秒样本仅作定位用，最重 1080p 200 人骨骼动画 GPU P95 22.36 ms。n1/size.html 包含原输入、程序、共用资源和分级测量。Q1 新隔柜和陈设使 3 处住位被占，12 人未返家，q1/replay.json 保留。Q2 挪开侧架后，q2/replay.json 原范围无失败。q2/errand 浏览器实走米铺购米、撤销、取件、交给座的新九郎、回访、打烊和次日营业。
- 22:43　q3/cycle 从 17:42 连续 412.5 秒，825 条样本，宗兵卫收摊、回屋、就座、再次出勤，全城 595 次售出及 52 次交货，记录中无寻路失败。采图脚本的次日判定错误，错过 17:37 末图，保留超时，不计整套验收通过。stage7 至 10 室内过暗。q4/dusk 增加后屋局部灯光并沿过道跟随，测试过早切到清晨，闭眼断言未过。q4/repose 等到闭眼后复测，8 幅含醒来及复工，状态断言通过。q4/profile 用 P 打开，浏览器按钮实际导出 602 帧与 602 次独立 GPU 完成记录。q4/trade 15 张全过程、q4/sit 22 张坐姿与挑担、q4/work 50 张十家店都复看。铁匠铺 task9 被门柱遮住。
- 22:52　Q4 评审页 reviews/q4-city.html，q4/home 已点击人数、避雨、铁匠铺附近访客、近景、原图工坊，查看桌面及窄屏。q4/dynamic.html 为另 8 项实测。720p / 1080p 直跑 76.88 m，GPU P95 16.65 / 16.81 ms。急转两次累计弧度不同，不宜横向排名。1080p 送货人跟随在四条米铺外第 2879、2886、2900 帧各错过一次刷新，最大 33.4 ms、1% Low 45.98 FPS。两次火场均 42 秒，逃散峰值 29，第 327 物理步 R10001 泼水，329 步火熄。GPU P95 17.12 / 17.65 ms。保留超预算。
- 22:56　R1 在十处有明确经营用途的室内新增分业侧柜，R2 调整工位观察机位。r2/shops 50 张，铁匠铺恢复可见，座和药铺在任务转换的近景曾空手，工作台与手部接触仍未解决。r2/trade 15 张、r2/wrist 22 张。R2、R3 均逐看 portraits 34 张、suits 36 张。长羽织、短褂、披巾与重裾等共 30 套。R3 拼合脸缘 36 个顶点与颈部第一圈，q4.jpg 侧脸色差缩小，耳下轮廓仍在，女装坐姿膝部尖折，手肘穿插仍见。r3/porter 1080p 独立分段 961 组，环境反射均值 4.53、P95 11.31 ms，环境主景 5.86 / 8.68。人物阴影、倒影、主景均值 1.54、0.74、1.37。该次未复现 Q4 慢帧，查询同步等待需独立复查。
- 23:00　离线 CPU 审计见 district-cpu-v1 和 tools/kyoto-living/district.md。758 处前台、出入和返回路径平面检查，包含最后一批散铺出路。模拟旅客目的地覆盖不等于实际成交。R4 含车夫交车过夜和早起取车、转身缩步及路人停步应答，已有逻辑测试。新增人物搭配和高密度出发点与旧版不同，后续性能单列。正在跑 R3 双分辨率连续跨区。下一轮复测普通居民交谈和问路、关门停车、自动开张、长时显存回收和全机位对照。

### 23:41　沿街生活、柜台和夜间巡查

- [本机评审](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 此刻默认 R6，新增实测先按以下目录查阅。用户未评审。R4 的 suits 36 张、shops 50 张、meet 8 张、parking 32 张均已复看。两车在关店后停靠，车夫回到住处睡下，手动切至次日早上后返回原车。停车点夜景偏暗且有灯柱遮挡，保留失败机位。R6 的 pass 8 张可看街头搭话、打听方向、告辞与复访。R5b 的 arrival 包含 10 个地点的行旅近景及行走过程共 23 张。
- R3 的 1,364 人方案在四条至祇园行程末段连续约 286.9 m 没有角色进入主画面绘制清单。增设 39 组共 341 名有出发地和目的地的参拜、采购、商旅等行人。R6 的 1,705 人版从同一起点自动连续行走，测量区间 982.447 m，约 272.92 s，到达第 14 段后另记 3 s。两档主画面清单均无空帧，局部模拟最少 21 人、最后 4 人入列，不保证每帧都有无遮挡人物。两档地表各生成 2,421 页、删除 2,332 页、保留 89 页。两版看 r3 和 r6 下各自的 route.html、route.json、long.html、cross。R7b 的 prayer 15 张可见 R60003 与 R60204 在祇园社前先交谈、再合掌行礼。行程路径尚未全部逐人跟完。

|整城 4×MSAA|均帧|1% Low|最慢帧 ms|GPU P95 ms|JS 堆采样峰 MiB|
|---|---:|---:|---:|---:|---:|
|R3 720p|60.00|59.06|33.2|16.93|799|
|R3 1080p|60.00|59.45|17.1|17.13|839|
|R6 720p|60.00|59.46|17.0|17.23|842|
|R6 1080p|60.00|59.36|18.1|17.65|843|

- R7b 的 compare.html 与 views 中按 R19e 全部 78 个原机位，各取原环境、原图全模、精简版共 234 张 1280×720 PNG。离线 Chrome、静止姿态、相同 10:54 日照，顺序不变。逐组三图目检，坐标一致、后两版人物位置指纹一致、缺件 0。第 7、15 机位前景草石分布有差异，第 18 米铺的陈设、人物和灯具已变，第 52、54 树叶遮挡明显，第 58 旧山径近地表纹理在原图档有差异。空旷寺院和山道仍多，未认定视觉等效。reading 记录有一次快速切换取消 native/15.png 请求，保留失败，另增等待解码再切换。R7b 对照不可代替后续版本。
- R8b 的 rice 与 silk 实拍各 107 帧交接样本，一笔交接只提交一份货，入账一次，布帘和衣架却遮挡了手部。R9c 衣架移到门侧后阻断三店顾客路线，弃用。R9d 移至后部，原机位复拍恢复，仍使纸扇铺 4 个借宿床位绕行失败，CPU 回放共 196 次无路，影响 R10。随后修正后屋通道，district-cpu-v4/watch-r10-fixed.json 是用 R10 布局和修正后模拟代码跑的全天样本，非 R10 内嵌旧版。9 家新增桌面可放货，座及普通铺面采用近身递交。R10 的 rice 和 greens 各 107 个角色配对样本，货物从手、台面到收方，库存 0→1，结束后柜上仍保留同款货物，背篓全程在身。米铺恢复工作时会另取道具米袋，拟改成原地验货。R10 的 cargo 和 alarm 分别为约 32.5 秒送货和 42 秒火警实录，逐看回放 13、14 个时点。火警中段长时间可见火场、看不到取水队，后续需跟随实际救援者。
- R7b 的 light、dark 各 15 张，按场景 1,000 处灯笼座标筛选近处最多四盏，店门和沿街立柱有暖光，街心仍很暗。R9d 增加手持纸灯、当值巡更与报更，watch 中 19 次灯芯坐标和实灯位置一致，路人会遮挡，后段固定观察时人走出画面。18 名现有足轻与武士分 11 路轮值，全天 CPU 验证见 district-cpu-v4。未做任意光源的逐盏投影。R9d 的 portraits 已看 34 张，女髻耳后与颈后轮廓连续性改善，鬓角纹理、下颌边缘与领口仍硬。
- R4 的 gait 包含镜外补绘，原始转身位移峰约 460 mm。R6 和 R10 的 gait 各看 13 张。按 motion-gait-audit.cjs 中连续可见且实际查地面的近地转向子集，R6 41 段 P95 77.826、最大 296.082 mm，R10 30 段 P95 3.654、最大 21.614 mm。两次运动路线有别。包括抬脚及辅助绘制的全体转向原始 P95 却从 247.396 升至 311.817，最大从 457.52 升至 471.395 mm。不能据子集认定消除滑步。
- R8b 的 selection.html 是 1080p 17 秒跟随与快转两组对照。利用原几何最远可见距离和包围盒，主景与镜像共用保守候选，四条跟随段 16,384 簇预筛到约 1,602 簇，未动阴影列表。主景筛选 P95 4.0→2.0、镜像筛选 1.8→1.2、CPU 11.1→9.6 ms，但 GPU P95 19.85→21.13 ms。快转 CPU 9.3→5.8、GPU 19.78→22.15 ms。只确认该样本的 CPU 改善。下一轮单测水面反射区域、实际营业工位、整日运行与卸载，补全评审首页及最新整城矩阵。

### 12 月 30 日 00:26　铺面、夜宿、亲友与祇园参道

本机 [评审首页](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 00:26 仍是 R13。下列相对路径均在同一目录。原图和标准版都保留，人物、街景与手感均待评审。

- R11clip 的 day 与 details.html 记录宗兵卫从 17:44 到次日 17:36 的连续 358.5 秒。717 个半秒样本中 248 个处于熟睡，当时仍是坐睡。全城 425 次成交，51 次送达，2 次短暂受阻，未记到无路。R14b 的 bed 与 R16 的 bed 用切时方式复测新动作，不能代替下一轮完整昼夜。R16 的 42 张里可见掌柜展开卧席、侧卧、坐起、收卷和回柜。工坊 16 秒侧卧有 34 张。空间不足或非掌柜仍坐睡，放下卧具和随身物消隐仍有跳变。
- R12 的 details.html 保留 8 组共 125 张。送货后宗兵卫验台面原袋。R21004 购素绢和 R10001 买菜各检查 107 个配对样本，店方余货 1→0，货到顾客手中。复查发现锤下无工件、核斗裁头、理布时布卷未动。R14b 的 details.html 共 135 张，修正米铺取景，按实际锤头低点触发热料及火花，仍没有锻件变形。R16 的 details.html 共 128 张，理布已能摊开约 0.398 m，R17 的 silk/wrapped.jpg 补到收卷完成。远手仍悬，卷轴材质偏木，未验倒影。
- R13 的 spray 实测弥助 32.576 秒泼水，33.093 秒落地，跟拍取水与回援的 brigade 实录约 36 秒，25 个回放点已看。末段人挡水流。R15 的 details.html 保留调整水流后的 25 张。R13 的 plain 与 shoulder 沿同一夜巡路线统计，路人距镜头到主角连线小于 0.26 m 的帧从 223/1666 降至 23/1664，小于 0.43 m 的帧却从 521 增至 670。parking 中两车归位、车夫睡下，切到清晨后两车均取回，镜头仍暗且偏低。
- R14b 的 six 有枫树隔开两位亲友。R16 改成读取实景树干位置，树已避开但八助被画面边缘裁切。R17 的 six/report.json 及 41 张实拍中跟随 R10017，约 47.68 秒两人面对面，一起走到街市并告别，往来次数增至 1，交谈时两人完整同框，路上仍有前景行人遮挡。L 可选择 24 位有约的居民。关系是场景设定。区分实际放置树木和离线几何测试。一次长时间 CPU 回放曾记到 11 次无路，加日志后未稳定复现，保留失败。
- R16 的 [参道实录](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/road/京之町.webm) 从四条实际走到东岸后才开始录制最后 99.16 秒，起点 x≈590.85，终点 (899,−145)。1280×720，33 个录像回看点逐张看过，前段稀疏、后段有结伴和双向交错，未对全程录屏。
- R10 的 size.html 中标准整城 7,065,151 B、原图全模 29,091,176 B，相对 R19e 分别增加 4,716,031 B 和 19,334,018 B。1080p 独立 Chrome 进程组从空白约 80 MiB 到 743 MiB，GC 后 747 MiB，关页后第 3.5 到 75 秒仍约 512 MiB，再打开两轮约 757 MiB，关闭约 305 和 297 MiB。720p 首轮为 46、656、661、472 MiB。进程占用不能当作独立显存，也未证明完全释放或持续泄漏。
- 1080p 4×MSAA 的 GPU P95 按跟随、转向两种顺序列出。R11clip 的 reflection.html 水面投影裁剪 21.21→21.39、22.40→22.07 ms。R15 的 geometry.html 对 300 块逐位合并完全同值顶点，核过 4,638,553 个三角形，261,497,430→260,654,922 B，21.392→21.249、22.017→21.901 ms。R15 的专用着色器没有启用，不能作为优化成绩。R16 的 pipelines.html 中确认实际启用，21.58→21.45、22.13→21.91 ms。均作为选项保留。R16 默认快转中镜像建筑平均约 285 万三角形，镜像环境 GPU P95 15.67 ms，主景 11.87 ms。各分项分位数不可直接相加。整体没有足够余量。
- R18 玩家交接、R19 近距离口型与跨区货运已做出待测候选。下一步在实际商铺检查取消、收货和对话，跟随货运过桥，重点查镜像几何和高密人群负载，更新默认评审与双分辨率矩阵。未经用户确认，未发布。

### 12 月 30 日 01:11　托货、店铺劳动和整城人群基准

- 本机目录仍为 `kyoto-living-r21`，首页本次记录时指向 R22。R17 的 details.html 保留 85 张连拍，包括井上阿枫与弥助在染布铺外相见，约 64 秒告别，近处行人仍会遮住两人。R17/home 在 1440 和 390 宽度检查过当时的 144 个链接与五组操作，后续首页另验。
- R18 的 player 和 details.html 保留取消、购入、受托和交货共 36 帧。三次各 70 帧的交接采样中，载物归属只变化一次。物品运动到第一人称镜头下沿，未做玩家手臂。R26 的 walkjob 停得太远，招呼失败。R27 增加接待距离滞后和托货步行提示，路标仅在相通的街道上按拐点给出，偏离时只标方向。八条步行线 63.91 至 172.12 m，原碰撞场每 10 cm 或更密抽查共 7982 点通过。R27 浏览器已重取货，整段待看。
- R19 的绢铺近景因离屏地面高度过期错拍胸口，保留在 details.html。R21 近景改查当前室内地面，三间铺共 45 张答话图和 669 次采样，张口幅度超过 .12 分别为 96、67、85 帧，结束归零。没有语音，口型按文字节奏。side 与 edge 各 28 张，太阳穴拉伸的色条已减轻，发际尖刺和耳廓仍需改进。R21/details.html 还有两辆车停放过夜、翌日恢复工作，合计 171 帧。
- R21 的步态实拍与 R17 不是同轨迹。两轮近地前脚掌帧间移动 P95 从 11.432 到 1.209 mm，最大从 62.33 到 31.11 mm。另在相同 R21 轨迹平地重演 2146 个脚掌样本，慢转 P95 从 11.911 到 1.826 mm，但较稳脚 P95 从 .304 到 .448 mm，不能算完全解决滑步。
- R19 远程货运名册只显示已调度者。R22 改取长途行商登记，实测 27 人。藤原吉兵卫 90.92 秒有两次交接和一次送达，14 次在途载货都背竹笼。西山阿莲 331.9 秒到茶屋未能提货，八份茶叶途中被买完。保留 r22/tea。R27 在有余货时预留一份已约订单，嵌入版 CPU 重演在 270.08 秒取到茶叶，尚需浏览器确认。R24 旅宿跟拍进门受阻，R27 改按进门方向过门后再横移。doors.json 为原九个柜台，benches.json 开启 craftRows，共 217 个交接柜台，镜头路径平面无堵，收敛后无往返。低柜台本身会挡住地面射线，测试只检查柜前净空，图像另验。
- R26/details.html 收录工坊写账 30 张、大商家当班 24 张及取货失败一张。笔与掌心分离、拇指端开口、紫袖肘部破面仍在。R27 标准 7,195,164 B、原图全模 29,221,189 B，增加末端封口与袖肘混权，笔画 511 档、开册 63 档。示范字不代表库存流水。craftRows 另添 208 张作业案，CPU 已核实可达，全天 R45722 从客位夜归被柜子阻挡，后续改绕出客道，待原轨迹复验。
- R20a/wall.html 反射遮挡实验增加 576 个实墙遮挡体，跟随平均镜像三角约 305 万降至 303 万，跟随和快转 GPU P95 分别为 21.00→21.05、21.96→21.43 ms，未默认启用。R23/table.html 用 24 B 顶点加材质表替代部分 36 B 顶点，覆盖 232/300 段，含 19,136,512 B 表后模型缓冲从 261,497,430 降至 211,842,226 B，另有空采样器。跟随和快转 GPU P95 为 21.36→21.57、22.16→21.70 ms，CPU 为 7.4→8.0、5.2→6.3 ms，继续作为实验，未计作实际显存或帧率改善。
- R24/full.html 固定四条，RTX 4060 Ti、4×MSAA，720p 和 1080p 各 9 人数档 × 4 行为，共 38,881 帧。每组预热 2.7 秒，完整生活采 12 秒，静立、原地动作、行走各 8 秒。不并跑其他 GPU 测试，同期有 CPU 研发任务。两种分辨率各 1 帧超过 17 ms，最低 1% Low 为 59.04 和 59.10，严格超预算数另列。1080p 生活档 200 人最多可见 193，CPU/GPU P95 为 5.5/22.16 ms。全城模拟 1705 人最多可见 69，CPU/GPU P95 为 6.0/21.50 ms。55 组异步 GPU 查询 P95 超过 16.67 ms，继续查等待成分。compare.html 与 N1 的 1364 人矩阵只做同机位分档对照，两版内容和采样时长有差异。
- 新候选 R28b 的 sliding 实验按 set 28 原框尺寸在大商家、绢铺和纸扇铺安装推拉门。R28 原构建的绢布插入点不匹配，R28a 修正，R28b 同步握把和姿态采样。门板几何、旋转及半开通行、交货、口型、材质与索引等合计 38 项测试通过。下一步复查 R27 新柜台、握笔、托货与茶单，R28b 试点开关门及玩家进出，处理流动人口撞衫和夜归失败。以上人物美术仍待评审，均未发布。

### 12 月 30 日 01:56　整城营业、参拜与卸担

- 本机首页转到 R32。用同一 `?living` 打开活动门、扩充柜台、装束分配、参拜与发丝，旧人流入口单独保留。首页归档 `reviews/r32-living.html`，191 个不同链接和文件路径存在。R34/home 是这份首页的浏览器回归目录，1440 与 390 像素下检查图片与宽度，通过表单进入 30 人、雨夜巡街、异街跟随、近看和原图工坊，七次采样无页面错误。页面显示 R24 性能和 R10 包体的原始版本号，不能外推到 R32。
- [R27 全部 226 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r27/details.html)。米铺用键鼠接单并沿路走约 77 米到座，出示白米、收据和包裹移除，未用 Z。笔尖和书页在工坊可见，店内袖口挡笔。五处新铺面工作点可达，太秦有遮挡。R22 西山阿莲 331.9 秒未取到茶，R27 实机在东岸取到了茶但只跟到返程。后续区划回放有完整送达，不能替代实拍。R27 与 R29 的同 200 人四组装束采样中姓名编号不变，58 人装束有变化。CPU 调查的组合从 77 增至 101，全城从 181 增至 268，三档几何都有增加。
- R28b 两块格子门均进入绘制表，但因 45 号材质与账页共用顶点动效，实拍中门消失。R29c 改用独立 48 号并逐帧复看。大商家、绢铺和纸扇铺用切换营业时刻验证两向滑移和 W 键通行，绢铺遇行人打断。[104 帧失败](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r28b/details.html)与[104 帧复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r29c/details.html)均保留。仅此三铺有活动门。R32/closing 的 18.96 秒实录在五秒后跳时，末尾正在拉门。
- [R32 实机 176 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r32/details.html)。同次运行跟随米铺宗兵卫，从 17.7 时到次日约 17.62 时，取样 715 行，22 帧。后屋铺席、侧卧、起身、核斗和交接已实拍，别的住客挤入画面。全城最多 758 店开张，结尾 412 笔销售、44 次交货、2 次暂阻、0 次无路、1 次诵念与 1 次互礼。收尾采样范围与结尾计数不同。全天门轨迹含安全让门，不能认作三人各自按时开关。R21030 两次交接可见，第二次出门跟拍贴脸。K402678-281493 的帘子和大商家的高位账房观察均失败，账房此路线已停止。
- R31a 与 R32 在天龙寺观察 R61902 合掌持珠，在祇园社观察 R60003 与 R60204 互礼。R31a 两人 13 次样本相距约 1.79 米。R32/hat 两个仰角改善低头时遮眼，手珠出现与收纳仍有断点。无配音。R32/friends 的 71.40 秒录像回看 23 个节点，含交谈、同行、让路，路边灯笼和竹笼也会挡镜。R32/night 的 19 个采样均有匹配的灯光位置，个别角度巡街人出画。
- [R31a 两组队列实验](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r31a/depth.html)。1080p 4×，200 人 / 全城常规标记 GPU P95 分别为 21.51 / 21.88 ms，帧间隔均无超 17 ms。主动 flush 后 16.36 / 12.45 ms，后者出现两帧超 17 ms。600 余次异步确认主要跨两帧，无法从轮询推出纯 GPU 耗时，未默认强制提交。
- [R34 卸担及铺面 216 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r34/details.html)。R10020 在 19.69 秒卸担，22.76 秒担子留在门外，34.92 秒交出靛布，45.49 秒起担，48.56 秒恢复空担。树干遮住动作，门外特写太近，暂不作为主入口。R34 屋檐通路覆盖检查只有 122/151，不能套用另一版的 151。区划 12Hz 与实际浏览器分支时刻不同。
- 从真实建筑的近档三角面提取柜台附近范围，复用 Astra mesh-query，在切换机位时检查六条视线。116 家绢铺或染布首帧均实拍，三种布局 32、41、43 家，检查中位 4.4 / P95 8.1 / 最大 34 ms。静态六线全通，仍有 R45003 和 R45840 遮住第 73、87 帧，另有半幅帘子。三家连续拍摄各 13 帧，能看到 R32 被遮的蓝布。首帧不能当所有动作验收。
- 下一轮对比发型、局部皮肤与眼睛，复测卸担视野、急转脚滑、桥面和檐下雨天社交，再做同版本实机矩阵和资源释放。所有人物及效果仍待美术评审，未接受、未发布。

### 12 月 30 日 02:41　雨中行旅、交易与隐藏发须的回归

- [R39 评审存档](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/reviews/r39-market.html) 已生成，215 个本机链接及资源路径存在，标准版 7,316,752 B，原图全模 29,342,777 B。实机专项和首轮营业数字见下。上轮 R36 首页已在 r37/home 核对 1440、390 像素宽面板和五条路径。R39 首页尚待实点。所有美术待评审，未签收、未发布。
- [R35 的发型、肤色及避雨](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r35/details.html) 与 [R36 的 262 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r36/details.html) 已逐张复看。R35 男性髻与老人霜鬓、女性结髻和鬓角取代部分外壳，R36 减薄灰发条。R36 双人同檐五次采样，140 次订单暂离，135 次重排，不能推定全部恢复。町人录试查姓名、职业和编号，档案还原与按键冲突共 13 帧。再查 116 处机位，仍遇近处大斗笠。卸担时门前树干影响减轻，旗帘和出门贴脸仍在。脚夫过门髋部最大单次跳变约 436.5 降至 22.3 毫米，脚尖和木坎仍待复测。
- [R37 失误与旧版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r37/details.html) 全 100 帧。工坊第二方向第 4 帧伞缘穿头，R60800 到桥前就放晴。[R38 共 203 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r38/details.html) 保留失败与修订。工坊三面各 12 帧，伞先向前再抬高。七位指定行旅携伞。蓝衣行旅在延长的 54 秒雨程中有 17 个桥上撑伞样本，60 秒后在桥面收起。R10020 给栗原甚八交靛布后，两人都能从町人录回访对方。翻名册不动镜头，按跟随才切换。旧版拿的仍是红白混卷。
- R38/journey 在开场约 6 秒按 Y，186 秒内跟踪山下阿绢 2,902 个时刻、79 张实拍。109.1 秒收伞、111.7 秒背挂、130.8 秒入铺、132 秒转向出门、144.3 秒离店、156.3 秒重新撑伞。全程只提交一把伞，未出现一手同时拿伞和货，但成交断言失败。查到雨天会在首次交接后立即取消，另有避雨者占用门洞。旧 CPU 探针一帧交接不能算作成交。保留原始记录和失败断言，后续须以库存、售出和双手实际交接复核。
- [R39 布卷交接、覆盖检查及人像 144 帧](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/details.html)。七种布料共用原网格、骨骼、绑绳和木芯，仅按需增加三字节顶点配色流。靛布直交 107 帧，交付前后单一持有人。素绢经台面交接 107 帧，库存 0 到 1，布卷留在台上。衣摆、袖口、指尖、出门视角仍有瑕疵。
- [五版 140 帧对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/repair.html) 与 [R36 提交顺序复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r36/submission.html)。R36 1080p 4×MSAA 两次普通提交与两次 flush 的 200 人跑动各有 2、2、3、2 帧超过 17 毫秒，最慢 49.9 毫秒。R38 的 headRanges 固定首帧可见 195 人，人物三角形 4,625,340 降到 3,686,858，调用 191 增到 203，但八张脸失去纹理。其 mask 数据作废，仅存失败证据。R39 显式传 468 个顶点编号，标准、标准未裁和原图全模各复看 28 张，脸部外观恢复。两次诊断脚本超时分别保留在 r38/counts 和 r39/counts，页面已在实例缓存绘制入口。改测实际绘制调用后，r39/samples 中主画面 101、镜像 111、阴影 130 批共重放 25,036,558 个被省略的三角形，零通过样本。覆盖检查不能验证剩余网格的属性。
- R39/peak 为 720p 与 1080p 各九档，每档 12 秒、4×MSAA、RTX 4060 Ti，启用 market 和显式提交。200 人集中高峰、全城 1,705 人常规分布的可见峰值为 193、69。两种分辨率下依次测得 GPU P95 12.02 / 9.56 和 15.01 / 11.94 毫秒，CPU P95 5.50 / 7.90 和 6.00 / 6.70 毫秒。四组各约 60 FPS。1080p 高峰没有达到预留 2.17 毫秒的参考目标。静立、骨骼和移动 54 档仍在运行。启动本轮检查时严格成果索引通过。
- 下一轮将接入湿衣和泥迹、工位交班、颈肩转向、长裾坐姿并复拍雨中采购。持续跑同版快转穿行、火灾、长途跨区、原机位、内存和释放。衣料湿度、显式编号、布卷和往来等 13 项定向测试及换班视线 2 项通过，湿衣和交班尚未实机。保留本机研究边界。

## 复现起点

在仓库根 PowerShell 下执行。所有输出必须使用新目录名，profiles.json 为现有原创四脸图集的数值拟合结果。历史实物直接用 Chrome 打开。代码随研究推进时，旧版文件与对应 sources.json 保留在原目录。

```powershell
$s = 'D:/Astra/ResourceLibrary/architecture/jp-sengoku/studies'
$o = "$s/kyoto-living-r21"
$pw = $env:PLAYWRIGHT_PATH # 已安装的 Playwright 模块绝对路径，另需本机 Chrome
$t = 'tools/kyoto-living'
$run = 'review-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
if (!(Test-Path "$o/profiles.json")) { python -B "$t/landmarks.py" $o }
node "$t/build.cjs" $o $run both --legacy-head-test # 仅历史技术回归
node "$t/inspect.cjs" $pw "$o/$run"
node "$t/inspect.cjs" $pw "$o/$run" visits 'light=0&hour=10.5' visits
node "$t/inspect.cjs" $pw "$o/$run" fit 'light=0&fit' fittings
node "$t/inspect.cjs" $pw "$o/$run" alarm 'light=0&fire' emergency
node "$t/bench.cjs" $pw "$o/$run" pilot
node "$t/inspect.cjs" $pw "$o/$run" diary 'hour=10.9' journal
node "$t/inspect.cjs" $pw "$o/$run" motion 'light=0' motion-scene
node "$t/inspect.cjs" $pw "$o/$run" labor 'light=0&fit' motion-scene
node "$t/inspect.cjs" $pw "$o/$run" reel 'light=0&clean' film
node "$t/bench.cjs" $pw "$o/$run" matrix '1280,1920' '0,1,10,30,50,100,150,200,all' life 8
node "$t/bench.cjs" $pw "$o/$run" modes '1280,1920' '0,1,10,30,50,100,150,200,all' 'still,pose,walk' 5
node "$t/bench.cjs" $pw "$o/$run" travel '1280,1920' all 'run,spin,port' 16
node "$t/bench.cjs" $pw "$o/$run" rescue '1280,1920' all alarm 42
node "$t/bench.cjs" $pw "$o/$run" porter 1920 all port 16 split
node "$t/bench.cjs" $pw "$o/$run" cross '1920,1280' all cross 337
node "$t/report.cjs" "$o/$run" performance 'matrix,modes,travel,rescue,porter,cross'
node "$t/inspect.cjs" $pw "$o/$run" shopwork 'light=0' occupations
node "$t/inspect.cjs" $pw "$o/$run" trade 'light=0&shop=0' errand
node "$t/inspect.cjs" $pw "$o/$run" cycle 'hour=17.7&follow=K399560-281495' day
node "$t/inspect.cjs" $pw "$o/$run" asleep 'hour=22.6&follow=K399560-281495' closing
node "$t/inspect.cjs" $pw "$o/$run" panel 'light=0&monitor' profiler
node "$t/inspect.cjs" $pw "$o/$run" faces 'light=0&fit&portrait' portraits
node "$t/inspect.cjs" $pw "$o/$run" suits 'light=0&fit' outfits
node "$t/inspect.cjs" $pw "$o/$run" sit 'light=0&fit' rest
node --test --test-concurrency=1 "$t/motion.test.js" "$t/district.test.js" "$t/passers.test.js" "$t/reach.test.js" "$t/follow.test.js" "$t/wet-projection.test.js"
node "$t/route-report.cjs" "$o/$run"
node "$t/views.cjs" $pw "$o/$run" views
node "$t/pair.cjs" "$o/$run"
node "$t/inspect.cjs" $pw "$o/$run" prayer 'light=0&clean&follow=R60003' shrine
node "$t/inspect.cjs" $pw "$o/$run" rice 'light=0&counter=0&clean&actor=R10000' exchange
node "$t/inspect.cjs" $pw "$o/$run" silk 'light=0&counter=3&clean&actor=R21010' exchange
node "$t/inspect.cjs" $pw "$o/$run" greens 'light=0&counter=7&clean&actor=R10040' exchange
node "$t/inspect.cjs" $pw "$o/$run" watch 'hour=21.5&follow=R10048&clean' nightwatch
node "$t/inspect.cjs" $pw "$o/$run" cargo 'light=0&clean&follow=R10000&route=porter' film
node "$t/inspect.cjs" $pw "$o/$run" rescueMovie 'light=0&clean&fire&route=alarm' film
node "$t/bench.cjs" $pw "$o/$run" bounds 1920 all 'port,spin' 17 'split&trace'
node "$t/bench.cjs" $pw "$o/$run" linear 1920 all 'port,spin' 17 'split&trace&linearView'
node "$t/district-map.cjs" "$o/$run/京之町.html" --embedded
node "$t/doors.cjs" "$o/$run/京之町.html" "$o/$run/doors.json"
node "$t/doors.cjs" "$o/$run/京之町.html" "$o/$run/benches.json" --craftRows
node "$t/inspect.cjs" $pw "$o/$run" walkjob 'light=0&shop=0' walkjob
node "$t/inspect.cjs" $pw "$o/$run" brush 'light=0&fit&motion=记账&suit=rice&hands' writing
node "$t/inspect.cjs" $pw "$o/$run" shopbook 'light=0&station=2&clean' writing
node "$t/inspect.cjs" $pw "$o/$run" roots 'light=0&fit&portrait&roots' face-angle
node "$t/inspect.cjs" $pw "$o/$run" shops 'light=0&craftRows&clean&hour=10.9&station=K226769-318305' satellite
node "$t/inspect.cjs" $pw "$o/$run" parcel 'light=0&hour=10.9&follow=R21030' freight
node "$t/inspect.cjs" $pw "$o/$run" duty 'light=0&hour=10.9&follow=R22002' freight
node "$t/inspect.cjs" $pw "$o/$run" demo 'light=0&fit&sliding&motion=开门&suit=rice' shopdoor
foreach ($i in 2,3,4) { node "$t/inspect.cjs" $pw "$o/$run" "door$i" "light=0&sliding&hour=5.92&door=$i&clean" shopdoor }
node "$t/bench.cjs" $pw "$o/$run" peak '1280,1920' '0,1,10,30,50,100,150,200,all' life 12
node "$t/bench.cjs" $pw "$o/$run" movement '1280,1920' '0,1,10,30,50,100,150,200,all' 'still,pose,walk' 8
node "$t/report.cjs" "$o/$run" full 'peak,movement'
node "$t/compare.cjs" $o n1 $run
```

## 市井、着装与分段绘制的复现

沿用上面的 PowerShell 变量，每一轮另取目录名。旧 R36 的预设为 `living&yoke&deskLens&locks&complexion&stride&showers`，在 R37 以后可缩为 `streets`。R39 的 `market` 在 streets 上增加 parasols、textiles、headRanges、flushGPU。原始记录的 query 和对应版本的 sources.json 是核对依据。纯生活入口不固定时刻时可点时钟走动。过桥演示以 10:54 为起点固定时刻。按 Y 或切换跟随会取消天气演示。

```powershell
$run = 'street-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
node "$t/build.cjs" $o $run both
node --test --test-concurrency=1 "$t/head-ranges.test.js" "$t/textiles.test.js" "$t/visitors.test.js" "$t/desk-lens.test.js"
node "$t/inspect.cjs" $pw "$o/$run" lookup 'light=0&streets&book' lookup
node "$t/inspect.cjs" $pw "$o/$run" rack 'light=0&streets&follow=R10020&hour=10.9&attend' yoke
node "$t/inspect.cjs" $pw "$o/$run" desks 'light=0&streets&hour=10.9&clean' desks
node "$t/inspect.cjs" $pw "$o/$run" eaves 'light=0&streets&hour=10.9&follow=R10001&showerTour' showers
node "$t/inspect.cjs" $pw "$o/$run" shadow 'streets&parasols&light=0&fit&motion=撑伞&suit=asagi' parasol
node "$t/inspect.cjs" $pw "$o/$run" bridge 'light=0&hour=10.9&streets&parasols&follow=R60800&parasolTour&longRain' parasol
node "$t/inspect.cjs" $pw "$o/$run" kin 'light=0&streets&parasols&hour=10.9&follow=R10020' visitors
node "$t/inspect.cjs" $pw "$o/$run" journey 'light=0&hour=10.9&streets&parasols&follow=R62208' rain-shop
node "$t/inspect.cjs" $pw "$o/$run" indigo 'light=0&market&hour=10.9&follow=R10020' lot
node "$t/inspect.cjs" $pw "$o/$run" silk 'light=0&market&counter=3&clean&actor=R21010' exchange
node "$t/inspect.cjs" $pw "$o/$run" tress 'light=0&market&fit&portrait' face-angle
node "$t/inspect.cjs" $pw "$o/$run" complete 'light=0&streets&parasols&textiles&flushGPU&fit&portrait' face-angle
node "$t/inspect.cjs" $pw "$o/$run" nativeface 'light=0&market&fit&portrait' face-angle 原图全模.html
node "$t/portraits-compare.cjs" $o $run repair
node "$t/inspect.cjs" $pw "$o/$run" samples 'light=0&market&people=200&mode=still' head-samples
node "$t/bench.cjs" $pw "$o/$run" peak '1280,1920' '0,1,10,30,50,100,150,200,all' life 12 market
node "$t/bench.cjs" $pw "$o/$run" movement '1280,1920' '0,1,10,30,50,100,150,200,all' 'still,pose,walk' 8 market
node "$t/report.cjs" "$o/$run" full 'peak,movement'
node "$t/compare.cjs" $o r24 $run
```

`head-samples` 在当前实例和相机上单独重放原着色器将裁掉的三角形，并禁写深度与颜色，按批查询是否有通过的样本。不得用该诊断的帧率作为性能结论。即使查询全部为零，也必须另行检查留下的网格、表情与纹理。浏览器钩子和真实人物的状态逐帧记录保存在各子目录的 report.json。录像脚本的报告另记视频播放检查，所有计时跑分均另起浏览器。

### 12 月 30 日 03:29　店里交班、随身货物、火警与整城复核

[本机评审首页](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 的这一轮历史版为 [R44](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/reviews/r44-silk.html)，228 个本机引用检查实际存在。浏览器可走、可进店交谈、可跟随，全部美术待评审。以下链接基于同一京之町 R19e 底图。用新目录复现，保留旧报告和失败样本。

#### 性能样本与同机位检查

- [R39 固定矩阵](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/full.html) 和 [R24 对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/compare.html)。本机 Chrome、RTX 4060 Ti、4×MSAA。每档取 0、1、10、30、50、100、150、200 和整城分散 1,705 人，静姿、动画、步行各 8 秒，营业 12 秒。720p 共 36 组 19,442 帧，超过 1000/60 ms 的 11,736 帧，超过 17 ms 的 2 帧，最慢 17.2 ms，最低组 1% Low 59.10。1080p 共 36 组 19,441 帧，依次为 11,769、3、20.1 ms 和 57.27。最慢在 100 人步行第 11,532 帧，CPU 4.30 ms，姿态 0.8 ms，AI 0.4 ms，95 人可见。无缺页。平均约 60 fps 有刷新上限，16.6 与 16.7 交替的帧也严格计入。200 人热点峰值可见 193–195 人，全城营业峰值 69 人。1080p 热点营业 GPU P95 15.01 ms，无足够余量。
- [R39 头发与胡须提交试验](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/ranges.html)。1080p 每项 11 秒，依次整批、裁隐藏段、裁隐藏段、整批。200 人营业时 GPU P95 为 16.26 / 14.86 / 14.95 / 16.30 ms，各通道合计人物平均三角形 579 / 445 / 445 / 579 万。200 人跑过 53 米，峰值可见 175，GPU P95 17.47 / 16.96 / 16.87 / 17.34 ms，严格超预算 143 / 59 / 58 / 139 次。屏幕间隔超 17 ms 各 2 / 0 / 0 / 2 次，最慢 49.9 / 16.8 / 16.8 / 33.3 ms。全城分散跑步上限 58 人，GPU P95 12.69 / 12.11 / 12.19 / 12.63 ms。GPU 独占串测，期间 CPU 有编辑和回归负载。短样本慢帧仍有偶然性，跑动压力未过线。
- [R39 同机位三版共 234 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/cameras.html)。每组原城、原图全模、标准版按原有 78 个机位拍摄，1280×720。固定 10.9 时、静姿，按脚本等资源稳定，无工具异常，已按原顺序逐组查看缩图。四条街、旧五条桥、清水坂有行人或遮挡，米铺门面开合有变。原有树冠遮镜、廊下偏暗和第 58 组贴地机位仍在，后者全模与标准版地表细节不同。不可据此宣称像素等效，也不能替代运动测试。
- R47 衣内网格优化按整块已隐藏的三角形建立索引，单独加 innerLayers。两轮各 342 个浏览器主通道、倒影和阴影查询均返回数值 0。首轮 panels 只接受布尔 false，断言失败保留。panels2 明确接受 0 或 false，排除未查询和未返回。两版各 28 张正面、两侧与须发近景均查，未见新空洞，侧脸阴影斑驳依旧。真实性能单跑，未凭查询开启默认。

#### 整城行为与动作

- [R40 换班与雨行，269 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r40/details.html)。14 对候选，米铺 56.8 秒交班、63.2 秒替班、78.4 秒交还。染布首轮在 60.008 秒提前停拍，保留失败。改等交还后 4.15 秒，复测 39.2 / 45.5 / 60.1 秒。雨行第 43.23 秒，22 人近处反应、264 次湿地步，R10056 上衣、下摆、泥点为 0.571 / 0.812 / 0.927，室内店主对照为零。快照恢复一致。
- [R41 鞋底、同行与跪坐，110 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r41/details.html) 和 [三版坐姿 144 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r41/knees.html)。三套衣装各两式八机位或时点，膝前 1、17 号穿插缓解，浅葱衣第 42–45 号围裙条痕仍在。同行开头漏拍，companions2 补从起步前采样。R39 / R40 / R41 各 2,268 个头向样本，前 0.75 秒 R10003 变化 35.77° / 4.48° / 4.33°，R10001 为 35.61° / 4.54° / 4.16°。同步复算差小于 0.001°。两人视线 0.1 秒内最大归一变化分别从 1.91、1.64 降至 0.035、0.034。
- [R42 拜访与进门，143 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r42/details.html)。quarter 汇入换班、坐姿、同行头向、雨湿、鞋面和室内取景。R40 绢铺顾客结账被柱遮，140.17 秒货物先消失，143.29 秒才出门。R42 从实景 2,445 个三角形、27 个候选点检查柜前视线，成交时 7/7 条通，物品延至离店后约 0.12 秒才清除。shop48 仍有掌柜过早重拿同款货、门口头部过大问题。
- [R43 脚下接触，39 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r43/details.html)。soleAO 在已有深度上追加近地遮蔽，八组同姿势开关差异细微，成本待测。沿街 2,551 次采样，四脚底标记最低点对行走面，速度超过 0.3 m/s 的 R10001 和 R10056 各 461 / 1,055 帧，中位 0，P95 3.0 / 2.3 mm，最大 13.2 / 8.0 mm。只测标记，开头推车遮挡保留。
- [R44 阿绢回家，119 张](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r44/details.html)。标准 7,380,963 B，全模 29,406,988 B。山下阿绢 R62208 在小川阿绫的 K303224-267116 绢铺收伞，131.55 秒购细绢，库存 9→8、销量 0→1，143.30 秒出门，143.42–144.80 秒系绢，156.7 秒开伞。演示在 170.35 秒明示调至 16:30，172.33 秒放晴，216.08 秒解绢、217.51 秒俯身、218.48 秒放下，219.05 秒起身。3,523 次采样中，成交后顾客和落地点合计始终一份，读档保留。掌柜等离店后再取下一件。仅这条路线，接货瞬间短暂空手、绳带切换和解带时裁头仍有限制。R47 后屋地板网格实测两处各 9 点 z=0.393917 m，与脚点一致。R44–R48 货底误用了店面标高 0.451142 m。R49 改对地并兼容旧档，整程待测。
- [R45 散步模式](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r45/details.html) 的 11 个步骤实拍通过。wander 简化角落信息，F2 恢复评审工具，L 町册、M 地图、J 拜访、X 交谈交易、P 性能、H 隐藏。地图与角落仍有重复说明。
- [R44 米铺失火](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r44/alarm.html) 与 [R48 同地点复测](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r48/details.html)。8 秒左右按 I，记录 2,247 / 2,031 帧，R10005 首桶命中 37.246 / 33.629 秒，明火消失 37.512 / 33.912 秒，无人工清场。各 4 人出门，最迟 2.31 / 2.33 秒。两版每次至多 6 个决策，R48 火警优先 3 个。初始人群最小中心距 0.502 / 0.530 m。首次名册比按键早约 0.4 秒，有 1 人已离开半径，不能用首轮位移断言反应速度。夜间三处 48 人 CPU 回放中 29 人在室内，全部出门，米铺仍有 5 次暂阻，全城路网 0 无路。CPU 出现过 119 ms 尖峰，单独诊断见 [调度记录](../tools/kyoto-living/district.md)，不能以单次改善作保证。

02:48 全仓校验遇并行修改 motion-friends.cjs 的源码一致性检查，未更改闸门，02:49 写入暂停后 npm run check 通过。03:11 R42 study 与 26 项登记测试通过。后续另核当前工作树。下一步核实 R49 旧档与落地、重做点火同帧名册、完成衣内层与近地成本、跨区/回收长样本、连续录像和首页实点。
#### 同一底图复测

沿用上节的 $o、$pw、$t，旧版直接以归档 HTML 为输入。以下为原轮次的命令索引。实际重跑先复制该轮两份 HTML 和 sources.json 到全新目录，再改下列目录名，不能写回本机证据。旧脚本差异包括 R40 等交班过早结束、R47 首轮 0 值断言、R44 与 R48 报警首轮提前登记。当前脚本已修正这些采集问题。R49 以前的 bound-silk 不带 floorAudit。跨版本命令需保留目录相对层级。

```powershell
node "$t/views.cjs" $pw "$o/r39" views "r19e,native,standard" 1280 "market"
node "$t/pair.cjs" "$o/r39" views cameras
node "$t/bench.cjs" $pw "$o/r39" whole 1920 "200,all" "life,run" 11 "streets&parasols&textiles&flushGPU"
node "$t/bench.cjs" $pw "$o/r39" cut 1920 "200,all" "life,run" 11 "streets&parasols&textiles&flushGPU&headRanges"
node "$t/bench.cjs" $pw "$o/r39" cutb 1920 "200,all" "life,run" 11 "streets&parasols&textiles&flushGPU&headRanges"
node "$t/bench.cjs" $pw "$o/r39" wholeb 1920 "200,all" "life,run" 11 "streets&parasols&textiles&flushGPU"
node "$t/submit.cjs" "$o/r39" ranges "whole,cut,cutb,wholeb" headRanges
node tools/kyoto-living/inspect.cjs $pw "$o/r39" companions "light=0&living&follow=R10003&hour=10.9&stride" motion-friends
node tools/kyoto-living/inspect.cjs $pw "$o/r40" companions "light=0&living&follow=R10003&hour=10.9&stride&focusPose" motion-friends
node tools/kyoto-living/inspect.cjs $pw "$o/r40" seated "light=0&market&fit" seams
node tools/kyoto-living/inspect.cjs $pw "$o/r40" lap "light=0&market&lap&fit" seams
node tools/kyoto-living/inspect.cjs $pw "$o/r40" rain "light=0&market&damp&hour=10.9&follow=R10001&showerTour" damp-route
node tools/kyoto-living/inspect.cjs $pw "$o/r40" rice "light=0&market&shift&relay=R42143&hour=10.9" relief
node tools/kyoto-living/inspect.cjs $pw "$o/r40" silk "light=0&market&shift&relay=R40973&hour=10.9" relief
node tools/kyoto-living/inspect.cjs $pw "$o/r40" journey "light=0&hour=10.9&market&damp&follow=R62208" rain-shop
node tools/kyoto-living/inspect.cjs $pw "$o/r39" companions2 "light=0&living&follow=R10003&hour=10.9&stride" motion-friends
node tools/kyoto-living/inspect.cjs $pw "$o/r40" companions2 "light=0&living&follow=R10003&hour=10.9&stride&focusPose" motion-friends
node tools/kyoto-living/inspect.cjs $pw "$o/r40" silk2 "light=0&market&shift&relay=R40973&hour=10.9" relief
node tools/kyoto-living/inspect.cjs $pw "$o/r41" companions2 "light=0&living&follow=R10003&hour=10.9&stride&focusPose" motion-friends
node tools/kyoto-living/inspect.cjs $pw "$o/r41" lap "light=0&market&lap&fit" seams
node tools/kyoto-living/inspect.cjs $pw "$o/r41" sole "light=0&market&damp&hour=10.9&follow=R10001&showerTour&groundLens" foot-rain
node tools/kyoto-living/inspect.cjs $pw "$o/r41" silt "light=0&market&damp&hour=10.9&follow=R10001&showerTour&groundLens&splash" foot-rain
node tools/kyoto-living/inspect.cjs $pw "$o/r42" street "light=0&quarter&hour=10.9" walk
node tools/kyoto-living/inspect.cjs $pw "$o/r42" journey "light=0&hour=10.9&quarter&follow=R62208" rain-shop
node tools/kyoto-living/inspect.cjs $pw "$o/r42" cloth "light=0&quarter&relay=R40973&hour=10.9" relief
node tools/kyoto-living/inspect.cjs $pw "$o/r43" contact "light=0&quarter&soleAO&fit" foot-contact
node tools/kyoto-living/inspect.cjs $pw "$o/r43" track "light=0&quarter&soleAO&soleAudit&hour=10.9&follow=R10001&showerTour&groundLens" foot-contact
node tools/kyoto-living/inspect.cjs $pw "$o/r44" silkroad "light=0&quarter&hour=10.9&follow=R62208&bundle&silkTour&attend" bound-silk
node tools/kyoto-living/inspect.cjs $pw "$o/r45" hud "light=0&quarter&bundle&hour=10.9&wander&soleAO" street-hud
node tools/kyoto-living/inspect.cjs $pw "$o/r47" panels2 "light=0&quarter&bundle&innerLayers&panelAudit&mode=still&people=200" head-samples
node tools/kyoto-living/inspect.cjs $pw "$o/r44" first "light=0&hour=10.9&quarter&bundle" alarm-watch
node tools/kyoto-living/inspect.cjs $pw "$o/r48" first "light=0&hour=10.9&quarter&bundle" alarm-watch
node "$t/bench.cjs" $pw "$o/r47" dressed 1920 "200,all" "life,run" 11 "quarter&bundle"
node "$t/bench.cjs" $pw "$o/r47" hidden 1920 "200,all" "life,run" 11 "quarter&bundle&innerLayers"
node "$t/bench.cjs" $pw "$o/r47" hiddenb 1920 "200,all" "life,run" 11 "quarter&bundle&innerLayers"
node "$t/bench.cjs" $pw "$o/r47" dressedb 1920 "200,all" "life,run" 11 "quarter&bundle"
node "$t/submit.cjs" "$o/r47" cost "dressed,hidden,hiddenb,dressedb" innerLayers
node "$t/inspect.cjs" $pw "$o/r47" floor "light=0&quarter&hour=10.9&bundle&floorAudit" floor-audit
node "$t/inspect.cjs" $pw "$o/r47" layers "light=0&quarter&bundle&innerLayers&fit&portrait" face-angle
node "$t/inspect.cjs" $pw "$o/r47" stock "light=0&quarter&bundle&fit&portrait" face-angle
node "$t/seams-compare.cjs" "$o/r41" knees "../r40/seated" lap "../r40/lap"
node "$t/district-alarm.cjs" "$o/r48/京之町.html" --hour=23 --warm=52 --hz=8 --seconds=38 --gentle
node --test "$t/district.test.js" "$t/passers.test.js"
```
