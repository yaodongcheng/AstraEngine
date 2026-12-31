# 程序化场景、动作与资源预算

[城镇样段交接、运动稳定性与复核](stability.md)

[NPC 对话表演复用指南](npc-dialogue.md) 串联交谈对象、注视、情绪、动作、双语发音和收口，附独立示例与京之町动态复测入口。

[角色张口与下颌绑定](jaw-binding.md) 说明简化骨架时如何保留下唇权重、定位转轴和测量唇缝。运行 `node tools/astra.js ledger 张口` 查找实景对照与复测入口。

[引擎入口](../README.md) · [内容锁与动作预处理](resource-kit.md) · [分簇与按需加载](detail.md) · [地块与拼装](settlement.md) · [地表材质](surface-fx.md)

三个子入口独立使用，无第三方依赖。0.20.0 首次提供预算、姿态和天气接口。0.21.0 新增姿态浮点轨道标记，保留对旧数据的解码。新输出和解码器一起升级，旧版解码器会拒绝新标记。旋转接近半周的旧片段需从源姿态重编，解码不能恢复已经丢失的精度。

## 按数据流拆分

1. 生成器、材料和模型原型共用。每处场景另记选择、变换、种子、人工修正和独有资源。先评审近景，再用 `detail` 测远景切换和等待。独有贴图、烘焙光照、室内与导航需单列，避免用测试街道的文件大小推算完整城镇。
2. 离线用 `@astra/resource-kit/motion` 校验来源、骨架与片段，按需要拆出根位移和配对轨道。编解码只处理已经转换的局部姿态。运行时让 `createResourcePool` 以解码后的 `data.byteLength` 计费，复用 `samplePose`、`createPoseWriter` 和现有 LOD。不同骨架不可仅凭骨数相等共用缓存。
3. 天气状态独立于加载、坐标轴和着色器。场景将小时、温度、降水强度、遮挡等转换成速率，再把水雪厚度和波面斜率交给地表与水面。日照轨迹、雪面几何、脚印、车辙、材质、灯光和艺术预设由应用控制。

## 城镇与角色的复用边界

从行人视角的手工高精度场景出发，分别验证帧内绘制量、传输体积和美术表现。三项可以独立改善。下表列出 0.21.0 可直接调用的部分，以及下一次复用需要验证的工作。

| 目标 | 现有 Astra 能力 | 样段或工具负责 | 下一次验证 |
|---|---|---|---|
| 高精街区 | [detail](detail.md)、resources、webgl、environment | 几何切块、简化误差、材质页和预取距离 | 同一路线全精度对照，近景回退、快速转身和显存分别测 |
| 压缩与生成 | budget、[settlement](settlement.md) | 静态几何编码、贴图转码、建筑和地表生成、历史地标与人工修正 | 第二种街区分别核算共享包、独有增量、生成时间和峰值 |
| 带蒙皮角色 | budget、resources、animation | 多造型无损合包、导出布局、骨架映射、衣甲材质 | 第二种独立资产布局验证完整还原、首次加载、换装及卸载 |
| 动作与地面接触 | pose-codec、animation 的采样、混合、姿态写入和双骨 IK | 支撑相位、位移驱动、鞋底取样、步幅与承重策略 | 不同骨架、连续上下楼、转向和持物实播 |
| 天气与室内 | weather、settlement、core | 屋檐遮挡、积雪轮廓、碰撞索引、相机距离与避让参数 | 进出与存读后地表连续，室内避雨，贴墙往返无自动变焦 |

### 场景体积如何比较

**同景压缩**固定实例、机位、几何层级和光照。逐项统计几何、材质、布局与阻挡，说明量化、分辨率或有损编码的改变。对齐动画时刻，记录最差机位和局部细节，保留人工复核。

**程序化重建**保存构件规则、材质生成方法、种子和人工修正。屋瓦搭接、檐口、门洞、木格、泥地、排水和植被需要近距离对照。建筑实例同时输出可行走表面与简化障碍。生成样段与原街区的范围或模型不同，分别列出文件大小，禁止直接计算等质压缩率。

### 无损角色归档

对可信输入先按原始字节和格式共享相同数据块。几何、索引和权重可按原位宽拆字节平面，在原值和差分中选择更小的编码。相近纹理保留可逆预测残差，包括全透明区的 RGB。限制参照链长度，编码不划算时回退到原始数据。分别报告单套、合包和新增一套的边际成本。完整合包的平均值不能当成首个角色的下载量。

分三层验证。离线逐份重建后对原文件做字节比对。运行时核对元数据、网格、骨骼、权重和完整 RGBA。渲染时同机位检查面部、发丝、衣甲、背面和全身，另测实播形变。像素可逆与文件可逆分别验证，后者还受原始 PNG 写法影响。归档仍属本机实验，未提供通用 GLB 解码接口。引入新输入前须评估边界校验、解码上限、随机读取和峰值。

### 角色与街道联调

以稳定的地面高度定位身体与随行镜头，左右脚各自采样真实表面。仅在承重阶段锁脚，蹬离前渐释。踏步边缘在 IK 后复核鞋底，穿入时只修正受影响的腿。平地固定相机先查原始骨架和贴地修正，再看镜头，避免把身体额外位移误判为抽帧。

使用固定镜位焦距测试过门和室内侧移，分开记录相机距离、焦距、角色速度与鞋底误差。避让优先保证视线，解除遮挡后平滑恢复。门槛不能暗改玩家的奔跑输入。把快跑跨槛、刹停、反向和不同刷新率加入检查。上述策略目前由样段组合现有接口实现。

## 下载与纹理

```js
import {transferBudget, textureBytes} from '@astra/engine/budget'
const shared = {key:'materials-v1', bytes:50000}
const {total,increments} = transferBudget([
  [shared, {key:'layout-a',bytes:48,count:200}],
  [shared, {key:'layout-b',bytes:48,count:300}]
]) // 74000, [59600, 14400]
const rgba8 = textureBytes(1024,512,4)
const blocks = textureBytes(1024,512,16,{blockWidth:4,blockHeight:4})
```

按阶段首次出现的 key 计费，实际资源用最终字节内容指纹或可靠版本键。count 表示该组内不同记录数，默认 1。重复键需有相同 bytes 和 count。结果单位为字节。预估阶段可用稳定的预算项名称。只传同一口径的输入，避免并计原件、编码产物、压缩包和内嵌副本。缓存失效、协议头和请求重试另测。

纹理按单个二维表面逐级向下取整至 1×1，压缩块向上取整，默认完整 mip 链，可传 `mipmaps:false`。层、面、缓冲副本另乘。该数不含驱动对齐和临时缓冲，不能代表显存峰值。

## 姿态编解码

```js
import {encodePoseClip, decodePoseClip} from '@astra/engine/pose-codec'
import {samplePose} from '@astra/engine/animation'
const frames = new Float32Array([0,0,0,0,0,0,1, 1,0,0,0,0,.6,.8])
const packed = encodePoseClip(frames,1)
const clip = decodePoseClip(packed,{maxBytes:1024})
const out = samplePose(new Float32Array(clip.bones*7),clip.data,clip.frames,.5)
```

输入为帧优先 Float32Array，每骨 xyz 平移和 xyzw 单位四元数。编码返回 Uint8Array。解码接受带偏移的字节视图，分配前检查标记、总长度与解码字节上限，默认 64 MiB。骨架指纹、坐标约定、帧率、循环策略、事件、武器配对和外层压缩归清单。另行校验来源与完整性。解码整段，小片段可能比原始数据大。

APC1 小端头为四字节魔数、uint32 骨数与帧数，每骨一字节标志，随后按骨写入。低三位分别表示动态平移轴，静态轴只写一次，平移均为 float32。旋转静止写一次四元数，动态通常使用位 3 和每帧四个 int16，按 32767 量化并在还原后归一。相邻帧含尾首的四元数点积接近零时，舍入可能翻转短弧。此时或归一误差偏大时用位 4 保存整根骨的原始 float32 旋转。两种标志互斥。

逐段对照相同外层压缩设置，核对整帧、半帧、循环接缝、根位移、持物和脚底。局部角误差不能替代末端位置、接触事件和实播验收。不同动作之间的转场需另测。

## 水、雪、冰和涟漪

```js
import {createSurfaceCycle, createRainSlopes} from '@astra/engine/weather'
const cycle = createSurfaceCycle({snowRatio:6,snowCap:40,waterCap:10,iceCap:10})
const state = {snow:5,water:0,ice:0}
const runoff = cycle(state,1,{rain:.2,melt:.6})
const field = createRainSlopes({size:128,seed:42})
const dirty = field.step(1/60,.7)
```

厚度用统一长度单位。snowRatio 为积雪深度与等效水深之比，冰按等效水深记录。snowfall、melt 使用雪深每秒，rain、freeze、thaw、dry 使用水深每秒，默认零。冻结受 snowInsulation、iceInsulation 抑制，系数按长度倒数设置。状态原地更新，返回超限流失的等效水深，不含蒸发。无降水、蒸发和溢出时，water + ice + snow / snowRatio 守恒。输入已在上限内，秒数取 0 到 60，内部步长至多 1/30 秒。存读保存三种厚度，固定步由仿真主时钟驱动。

降雨场为周期二维网格，边长 16 到 1024 的二次幂。默认 256，满强度每步平均 3.2 次冲击，gain 默认 1720。step 接收秒数与 0 到 1 强度，内部 90 Hz，单次最多推进 65 ms。初始上传一次 slopes，之后只在返回 true 时更新 RG8 纹理。128 为中性，停雨 180 个模拟步后清零并休眠。波场仅用于视觉，可随场景重建。水面遮罩、结冰抑制、纹理槽和释放由应用负责。

## 回归

运行 `node --test tests/budget.test.js tests/pose-codec.test.js tests/weather.test.js` 和 `npm run check`。合成测试不含游戏数据。真实样本测量与美术判断分别保存在消费项目和本机样段，禁止把研究原件打入引擎。

## PC 整街与建筑足部采样

[引擎与本机研究分工](engine-overview.md#建筑生产的现有边界)。本机实测见 `docs/pc-town.md`。0.23.0 从 terrain 导入 createFloorSampler(triangles, {cell:1, maxRefs:1000000})。triangles 逐面提供九个数，按三点 xyz 顺序。先选择允许落脚的局部三角形，函数忽略 XY 投影退化面，不做朝向或坡度判定。网格预算按三角包围盒覆盖的单元引用数计。返回 floor(x,y,ceiling=Infinity)，按重心插值取不高于 ceiling 的最高面，无结果返回 undefined。坐标在同一局部空间，变换、步高、净空和建筑楼层由调用方提供。回归用 node --test tests/floor.test.js。

构建端用 tools/artifact_audit.py 的 report(rows, previous) 记录每个分段的名称、展开字节、实际编码字节。gzip_rows 按解压输入游标归属整流压缩，报告独立 gzip 值方便辨别上下文影响。CLI 默认按文件记账，--v22 只对应已审的冻结布局。脚本变化要在打包时从组成片段标记边界，不能沿用旧行号。运行 python -B tools/test_artifact_audit.py。外部依赖需在清单逐个纳入，文件扫描本身不能证明已离线运行。
