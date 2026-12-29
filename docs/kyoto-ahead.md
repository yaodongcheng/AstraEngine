# 京之町 R19e · 分区阴影与连续帧时间

[打开可行走整城](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r19e/京之町压缩.html) · [未压缩同内容](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r19e/京之町高清.html) · [全套原贴图输入版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r19e-native/京之町高清.html) · [R18f](kyoto-fast.md)

WASD 移动，Shift 加速，M 选路线，F 切换飞行，鼠标拖动视角，H 净景。先从四条米铺沿街往返，再去本能寺南门和鸭川西岸，最后回米铺。鸭川默认是飞行，F 落地后另测步行。

## 连续行走

本机离线 Chrome 159、RTX 4060 Ti 8 GB、ANGLE D3D11，1280×720，4×MSAA。每版独立启动，从四条米铺持 Shift+W 约 28 米，再持 Shift+S 回起点，连续做六次。轮间等 1.2 秒，统计仅含移动。两版未同时运行，其他程序的显存占用和负载会波动。分辨率、贴图、光照、采样、倒影和原细节级别都保留，未插帧。

|实测|R18f|R19e|
|---|---:|---:|
|六轮总里程|337.67 m|336.95 m|
|移动时间|70.415 s|70.331 s|
|渲染帧|3,613|4,220|
|平均帧率|51.31|60.00|
|帧间隔 P95|33.4 ms|16.8 ms|
|最长间隔|50.1 ms|16.9 ms|
|超过 17 ms|585|0|
|缺页|0|0|

旧版各轮 50.73、58.46、47.03、47.32、54.62、49.72 FPS。新版六轮均约 60.00 FPS，GPU 计时 P95 仍在 19.16 至 20.27 毫秒，CPU P95 最高 17.2 毫秒。浏览器回调、异步 GPU 计时与实际屏幕呈现是不同指标。这项测试通过不代表高分辨率和其他系统负载都能锁住 60 帧。

## 实现与代价

- 复看寺前町 PC 商屋、移动、V21 木桶和转动。沿用 R18f 的分级原精度缓冲、路肩和车辙。利用已验证的町屋墙面判断整块地形是否被挡住。保留供积水和河面倒影使用的原投影范围。四条街连续往返时，地形提交三角中位数从 492,800 降到272,000 至 275,200。按不可变建筑种类缓存距离上限。地表程序只编译地形和近地细物使用的分支，主画面和倒影仍用原材质程序。保留离屏颜色和深度，取消最终画布无用的默认深度附件。
- 分区仍以 100 米划分。按当前移动方向计算边界交点，对临近的两次切换按序准备顶视遮挡与远阴影。用原 4096 贴图精度，在多帧里绘制确定能参与的投影物。到达时重新检查交点四米范围内受可见距离或细节级别影响的物件，补齐后才切换。改变光照、门状态、路面选项，转向或停留过久时丢弃无效缓存。未就绪、突然跳转或手持设备路径保留原绘制方式。
- 额外临时深度附件单区约 128 MiB，两个相邻区峰值约 256 MiB。按每像素四字节估算，不含驱动开销。停止后过期回收，采样见 shadowWork。仍保留 R18f 的 CPU 几何缓存。缓冲峰值与磁盘包体无关。
- 去掉仅在网页内声明、没有调用的两个网格查询模块。主包 744,051 → 743,338 字节，减少 713 字节。高清页 2,349,120 字节，全套原图页 9,757,158 字节。两版五个网页均已另行重建并逐字节核对。未改游戏工程、引擎公共接口与锁包，未加依赖。仅本机研究。
- 中间失败均保留。R19a 单次预判遇到相邻两条边界，仍有 116.7 毫秒间隔。R19b 两段准备完成四次切换，额外深度资源翻倍。R19c 每帧固定预算过小，回程只赶上三次。R19d 构建替换误删了距离比较，检查生成页时发现，未作为验收版。R19e 改为按剩余路程调度并补齐缓存边界测试。


## 实时补测与美术复查

四条街每次重启浏览器，按旧、新、新、旧分别跑 56 米。记录回调间隔与从按键前到松键后的实耗，后者含控制和采集耗时。

|版本|FPS|实耗 FPS|P95 ms|最长 ms|超过 17 ms|
|---|---:|---:|---:|---:|---:|
|R18f|56.93|56.68|33.3|50.2|35|
|R19e|59.92|59.55|16.8|33.3|1|
|R19e|60.00|59.66|16.8|16.9|0|
|R18f|56.68|56.42|33.2|50.0|36|

本能寺南门、鸭川西岸、返回四条各移动八秒。沿用默认相机时，R19e 三段分别 60.00、59.75、60.00 FPS，最长间隔 16.9、33.3、17.0 毫秒。鸭川飞行约 224 米，按经过时间计算约 59.57 FPS，四次边界切换提前准备完毕，另一次预判在跳转后取消。R18f 同测 鸭川飞行平均 59.25 FPS，按经过时间约 58.61 FPS，最长渲染帧间隔 49.3 毫秒。另对 R19e 三处全部切到步行，每处约 19.2 米，均约 60 帧，没有超过 17 毫秒的样本。

单独用临时 Chrome 加 --disable-frame-rate-limit 和 --disable-gpu-vsync，不修改用户配置。压缩页四条街往返约 56 米，按实际经过时间旧版 774 帧 / 15.361 秒 = 50.39 FPS，新版 833 帧 / 12.7843 秒 = 65.16 FPS。按回调间隔分别为 50.83 / 66.52 FPS。旧版 P95 / 最长为 96.2 / 258.7 毫秒，新版为 31.4 / 222.6 毫秒。此处每版只跑一轮，解除限制后帧间隔波动较大，只证明该路线平均吞吐超过 60，不代表稳定高刷新率或物理显示帧率。

保留 R18f 原封存机位。对照新旧小包 128 组图像，含 78 个原机位、8 个附加俯角、22 个往返时刻、12 个横穿时刻和 8 个高位视角。逐张缩览，另复看差异最大的 44、37、59 号。没看到路面细节退化或物件漏画。117,964,800 个像素里 9,847 个像素有差异，18 组完全一致。44 号最大通道差 28/255，同版高清与小包复拍在该机位也出现最大 28/255 的差异。不能把全部差异归因于新实现。新版 120 组四路对比中，高清与小包有 100 组共 13,234 个像素不同，全套原贴图输入版与小包有 117 组不同。

严格逐像素和逐字段复拍未通过。compare/audit.json 提示高位 pass5、pass6 的 resident 不同。补充脚本 delta.py 保留失败，首个差异是 v1 的 meshPeak，未生成 delta.json。对原始字段逐项复查，128 组有 39 组地形缓冲、28 组几何峰值和 2 组常驻缓冲不同。其他原始帧字段对齐，未发现缺页和近景回退。两版完整复拍结束时的两类几何缓冲合计采样峰值均为 253,250,550 字节，近地页峰值均为 11,297,136 字节。这些数值不含分区阴影额外资源。

另按固定时钟飞越鸭川同一路段，17 个时刻的相机、天气、光照和主场景三角数对齐。旧版计算遮挡后会跳过该次呈现，导致往返渲染帧号相差最多四帧。这组单列，不与 128 组原机位合并计分。1,623 个像素不同，最大通道差 24/255。前进第 208 帧超过 3/255 的差异落在 x=595–611、y=302–303，位于远岸。跨区阴影边缘不能宣称逐像素等效。未完成独立 QC 和用户美术验收。

本机证据在 `kyoto19`。speed.html 看六轮帧时间、跨区与 17 组原图，compare/index.html 左右滑动比较其余机位。route.json、repeat-版本.json、district-版本.json、foot-r19e.json、uncapped.json 保留逐帧记录。compare/audit.json 为严格复查和新旧小包统计，replay 为独立重建。

## 复现

按 [R18f](kyoto-fast.md) 准备独立证据目录 $e 和本机 Playwright 模块路径 $pw，计时和复拍分开串行执行。passes.py 默认检测已存档的对应高清页。最后的严格检查保留对常驻内存、三角数和逐像素一致的要求，预期以非零状态退出。

```powershell
node tools/astra.js study --id kyoto-ahead --strict
node --test tests/kyoto-ahead.test.js tests/kyoto-fast.test.js tests/kyoto-stream.test.js tests/kyoto-axles.test.js tests/kyoto-traffic.test.js tests/kyoto-banks.test.js tests/kyoto-soil.test.js
New-Item -ItemType Directory "$e/lib"
python -B tools/kyoto-soil/materials.py "$e/lib"
$build = "tools/kyoto-soil/build.cjs"
$cap = "tools/kyoto-soil/capture.cjs"
$old = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-soil-r18f/京之町压缩.html"
node $build "$e/city" "$e/lib" book build r19
node $build "$e/city" "$e/lib" book pack r19
node $build "$e/native" "$e/lib" full build r19
foreach ($mode in 'all','street','axles') {
  node $cap $pw $old "$e/r18f-zip-$mode" $mode
  node $cap $pw "$e/city/京之町压缩.html" "$e/r19e-zip-$mode" $mode
  if ($mode -ne 'axles') {
    node $cap $pw "$e/native/京之町高清.html" "$e/r19e-native-$mode" $mode
    node $cap $pw "$e/city/京之町高清.html" "$e/r19e-$mode" $mode
  }
}
foreach ($tag in 'r18f','r19e') {
  $file = if ($tag -eq 'r18f') {$old} else {"$e/city/京之町压缩.html"}
  node $cap $pw $file "$e/$tag-zip-seam" seam
}
node tools/kyoto-soil/route.cjs $pw $e r18f repeat
node tools/kyoto-soil/route.cjs $pw $e r19e
node tools/kyoto-soil/district-run.cjs $pw $e r18f
node tools/kyoto-soil/district-run.cjs $pw $e r19e
node tools/kyoto-soil/district-run.cjs $pw $e r19e walk
node tools/kyoto-soil/route.cjs $pw $e r19e repeat
python -B tools/kyoto-soil/passes.py $pw r18f $e
python -B tools/kyoto-soil/passes.py $pw r19e $e
node tools/kyoto-soil/route.cjs $pw $e r19e uncapped
python -B tools/kyoto-soil/delta.py $e r19e
python -B tools/kyoto-soil/speed.py $e
python -B tools/kyoto-soil/review.py $e compare r19e
```
