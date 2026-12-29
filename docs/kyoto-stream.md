# 京之町 R17d · 倒影与路肩

[进入可行走整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r17d/京之町压缩.html) · [未压缩同内容](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r17d/京之町高清.html) · [全套原贴图](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r17d-native/京之町高清.html) · [上版 R16a](kyoto-axles.md)

四条街向前 11.2 米后低头，再向右横穿 4 米看摊位前的沟石、草梗和砂土。WASD 行走，Shift 加速，鼠标拖动，M 选路线，F 切换飞行，H 净景。可从对照页切到泥脊近看、街口平视或鸭川。

## 耗时定位与取舍

保留 R16a 四种轮距、路网与整城内容。先复看寺前町商屋、步行、V21 木桶转动和京之町。独立计时副本的四条街段中，R16a 倒影部分的 GPU 中位数约 33.07 毫秒，主场景几何 18.97 毫秒，地形和近景细物分别为 1.38 和 1.62 毫秒。现场一次约 880 万个倒影三角，其中约 614 万来自 144 米外两类町屋。旧版主画面在远处已使用 D 档建筑，倒影仍逐栋提交完整形体。

- 街道水洼的反射视图对 c、m 两类町屋在中心距离超过 144 米加包围球半径时复用主画面的远景模型。主相机、投影、阴影、镜面分辨率和 4×MSAA 保持。对可见的天然水域地块，若眼位进入其外扩 48 米范围，或世界坐标眼高超过 8 米，恢复原反射路径。远处湿痕上的局部倒影允许变化，边界切换尚未做全城长时压力测试。
- 近景网格按实际顶点高度记录包围盒，保留草叶跨页、雪层和下沉余量。绘制前用既有视锥测试排除画面外分页。四条起点近地提交 48 → 27 页，136,270 → 86,633 三角，仍创建 76 页，近处物件的生成密度未降低。固定时钟全路线共创建 5,004 页，回收 4,916 页，剩 88 页。
- 地表复用原有泥土和砂砾。车辙图的蓝通道记录路肩位置，在交叉口抑制街心染色。退水边缘与车辙低处增加湿泥过渡，路边补碎砂、贴地弯草、沟石潮斑和卷曲落叶。保留窄巷和门前入口。原有宽草叶与石头切面仍明显，部分逆光积水有亮边。
- 压缩单文件 742,815 → 743,449 字节，增 634 字节。未压缩 2,350,041 字节，全套原图版 9,758,079 字节。近景缓冲峰值 10,941,420 → 11,297,136 字节。地表材质数组仍为 27,962,020 字节，这两项不代表整机内存。已独立重建两版网页与小包及新版原图页，分别逐字节一致。
- 此处采用京都专用模型、湿区和路网约定。未改引擎公共接口、项目锁包或游戏项目。未新增安装依赖。仅本机研究，未发布，未经独立 QC 和用户美术验收。

## 验证记录

本机证据目录 `kyoto17`。compare/index.html 为滑动对比，compare/audit.json 为逐帧记录。Chrome 159，RTX 4060 Ti，1280×720 离线。旧版沿用 kyoto16 封存的完整机位、图像和日志。分别检查 78 个原机位、8 个附加俯角、22 张往返与 12 张横穿，两版小包另加 8 个高位视角。实时帧率使用实际压缩页，计时副本只用于归因。

R17a 仅调整倒影，中位数约 13.87 毫秒，鸭川 30 号机位相对旧版有 736 个像素最大通道差超过 3/255，保留失败。R17b 草叶生成丢失局部角度常量，未启动，保留报错。R17c 补回常量，巷口路肩带影响街心，R17d 按宽路和交叉口分开计算。旧候选与各阶段源码快照保留。

### 实测结果

四条主街固定距离往返，每次重启 Chrome，按旧、新、新、旧各跑一次。route.json 含逐帧样本。

| 候选 | 行程 m | FPS | 帧间隔 P95 ms | GPU P95 ms | CPU P95 ms | 倒影三角中位数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| R16a 第一次 | 56.43 | 16.41 | 66.8 | 69.67 | 30.0 | 8,756,518 |
| R17d 第一次 | 56.27 | 24.63 | 50.1 | 44.63 | 21.4 | 3,799,081 |
| R17d 第二次 | 56.27 | 25.24 | 50.1 | 49.76 | 20.9 | 3,797,426 |
| R16a 第二次 | 56.57 | 18.97 | 66.7 | 57.89 | 17.6 | 8,791,629 |

两次帧率的算术平均值由 17.69 升至 24.94，约提升 41%。未达到稳定 30 FPS，路程只覆盖这段主街，不能推到所有地段。R17d 分段计时副本中，倒影中位数 17.01 毫秒，主场景几何 20.66 毫秒，地形与近地绘制 2.62 和 2.02 毫秒。地面着色比原来贵。分段与实际走路分开跑，时序与路程不同，不能直接相加估算帧率。

另用未注入计时器的压缩页固定时钟复核，数据见 reflection.json。机位 1 和 19 的倒影三角分别从 8,843,144 降至 3,607,212 和从 8,100,980 降至 3,689,157。11、30、36、41 号倒影三角与原版逐项相同。六处原有主场景和原地形三角都一致。近景页按视锥剔除，计数另列。

共复看 120 组四版缩览、8 组双版高位视角和重点原图。复拍相机、天气、原有几何与帧号对齐，未见缺件、近景回退或加载中。新版小包和全套原贴图版有 105 组不同。小包和同内容未压缩版有 58 组逐像素一致，另 62 组共 1,169 个像素有差别，最大通道差 28/255 出现在 44 号机位。严格逐像素复拍未通过。

## 复现

按 [R16a](kyoto-axles.md) 准备全新证据目录 $e 和本机 Playwright 模块路径 $pw。GPU 分段诊断使用另存的未压缩副本。单独执行每次计时，避免相互影响。最后一步若比较条件或逐像素复拍不一致，会保留报告并非零退出。

```powershell
node tools/astra.js study --id kyoto-stream --strict
node --test tests/kyoto-stream.test.js tests/kyoto-axles.test.js tests/kyoto-traffic.test.js tests/kyoto-banks.test.js tests/kyoto-soil.test.js
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$build = "tools/kyoto-soil/build.cjs"
$cap = "tools/kyoto-soil/capture.cjs"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r16a/京之町压缩.html"
node $build "$e/city" "$e/lib" book build r17
node $build "$e/city" "$e/lib" book pack r17
node $build "$e/native" "$e/lib" full build r17
foreach ($mode in 'all','street','axles') {
  node $cap $pw $old "$e/r16a-zip-$mode" $mode
  node $cap $pw "$e/city/京之町压缩.html" "$e/r17d-zip-$mode" $mode
  if ($mode -ne 'axles') {
    node $cap $pw "$e/native/京之町高清.html" "$e/r17d-native-$mode" $mode
    node $cap $pw "$e/city/京之町高清.html" "$e/r17d-$mode" $mode
  }
}
node tools/kyoto-soil/route.cjs $pw $e r17d
node tools/kyoto-soil/mirror-check.cjs $pw $e
python -B tools/kyoto-soil/passes.py $pw r16a $e
python -B tools/kyoto-soil/passes.py $pw r17d $e
python -B tools/kyoto-soil/review.py $e compare r17d
```
