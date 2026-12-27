# Astra 城镇美术与运动稳定性

本轮确认的是 **PC 寺前町 V21 木桶在移动中已经稳定**。V22 将同一方法接回公共接口，供继续开发。高清对照、独立空街、人物与天气分别保留。先读[本机素材索引](../ResourceLibrary/architecture/jp-sengoku/junction/README.md)，游戏侧看 Taikou3d 的 docs/design/ASTRA-TOWN-HANDOFF.md 与 docs/PROGRESS.md。没有本机素材时仍能运行引擎合成测试。

## 下次从哪里接

| 任务 | 现有依据 | 范围和限制 |
|---|---|---|
| 高清画质对照 | [V06](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v06/README.md) 与 [V15 计量](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v15/README.md) | 先用带材质的高清原件定镜位和构图。V06 资源端点 1,559,183,955 B，不含运行代码。退稿的积木式方案不再使用。 |
| 同范围空街 | [V21 基准](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v21/README.md) 与 [V22 接入](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v22/README.md) | 同一布局，83 类 703 处，含 23 类建筑及构筑物 79 处。小包保留简化控制几何、布局和材质样本，以程序补几何与纹理。近景仍有差异。不能据文件长度宣称高清等价。 |
| 近景细节 | V17 木板，V19 松枝，V20 绳圈，V21 竖缝 | 先排除共面重叠、真实漏缝、错误接头与贴图串色。查像素覆盖和法线，最后处理轮廓。单靠增加采样不能修错位几何。 |
| 行走与室内 | [V13](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v13/README.md) | G 到店前、W 过门、5 看鞋底、Shift 跑步。六间商屋，障碍按局部矩形和圆形进空间网格。台阶与门槛取真实顶面，双脚独立采样、支撑锁定、双骨 IK、穿入复查。随行 28 mm，遮挡时收近，步速不因进门改变。仍需楼梯、斜坡、多人和异骨架复测。 |
| 天气 | [V12](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v12/README.md) 与 V13 | 时刻、阴晴雨雪、温度、强度与厚度，保留地表历史，观察雪融、结冰、解冻与雨滴。相关通用接口见 [art-pipeline](art-pipeline.md)。 |
| 人物与动作 | [秀吉五套](../ResourceLibrary/characters/studies/hideyoshi-lossless/README.md) 与 V13 | 已导出 GLB 134,590,052 B，五套共享归档 54,913,190 B，保留网格、权重和底色像素。V13 含人物的 HTML 为 73,410,766 B。样段实播待机、走、跑三段 60 Hz，56 骨适配。全动作库、角色和天气不能计入空街的 500 KB。 |

下一步优先把 V13 的进入、退出、台阶、脚底与天气在整街的一间商屋跑通，再复制到其他铺面。先保持原街范围和人物质量，单列新增数据与显存。手机端的黑屏转圈回锁屏问题保留待查，未经实机验证。

## 结构判断

- **适合继续沿用**。引擎 src 管可脱离具体素材的实现，tools 管离线构建与验证，ResourceLibrary 管来源、对照和研究样段，游戏管玩法、设备档位及资产映射。包和内容分开，内测只需在入口选一次版本。安装使用本地 vendor 包和项目锁。历史说明中的数字用于复现，构建用 tools/locked_engine.py 按实际导出与包完整性检查。
- **需要收敛**。多代研究样段以修改前一代 HTML 的方式搭建，串联过长。V22 继续使用 V21 原片作为输入，只替换稳定性模块，其他旧内嵌代码保持原状。下一轮正式生产应从源配方、材质、控制器和锁包生成一个入口，原片只作对照。不要继续为每个小修增加独立工程。研究原件和本机样段不进引擎包，单独拉取代码不能恢复本机素材。
- **实际调用**。V22 使用完整稳定性模块。Taikou3d 的 world.js 向 settlements.js 提供公共 GLSL，用于据点瓦脊和木纹，保持原阈值。tools/art-budget.mjs 列出采样额外开销。大地图包含颜色和拾取两个附件，不能直接套用单颜色的 MSAA 目标。未将人物、天气或寺前町研究原件打入游戏。

## 使用公共入口

```js
import {createSampleTarget, stabilityGLSL} from '@astra/engine/stability'

const aa = createSampleTarget(gl, width, height, {samples:4, budget:64*1024*1024})
gl.bindFramebuffer(gl.FRAMEBUFFER, aa?.fb ?? sceneFB)
drawScene()
aa?.resolve(sceneFB)
// 之后读取 sceneFB 中的颜色和深度。只在重建尺寸或退出时释放。
aa?.dispose()
```

WebGL 2。sceneFB 应完整、同尺寸、单样本、RGBA8 与 DEPTH_COMPONENT24。采样数取硬件两种格式共同支持且未超预算的最大值。无合适档位或帧缓冲不完整时返回 null。实际分配失败还需处理上下文丢失。resolve 恢复原读写绑定与裁剪开关。sampleStorageBytes(w,h,n) 估算附加缓冲，不含原目标、纹理和驱动开销。移动端需实测再选档。

把 stabilityGLSL 拼入片元着色器。边缘易外推的纹理坐标和法线在顶点与片元两端配对使用 centroid。阈值和颜色由材质指定。

- astraDetailWeight(footprint,startFade,endFade) 对连续相位先求 fwidth，再按递增阈值衰减条纹及其法线。避免在 fract 跳变后求导。
- astraProjectedSpan(spacing,lensPixels,invDepth,facing) 估算透视投影间距。以实际渲染目标换算焦距，反射降分辨率需同步换算。
- astraSeam(edge,footprint,variance,strength,meanCoverage) 在一个重复周期内计算细缝权重。edge 为到最近缝的距离，footprint 为每像素覆盖周期数。远处趋向平均覆盖。材质按需要限制峰值。对木格、窄板和石缝均应单独检查周期、接缝位置和投射方向。

## 复核方式

运行 `npm run search -- 闪烁`、`npm run check`、`node tools/astra.js status`。游戏侧跑 `npm run test:core` 和 `npm run project`。参考 [V22 复现](../ResourceLibrary/architecture/jp-sengoku/studies/temple-street-v22/README.md)。

旧版只看了横箍，漏掉相邻竖缝。以后至少同时观察问题局部、相邻细节和完整物体。锁定范围、相机、输入、光照和采样，保留静止、转镜、平移及靠近过程。tools/motion_review.py 的 tracked_regions 接收连续灰度截图和逐帧对应点，输出有效覆盖、平均亮度、相邻帧差、P95 与时间标准差。对应点来自真实相机与表面投影，另查遮挡。记录每个区域，不能只报最优值。该工具不自动签收美术。参考[对比真实性](engine-plan.md#对比真实性)。

后续从[本机研究入口](engine-overview.md#建筑生产的现有边界)定位整街审计与源码。以上为整合前的历史对照。
