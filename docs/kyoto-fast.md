# 京之町 R18f · 整城绘制与帧时间

[进入整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r18f/京之町压缩.html) · [同内容未压缩](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r18f/京之町高清.html) · [原图输入版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r18f-native/京之町高清.html) · [R17d](kyoto-stream.md)

WASD 行走，Shift 加速，鼠标拖动，M 选路线，F 切飞行，H 净景。建议先在四条米铺沿街往返，低头看积水车辙和路肩，再去本能寺和鸭川。启动和跨区跳转的等待不计入行走帧率。

## 改动与代价

- 保留全城布局、各级几何、贴图、光照、天气、影图、倒影、4×MSAA 和显示分辨率。不跳过反射帧，不插帧。每个细节级别按三角形原顺序重排索引，逐字复制顶点九个 32 位分量。独立顶点不超过 65,535 个时使用 16 位索引，否则保留 32 位。地形每 12 个原有地块合并存储，保持原来的可见性判断。
- 按实际绘制需要上传，间隔 32 帧检查，至少闲置 96 帧后删除顶点、索引和顶点数组。保留 CPU 侧几何便于原样恢复。R17d 的 baseBytes 和 terrainBytes 对应整块上传，R18f 两字段改记 CPU 侧原精度数据，分别 258,825,894 和 82,384,596 字节。这部分内存不再随首次上传释放。resident 和 groundBuffers 分别记录实际分配的两类 GPU 缓冲，meshPeak 是二者之和的采样峰值，均不含纹理、阴影、近地细节和驱动额外开销。
- 复用原有 576 列遮挡判断。只从主场景实际选中的近处 c、m 型町屋提取两侧实墙，c 另取背墙。实墙范围内缩，门脸不参与。低精代理不能作为挡板，高处退出。主画面保留每批原顺序，依据当前代理自身包围盒及其他物件扩张后的包围盒过滤。倒影和阴影不用这组遮挡。依赖京都特定墙面尺寸，模型、旋转约定或 LOD 改动时需重新核对。
- 小包 743,449 → 744,051 字节，增加 602 字节。未压缩页 2,352,758 字节，原输入页 9,760,796 字节。旧版两页及新版三页从八份原输入对应的本机库独立重建，分别逐字节一致。没有升级公共引擎、改游戏、发布素材或安装依赖。
- 先复看寺前町 PC 商屋、行走、V21 木桶和拖动。R18a 先分模型，b 按细节等级重排并回收，c 拆地形，d 的独立建筑着色器短测仍超过 20 毫秒，已撤下。e 试验街墙遮挡，短测接近 60 帧。f 补代理自身边界、风动余量和批内顺序。计时副本和中间版本保留，诊断中的裁剪、缩小视口和停用光栅化实验均不用于成品。


## 实时行走

Chrome 159.0.8154.113，离线压缩包，RTX 4060 Ti 8 GB，ANGLE D3D11，1280×720，4×MSAA。按旧、新、新、旧分别启动浏览器，在四条米铺沿街 Shift+W 约 28 米，Shift+S 回到起点。记录实际渲染帧间隔，未注入固定时钟。系统另有显存和 GPU 负载，未关闭其他应用。

|版本|行程 m|帧数|平均 FPS|帧间隔 P95 / 最大 ms|CPU / GPU P95 ms|超过 17 ms 帧数|
|---|---:|---:|---:|---:|---:|---:|
|R17d|56.45|313|26.60|50.0 / 83.5|18.3 / 41.75|307|
|R18f|56.16|702|60.00|16.8 / 16.8|14.4 / 18.07|0|
|R18f|56.16|704|60.00|16.8 / 16.8|14.4 / 18.41|0|
|R17d|56.25|267|22.69|50.1 / 100.1|20.5 / 50.50|251|

两轮街面主场景三角中位数约 372 万 → 186 万。倒影仍约 380 万，地形 492,800。新版两类 GPU 缓冲中位数分别为 41.49 和 29.07 MB，旧版固定为 189.47 和 100.97 MB。GPU P95 已超过 16.67 毫秒，帧间隔测的是浏览器回调，不代表屏幕呈现延迟。未压缩计时副本的短测也出现过约 18.92 毫秒均值。不可从两次约 12 秒的往返推定任意负载和全程稳定。

同一个压缩页不刷新连续六次往返，单程约 28 米，每轮之间停约 1.2 秒。repeat-r18f.json 记录 337.27 米、70.348 秒运动和 3,785 帧。各轮 50.58、53.69、52.66、52.92、53.00、60.00 FPS，合计 53.80 FPS，416 帧超过 17 毫秒，间隔 P95 为 33.3 毫秒，最长 50.2 毫秒，无缺页。另存的 r18f-ground 诊断试验将地形提交量从约 49 万降至约 25 万三角，短测平均间隔仍为 17.63 毫秒。r18f-discard 再丢弃已用完的多采样缓冲，仍为 18.06 毫秒。这两项没有合入。

## 跨区与复拍

额外实测按本能寺南门、鸭川西岸、四条的顺序，切换后等待 1.6 秒，各持 W、S 四秒。第一轮沿用机位的默认移动方式。第二轮保证每段都在步行。两轮均无缺页。

|地点|默认移动，FPS / 最长间隔 ms|强制步行，FPS / 最长间隔 ms|
|---|---:|---:|
|本能寺|60.00 / 16.9|56.14 / 50.0|
|鸭川|58.48 / 116.0|60.00 / 16.9|
|返回四条|59.13 / 50.0|49.79 / 50.1|

鸭川默认视角实际飞行约 222 米，另一次步行约 19.2 米。飞行在 x = 550 附近往返触发两次超过 90 毫秒的间隔，GPU 记录约 119 和 136 毫秒。100 米分区边界会重算顶视遮挡和两级阴影，尚未独立分离每项耗时。步行回到四条的 GPU 中位数 20.11 毫秒，CPU 中位数 8.9 毫秒。连续跨区仍不能承诺 60 帧。

固定时钟按 78 个原机位、8 个附加俯角、22 帧往返和 12 帧横穿复拍四版，加 8 个高位视角对比新旧小包。原版沿用封存的 R17d。保留全套原贴图版，不把小包与原贴图混作同一基线。复看所有缩览和差异最大的 27、50 号机位，没看到墙体穿漏、路面或倒影细节退化。新旧小包 128 组里 73 组完全一致，共 117,964,800 个像素，1,595 个像素最大通道差 1/255，5 个差 2/255。相机、时间、天气、地表分页与近地三角计数全对齐，28 组实际提交的主场景三角减少。全程近地页创建 5,004、回收 4,916、余 88。跳转时两类 GPU 几何缓冲合计采样峰值 253,250,550 字节。

严格复拍未通过。原检查报告 458 项字段差异，来自常驻字节 368、实际三角数 84 和两类缓冲字节 6。新版小包与未压缩同内容版有 66 组共 1,788 像素不一致，最大通道差 2/255。小包相对原贴图版有 106 组不同。未更改原验收条件，逐像素和逐字段差异保留。未进行独立美术 QC 或用户验收，不含 1080p、全城各处实时性能承诺。

证据目录 `kyoto18`。compare/index.html 为滑动对照，compare/audit.json、delta.json 为严格检查与独立像素统计。route.json、district-r18f.json、foot-r18f.json 留真实帧记录，replay 目录保留独立重建。

## 复现

按 [R17d](kyoto-stream.md) 准备独立证据目录 $e 和本机 Playwright 模块路径 $pw，计时和复拍分开串行执行。passes.py 默认检测已存档的对应高清页。最后的严格检查保留对常驻内存、三角数和逐像素一致的要求，预期以非零状态退出。

```powershell
node tools/astra.js study --id kyoto-fast --strict
node --test tests/kyoto-fast.test.js tests/kyoto-stream.test.js tests/kyoto-axles.test.js tests/kyoto-traffic.test.js tests/kyoto-banks.test.js tests/kyoto-soil.test.js
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$build = "tools/kyoto-soil/build.cjs"
$cap = "tools/kyoto-soil/capture.cjs"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r17d/京之町压缩.html"
node $build "$e/city" "$e/lib" book build r18
node $build "$e/city" "$e/lib" book pack r18
node $build "$e/native" "$e/lib" full build r18
foreach ($mode in 'all','street','axles') {
  node $cap $pw $old "$e/r17d-zip-$mode" $mode
  node $cap $pw "$e/city/京之町压缩.html" "$e/r18f-zip-$mode" $mode
  if ($mode -ne 'axles') {
    node $cap $pw "$e/native/京之町高清.html" "$e/r18f-native-$mode" $mode
    node $cap $pw "$e/city/京之町高清.html" "$e/r18f-$mode" $mode
  }
}
node tools/kyoto-soil/route.cjs $pw $e r18f
node tools/kyoto-soil/district-run.cjs $pw $e
node tools/kyoto-soil/district-run.cjs $pw $e r18f walk
node tools/kyoto-soil/route.cjs $pw $e r18f repeat
python -B tools/kyoto-soil/passes.py $pw r17d $e
python -B tools/kyoto-soil/passes.py $pw r18f $e
python -B tools/kyoto-soil/delta.py $e
python -B tools/kyoto-soil/review.py $e compare r18f
```
