# 京之町 R13d · 雨后的路

[小包整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-d/京之町压缩.html) · [同内容未压缩版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-d/京之町高清.html) · [整套原贴图对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-native/京之町高清.html) · [原城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery/京之町高清.html)

2026-12-29　选择 [kyoto-gallery](jp-kyoto.md) 作为整城基线。保留全部原机位、建筑、地形、桥、农田、巡礼路线与原控制器。未改火灾分支。WASD 接管，Shift 加速，拖动视角，M 选路线，F 飞行，H 净景。建议先在四条低头跑一段，返回后看本能寺南门、镜湖池及东福寺。

## 包体和画面

| 同一布局 | 单文件字节 | 口径 |
| --- | ---: | --- |
| 原版高清 / 压缩 | 2,151,027 / 630,342 | 清洲可逆封装 |
| R13d 整套原贴图 | 9,752,167 | 两组共八张 1K 原 JPEG 全部内嵌，作美术对照 |
| R13d 高清 / 压缩 | 2,344,267 / 744,524 | 共享材质样本，压缩包增 114,182 字节，约 18.11% |

760,000 字节为本轮试验预算。原图版未另作压缩，不用它计算小包节省率。两组原料 brown_mud_03、forest_ground_04 均由本机项目只读取得。每组取四块原采样间距的 124² 区域，颜色、遮蔽、切线法线、位移和粗糙度共用 256 项八维编码表。解码时按固定种子旋转、翻转、重叠拼合，法线随朝向变换。表和索引共 127,104 字节。样本选择与量化有损，恢复通道方差也无法还原原图。最外层封装可逆，脚本逐字节比对展开结果。所有内容留在本机，未写入 npm。

- 写实渲染沿用 [R12f](pc-wake.md) 浅水求解、滴水和泥印。地表增加视差、湿泥反射、路肩碎石、落叶及断续泥脊。京之町是第一人称，按 0.76 米行程估算脚步，按地形湿度估算水深。无第三人称骨骼落脚验证。路面只加凸起，原有行走高度和碰撞保持不变。此处不宣称全城具备寺前町逐米雕刻的洼底和排水。
- 开放世界沿用旧地形与城市生成。主路、小巷、店铺路径共用世界坐标，近处额外几何按 4 米分页，10 到 16.7 米下沉淡出，20 米内预取，超过 23 米释放缓冲，离地 30 米以上清空。细材质在 16 到 43 米衰减。原有地形缓冲 100,972,872 字节仍常驻。新增纹理含各级 mip 约 22.37 MB，波场数组 1.31 MB，另有分页、湿度查询和临时内存。这些分项不能当作总显存。
- 复查提炼范围后直接复用原浅水求解。道路坐标、天气字段与材质组合仍依赖本机样段，暂留研究工具。未改公开 API、版本、游戏锁包或 Taikou3d。无新增安装依赖。未发布、未独立 QC，待用户美术复看。

## 对照与失败

证据根目录在本机 `kyoto13`。打开 compare/index.html 可切换左图、分屏拖动、连看往返及进入实景。compare/audit.json 保留全部比较。旧图与新图都来自浏览器，不调色、不裁切。每次固定时钟各拍 78 个原机位，8 个俯视角（含远景），四条前行与返回 22 帧。检查各版视点、光照、天气、帧号和原场景三角数。实时检测另开浏览器，按渲染帧数持键，行程随帧率变化。

- A 版 a-pilot/low1 和 low11 出现平行泥脊和池中碎石，B 版 b-pilot/low11 岸边仍有孤立落叶。增加河池、桥面及湿地排除。镜湖池原岸线折角仍在。
- C 版 c-all/low1 的泥面偏平。四条往返 29 次湿地接触仅触发 4 次抬脚。D 版按通道方差校正编码表，下一次落脚前释放前一脚。保留 C 的整套复拍，脚本归档在 codeC。
- 对照数值中 lower 为画面底部 45% 的 RGB 平均绝对差，contrast 为同区域灰度与 9×9、σ=2 高斯平滑的平均绝对差。该区也可能包括植被、水面和建筑，仅辅助定位纹理差异。

## 实测记录

- 四版各 108 张，共 432 张。Chrome 159、RTX 4060 Ti、1280×720、4×MSAA，各版条件一致。原有几何无缺件或近景回退。固定时钟四条前行 28 米再返回，29 次踩水、29 次抬脚、44 次干地落脚。整组跨机位创建 5,004 页，回收 4,916 页，结束保留 88 页。旧观景位 52 仍受树冠遮挡。
- 两次独立构建的高清和压缩文件均可逐字节复现。小包版与其未压缩版有 51 组复拍完全一致。其余 57 组合计 1,268 个像素有差异，最大单通道差 28，出现在 44 号。严格复拍检查失败，未放宽阈值。与整套原图相比，95 组有变化。四条脚下对比度 3.33，高于整套原图 2.89。本能寺南门 2.77，接近原图 2.79。镜湖池和东福寺分别为 6.65、6.96，低于原图 7.98、8.09，岸土细节仍偏软。
- 初测原高清与新小包分别约 16.77、59.92 帧/秒，行程相差过大（196.8、56.4 米），不据此判断性能提升。review 保留初测。随后在同设备连续单独测两个压缩包，baseline-zip-b 和 d-zip-b 分别 56.08 和 56.00 米，均约 60 帧/秒，帧间隔 P95 均 16.8 毫秒。CPU 中位 8.9 → 9.3 毫秒，GPU 中位 11.73 → 11.82 毫秒，GPU P95 16.27 → 16.61 毫秒。JS 堆观测峰值 166.72 → 186.05 MB。新包实走 211 页创建、123 页回收，分页缓冲峰值 6.95 MB。未覆盖长时运行和全部路线。compare 同时包含两轮结果。

## 独立复现

在 Astra 根目录执行。需本机 gallery、寺前町及项目原图，沿用已安装的 Node、Python、NumPy、OpenCV、Chrome 和 Playwright。先将 $pw 指向本机 Playwright 模块，$e 指向仓库外新建的空目录。各目录只创建一次。网页文件可离线打开。

```powershell
node tools/astra.js study --id kyoto-soil --strict
node --test tests/kyoto-soil.test.js
$base = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-gallery"
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
node tools/kyoto-soil/build.cjs "$e/d" "$e/lib" book
node tools/kyoto-soil/build.cjs "$e/d" "$e/lib" book pack
node tools/kyoto-soil/build.cjs "$e/native" "$e/lib" full
$cap = "tools/kyoto-soil/capture.cjs"
node $cap $pw "$base/京之町高清.html" "$e/base-all" all
node $cap $pw "$e/native/京之町高清.html" "$e/native-all" all
node $cap $pw "$e/d/京之町高清.html" "$e/d-all" all
node $cap $pw "$e/d/京之町压缩.html" "$e/d-zip-all" all
node $cap $pw "$base/京之町高清.html" "$e/base-live" live
node $cap $pw "$e/d/京之町压缩.html" "$e/d-zip-live" live
node $cap $pw "$base/京之町压缩.html" "$e/baseline-zip-b" live
node $cap $pw "$e/d/京之町压缩.html" "$e/d-zip-b" live
python -B tools/kyoto-soil/review.py $e compare
```

压缩前后复拍有任何像素差异或条件检查不匹配，保存报告后非零退出。查看原图并保留不匹配项。
