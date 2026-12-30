# 京之町四条町人 · 单人历史技术对照

**旧头模及衍生外观已否决，禁止用于新人物。** I、N、O 的历史页面仅保留技术复测价值。下文关于眼睑、表情、绑定与步行的结果只适用于当时样本。[禁用范围和下颌证据](kyoto-actor-audit.md)

当前优先复看 [r13 肩部原速与半速对照](../ResourceLibrary/characters/studies/kyoto-cast-local/r13/shoulder-ab.mp4) · [完整 R19e 单人实景](../ResourceLibrary/characters/studies/kyoto-cast-local/r13/京之町.html)。保留 [r11 织丰着装及步态对照](../ResourceLibrary/characters/studies/kyoto-cast-local/r11/index.html)。历史技术记录见 [N 版眼睑、口型、衣领及六轮跟随](kyoto-gaze.md)。以下保留 i 的输入、实测和局限，不能把不同版本成绩混用。

2026-12-29 · Astra 0.27.0，基于 0382738 的本机独立候选 i。单人动作和表情已实测，旧头模后续已否决。没有替换 [R19e](kyoto-ahead.md) 或接入游戏。研究工具没有改 npm 公开接口。其他游戏工程只读。

[打开整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/四条町人.html) · [原图整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/町人原图.html) · [实机录像](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/motion.webm) · [原机位及转头](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/compare/) · [压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/review/) · [原图版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/full/) · [图鉴](costume-atlas.md)

## 复看

Chrome 直接打开自包含 HTML。WASD 走，拖动环视，J 找回人物，P 到约 0.96 米，N 依次切换放松、含笑、疑惑、凝神、自然。横移看眼神、头颈和身体是否一起僵转。X 行礼，C 在四条街和米铺间往返，Z 切跑步，V 切跟随，T 换时辰，Y 换天气，H 净景。门口留出身位，跟入店内可继续 P 近看。在原场景飞行或选景后可按 J 返回。

- 两版各 20 张连续流程截图与 report.json。原生行走镜头、表情、行礼、侧背、启步、奔跑、进店、黄昏、夜间、回街和玩家前进均实际运行。往返两次到达，35 次落脚事件中踩水 8 次，写入干湿土印 22 次，另有室内等未写入的脚步。计数不能证明逐帧鞋底贴合。足印使用原有环形槽位的奇数槽，近地 15 米内反馈。查询地表高度和门槛，双脚采样差用 IK，短路径用带水深代价的网格寻路和线段通行检查。测试位置在 site.json。
- compare/view.json 的 base、town 和两原图版均为 R19e 的 view=0，位置 (-19,-198,1.62706)，朝向 (0.04345,-0.05366)。保留城、地表分页、遮挡、雾和阴影管线。仅在米铺一组柜台和陈设处移动物件留出通行宽度，未删除构件。人物投影、镜面和主相机共用蒙皮，角色可见时刷新反射。核查范围限本次机位，没有签收所有视角等价。
- g 的嘴角抬升过高，玩家轻移就转身。i 收小笑幅，加入点头、侧倾、上下看和不等间隔眨眼。近距离非行进状态下约 22° 以内由头颈转向，超出再转身体。compare 有左右及大角度观察，4 米处 faceActive 为 false。早期 f 着色器在判断前没有设置材质编号，数值在变，脸没变。d/e 柜台和门口会卡住，相关目录保留。当前仍会受玩家占住门道影响，朝门外侧让一步可复测。

## 骨架、脸和衣装

统一骨架与动作绑定由 [humanoid.js](../tools/kyoto-actor/humanoid.js)、[bind.cjs](../tools/kyoto-actor/bind.cjs) 和 skeleton.json 共同约束。68 骨，采用 UE4 Mannequin 风格的 root、pelvis、spine_01 至 03、neck_01、head、左右 _l/_r 和手指命名。米制、右手、Z 朝上、+Y 向前，自有垂臂参考姿势。名称、顺序、父级、参考变换、逆绑定或轴不一致拒绝直接装配。UE 动作需要转换，尚未验证外部动画。保留 twist 和 IK 辅助骨，未逐一驱动。根位移由角色控制器负责。独立头像预览的双骨在整城导入时映射到 head 和 spine_03，衣装和头部只有一套骨骼矩阵。衣装按织丰的分件思路单独制作，用原创纹理和 37 片曲面形成小袖、带、裤、袖、手足和草鞋。未装入外部游戏角色。

只读 Blender 元数据在 actor-01/refs.json。Tifa.fbx 的 head 为 4,435 点、8,756 三角形，眼球 864、眉 400、两片睫毛共 7,034、口腔 2,870。头贴图为 2048²，法线和粗糙度为 512²。导入得到的 506 个形变键分别挂在三件 body 网格上，头网格没有这些键。另一份 02.blend 的眼球 864、眉 1,328、睫毛 9,780，含控制器和多个来源的命名，不推断原始游戏精度。两者只比较眼周分层和材质方法。没有复制几何、身份或纹理，也未达到这两套脸的细节水平。

表情参考 [Three.js 脸部形变](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_morphtargets_face.html) 和 [three-vrm 表情管理](https://github.com/pixiv/three-vrm/blob/dev/packages/three-vrm-core/src/expressions/VRMExpressionManager.ts)。[MediaPipe](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) 用途限离线拟合研究。该页无摄像头依赖。沿用 [portrait](portrait-study.md) 的 468 点，预存四组局部形变，闭眼位移随网格提交，眉、口角、颊和眼皮协同。2.05 米内全强度，至 3.3 米平滑淡出，头部出视锥或背对时跳过形变采样。只做视锥和朝向判断，尚无墙体可见性查询。眼神靠局部 UV 偏移和角膜高光近似，皮肤近景增加柔化受光。没有独立眼球、口腔、牙齿、下颌开合、表情法线或完整皮肤散射。侧脸、发际线锯齿、下巴与领口过渡、手腕和袖带穿插、台阶与奔跑滑步还需改善，夜间店内很暗。

## 包体与资源

[逐件清单](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/inputs.json) 含基线和输出 SHA-256。单位为字节。两份 HTML 均为自包含单文件，二选一即可运行。

| 版本 | 城镇输入 | 增量 | 总计 |
|---|---:|---:|---:|
| R19e 原图及头像 PNG | 9,757,158 | 11,394,752 | 21,151,910 |
| R19e 高清及 WebP | 2,349,120 | 3,624,690 | 5,973,810 |

原始脸图集 2,878,612，头像 GLB 8,003,712，头像 WebP 中间 GLB 4,330,928，衣装源图 2,027,450。压缩版保留原始人物几何，单独重排顶点字节平面、索引差分和 gzip，解压后上传浮点数。头像主脸取原图左上 627²，另带 80×627 的后脑补色条，前脸像素密度不变。后脑补色条纵向缩半。PNG 转 WebP 有损，皮肤 0.975、发丝 0.95、衣装 0.96。未证明颜色无损或全部机位等效。

压缩版内嵌头发及头脸几何 2,096,400，衣装几何 686,440，衣料、头发、脸部贴图含 data URL 分别 374,351、187,887、240,107，余量 39,505 含代码与装配数据。头像几何包含耳、发、须、头颈，不能把脸图 180,062 当成整个头。渲染时从参数生成四组形变，数据未单独装包。单人无法测出跨角色去重率。图鉴、原件、离线工具与录像均不在运行包内。相对空城的增量仍明显。

独立人物 GPU 占用按分配估算，几何和索引 8,450,040，1536² 影图按 4 字节估计 9,437,184，骨矩阵 4,352，形变 29,952。复核 i/review 和 i/full 的 report.json 后更正原图与压缩版口径。RGBA8 含 mip 约 13,549,019 / 20,106,603，人物总量约 31,470,547 / 38,028,131，前者为压缩版，后者为原图版。未包含整城 GPU 资源、驱动和临时副本。短测 Chrome 全页 JS 堆最高 556.61 MiB。720p / 1080p 进入页面至 50 帧分别用时 10.26 / 10.12 秒，含解码、编译和环境预热。未取进程显存实值，人物常驻，未验证长时释放。

## 单人性能记录

[汇总](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/i/summary.json) 及同目录 cost 和 split 原始样本。RTX 4060 Ti，Chrome 159.0.8154.113，ANGLE D3D11，4×MSAA，整城和单人同时运行。无录像。每段等 600 ms 后采 4.2 秒，近景关、开、开、关，同机位合并原始样本。关时保留角色、头颈基础动作、AI 和环境。再看 5 米及从 3 米处启动向米铺跑动。一次跑动只采前段，寻路指令由采样脚本触发，调用本身在帧内 AI 计时区间外。1% Low 按最慢 1% 向上取整的帧间隔均值换算。帧间隔来自浏览器回调，分辨率约 0.1 ms。16.7 ms 也严格计作超 16.667 ms，另列大于 17 ms 数量。

| 分辨率与状态 | 帧数 | FPS / 1% Low | P95 / P99 / 最慢 ms | 超预算 / >17 | CPU / GPU 均值 ms | AI / 姿态含表情 / 表情 ms | 总绘制 / 总三角形均值 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 720 关 |506|60.00 / 59.46|16.8 / 16.8 / 16.9|317 / 0|5.441 / 6.859|.0045 / .0767 / .0020|344 / 5485922|
| 720 开 |506|60.00 / 59.52|16.8 / 16.8 / 16.8|308 / 0|5.466 / 6.731|.0091 / .0729 / .0034|344 / 5485922|
| 720 远 |253|60.00 / 59.52|16.8 / 16.8 / 16.8|156 / 0|6.136 / 6.962|.0051 / .0704 / .0008|374 / 5912977|
| 720 跑 |252|60.00 / 59.52|16.8 / 16.8 / 16.8|156 / 0|6.893 / 7.388|.0913 / .0849 / .0024|375.2 / 6043795|
| 1080 关 |506|60.00 / 59.52|16.8 / 16.8 / 16.8|309 / 0|5.282 / 9.127|.0045 / .0723 / .0022|343 / 5670160|
| 1080 开 |505|60.00 / 59.52|16.8 / 16.8 / 16.8|309 / 0|5.286 / 9.070|.0077 / .0743 / .0048|343 / 5670160|
| 1080 远 |253|60.00 / 59.52|16.8 / 16.8 / 16.8|155 / 0|6.140 / 9.032|.0024 / .0668 / .0004|372 / 5952043|
| 1080 跑 |252|60.00 / 59.52|16.8 / 16.8 / 16.8|151 / 0|6.959 / 9.442|.0948 / .0889 / .0040|372.2 / 6082667|

可见和逻辑人物均 1。衣装 63,920、头部含毛发 101,098 三角形。阴影、倒影、主相机共 6 次绘制和 495,054 三角形，已含在总数内。近景开关时表情激活率分别 100% 和 0，5 米为 0，跑动段约 19.84%。CPU 表情计时太短，统计值受精度和噪声影响。未观察到稳定的总耗时上升，不能据此推断开启表情会加速。CPU 与异步 GPU 时间不相加。跑动 CPU 峰值 15.2 / 14.5 ms，GPU 峰值 17.163 / 18.824 ms，AI 峰值 5.8 / 5.7 ms。

另起进程以分段查询看近景，人物准备含影图、倒影、主绘制分别为 720p 的 .234 / .107 / .155 ms 和 1080p 的 .198 / .121 / .195 ms。查询引入明显干扰，整帧 GPU 分段总均值达 14.93 / 16.49 ms。reflect 段含地表准备和等待，不等于纯水面开销。不得把这组数和普通实测相加。尚无多人、跨区或完整长测成绩。

## 复现和交接

在 Astra 根目录，使用本机 Playwright 绝对路径和已装 Chrome。输入均在 ResourceLibrary 的本机研究区。每次用新目录名，保留旧证据。工具随专项更新，当前命令构建 N 版，i 版原件请直接打开上面的两个历史成品。

```powershell
node tools/astra.js study --id kyoto-actor --strict
node --test tests/kyoto-actor.test.js tests/costume-atlas.test.js
python -I -B tests/portrait_test.py
$root = Resolve-Path ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20
$dir = "$root/actor-01"
$tool = "tools/kyoto-actor"
$pw = (Resolve-Path "$env:LOCALAPPDATA/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright").Path
$label = "review-" + [guid]::NewGuid().ToString('N')
node $tool/build.cjs $dir $label both --legacy-head-test # 仅历史技术回归
$run = "$dir/$label"
node $tool/check.cjs $pw $run review
node $tool/check.cjs $pw $run full 町人原图.html
node $tool/compare.cjs $pw $run
foreach ($w in 1280,1920) {
  node $tool/profile.cjs $pw $run $w
  node $tool/profile.cjs $pw $run $w split gpu
}
node $tool/report.cjs $run
node $tool/movie.cjs $pw $run
```

已停用的旧链路从 face-01/town.json、canonical_face_model.obj 和 fold 经 face-check.cjs 生成 v5，再由 head.cjs 与 maps.cjs 重打包。保留这段来源说明便于追溯。禁止继续生成、重打包或精修该头模。历史技术回归只读既有输入。参考资产只读核查用 Blender 5.2 后台 factory-startup、disable-autoexec、reference.py，双横线后依次给全新元数据 JSON 路径和两个输入文件路径。禁止将来源、缓存、输出和录像作为共享包。

技术检查与实玩流程已完成单人范围。没有获得单人美术签收，后续工坊、批量职业与 10 至 200 人性能矩阵仍待验证。保持 0.27.0，未发布新包。
