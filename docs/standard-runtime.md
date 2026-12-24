# 0.11.1 运行时

0.11.0 增加六个独立模块和现有接口的兼容扩展。0.11.1 调整姿态写入器的仿射矩阵计算，并回归借用缓冲、逆绑定与挂点。两版使用相同签名。旧包不覆盖。

本版保留原有入口和调用顺序。每个子路径均可单独内嵌。使用 `npm run search` 查真实导出，建议先跑[无素材平台](../examples/fixed-motion.js)和[接口回归](../tests/standard.test.js)。[审计稿](capability-audit.md)记录设计来源，下面列出实际契约。

## 驱动与输入

- simulation 的 `createFixedClock({hz,maxFrameSeconds=.25,maxSteps=256,epsilon=0})` 由宿主调用 advance(增量秒,倍率,tick)。每次 tick(dt,index) 的 index 从 1 起，返回 steps、alpha 和模拟秒 droppedSeconds。截断后乘速率，补算上限外丢弃整数步。stepOnce 不消耗余额，reset 清零。暂停不推进，顿帧由 tick 内选择跳过哪些系统。createRandom(seed) 提供 next、state、reset。createEventTrace(capacity) 的 record(tick,kind,data) 和 snapshot() 深拷贝可结构化数据，满后覆盖最早事件。
- input 的 createCommandBuffer({capacity,compare}) 存放调用者的值，优先级由比较器决定，同级先到先用。push(value,ttl,{inclusive,replace}) 满时淘汰末项。advance(delta,valid) 默认到界过期，inclusive 则越界过期。时间单位自选且一致。consume(accept) 只移除第一个接受的值。first、length、values()、some、clear 可查询或清空。radialStick、triggerPressed 处理死区和滞回。
- timeline 的 compileTrack({duration,markers,windows}) 返回 visit({from,to,cycles,entering},marker,window)。标记为 {id,at}，窗口为 {id,on,off}。每周期依次发 marker(id,at,相对周期) 和 window(id,起,止,末端在窗,相对周期)。点为左开右闭，进入时含起点，窗口为左闭右开。crossed 和 overlapsWindow 供已有播放器直接查询。
- animationGraph 的 instance 在每次转场时增加，包括同名重入。step(dt,input,fadeSeconds=dt) 可独立推进过渡。samplePose(out,data,count,frame,loop) 对紧排浮点局部姿态按小数帧采样，默认末端截断。rootDelta(out,data,from,to,cycles=0) 对累计位移作差，步幅取 out.length，末样本为周期终点。createPoseWriter(parents,inverse,sockets,matrices) 要求父骨在前，根为 −1。write(out,row,pose,offset) 写入列主序蒙皮矩阵和原始挂点，stride 以浮点数计。matrices 可借用每骨 16 数数组。

## 空间与表现

- geometry 的 closestSegments(out,a,b,c,d) 接收三元组或 xyz 记录，输出两轴最近点 ax/ay/az、bx/by/bz、比例 u/v 和 distanceSq。createSweep() 返回可复用的 sweep(out,A,B,options)。每个胶囊含 a0、b0、a1、b1、radius。时间比例 minT 到 maxT 默认 0 到 1，端点线性运动，零长轴表示球。tolerance 默认 1e-7，iterations 默认 96。projected=false 可仅按速度上界推进。status 为 hit、miss 或 uncertain，后者需细分或由宿主处理。仅 hit 的 t 可用于裁决。gap 为轴距减半径和，法向 nx/ny/nz 从 B 指向 A，重合时为零。大角度转动须提供中间姿态。segmentBox2(x0,y0,x1,y1,hx,hy) 对原点中心、半尺寸矩形返回首接触比例或 null。
- navigation 的 createGridPlanner(width,height,cost) 返回 plan(start,goal,{bias,budget,extra})。按行索引，正数为进入代价，八方向禁止切角，extra(from,to) 返回非负附加费或 Infinity。bias=0 按总代价搜索，带权启发不保证最优。status 为 found、blocked、unreachable、budgetExceeded。budget 是检查扩展前已发现的节点数上限。createSpatialGrid(size) 提供 add(x,y,item)、visit(x,y,range,fn) 和 clear，返回邻格候选，精确距离由宿主过滤。
- motion 提供 angleDelta、turnTowards、rotatePlanar、followVelocity、presentationAlpha、weightedChoice 和 createSlots。显示样本版本不连续或位移超过阈值时返回 null。名额按 ID 去重，调用者负责释放。权重回调须纯函数，随机样本取 [0,1)。
- controls 的 createViewRig 新增 overheadPitch、shoulder 和 reset()。abilities 的 inspect(id) 返回副本，cancelWhere(predicate) 固定待取消集合再派发。effects 的 createTrail(capacity,copy) 接收单调 push(time,value,lifetime)，expire(now) 逐项淘汰，visit 按先后读取，clear 断带。默认深拷贝，自定义复制器负责脱离活对象。
- elements 的 createCoverageField({width,height,cell,origin,bytes}) 可借用 Uint8Array。stamp(x,y,{along,across,strength,angle}) 以世界半轴和弧度压印，sample(x,y) 返回 0 到 1，takeDirty() 取走含端点的脏矩形，clear() 清零。压实、支撑高度、地表类别可独立维护。
