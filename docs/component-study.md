# Astra 与十个外部组件的接入评估

**建议顺序**　先用 meshoptimizer 处理静态模型，用 Material Maker 制作贴图。有明确的街区 NPC 需求时试 Recast，有可推动道具时试 Jolt。其余项目按下表的条件再评估。保留浏览器 WebGL 2、原生 ES 模块、零第三方运行时依赖的引擎核心。此次只做选型和隔离验证，未增加导出、游戏依赖、发布包或开发排期。

核对基线为 Astra 工作树及 Taikou3d 主工程锁包 0.15.0，独立入口 `labs/elements`、`labs/emberfall`、`labs/front` 锁包 0.11.1。四处都有 simulation、geometry、navigation、animation、effects。三个旧入口没有 terrain 和 resources。下文游戏路径相对 Taikou3d，接口以[实际导出](../package.json)和[运行时约定](standard-runtime.md)为准。

## 逐项取舍

| 组件与上游许可 | 建议落点 | 先验证什么，怎样避免冲突 |
|---|---|---|
| 1. [Jolt Physics](https://github.com/jrouwe/JoltPhysics) · [作者维护的 JS/WASM 版](https://github.com/jrouwe/JoltPhysics.js) · MIT | 可选场景物理。只接活动箱子、碎片和静态碰撞体 | 在宿主 `createFixedClock` 里步进。动态物体由 Jolt 写位置，角色和武器只向物理世界同步。保留 `createSweep` 和游戏命中裁定，接触回调不能再扣一次血。先测堆叠、休眠、重进场景 |
| 2. [Terrain3D](https://github.com/TokisanGames/Terrain3D) · MIT | Godot 4 GDExtension。可作为外部编辑工具，借鉴区域、分级网格和植被实例 | 只交换经转换的高度、遮罩和植被布点。核对[高度精度](https://terrain3d.readthedocs.io/en/stable/docs/heightmaps.html)、原点、行方向和边界。复用 `createHeightField` 和分页资源池，先测两页不同细节级别的公共边 |
| 3. [Voxel Tools](https://github.com/Zylann/godot_voxel) · MIT | Godot 模块或扩展。需要挖洞、上下重叠可行走表面时再做局部体素试验 | 单个 `heightAt(x,y)` 无法区分洞顶和洞底。洞区移除相应高度场表面，同一修订号提交网格、碰撞和导航。先验证跨块挖洞、卸载重载、存档恢复。分页生成本身不保证内存有界 |
| 4. [FastNoise2](https://github.com/Auburn/FastNoise2) · MIT | 先离线生成高度和分布遮罩。确有动态生成需求再评估 Emscripten / WASM SIMD | 固定生成器版本、节点图、种子和全球采样格点。相邻块共用边界样本。校验跨块高度和法线，重要地形保存烘焙值。保留 `noiseTexture` 做着色，不改大地图道路、水路和据点高度 |
| 5. [Recast Navigation](https://github.com/recastnavigation/recastnavigation) · zlib，[JS 绑定](https://github.com/isaac-mason/recast-navigation-js) · MIT | 街区离线烘焙 Recast 网格，运行时用 Detour 查询。动态障碍、群体避让分别按需试 TileCache、Crowd | 先测窄门、断路、上下层和目标投影。保留大地图 `createGridPlanner`。Crowd 和角色控制器只能有一方积分位置，不能各走一步 |
| 6. [Ozz Animation](https://github.com/guillaumeblanc/ozz-animation) · [MIT](https://github.com/guillaumeblanc/ozz-animation/blob/master/LICENSE.md) | [采样、压缩、混合](https://guillaumeblanc.github.io/ozz-animation/)性能候选。先测远景同骨架人群 | 保留 Astra 的状态机、事件、根运动和 IK。同一层只混合一次。将局部姿态转换为每骨 xyz + xyzw，检查父序、绑定姿态和缩放。非单位缩放不可直接丢弃。先比较总帧耗时、握点误差、循环位移和内存 |
| 7. [Effekseer](https://github.com/effekseer/Effekseer) · [EffekseerForWeb](https://github.com/effekseer/EffekseerForWeb) · MIT | 先试离线序列帧接 `createFlipbook`。确需三维发射器或视角变化时，再以 WebGL 后端接 `createEffectPlayer` | 编译前预载资源，适配 `compile/spawn` 与句柄 `alive/move/stop/destroy`。同一轨道只选一个播放器。由宿主推进和绘制，恢复渲染状态。测暂停、慢放、连续释放和透明遮挡 |
| 8. [Material Maker](https://github.com/RodZill4/material-maker) · MIT | 离线制作木、瓦、岩石材质。从[纹理导出](https://rodzill4.github.io/material-maker/doc/export.html)对接 [materials.py](../tools/materials.py) | 当前脚本按指定 JPG 文件名查找，PNG/EXR 不能直接输入。先离线整合通道，核对法线绿通道、粗糙度方向、压缩和色彩空间。无需在玩家端运行 Godot |
| 9. [meshoptimizer](https://github.com/zeux/meshoptimizer) · MIT | 首选离线简化独立静态网格并生成远景版本。先保留现有封装和解码方式 | [gltfpack](https://meshoptimizer.org/gltf/) 可能合并网格、裁节点和重采样动画。按模型原型处理，保留锚点、层次、材质边和 UV。减面与压缩分开测，不给同一份几何重复加 Draco 和 meshopt 压缩 |
| 10. [The Forge](https://github.com/ConfettiFX/The-Forge) · [Apache-2.0](https://github.com/ConfettiFX/The-Forge/blob/master/LICENSE) | 出现原生客户端目标时，独立验证渲染后端。当前不引入第二套设备、窗口、资源或帧循环 | 先以同一静态场景验证相机、材质、深度和绘制结果，再判断哪些数据能跨后端共享。上游对游戏主机平台另有授权要求 |

许可列只覆盖所列上游代码。实际采用时保存精确版本、校验值和许可声明，分别核对绑定、编译依赖和素材。Jolt 仓库列有《死亡搁浅 2》，本次测试的是公开的单线程 JS/WASM 构建。

## 现有项目里最容易冲突的地方

1. **索引和模型身份。** `src/web/kiyosu/sho-town.js` 用 Three 的 GLTFLoader 和 DRACOLoader，先检查子节点数量，再用 `prototypes.forEach(assemble)` 对应 `plan[index]`。数量不变仍可能顺序错误。对每个原型核对稳定标识、变换、包围盒、门洞和实例位置。不能保证顺序时先做显式映射。保留旧 GLB 和解码路径作为回退。只有输出压缩扩展时才按需引入对应解码器。
2. **大地图和街区的坐标。** Astra 高度场 Z 向上。本次到 Recast 的右手系变换为 `(x,y,z) → (x,z,-y)`，逆变换为 `(u,v,w) → (u,-w,v)`。清洲 `play.js` 已是 Y 向上，不能再套这次变换。大地图 `world.js` 的 Y 向南，已反转三角形绕序，GPU 提供实际高度。不能直接拿其零高度模板烘焙导航或减面。镜像变换还要检查面朝向。
3. **显示和可行走表面。** `src/web/world/travel.js` 的格网代价涵盖坡度和水陆切换，街区导航不接管长途旅行。简化网格只用于显示，碰撞、拾取、导航和地面采样保留权威数据。降低三角形数不会自动减少地形绘制批次。分别记录批次、显存、帧耗时和贴地误差。
4. **动作、伤害和效果。** `labs/elements/duel.js` 已做采样、混合、根位移和 IK，`dojo-fx.js` 已接拖尾，`spells.js` 已有特效适配入口。动作标记和命中只结算一次。Jolt 物理接触、Ozz 采样和 Effekseer 画面均不另起游戏时钟。Three 与外部渲染器共享上下文时按上游示例重置状态，原生 WebGL 通道显式重绑目标、视口、程序、VAO、纹理、混合和深度状态。
5. **制作与发布。** 现有材质工具需要同前缀的 `*_diff_1k.jpg`、`*_nor_gl_1k.jpg`、`*_arm_1k.jpg`、`*_disp_1k.jpg`。基色用 sRGB，法线和数据用线性，输出 ARMH 的 RGBA 对应遮蔽、粗糙度、金属度、高度。需要高精度高度时保留源图并另走地形数据通道。工具、源工程及未选中的 WASM 不进入交付。

## 隔离验证记录

在系统临时目录用 `npm install --ignore-scripts --save-exact meshoptimizer@1.3.0 recast-navigation@0.44.0 jolt-physics@1.1.2`，使用主工程锁包的 terrain 和主工程、elements 两版 simulation。Node 24.14.1 与 Chrome 159 均加载三个库。Chrome 使用独立配置、断网、单个本地 HTML 和内嵌模块，页面约 5.97 MB，包含测试和两版时钟，不是游戏增量包体。以下使用合成数据，未加载游戏资产。

| 用例 | 结果 | 直接影响 |
|---|---|---|
| meshoptimizer。101×101 格点，间距 0.25，高度 `0.4 cos(0.7x) + 0.5 sin(0.5y)`。简化目标 15,000 个索引，相对误差上限 0.005，启用 `LockBorder` | 20,000 → 5,000 三角形，引用 2,701 个顶点。400 个边界点均保留，输入顶点及索引未变 | 支持先做静态远景试验。仍需测真实资产的接缝、轮廓、批次和帧耗时，顶点缓冲也需单独压紧 |
| Recast。20×20 平地，去掉 x 在 8 到 12、y 在 0 到 13 的区域，烘焙后导出再读入。从 (3,5) 到 (17,5)，再将缺口延伸到对岸 | 可通时绕到 y≈13.6 后到达。完全隔断时 `computePath` 仍返回 `success=true`，末点在 (7.4,3) 附近 | 先限制起终点的投影范围及楼层，再核对末多边形或末点与目标的偏差。部分路径单独处理，不能触发到达或交互 |
| Jolt。静态地面，三个边长 1 米的箱子从 2、4、6 米落下。重力 (0,0,−9.81)，60 Hz 共 300 步，每步一次碰撞更新。试验判据为各箱中心高度误差小于 4 厘米 | [默认接触容差](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/PhysicsSettings.h) 0.02 米时顶箱中心 2.4423 米，未达判据。仅改 `mPenetrationSlop` 为 0.002 米后为 2.4894 米，三箱均通过。两个锁包时钟结果一致 | 容差要按场景尺度测试。该值仅为对照，未设为引擎默认。尚需测高速撞击、长时间稳定性和成本 |

**采用条件。** 先对一个真实调用点保留开关，关闭时不加载第三方模块。按场景共享已初始化的模块，实例由各自场景负责销毁。释放引用时遵守 [Jolt 所有权规则](https://github.com/jrouwe/JoltPhysics.js#memory-management)，导航查询先于网格释放。资源池用于管理可计量的资源，单独观察 WASM 堆、Worker 和 GPU 内存。失败时保留原模型和原效果，依赖物理或局部导航的交互在资源未就绪时暂停。

下一次可从一个静态建筑原型开始，对照原版和简化版的近远景、装配、门洞、加载耗时及帧耗时。重复进出，检查内存回落，并分别验证双击和 HTTP 入口。其余七个组件只核对上游资料及本地接口，未运行。未做真实街区、群体避障、移动端、视觉品控或发布验收。需要扩展公共契约时再按[同步规则](engine-plan.md#引擎与项目同步规则)补回归、发新版本并迁移调用方。
