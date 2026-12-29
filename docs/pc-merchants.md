# 寺前町 R7d · 布店与陶铺

2026-12-29　[进四号店](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/daylight/r7d/Town.html) · [南街](../ResourceLibrary/architecture/jp-sengoku/studies/pc-town/daylight/r7d/Street.html) · R6 与 R7d 实测对照（`r7d.html`） · 逐图数据（`r7d-metrics.json`） · [R6](pc-shared-light.md)

WASD 行走，拖动环视，P 进出，V 平视，H 面板，G 回到店门口。先看四号店布柜，再看八号店天光落在陶罐上，最后退到街心背光看人物。独立本机研究，无新增游戏调用、公开 API、包版本或运行时依赖。未做独立 QC、整城或用户美术验收。

## 对照《刺客信条：影》

以公开的[工作室美术展](https://quebec.ubisoft.com/en/assassins-creed-shadows-artblast/)、[房屋套件作者说明](https://felixrobitaille.artstation.com/projects/8BzWNO)、[环境作者说明](https://teodorr.artstation.com/projects/98XJxo)和[育碧 Anvil 技术文章](https://www.ubisoft.com/en-ca/game/assassins-creed/news/3aw71nNlR7kZJzoCATuNtm/inside-anvil-the-technology-powering-assassins-creed-shadows)为参照。未取得整本画册，未抽取其资产。以下为本街实测后的判断。

- 远处从屋面、院墙、地形、林缘和空地辨认场所。街口塔楼有方向感，但商铺檐线、退距和开间相近。先在原占地上试换两类檐口与院落边界，比较 walk、bridge、sunroad 和跑街时转角能否辨认。建筑作者的互换套件例子来自乡居，町屋的尺度与史料仍需独立核对。
- 檐下应能看出商家如何进货、展示与收纳。现有柜台、桶、车在多店重复。R7d 先区分布店与陶铺，后续需补搬运磨损、堆放疏密与作业空间。避免给每扇门都贴同样醒目的纹样。
- 近处看一片光如何穿过开口落到衣甲、布面、陶器和地板。人物与街景沿用共用光照，仍缺纸门透光、木地板暖反射、背光脸部层次。不同季节的风、雨、积水、植被与衣料联动未覆盖。优先复测人物从街上经过檐影到内堂再回望的一整段。

## 实物和失败记录

- 保留 PC 全精度输入、703 个实例、3,359,338 个模型三角形和另计的 79,332 个路肩三角形。追加 7 种共用原型，独立 66,068 三角形，25 个实例合计增加 300,112 三角形。共 728 个实例、3,659,450 模型三角形。三、四号陈列织物，七、八号陈列陶器，一号补部分陈设。货架按原店铺局部坐标变换，仍需指定店号、方向与偏移。八号已用于调釉面，本轮不能算独立盲测。
- 新物件进入原有模型分页、遮挡、碰撞、阴影和倒影流程。新原型仅有全精度一档。布面在原纹理上叠加滤波纹样，釉面按 11 处开口、法线和视角估计反射亮斑，19 个架柜用局部遮蔽加强落地。未实现真实反射追踪、完整间接光、可拿取物品或人物动作。远景与角色本身基本未变。
- 保留 R7a、R7b、R7 和八号旧釉面（`r7-trade/8-1-street.png`）。早期侧架使四号出门随行相机提前缩近约 7 cm，现沿墙后移并保留碰撞。第一人称仍会被近处挂布挡住，部分墙角空白。两版一号店自动进店均返回 unavailable。
- R7d Town.html 为 60,761,775 字节，SHA-256 为 `06c2dd6f421b130d825d686aa6e460c3df1e843f5b7c3881c0dc5ed8c44f6df1`。新目录重建哈希一致。受限输入与整街成品留本机，证据在仓库外。

## 实测

Chrome 159.0.8154.113、RTX 4060 Ti、4× MSAA。沿用 R6 原有 134 对照位置，增加 26 个室内环视与进出视点。原机位组 1920×1152，其余 1280×720。浏览器逐对解码、分组并排目检，核对 160 对日照、镜头、姿态及 5,784 个定步轨迹样本。木桶运动 40 对累计 280 个像素有差，峰值 1/255，上箍相邻灰度差均值均为 0.915。另在 R7d 全常驻与分页间核对原机位、环视、跑街共 67 对，未见漏件，累计 1,200 个像素有差，最大通道差 2/255。全常驻只改变驻留方式。

实时四、八、四号往返各一次。独立于截图，不据此推断提速。MB 为十进制。

|指标|R6（`r6-perf/log.json`）|R7d（`r7d-perf/log.json`）|
|---|---:|---:|
|样本数|2,007|2,010|
|帧间隔 P95 · ms|16.8|16.8|
|GPU 中位 / P95 · ms|16.12 / 18.93|15.88 / 18.71|
|绘制调用 P95|589|611|
|模型页峰值 / 结束 · MB|37.13 / 21.91|39.28 / 23.08|
|累计上传 / 回收 · MB|143.05 / 121.15|172.93 / 149.84|
|CPU 模型源数组 · MB|39.02|41.57|
|记录的堆峰值 · MB|288.83|339.27|

结束时 72 页均被引用，超出 22,020,096 字节软预算 1,063,140 字节。模型页不含常驻纹理等其他开销。组装时原数组、临时几何和合并数组会并存，源数组净增 2,552,028 字节不能代表峰值。下一步宜先减少临时副本、按可见范围拆分架柜，再扩充街区。

## 重放

依赖和原件见 [R5](pc-field.md)。指定两个尚不存在的新目录，证据目录放在仓库外。playwright 变量指向本机 Node 模块目录。

```powershell
node tools/astra.js study --id pc-merchants --strict
python -B tools/street-lab/build.py $candidate --merchants
python -B tools/street-lab/replay.py $playwright $evidence --merchants (Join-Path $candidate Town.html)
```
