# 京之町 R16a · 多轮距车辙

[可行走整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r16a/京之町压缩.html) · [同内容未压缩](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r16a/京之町高清.html) · [整套原贴图](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r16a-native/京之町高清.html) · [上版 R15c](kyoto-traffic.md)

从四条出发，W 前行约 5.6 米看布铺前的多组轮印，再走到约 11.2 米看断续的浅沟，低头横移去路肩。鼠标拖动，Shift 加速，M 选路线，H 净景。对照页默认停在前行第二帧。可切换俯看、南门和街口平视。

## 改动

原版把全街的车辙固定在道路中线两边各 0.733 米。用户指出过于整齐，不能反映不同车辆。此次保留寺前町旧鞋印、京都地形与 R15c 的地面材质、碎石、草梗和接触遮蔽。原有地表绘制条带减弱中部连续轮痕，新增的泥脊、压痕和积水由同一条轨迹计算。

- 采用 0.85、1.09、1.31、1.61 米四组轮距。属于美术参数，未作史实考据。同一次经过的左右轮共用一条弯曲中心线，沿道路法向保持各自的固定间距。每段 7 到 20 米，含斜行、偏移和回弯，宽路叠加更密。按道路种子复现，进入另一页不重抽。
- 局部泥地软硬、车重和左右位置影响压痕，允许一侧缺失、两车交叠及浅痕消散。宽度不足 3.4 米的巷道不生成独立车辙。没有按当前车辆实时追加轨迹，没有推演连续转弯或车轮碰撞。土脊有几何，沟底仍为材质和法线效果。
- 继续使用 4 米分页，CPU 每个含车道的近景页保存 16 KiB 纹理数据，另有分段索引。复用接触层原闲置的第一级缩小纹理，32 米窗口覆盖 8×8 页，着色从 9 到 13.7 米淡出。近景缓冲峰值 10,245,984 → 10,941,420 字节。材质数组仍为 27,962,020 字节。两项不包含 JS 堆和整机内存。抽样创建 5,004 页，释放 4,916 页。压缩整城 742,404 → 742,815 字节，增 411 字节。未压缩版 2,346,649 字节，全套原图版 9,754,687 字节。重建新旧两版的普通网页和小包，以及新版全套原图网页，文件均逐字节一致。
- 依赖京都道路和地表通道，留在研究工具。没有改动引擎公开接口、游戏项目或锁包，没有新增安装依赖。未发布，未进行独立 QC 或用户验收。

## 检查与边界

本机证据在 `kyoto16`，compare/index.html 可拖动，compare/audit.json 为数据。原版的两组基准取自 kyoto15 的封存日志和原图，另在 revisit 重跑横穿。按原机位与输入核对，保留启动中的首拍及重新载入的商屋、木桶、运动截图。Chrome 159，RTX 4060 Ti，1280×720，4×MSAA，离线。各版 78 个原机位、8 个俯角、22 个往返样本、12 个横穿样本。另对两版小包从实际飞行视角拍四条七点及本能寺南门，机位偏高，供检查走向。部分树影下压痕辨识度低，起点逆光积水仍有短亮条，路边原有大石和草丛偏硬。

survey.cjs 以 0.25 米间隔抽取两段各 60 米路面，每段取 240 条横截线，横向采样中央 6 米的 97 个点。按生成阶段轮槽权重超过 0.25 的连续区间计数。四条无痕、一道、两道、至少三道的样本由 14、123、103、0 变为 6、25、70、139。另一条南北向路段由 25、87、125、3 变为 16、67、66、91。交叠增加，整体留痕数量也增加。该统计不能直接表示最终可见度、车次或真实通行量。

共检查 120 组四版缩览及 8 组双版俯看，重点机位另看原图。机位、天气、帧号及原有几何对齐，无缺件和近景回退。原贴图和小包 109 组有差异。小包与同内容未压缩版的 120 组中，65 组完全相同，55 组合计 3,207 个像素有差异，最大通道差 2/255，严格复拍未通过。浏览器离线复核对比页的切换、拖动、播放和进入整城。

四条实时时钟往返，旧、新、新、旧行程依次为 56.34、56.16、56.57、56.51 米，帧率 15.82、14.58、16.28、15.46，GPU 帧时 P95 分别为 66.95、75.67、67.15、69.27 毫秒。首轮新版较慢，第二轮顺序反转。没有稳定提升证据，流畅度未通过。全部原始记录见 route.json。

## 复现

沿用 [上版](kyoto-traffic.md) 的本机资料和 Playwright 路径 $pw，以全新证据目录 $e 运行。严格像素复拍如有差异，报告写入后非零退出。

```powershell
node tools/astra.js study --id kyoto-axles --strict
node --test tests/kyoto-axles.test.js tests/kyoto-traffic.test.js tests/kyoto-banks.test.js tests/kyoto-soil.test.js
node tools/kyoto-soil/survey.cjs
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$build = "tools/kyoto-soil/build.cjs"
$cap = "tools/kyoto-soil/capture.cjs"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r15c/京之町压缩.html"
node $build "$e/city" "$e/lib" book build r16
node $build "$e/city" "$e/lib" book pack r16
node $build "$e/native" "$e/lib" full build r16
foreach ($mode in 'all','street','axles') {
  node $cap $pw $old "$e/r15c-zip-$mode" $mode
  node $cap $pw "$e/city/京之町压缩.html" "$e/r16a-zip-$mode" $mode
  if ($mode -ne 'axles') {
    node $cap $pw "$e/native/京之町高清.html" "$e/r16a-native-$mode" $mode
    node $cap $pw "$e/city/京之町高清.html" "$e/r16a-$mode" $mode
  }
}
node tools/kyoto-soil/route.cjs $pw $e r16a
python -B tools/kyoto-soil/review.py $e compare r16a
```
