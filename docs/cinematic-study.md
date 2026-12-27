# 从《韩立结婴》看 Astra 的实时演出能力

**状态：留作技术参考，暂不开发。** 目前没有项目需要这些新增能力，未安排版本、优先级或原型任务。以后遇到下表中的具体问题时，按需查阅对应做法。先用当时的 `npm run search` 和游戏侧实现核对缺口，避免重复建设。

## 按问题查源码

| 遇到的问题 | 参考实现 | 判断有没有改善 |
|---|---|---|
| 雷弧、刀光像一串散点，运动方向不清楚 | 下文 02:40 的 `fusion.js`、`jets.vert.glsl`。用连续带状网格表现主路径，粗细分层，细丝共享大弯再增加局部扰动 | 关掉辉光和火星，从第三人称和俯视都能辨认攻击方向和前沿 |
| 火焰漂在角色身边，强光挡住动作 | 下文 03:34 的 `glints.js`、`streams.js`。小范围先用骨骼挂点，确实需要覆盖整件衣服时再采样蒙皮表面 | 转身、抬手、切镜后附着位置稳定，攻击前摇仍清楚 |
| 大招很亮，周围场景却没有反应 | `weather.js`、`pressure.js`。让受光、风、尘雾共用事件位置和时间，按观察距离调整镜头反馈 | 切机位时世界中的冲击位置一致，关闭表现后战斗结算不变 |
| 云雾穿过屋檐，宽光带盖住前景 | `cloudPass.js`、`seaMist.glsl`、`ribbonPass.js`。保留主场景深度，低分辨率层按深度重建边缘 | 相机掠过细枝、兵器和头发时，远处亮光不沿轮廓溢出 |
| 第一次施法卡顿，或持续交战时掉帧 | 首次卡顿看 `prepare.js` 的小视口预绘。持续过载看 `cadence.js`，先确认降低渲染分辨率能改善帧时 | 分开测首次施放耗时和连续施放帧时 P95，同时记录实际内部分辨率 |
| 切镜跳位、慢动作错拍、拖动预览重复触发事件 | `score.js`、`transition.js`、`eyes.js`。分开处理时间映射、镜头混合、玩家输入和一次性事件 | 连续打断切镜、改变播放速度、反向拖动预览，检查构图和事件次数 |
| 人物近景僵硬，难以区分模型和动作问题 | `sandbox.js`、`mu.js`、`seal.js`。用剪影看姿态和重心，关闭流纹看形体，恢复材质看光照 | 同机位对比支撑脚、腕部接触、视线和表情，确认问题来自哪一层 |

研究对象为[在线演示](https://hanli.waibucoding.com/)和[源码 c8618a6](https://github.com/leeyaonan/hanli-jieying/tree/c8618a62fbfce534b3fbd67f9d6a99d381f108f2)，对照 Astra 0.10.0。本文记录技术调研和建议，未增加运行时接口。浏览器抽查了五种机位、跳转、暂停和画质切换。线上脚本与该提交的 81 段编号、章节、起止帧和时长都吻合，94 条特效曲线的 1,119 个关键点和抽查的八份 GLSL 正文也吻合。未做完整构建比对、听感评测或 GPU 计时。

## 先看三个时刻

| 播放位置 | 可在演示里观察什么 | 源码如何实现 | 对游戏有什么用 |
|---|---|---|---|
| [00:28](https://hanli.waibucoding.com/?t=28) → [01:02](https://hanli.waibucoding.com/?t=62) | 晴天近景仍能辨认几层山，异象开始时整个山谷转暗 | [地形](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/scene/terrain.js#L136)以设定好的主峰位置控制轮廓，生成岩体与植被。[天气](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/timeline/weather.js)同步采样太阳方向、石色、风、云、光源位置和闪光色 | 战场先留出城门、山脊和远塔的轮廓。火势改变后，烟、受光面、旗帜和背景亮度都能给出方向 |
| [02:40](https://hanli.waibucoding.com/?t=160) | 暂停后试 1、2、5，观察冷暖两股光流与山脊的相对位置 | [汇聚效果](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/effects/fusion.js#L10)分成球体、边缘、流焰、星火、射束、外围光和闪白。[顶点着色器](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/shaders/jets.vert.glsl#L49)让宽焰走大弯，窄丝和火星叠加更细的扰动 | 刀光、雷弧、冲击波先做远处也读得清的形状和流向，再添细节。把火星关闭，玩家仍应看得出前沿在哪 |
| [03:34](https://hanli.waibucoding.com/?t=214) | 用 1 看山与塔遮住巨大主体下部，用 4 看侧面与云海，观察头部、光环和发光细点 | [表面光点](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/effects/glints.js#L4)抽取至多 31,500 个带骨权重的顶点，在 GPU 上跟随骨骼。[流丝](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/effects/streams.js#L34)跟踪眉间位置，减弱遮脸的前景光 | 附身燃烧、冰裂、护盾能贴着姿态变动。用角色或武器挂点给脸、握点、攻击前摇留出可见区域 |

## 演出怎样和自由视角共存

[剪辑表](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/data/timeline.json)有 5 章、81 段、94 条特效控制曲线，另有 9 条天气轨。25 Hz 是素材编排的时间刻度，浏览器在帧间连续采样。[时间映射](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/timeline/score.js#L11)先找到当前镜头，再用镜头内进度分别求画面时间与录音时间。S125 覆盖 265 个编排帧，即 10.60 秒，实际从 192.56 秒播到 207.12 秒，用了 14.56 秒。镜头放慢后，动作、环境和字幕仍可按原来的画面时间取值。

[场景更新](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/scene/world.js#L88)先求路径、天象、角色、群体反应，再求相机和可见性。行走接管和视角输入有自己的状态。跳到同一秒可以恢复预编排的内容，无法凭一个时间值恢复玩家此前的自由行走。

### 两个值得单独复用的细节

- [转场](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/camera/transition.js)预判 1.5 秒过渡结束时导演镜头会在哪。中途再次换机位，从当前画面接着走。[相机](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/camera/eyes.js#L17)还处理跨越 180° 时的转向、绕过主体和不同宽高比的构图。战斗可沿用这些规则，过渡时长按操作需求重定。
- [感知](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/timeline/pressure.js)把事件强度与观察者距离结合，生成震动、心跳、呼吸、耳鸣和闪光。主观机位强调身体感，远景保留空间关系。切换第三人称和俯视时，共享世界冲击位置，各自控制镜头反馈。

## 为什么细丝清楚，大片雾又有厚度

[场景绘制](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/render/stage.js#L13) → [云雾和部分宽光带合成](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/render/cloudPass.js) → Bloom → [镜头处理、色调映射与输出](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/shaders/finish.glsl)。有三个值得优先测试的省时办法。

1. **按细节拆分分辨率。** [光带通道](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/render/ribbonPass.js)仅拆分指定的带组。细丝保留主场景分辨率，宽带用每轴最多 47% 的独立目标，像素数约为主目标的 22% 或更低。先拷贝实体深度，再让前云衰减光带，避免重复染色。这个比例只描述目标面积，无法直接推算帧率。
2. **用深度恢复边缘。** [飞行云层](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/shaders/billows.glsl)采样三维噪声，沿视线最多走 46 步。[合成](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/shaders/seaMist.glsl#L41)保存射线终止距离，轮廓附近按与全分辨率深度的相似度重加权四个相邻样本。手指、枝条和屋檐前的漏光尤其值得检查。
3. **分开处理首次卡顿和持续过载。** [预热](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/render/prepare.js)在异步编译之后，按代表时间和机位用 256 × 144 小视口实际绘制。[动态分辨率](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/render/cadence.js)按连续帧耗时快速降档、缓慢恢复，暂停和拖动恢复所选档位。实测 1280 × 720 窗口暂停时高、中档均显示 1280 × 720，低档显示 1024 × 576。静帧不能证明运动中有同等清晰度。

## Astra 0.10.0 已有能力与适用边界

| 方向 | 可以直接复用 | 有需求时可参考的做法 |
|---|---|---|
| 战斗特效 | [多轨适配器](effects.md)、[标量曲线](curves.md)、[游戏工坊与拖尾](fx-next.md) | 先在游戏适配器验证沿参数路径生成的实例化光带，支持分支、沿程宽度、强度、种子和按时间重采样。普通刀光的历史轨迹仍需记录刀根和刀尖。验证清晰度后再加低分辨率分层 |
| 演出控制 | [跟随和俯视](controls.md)、相机投影、曲线、动画事件 | 补片段时间映射、可中断的相机混合和统一采样顺序。连续表现可跳转，一次性标记按跨越区间处理。实战伤害、碰撞和 AI 留在固定模拟步，预览跳转不重发伤害或声音 |
| 合成与预算 | [WebGL 通道](../src/webgl.js)、[外部天气和光照](quality-progress.md) | 先约定场景颜色、可采样深度、相机参数和渲染尺寸的交接方式。现有水面用 RGBA8、A 存水权重、深度用渲染缓冲，无法直接供雾层采样。验证半浮点目标、降级路径和资源回收后，再决定通用接口 |
| 角色专项 | [姿态混合与双骨 IK](../README.md#动画与接触约束050) | 先做好支撑脚锁定、骨盆移重、视线领先、手与道具接触，再做衣发响应。近景单独验收，保留无特效和剪影视图 |

**角色近景的局限。** [模型说明](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/assets/README.md)记录了 Tripo Studio 基础造型、Blender 处理、独立手臂和带动画的法相。[观察者动作](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/characters/mu.js#L32)混合姿势曲线、周期步态、风和呼吸，[结印](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/characters/seal.js)用腕部目标和肘部修正。程序驱动能保证对时，动作的重心、停顿和表情仍须逐镜检查。值得直接借鉴的是[打样页](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/sandbox/sandbox.js)的完整材质、关闭流纹、纯剪影三种对照方式。

### 本地探针结果

- 从公开剪辑表仅读取 cues 数据，每条按自身起止时间归一化。Astra 的 smooth 模式编译了全部 94 条曲线，1,119 个关键点逐点一致，每段中点均在相邻值范围内。[参考插值](https://github.com/leeyaonan/hanli-jieying/blob/c8618a62fbfce534b3fbd67f9d6a99d381f108f2/src/timeline/curves.js)首尾切线为零，Astra 用相邻割线。两点从 0 到 1，在四分之一处分别得到 0.15625 和 0.25。要表达从静止起步和缓停，可先在两端留同值平台，现有曲线默认行为保持不变。
- 自拟 8 秒变速片段，光照与风在 30、60、120 Hz 的共同时间点一致，反向抽查 961 个位置结果一致。另设 105–110 毫秒的短轨，60 Hz 固定步触发 0 次，120 Hz 触发 1 次，符合多轨契约。寿命 0.5 秒的单粒子一次 update(1) 后仍存活，分 60 步后消失，符合 0.25 秒补算上限。带历史的效果要从检查点回放或按生命周期重建。

### 可选的对照实验示例（未排期）

沿用外部战斗工坊，做一个原创的城门雷击。用同一次命中驱动主电弧、墙面受光、沿地扩散的尘浪、旗帜和两种机位的反馈。先用同一份录制输入比较原有表现、加入路径光带、再加入低分辨率宽带三档。逐档关闭火星、辉光和震屏，确认玩家仍能识别落点、范围和起手。比较墙后遮挡、刀刃与发梢漏光、连续切机位、首次施放停顿、稳定帧时 P95 和伤害事件序列。先记录固定分辨率结果，再开自适应。此验证尚未实施。
