# 京之町 R14d · 水岸与地表

[打开小包整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r14d/京之町压缩.html) · [未压缩同内容](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r14d/京之町高清.html) · [整套原图对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r14d-native/京之町高清.html) · [上版 R13d](kyoto-soil.md)

承接 R13d，继续使用原版全部地形、建筑、城镇布局、相机和行走逻辑。WASD 接管，Shift 加速，鼠标拖动，M 选路线，F 飞行，H 净景。对照页从镜湖池低头角开始，拖动分隔线。四条脚下、本能寺南门、镜湖池和东福寺用作试调，未用鸭川西岸浅滩和二条龙跃池调参。

## 包体和范围

| 内容 | 字节 |
| --- | ---: |
| R13d 压缩 | 744,524 |
| R14d 压缩 | 740,202 |
| R14d 同内容未压缩 | 2,335,802 |
| R14d 八张原图对照 | 9,743,840 |

同一套清洲编码器。压缩成品减少 4,322 字节，较最初 kyoto-gallery 仍多 109,860 字节。交付网页省略独立行的开发注释，源码保留。两组共 127,104 字节的材质表和索引与 R13d 逐字节相同，仍是采样重建。没有降采样或另外下载贴图。旧版和新版的未压缩页及小包、R14d 的整套原图版均已独立重建，文件分别与对应候选一致。

- **地面材质**使用原有植被密度、道路磨损、耕地和岸距决定腐殖土、砂砾、苔色和湿润度。近处复用石土细法线，远处衰减。高光与颗粒随环境变化，街心仍保留泥脊及浅水脚印。
- **池岸**原地图另有三座自然池塘，旧网格顶点在干地与深水之间切换。现在对原轮廓求带符号的最近岸距，写入原顶点通道，结合河道已有的浅水、砂砾和反射。湿岸降低积水反射权重，减少重复反射。水色边界可以比碰撞边界略有偏移。地形采样间隔最宽仍为 5 米，未将岸坡重建成厘米级碰撞。
- **生产与开销**岸距按每顶点一字节保留，约 1.68 MB。卵石和细草随原 4 米分页生成、释放。镜湖池俯看，近景分页缓冲从 3,027,420 到 3,972,564 字节，绘制三角从 80,661 到 103,425。新增绘制 838 颗卵石和 884 片草叶。原地形 3,362,646 三角和常驻材质大小不变。上述为局部分项，不能代替总内存。
- **试验取舍**沿用本机寺前町、京都与清洲研究管线。岸距接入仍依赖京都水域形状、地形约定和材质通道，保留在研究工具。未改引擎 API、游戏项目和锁包，未新增安装依赖。候选仅留本机，未发行或进行独立 QC。

## 实拍记录

本机证据目录 `kyoto14`。compare/index.html 可拖动对照，compare/audit.json 含逐帧差异及运行记录。各版使用同一 Chrome 离线打开，分辨率 1280×720，4×MSAA。每版固定时钟 78 个原机位、8 个附加俯角、四条往返 22 帧。分开运行实时测试。四条使用 Shift 加 W、S，镜湖池在原 11 号视角向下转，再用 Shift 加 D、A 横移。实时测试按渲染帧数持键，帧率变化会影响路程。

- r14a-pilot/low11 的直角已消失，但反射开关在泥地留了一条斜线。r14b-pilot 逐渐降低池边积水反射，保留未铺卵石的参考。r14c-pilot 和 r14c-all 的卵石偏黑、偏大、过密，最终版减少堆积并提高间接光，草叶接受双面透光近似。A、B、C 保留网页与代码快照。
- 画面下部 45% 的灰度高频差采用 R13d 同一算法。四条 3.33 → 3.34，本能寺南门 2.77 → 2.74，镜湖池 6.65 → 6.86，东福寺 6.96 → 7.86。使用全部原图的 R14d 在后两处为 8.22、9.00。草和石头也会影响局部反差，不能据此判定美术等效。

### 复拍和资源回收

四版共 432 张。相机、天气、帧号和原有几何均对齐，缺件和近景回退计数为零。固定时钟四条往返共 29 次踩水、29 次抬脚、44 次干地接触。跨机位合计创建 5,004 页，回收 4,916 页，剩 88 页。近景分页缓冲峰值 6,957,756 字节。R14d 小包与自己的未压缩版本复拍有 53 组逐像素相等，55 组共 1,140 个像素存在差别，最大通道差 28 在 44 号，严格检查未通过。全套原图与小包有 96 组存在差别。旧观景位仍有树冠遮挡，维持所有原机位。

鸭川西岸浅滩（30）和二条龙跃池（41）也使用同一水边规则，当帧新增绘制的岸石分别为 722 和 603 颗。鸭川岸边比旧版深，画面下部高频差从 3.72 降到 3.57，整套原图为 3.72。水面远处倒影有波折，大叶灌木的轮廓依旧生硬。原有木廊和池上亭保持不变。

### 性能测试的适用范围

Chrome 159，RTX 4060 Ti。首组各按键 350 渲染帧。实际路程 169.72 和 208.90 米，分别 19.79 和 15.83 帧/秒。11 号机位默认为飞行，横向飞过约 1,359 和 1,336 米，分别 58.97 和 60.00 帧/秒。这是跨区加载观察，不能代表岸边步行性能。初测帧率不作速度提升依据。

补测 route.json 在四条向前走 28 米后转为倒退，回到原横坐标后结束。顺序为旧、新、新、旧，行程分别为 56.50、56.61、56.06、56.11 米，帧率分别为 15.55、16.33、15.62、15.76。GPU 帧时 P95 分别为 69.36、64.71、67.15、66.78 毫秒。两次比较快慢次序不同，没有稳定提升证据。两版在这轮现场均没有复现上轮短程 60 帧，原因未确定，流畅性未通过。

另在镜湖池 11 号用 F 落地，确认步行后向水边前进、横移、折返，共 9.6 米。d-zip-bank-walk 和 r14d-zip-bank-walk 各 13 张，全部视点坐标一致。bank-walk.png 汇总前后对照。未见原岸线直角和 A 版反射断带。旧有宽草叶和地面交界仍显生硬，近看石子缺少接触阴影。

## 复现

先准备 [R13d](kyoto-soil.md) 中的本机原件和 Playwright 路径。使用仓库外全新空目录 $e，保留原证据。最后一步如有像素差异或条件异常，写报告后非零退出。

```powershell
node tools/astra.js study --id kyoto-banks --strict
node --test tests/kyoto-banks.test.js tests/kyoto-soil.test.js
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-d/京之町压缩.html"
$build = "tools/kyoto-soil/build.cjs"
node $build "$e/city" "$e/lib" book build r14
node $build "$e/city" "$e/lib" book pack r14
node $build "$e/native" "$e/lib" full build r14
$new = "$e/city/京之町压缩.html"
$cap = "tools/kyoto-soil/capture.cjs"
node $cap $pw $old "$e/d-zip-all" all
node $cap $pw "$e/native/京之町高清.html" "$e/r14d-native-all" all
node $cap $pw "$e/city/京之町高清.html" "$e/r14d-all" all
node $cap $pw $new "$e/r14d-zip-all" all
foreach ($mode in 'live','bank-live') {
  node $cap $pw $old "$e/d-zip-$mode" $mode
  node $cap $pw $new "$e/r14d-zip-$mode" $mode
}
node tools/kyoto-soil/route.cjs $pw $e
node $cap $pw $old "$e/d-zip-bank-walk" bank-walk
node $cap $pw $new "$e/r14d-zip-bank-walk" bank-walk

python -B tools/kyoto-soil/review.py $e compare r14d
```
