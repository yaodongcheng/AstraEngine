# R16 绢铺柜面

## 看什么

旧版 [R12 连拍](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r12/silk/) 和 [R16 连拍](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/) 各 13 张，已逐张复看。两组镜头距离不同。R12 的手掌前后扫过，卷面始终不变。R16 原卷、捆带、柜台与人物手势保留。青绢伸出后，双道织边随底部的褶皱开合，抬指和按下时绢面起伏不同。远侧左手仍有悬空感，原卷有木纹，暗花在近景稍显斑驳。

| R16 画面 | 自工位开始 | 局部放出长度 | 指尖到绢面最近距离 |
| --- | ---: | ---: | ---: |
| [到位](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/stage0.jpg) | 起手 | 未绘制 | — |
| [初展](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/stage2.jpg) | 1.067 s | 189 mm | −0.69 mm |
| [搭到下卷](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/stage4.jpg) | 2.033 s | 399 mm | 5.68 mm |
| [抬指](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/stage5.jpg) | 2.517 s | 376 mm | 18.95 mm |
| [按平](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/stage8.jpg) | 3.950 s | 373 mm | −0.17 mm |
| [回卷途中](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/release.jpg) | 6.533 s | 286 mm | −0.08 mm |

[浏览器记录](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r16/silk/report.json) 中，帧内 people.silkDesk 与随后读取的 station.elapsed 相差 33 至 50 毫秒。上表按绘制时刻重放动作，长度为越过顶点的裁片长度，世界长度还需乘铺面比例 0.951637。距离在 CPU 上用原 N 手部顶点和绢面三角形向下相交求得，负值表示轻微压入。最后一张尚未完全回卷。R16 的十次实际提交均进入主画面和阴影列表，本机位没有进入水面反射列表。

## 接入与成本

`require('./bolt.cjs').inject(change,before,source)` 由 build.cjs 在安装体积统计前调用。用 `plainBolt` 关闭。对象仅针对现有 set 28 的绢铺工位，以 worksite.top 为局部原点，沿两个半径 104 mm 的原卷外侧及公切线放下 342 mm 宽的绢面。34 行裁片各用两组变换描述褶顶与褶底，CPU 跟随原理布相位更新 68 组矩阵，GPU 用原有蒙皮、衣料、屋檐遮光和灯光程序完成插值和绘制。未改变建筑、土壤、城市原件、人物动作或相机。绢面为约束曲面，原卷本身仍固定，未模拟整卷旋转或布料自碰撞。

三个层级分别为 3,828、1,980、792 个三角形，缓存分配 190,368、99,648、41,328 字节。启用时占用一行已有姿态纹理，每帧相应增量 4,464 字节，另有各列表的实例编号。访客或火情中止工作后，按模拟时钟在 0.52 秒内回收。主画面、投影和反射走同一顶点变换，没有另编译着色器。未单独测量新增 GPU 时间。

## 复跑与未通过记录

执行 `node tools/kyoto-living/bolt-test.cjs --shots=r16 --json`，也可选 `--shots=r12`。用 R15 静态站点和当次动作代码，在内存中核对插入位置、JS 解析及模拟的三类绘制列表。R12 与 R16 保留的观测坐标分别见 [旧工位回放](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bolt-a/r12-replay.json) 与 [本轮回放](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bolt-a/r16-replay.json)。[源码与证据哈希](../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/bolt-a/manifest.json) 覆盖候选页面和两组原始连拍。R16 的 bolt.js 为 `09b9e20d99bf4caad6a3547ae83e425a309667033701e3dd399a6ca7a2c89dd3`。

- 早期波形的权重可能小于零，单测拦截后已将三个叠加振幅之和限制到 0.49。初次回放脚本还漏传矩阵地址，射线检查拒绝非有限坐标，修正后重新取样。首轮完整采样最大指尖穿入 3.22 mm。收紧顶点附近的弧面，保留捆带余量后降至 0.78 mm。
- R16 按观测工位、实际提交时刻及固定姿态密采，共 288 组有效姿态，266,459 次手部顶点向下命中。最低布边距台面约 86.56 mm，放出部分的前侧顶点未见进入卷面。30 Hz 连续段中 199 次需绘制，141 次指尖距布面不超过 10 mm，底角最大相邻位移 23.93 mm，7.2 秒后完全收回。紧急中断按 30 Hz 另测 18 个时间点，放出量单调下降。未穷举全部三角形相交、读档后的中断相位或多个店铺同时切换。
