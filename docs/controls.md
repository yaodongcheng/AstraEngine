# 双视角控制（0.10.0）

新增独立导出 `@astra/engine/controls`，旧接口保留。例见 [tests/controls.test.js](../tests/controls.test.js)。

`createViewRig(options)` 为每个视口保存独立状态。使用 Z 向上坐标、弧度与秒，yaw 从 +X 逆时针计算。宿主将设备值转换为逻辑轴。用 `setMode('follow')` 或 `setMode('overhead')` 切换，分别保留缩放倍率。俯视朝向由 overheadYaw 决定。look 参数为向右、向下的增量，move 接收向右与向前输入并返回长度不超过 1 的世界平面向量。

每步调用 `step(dt, origin, target)`，传入角色脚底与可选目标的三维坐标，返回 eye、center、yaw 和水平臂缩短量 shortening。obstruction 回调接收焦点、水平后向单位向量和最大水平距离，返回可用水平距离。俯视忽略该回调。宿主负责场景碰撞和投影。

`select(origin, candidates, current, direction)` 接收宿主筛选的可见目标数组，每项含唯一 id 和三维 position。默认按朝向和距离选择，direction 为正向右切换，负向左切换。没有候选则返回 null。输入捕获、角色生命、按键映射和技能规则由宿主维护。
