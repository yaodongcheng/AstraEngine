# 京之町 R15c · 街面车辙

[打开整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r15c/京之町压缩.html) · [未压缩同内容](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r15c/京之町高清.html) · [全套原贴图版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r15c-native/京之町高清.html) · [上版 R14d](kyoto-banks.md)

在四条主街向前走约 11 米，低头横移到摊位一侧再回来。WASD 移动，Shift 加速，鼠标拖动，M 选路线，F 飞行，H 净景。可换到本能寺南门看背光泥地。整城道路按同一规则生成，池岸、桥面、庭院和林下不强铺车辙。没有逐条街手工整理。

## 细节和范围

- 复看寺前町商屋、街道、木桶、运动及 R12f 车辙。复用旧鞋印着色与潮湿地面的脚步系统。按道路横向距离让泥脊网格和车辙法线一起偏移，引入间断的冲刷、低洼积水和干湿变化。凸出的泥脊有几何，鞋印和沟底凹陷仍靠着色。没有改变整城碰撞。
- 沿路肩和车辙边缘成簇生成碎石、草梗与沟石。既有路石用土石样本调节粗糙度和法线，收窄路旁草叶。保留 R14d 水岸、地图、建筑、原机位和移动。旧的路边大石与草丛轮廓仍硬，树荫下部分落叶偏亮，长街远处两道车辙仍显规整。寺前町道路更窄，檐影、店前排水沟和杂物也更多，不能据此认定两处美术等效。
- 4 米近景分页复用原回收机制。按碎石和叶片落点在眼前 16 米范围维护接触遮蔽，跨页处理，3.9 到 5.9 米淡出。每格约 1.56 厘米。该层只模拟地面接触处的变暗，不能替代动态投影。
- 小包仍用 R13d 的两套采样材质和清洲编码管线，整城 740,202 → 742,404 字节，增 2,202 字节（0.30%）。同内容未压缩 2,345,081 字节，八张原图版 9,753,119 字节。全精度输入留在本机。研究受京都地形和道路数据约束，未改公共 API、引擎版本、游戏项目或依赖。无外发，未经独立 QC 或用户验收。

## 实景回归

本机证据目录 `kyoto15`。打开 compare/index.html 可拖动对照。compare/audit.json 保存逐帧差异，route.json 保留实时样本。t-ruts.png 为寺前町不同场景的参考。r15a-street 的积水拉成长亮线，r15b-street 与 r15b-all 中间版过干，沿街大石缺少纹理。均保留源快照和失败图。

Chrome 159 离线，RTX 4060 Ti，1280×720，4×MSAA。R14d 小包、R15c 全套原贴图、未压缩采样版、小包分别独立载入。每版固定时钟检查 78 个机位、8 个俯角、22 张往返和 12 张横穿图。四条主街向前 11.2 米后向下拖 259 像素，再向右走 4 米和向左返回，每 0.8 米采一帧。

四条起点近景绘制三角 96,201 → 131,457。全路线采样中，原地形仍为 3,362,646 三角，近景分页共创建 5,004 页，回收 4,916 页，剩余 88 页。近景缓冲峰值 6,957,756 → 10,245,984 字节，材质数组 22,369,616 → 27,962,020 字节。另有 CPU 落点表和上传缓存，以上分项不代表总内存。横穿返回原位时，绘制的新增石屑 5,442、草梗 2,018、沟石 71，均与出发一致。固定时钟街道往返记录到 29 次踩水、29 次抬脚、44 次干地接触。

### 结果与限制

共 480 张实拍。机位、光照、天气、帧号、原场景几何一致，无缺件、加载中或近景回退。120 组缩览均复看，部分原机位仍被树冠或屋顶挡住。四条、本能寺南门都能看到路肩和车辙，背光位置细物辨识度低。横穿抽帧未见成片消失，不能排除帧间闪动。原贴图版和小包 107 组有差异，原贴图在车辙近看时保留更多湿泥斑块和深鞋印细节。小包与同内容未压缩版 88 组逐像素一致，32 组共 1,158 个像素不同，最大通道差 1/255，严格检查非零退出。旧版与新版重建网页和包体均与对应候选逐字节相同，含 R15c 全套原图版。verify-r15-book/inputs.json 补录了 impress.glsl 的指纹，原封存文件未动。

实时时钟下四条前进约 28 米后退回。按旧、新、新、旧的顺序各自重启浏览器，实走 56.29、56.29、56.43、56.45 米，平均帧率 18.14、18.13、18.45、18.11。GPU 帧时 P95 分别为 57.04、66.85、57.88、59.50 毫秒。首轮新版尾帧开销更大，不能认定性能提升或流畅通过。此次仅测这段路。整城可打开和走动，尚未验证所有支路或持续长时移动。对比页离线实测了图片解码、切换、拖动、往返播放和跳转进入整城。

## 复现

按 [R13d](kyoto-soil.md) 准备原件、Python 环境与 Playwright 模块路径 $pw。使用仓库外的全新目录 $e。保留旧包和原证据。末步如有像素差异或条件异常，写报告后返回非零。

```powershell
node tools/astra.js study --id kyoto-traffic --strict
node --test tests/kyoto-traffic.test.js tests/kyoto-banks.test.js tests/kyoto-soil.test.js
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$build = "tools/kyoto-soil/build.cjs"
$cap = "tools/kyoto-soil/capture.cjs"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r14d/京之町压缩.html"
node $build "$e/city" "$e/lib" book build r15
node $build "$e/city" "$e/lib" book pack r15
node $build "$e/native" "$e/lib" full build r15
foreach ($mode in 'all','street') {
  node $cap $pw $old "$e/r14d-zip-$mode" $mode
  node $cap $pw "$e/native/京之町高清.html" "$e/r15c-native-$mode" $mode
  node $cap $pw "$e/city/京之町高清.html" "$e/r15c-$mode" $mode
  node $cap $pw "$e/city/京之町压缩.html" "$e/r15c-zip-$mode" $mode
}
node tools/kyoto-soil/route.cjs $pw $e r15c
python -B tools/kyoto-soil/review.py $e compare r15c
```
