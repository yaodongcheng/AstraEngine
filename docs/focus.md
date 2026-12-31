# 分层注视

[NPC 对话表演复用指南](npc-dialogue.md)涵盖人物绑定、表情、口型与动态复看。先运行 `node examples/focus.mjs` 查看[独立示例](../examples/focus.mjs)，无需加载角色资源。

## 先确定一段时间内在注意谁

0.30.0 的 `createAttention({grace: .25})` 为每个观察者保持独立的注意对象。场景负责识别人物、判断可见性并通知对话开始和结束。音频播完、换动作、短暂停顿、切镜头都不代表谈话完结。

```js
import {createAttention, createFocusTracker} from '@astra/engine/focus'
const attention = createAttention()
const look = createFocusTracker()
const conversation = attention.begin(guestId, {priority: 10})
function update(dt) {
  const active = attention.step(dt, id => world.eyePoint(id) ?? null)
  return look.step(dt, myEyes, baseHeading, active?.point, 'torso')
}
// 对话系统在最后的等待或应答结束时调用
function finish() { attention.end(conversation) }
```

- begin 接受对象引用或稳定标识，返回本控制器独有的数字令牌。priority 默认为 0，duration 默认为无限，有限时长以模拟秒计。不要每帧重新 begin。
- step 更新各请求的剩余时间与目标坐标，按优先级选出一个结果。同级优先保留当前对象，较高优先级的临时事件结束后恢复仍有效的请求。resolve 返回世界 XYZ 或 null。短暂缺失时保留最后坐标，连续缺失达到 grace 就丢弃请求。没有目标时返回 null。暂停传零，不消耗时间。
- end(token, delay) 立即结束或限制剩余时长，旧令牌不会取消后续交谈。reset 清空全部请求。current 与 step 返回的记录由控制器复用，跨帧留存请复制。
- 京之町对话模式选择「对面客人」绑定实际配对人物，选「玩家」绑定交谈者，选「自由注视」才直接使用指针或方向预设。结束对话、离开模式或换人时清除原对象。店主等待回答期间可以眨眼或有细小扫视，目标身份保持不变。

## 再分配各层转角

从 0.29.1 起使用 `@astra/engine/focus`。每个观察者持有一个控制器。由游戏选定唯一的目标点，例如交谈者双眼中点。每个模拟步计算一次，深度和颜色绘制共用结果。

```js
import {createFocusTracker} from '@astra/engine/focus'
const look = createFocusTracker()
const pose = look.step(1/60, [2,4,1.55], 0, [3,5,1.72], 'torso')
// 切换角色或传送时清空动量
look.reset()
```

`step(dt, origin, facing, target, mode='body', weight=1)` 以秒、世界 XYZ、弧度为单位。世界 Z 向上，正前方从 +X 向 +Y 为正角。origin 是角色眼高处的参考点。facing 只含基础动作朝向，不重复叠加控制器给出的偏航。target 为世界点或 null。权重在 0 至 1 之间，控制意图转角。目标消失或与参考点重合时平滑释放。dt 为零时冻结，长帧最多追赶一秒。

| 上限 | 激活范围 |
|---|---|
| eyes | 眼睛，超出范围允许看不到 |
| head | 加上头颈，眼球补偿头部运动 |
| torso | 加上胸背，上身带着肩臂转动 |
| body | 允许根朝向跟进，根只绕竖轴转 |

返回复用的 `pose`，保留历史请复制。eyes、head、torso、body 各自的 yaw 和 pitch 为相对父层的分量。pose.yaw 和 pose.pitch 为分量之和。切换上限时，原来参与的层会逐渐归位。distance 为目标距离，limited 标记目标超过该档静态角度预算。它不检测遮挡、蒙皮、手部接触或是否已经追上目标。角色背后约 7° 内保留上一次转向侧，减少跨 ±π 时反复左右摆动。

构造参数 eyes、head、torso 为各层水平与俯仰最大绝对角。默认值分别为 [0.31,0.19]、[0.82,0.48]、[0.52,0.22]。speeds 按眼、头、胸、根顺序给每轴角速度上限，默认 [8,3.6,2,1.85] 弧度每秒。turnThreshold 默认 0.57 弧度，小角度不触发全身转向。

## 适配

先采样源动作和体型，再绕身体关节的实际位置旋转整个子树。需要锁定手或脚的角色应由游戏依据动作选择层级，并在姿态合成后执行接触约束。眼神最后处理，把目标射线变换进最终头部坐标系，避免头和眼都完整转向目标。眉眼、眨眼、扫视、口型和选目标规则独立于角度控制。

京之町使用 `tools/kyoto-actor/shijo-focus.js` 和 `street-render.js`。对话模式下 `life.focusAt([x,y,z],'torso')` 接受一个世界点，移动目标逐步刷新。传 null 解除，选择面板中的焦点恢复预设。实景菜单使用屏幕左右，指针映射到演员前方扇面，不进行屏幕拾取。转身更新演示用角色朝向，未接管寻路或作战方向。

用 `node --test tests/focus.test.js` 测试分层、方向、失焦、暂停和不同帧率。场景验收见[人物专项](kyoto-actor-audit.md)。
