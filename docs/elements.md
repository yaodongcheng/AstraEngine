# 0.6.0 · 元素、投送与粒子时间线

从[设计交接](element-interactions.md)中抽取了三个可独立使用的部分。新增入口与句柄方法，保留 0.5.0 的调用方式、八浮点实例布局和独立 ESM 打包约束，按次版本升级。运行时无新增依赖。真实消费方是游戏仓库的 labs/elements，复用当地已授权用于本机试验的角色输入。引擎测试不依赖它。

## 最小用法

```js
import {createSurface,createStatuses,createReactions} from '@astra/engine/elements'
import {createAbilities} from '@astra/engine/abilities'
import {createFX} from '@astra/engine/fx'

const events=[]
const state=createStatuses({slow:{duration:2,multipliers:{speed:.6}}},
  {target:4,emit:event=>events.push(event)})
const floor=createSurface(8,8,2)
const tile=floor.index(2,3,1)
floor.set(tile,1,{duration:3,source:7})
const rules=createReactions([{type:'step',when:e=>floor.kind[e.cell]===1,
  run:e=>state.apply('slow',{source:floor.sources.get(e.cell),chain:e.chain})}])
rules.push({type:'step',cell:tile,key:'4/step'})
rules.step()
const casts=createAbilities({emit:event=>events.push(event)})
casts.cast(4,{delay:.1,speed:12,payload:{radius:1}},
  [{origin:[0,0,1],position:[3,2,0]}])
const fx=createFX({capacity:300})
const trail=fx.play([{emitter:{rate:60,life:.3},seed:21},
  {at:.1,emitter:{burst:12,spread:1},seed:22}])
for(let i=0;i<120;i++){
  casts.step(1/60)
  for(const e of events.splice(0)){
    if(e.type==='flight') trail.move(e.position)
    if(e.type==='end') trail.stop()
  }
  floor.step(1/60)
  state.step(1/60)
  fx.update(1/60)
}
fx.dispose()
```

## 时钟与所有权

- 游戏调度固定 1/60 秒，单位米，Z 朝上。显示端累加时间，单帧追赶上限 0.25 秒。各 step 只接受正数，状态和技能最大 1 秒。暂停时跳过，单步推进一次。回调只记录事件，避免重入或在迭代时新增实例。定义与读出的运行状态按只读使用，ID 与来源推荐使用可序列化值。
- createStatuses 为每个目标建一个 Map。定义 duration 必填，可选 period、limit、strongest、excludes、blocks 与 multipliers。apply 使用 resistance(id,source) 返回的 0–1 比例降低强度，抵抗完毕拒绝。每 ID 一条记录，重复输入保留起始时间与下一跳，层数到顶改为刷新，strongest 拒绝弱覆盖。按到期边界包含末跳。remove(id,'dispel') 驱散，互斥触发 transform，clear 用于离场。allows 取限制的并集，multiplier 逐层相乘。save / restore 恢复同版本定义下单个容器的时钟和实例，未保存世界或在途法术。连续水分、温度等应另存数值，按进入和退出阈值派生状态。首版只用计时和视觉渐干，未做独立分源叠加。
- createSurface(width,height,layers) 用紧排 TypedArray 保存 kind、amount、ttl。index 接受整数格坐标和承重层，越界返回 −1。set 统一维护 active、dirty、sources 和计时集合，类型 0 清空，duration 0 常驻。step 只推进有寿命的格，到期回调在清格后收到旧索引、类型与来源。neighbors 只枚举同层四邻。渲染器消费 dirty 后自行清空。桥面、液面、地形与覆盖层的几何高度由调用方独立采样。
- createReactions 先按事件 priority 降序，后选同 type 中优先级最高且 when 匹配的第一条规则，同级按提交顺序。run(event,push,context) 用第二参数排下一代，继承 source、chain，depth 加一。key 在每批去重。默认每批 512 条，最大深度 32，超限丢弃并计数。外部延时传播另管跳数和到期，不能假设重新 push 根事件会继承深度。
- createAbilities 的 cast(caster,definition,intents,modifiers) 深复制基础数据再依次应用纯函数，按意图返回 ID。起手 delay，瞄准提供 origin、position、可选 target，投送 speed 为 0 时瞬达，否则直飞。resolve 每步返回目标坐标或空值结束追踪。sweep(start,end,shot) 可提供截击点及目标。持续模式使用 duration 和 period，时间区间左闭右开。begin、release、flight、hit、end 带 caster、ordinal 和 payload，结算由消费方解释。cancel(id) / clear() 使后续步骤停止。资源、冷却、弹跳、分裂、AI 等留给后续。
- createFX 的 spawn 第三个参数支持 seed 和 local。move 默认只移动后续出生点，local 为真时平移存量粒子，未处理旋转或缩放。play 接受多个 {at,duration,seed,local,emitter}，初始爆发即时创建，时间按固定步量化。stop 取消未开始的轨道并自然消散，destroy 立即回收。共享池先到先得，复用粒子对象和实例缓冲。spritePass 仍适用于单独 WebGL2 场景。已有 Three.js 通道直接消费 instances，避免交替修改渲染状态。

## 依据和取舍

抽样观看[技能演示](https://www.bilibili.com/video/BV1P7411o7C8/)的 00:13–00:17、05:41、12:53–13:00、19:33，能分辨施法者附近的短光、竖直光束及持续的区域纹样。[环境视频](https://www.bilibili.com/video/BV1Nx411u7D1/)的 00:13–00:17 有不规则绿层，02:17 有蓝色爆发，04:51–04:53 可分别看见人身火焰、地火与标作蒸汽的白云，07:21 有线状瞄准提示。只据片段安排视觉层次，无法从中推断实际碰撞和更新算法。未复制参考画面。

本机只读抽查六类技能和三类状态字段，降雨的铺面参数与后果时长、周期伤害与地表反馈、材质作用部位可分开配置。继承和文件名约束留在原工具。LivingWorldNpcs 的四段模型和修正器有实际代码，旧冰冻试验验证了局部定格与部分装备替换，头部脱离和定格期间逻辑前进是风险。旧地表实测的 RGB 驱动及锁定旁路问题仅适用于原管线。这里用原姿态行和实例参数，不换绑定、不改共享材质。逻辑时钟独立于地面混合和粒子透明度。

| 参考 | 许可和依赖边界 | 本轮决定 |
| --- | --- | --- |
| [Niagara](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-niagara-effects-for-unreal-engine) 与 [GAS](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-attributes-and-gameplay-effects-for-the-gameplay-ability-system-in-unreal-engine) | [UE 授权](https://www.unrealengine.com/license)，依赖 UE | 采用多轨与状态实例的分工，避免整套编辑器和对象体系 |
| [Unity VFX Graph](https://docs.unity3d.com/ru/current/Manual/VFXGraph.html) 与 [Godot GPU 粒子](https://docs.godotengine.org/en/latest/classes/class_gpuparticles3d.html) | Unity 包受其授权约束，[Godot 为 MIT](https://docs.godotengine.org/en/stable/about/complying_with_licenses.html) | 大规模纯视觉更新可移至 GPU，降低发射比例未必降低缓冲容量，分开记预算 |
| [Effekseer WebGL](https://github.com/effekseer/EffekseerForWebGL) 与 [Three.js](https://github.com/mrdoob/three.js) | 两仓标明 MIT，前者需要另接运行时和资源，游戏已有后者 | 复用 Three 实例四边形，保留混合与深度控制，未加入新的播放器 |
| [Transform Feedback](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext/beginTransformFeedback)、[WebGPU Compute](https://webgpufundamentals.org/webgpu/lessons/webgpu-compute-shaders.html)、[局部纹理更新](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texSubImage2D) | 浏览器 API，无需引入参考代码 | 前者适于规则流式粒子，后者适于并行网格，需要处理写冲突及后端兼容。接触、伤害仍留 CPU，避免同步读回。小场景只改脏格字节，有变化时上传整张 10 KiB 纹理。大图再比较分块与局部上传 |

运行 node --test tests/elements.test.js 复核独立契约，npm run check 复核包与离线安装。试验场操作和浏览器回归见外部游戏 labs/elements/README.md。千人压力、独立视觉验收、换装骑乘和正式场景适配仍待单独验证。
