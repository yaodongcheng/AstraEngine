# Astra Engine

面向浏览器的轻量三维运行时。使用原生 ES 模块与 WebGL 2。运行时代码没有第三方依赖。工程使用 Node.js 22.14+ 与 npm，当前用 Node 24 验证。

## 接手一个任务

1. 读 [AGENTS.md](AGENTS.md)，运行 `npm run search -- 粒子` 或 `npm run search` 列出真实导出。
2. 从 [独立示例](examples/embers.html) 查看相机、发射器、实例化绘制和释放。示例可在本机用 `python -m http.server 8080 --bind 127.0.0.1` 启动后访问 /examples/embers.html。
3. `npm test` 只需 Node。完整检查前先按 [视觉品控说明](tools/qc/README.md) 安装 Python 测试依赖。`npm run check` 增加品控自测、包清单校验和临时项目离线安装测试。它不会启动浏览器或批准游戏发布。
4. 批量生产、跨项目复用和长期任务的预算与验收约定见 [引擎与 AI 开发规划](docs/engine-plan.md)。

## 在外部游戏使用

在引擎运行 `npm pack --pack-destination <已有的游戏vendor目录>`。游戏端运行 `npm install --offline --ignore-scripts ./vendor/astra-engine-0.3.1.tgz`。保存包与 lock 文件，后续使用 `npm ci --offline --ignore-scripts`。升级先更改版本号，保留旧包用于回退。禁止覆盖已用版本。不要直接让游戏跟随引擎的工作目录。

## 动画（0.3.1）

```js
import { animationGraph } from '@astra/engine/animation'
const create = animationGraph({
  initial:'move/idle',
  states:{'move/idle':{duration:1,loop:true}, turn:{duration:.5,events:[{at:.25,id:'mid'}]}},
  edges:[{from:'move',to:'turn',when:x=>x.turn,fade:.1},
         {from:'turn',to:'move/idle',when:(_,p)=>p.ended}]
})
const player = create(event => console.log(event.id))
player.step(1/60, {turn:true})
```

图可复用。每个模拟步先检查一条最高优先级的可用边，同级按声明顺序。from 可为叶子、路径前缀或 *，to 为叶子。exit 是当前周期最早退出秒数。进入新状态后推进时间并按顺序发送所有经过的标记（含零点和循环边界）。中断丢弃原状态未来标记。回调只入队，避免重入。previous 是淡入时冻结的来源状态与秒数，weight 是目标权重。调用方提供有限的小步长，按模拟时钟推进，独立决定渲染频率。

mixPose(out,a,b,weight,mask,additive) 对每骨局部 xyz 和单位四元数 xyzw 插值，可选逐骨 0–1 权重及相对增量模式。blendCell(out,tmp,[左下,右下,左上,右上],x,y) 在一个网格内双线性混合，输出、暂存区和输入分离。twoBoneIK(base,target,pole,upper,lower) 在同一坐标系返回关节与末端位置，调用方转换为骨旋转。animationLOD(size,降序阈值,上次等级,滞回比例) 按屏幕尺寸给出从 0 开始的等级。deformationThresholds(逐级递增的模型空间误差,像素预算) 返回每单位长度对应的投影像素密度阈值，配合 animationLOD 使用。误差统计和屏幕投影由调用方提供。模型导入、贴图与 GPU 蒙皮由渲染适配层负责。

```js
import { createFX } from '@astra/engine/fx'
const fx = createFX({ capacity: 256, seed: 9 })
const source = fx.spawn({ rate: 60, life: 1, speed: [0, 0, 2] })
fx.update(1 / 60)
source.stop() // 存量继续消散。destroy() 立即清空该实例
fx.dispose()
```

浏览器用打包器、import map 或内嵌模块解析上述包名。每个模块都可独立嵌入。Z 轴向上，时间单位为秒。场景共用一套帧调度。FX 为 CPU 固定步长模拟，单次补算上限 0.25 秒。容量满时舍弃后来粒子。instances() 返回复用内存的视图，每粒子八个浮点数，依次为三维位置、半径和 RGBA。精灵在不透明通道之后绘制，透明排序、点光和碰撞由上层另行处理。shadowMap 占用当前纹理单元，绘制后恢复默认帧缓冲，调用方需设置下一通道的视口。

引擎包不含游戏素材、具体玩法、模型工具或历史工程。
