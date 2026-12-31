# Astra 引擎结构与文档导航

[研发专项与待办](engine-plan.md#专项安排与待办)记录各专题的优先顺序、复用起点和交接要求。

**新会话从[能力总账与项目交接](governance.md)进入。** `node tools/astra.js ledger 关键词` 合并实际导出、项目引用、研究入口和待办。[第一阶段审计](governance-audit.md)保留当时差异和决策背景，实时数字由命令重算。

本文按 0.31.0 整理。Astra 是采用原生 ES 模块和 WebGL 2 的浏览器三维运行时，世界坐标 Z 向上。公开 API 以 [package.json](../package.json) 的 exports、[源码](../src)和[测试](../tests)为准。各项目从自己的锁包按需导入。运行时无第三方依赖，开发环境使用 Node.js 22.14 以上版本、npm 和 Python。

## 代码放在哪里

| 位置 | 职责 | 交付边界 |
|---|---|---|
| [src](../src) | 可独立验证的通用算法与运行时 | npm 包包含 src/*.js 和 npm 默认元数据 |
| [tests](../tests)、[examples](../examples) | 接口回归、最小调用示例与可运行场景 | 随仓库保存，示例依赖按各自 README 核查 |
| [tools](../tools) | 导出检索、项目同步、构建检查、离线资源与测量工具 | 开发机使用，Python 工具依赖单独安装 |
| [ResourceLibrary](../ResourceLibrary/README.md) | 跨项目内容、来源及研究入口 | 与引擎包分别管理。Git 只跟踪选定的说明文件 |
| [docs](.) | 公开接口说明、决策与历史研究 | 记录的实验版本可能早于当前代码 |
| 外部游戏项目 | 业务数据、玩法、美术选择、交互策略和实际装配 | 通过 vendor 中的独立包和锁文件引用 Astra |

主运行路径由调用方组织。输入产生指令，固定步更新模拟，动作、镜头与环境按状态采样，渲染器提交几何和材质。异步资源池管理加载与释放。场景编排、帧预算和缓存策略留给调用方。没有统一的游戏主循环或默认场景。

## 35 个公开入口

表中名称加上前缀 `@astra/engine/` 即可导入。例如 `import { createFloorSampler } from '@astra/engine/terrain'`。

| 领域 | 子入口 | 主要职责及阅读起点 |
|---|---|---|
| 图形基础 | core、webgl、stability | 数学、镜头、WebGL 资源、多重采样与材质过滤。[稳定性](stability.md) |
| 环境渲染 | environment、surface-fx、water、weather、wind | [风场](wind.md)、光影和雾、地表与体积材质、波浪、水雪融冻。[环境](environment.md) · [材质](surface-fx.md) · [美术管线](art-pipeline.md) |
| 建筑与地表 | settlement、terrain、detail | 地块、构件拼装、门洞、高度场、落脚面、实例分簇和细节选页。[城镇](settlement.md) · [地形](meadow.md) · [细节层次](detail.md) |
| 空间计算 | geometry、navigation、mesh-query、mesh-sweep | 基础几何、格网寻路、静态网格线段求交、离线圆柱沿路径扫掠。[接口说明](../README.md) · [运行时约定](standard-runtime.md) |
| 数据与驻留 | mesh-buffers、resources、budget | 移除未引用顶点、管理异步资源池、按共享键计算下载与纹理成本。[资源管线](art-pipeline.md) |
| 模拟与输入 | simulation、timeline、input、controls、motion | 固定步、时间窗、指令缓冲、手柄、镜头与运动辅助。[控制](controls.md) · [战斗控制](combat-controls.md) |
| 动画 | animation、pose-codec、curves、flipbook、cloth、focus | [NPC 对话表演](npc-dialogue.md)、[分层注视](focus.md)、[布料约束](cloth.md)、骨骼动作、混合与 IK、姿态编码、曲线和序列帧。[曲线](curves.md) · [序列帧](flipbook.md) · [动作工具](resource-kit.md) · [张口与下颌绑定](jaw-binding.md) |
| 效果与声音 | fx、effects、elements、fire、abilities、audio | 粒子、效果播放、元素反应、动作能力和空间混音。[效果](effects.md) · [元素](elements.md) · [空间音频](../README.md) |

## 布料与环境联动

0.31.0 中，`cloth` 负责布片随骨骼运动产生的下垂、滞后、回摆与接触。`wind` 提供随时间、位置和遮挡变化的世界风速。场景可将同一风速用于布料、植被和粒子。布料默认关闭空气阻力，接风时设置 `airDrag` 并将采样值传给 `step`。衣料选区、碰撞体挂点和渲染由项目提供。

见[布料能力、清洲实测与限制](cloth.md)、[风场参数](wind.md)和[独立示例](../examples/cloth-wind.mjs)。复用前运行 `node tools/astra.js ledger 布料 --verify` 核对调用项目的实际锁包。

## 建筑生产的现有边界

从[战国日式建筑索引](../ResourceLibrary/architecture/jp-sengoku/README.md)进入本机研究。引擎可以按给定参数排布、拼接、选择细节层次和检查网格。mesh-buffers 仅移除未引用顶点。mesh-query 提供线段命中，mesh-sweep 用于离线净空分析，terrain 从调用方选定的三角面采样。支撑、净空、可通行和美术签收分别验证。

寺前町已有混合重建实验，仍依赖特定模型的控制数据、图像、材质映射和补建规则。尚未形成可把任意高清建筑自动转换为保真配方的公开接口。旧有 10,787 条素材索引和空街的 83 个模型键都不能用作建筑总数。计算覆盖率时区分整栋原型、变体、构件和摆放，并保留未判项。

仅在本机工作区可查以下补充资料。干净克隆无需这些文件即可验证引擎。

- `ResourceLibrary/architecture/jp-sengoku/junction/README.md` 汇总原始研究路径。
- `ResourceLibrary/architecture/jp-sengoku/studies/pc-town/` 保存本机研究源码、构建入口和样片。
- `docs/pc-library.md` 记录底册口径，`docs/pc-town.md` 记录整街分账，`docs/pc-surface.md`、`docs/pc-contact.md`、`docs/pc-camera.md` 保存专项实测。报告中的本机路径和素材不会随引擎交付。

## 验证和交接

在仓库根目录运行以下命令。使用 Windows PowerShell 时可用 npm.cmd 调用 npm。

```sh
node tools/astra.js status
npm run search -- 建筑
npm run check
python -I -B -m unittest discover -s tools -p test_artifact_audit.py
```

status 检查相邻项目实际锁定的版本和待办。search 从公开入口读取导出符号。check 核对源码范围、运行 JS 与指定 Python 测试、打包后在临时目录离线安装并调用，最后检查源树是否变化。体积工具测试单独列出。运动诊断使用 NumPy 和 OpenCV，其他离线工具按各自说明准备。合成测试不能替代真实浏览器、游戏入口或美术验收。

- 引擎变更与调用方同步见[贡献约定](../AGENTS.md)和[引擎规划](engine-plan.md)。改变接口时先加回归，再决定版本，保留旧包。
- 内容来源和许可见[资源管理](resource-library.md)。预算区分独立文件、共享资源、实际传输与运行时驻留。
- 浏览器对照见[验收工具](../tools/qc/README.md)和[对比真实性](engine-plan.md#对比真实性)。固定源件、范围、机位、光照和分辨率，记录全部差异与未通过项。
- 历史技术参考见[组件研究](component-study.md)和[演出研究](cinematic-study.md)。研究方案的可行性与正式接入状态分开核查。
