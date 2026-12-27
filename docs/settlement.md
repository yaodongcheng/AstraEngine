# 可玩街区 · Astra 0.17.1

[完整任务](resource-library.md) · [资源工具](resource-kit.md) · [日本城镇研究](town-study.md) · [首套配方](../ResourceLibrary/architecture/jp-sengoku/README.md)

游戏最新进度已将清洲急递废弃。本文中的场景是迁移回归用的历史样例，不纳入新战役的设计或排期。

建筑美术请按[当前任务书](resource-library.md#四第二条调用链--建筑)执行。先评审以洛东、仁王高精模型手工布置的寺前街，确认品质后再提炼布局规则。下文的町屋配方与跑通记录仅用于验证旧接口。

## 运行

```powershell
npm run search -- settlement
node examples/settlement.mjs
node --test tests/settlement.test.js
npm run check
```

示例只打印虚构斜街的地块、出入口与剩余空间。带材质的可玩样例在 Taikou3d 主工程。用游戏的 `npm run build -- --sortie` 生成 [清洲急递](../../AstraProjects/Taikou3d/dist/sortie.html) 和 [沙盘入口](../../AstraProjects/Taikou3d/dist/sortie-world.html)。选人前可切换街形，实走证据见[本机图册](../../AstraProjects/Taikou3d/docs/.local/kiyosu-017/index.html)。清洲与谷地采用历史类比和玩法调整，不作为考古复原证明。

## 数据约定

由 Taikou3d `src/web/towns/plan.mjs` 的 localBox、inside、parcel 和 assemble 提炼，接手前源码批次 83254f572f4b，历史 HEAD 75d36d1。运行时入口 `@astra/engine/settlement` 只依赖数值数据。与 Three 无关。北向为 +y，高度另计。坐标单位为米。

| 入口 | 用法与限制 |
|---|---|
| localBox、inside、overlaps | 临街切向 (c,s) 为单位向量，局部外向 (s,−c)。点用零宽深，矩形的 w/d 是外包尺寸。斜向另带 axes，碰撞按分离轴，边缘相切允许。 |
| divideFrontage | 从临街左端开始，按 seed 选择开间整数倍，留出出檐和巷宽。reserved 先锁定，不修改原对象。无解返回 conflicts，含编号、原因和冲突方或余宽。按地块顺序生成稳定 ID。 |
| foundation | 在四角、四边中点与中心取样，给最高平台和需填高差。超 maxRise 返回冲突或抛错。连续地形的细部仍应由作者复核。 |
| partition、validateLots | 从 width/depth、门宽与偏移生成房间、墙和前后门。核对重名、交叠、作业院和演员通道。特殊店铺可修改墙体并加入固定物，再做最终检查。 |
| connectParts | 每个插槽指定类型、位置、跨度及净高。检查选择、尺寸与材质，返回稳定插槽 ID、构件引用、变换、占地与碰撞、遮挡标记。输出供渲染器与规则取用。 |
| districtSpace | 由障碍、门的方向与门宽生成两侧点、区域判断与 blocked 查询。状态按 ID 指定，缺失视为关闭。矮障挡人不挡视线。谁可以开门、单位视距及战果归属由项目决定。 |

## 内容版本、空间和恢复

主工程锁 vendor/astra-engine-0.17.1.tgz，53830 字节，SHA-256 `603091d2917b53f860562bb6415cdc7c850f6b0ed337e6a5e3d928d0ba57028d`。三个实验场继续锁 0.11.1。主工程与道馆的资源工具同为 1.1.0。无新增第三方代码依赖。

初版 e5a7792 的 0.17.0 包 53827 字节，SHA-256 `fcfdfd784d58a38a821f2f80ce6b98823148642eccccc0813dd2f61c007d3123`，保留在本机。0.17.1 按 Git 的 LF 规则封包，修正五个运行时模块各一处多余的 CR 字节。门态只接受自身字段，继承的同名字段不能开门。布局存档引用实际锁定的引擎版本和内容指纹，版本不匹配时拒绝按旧种子重建。

游戏的 architecture.lock.json 630 字节。配方与材质色值分开登记，两个对象 1373 字节，连记录 2654 字节。独立备份在 AstraProjects/Backups/Astra-migration-01a2affe/architecture-1.0.0，已恢复到空库重打包。按锁交付含清单 2052 字节，manifest SHA-256 `6baeaf2099361f075c598355aaf7bfe77223fbad2060f737155b07a40313f256`。没有原始贴图、研究网格或机器路径。本机同盘备份不能防硬盘损坏。

在 Astra 根运行，按实际位置指定受控备份。只恢复指定锁的依赖。游戏预览另外需要获准的原有输入，未恢复时构建会失败。

```powershell
$lock = '../AstraProjects/Taikou3d/architecture.lock.json'
$backup = '../AstraProjects/Backups/Astra-migration-01a2affe/architecture-1.0.0'
node tools/resource-kit/cli.js restore $lock $backup
node tools/resource-kit/cli.js check $lock
$out = Join-Path ([IO.Path]::GetTempPath()) ('street-' + [guid]::NewGuid())
node tools/resource-kit/cli.js pack $lock $out architecture/jp-sengoku/machiya
node tools/resource-kit/cli.js verify $out
```

## 2026-12-26 本机测量

从游戏根执行 `node tools/measure-town.mjs`，使用 labs/elements 的 Three r188。按生成的房屋外壳和屋顶计，不含桥、城防、人物和其他街景。当前近景无裁剪，原始与保留三角形数相同。逐网格比对全部属性及索引，无整网格重复。候选只存配方，在运行时构造几何。

| 布局 | 栋数 | 染铺三角形 | 全部三角形 | 属性与索引字节 | 其中索引 |
|---|---:|---:|---:|---:|---:|
| 直街 | 22 | 40738 | 209034 | 19649196 | 1254204 |
| 丁字街 | 22 | 40822 | 241230 | 22675620 | 1447380 |
| 谷地 | 13 | 34124 | 194796 | 18310824 | 1168776 |

游戏本机工艺图集 380522 字节，四张已选地面贴图合计 940038 字节。两种街形共用同一离线页面。清洲直街桥北实走样点含反射约 95.5 万三角形、116 次绘制，丁字街约 98.7 万、116 次。1100 × 650 的浏览器采样后段帧间隔中位 16.7 ms，95 分位 16.8 ms。该数受同步刷新影响。CPU 数组字节不能当作峰值显存。未做分簇分页、屏幕误差裁剪或硬件显存测量，未宣称达到 Nanite 管线或洛东原作质量。

`npm run test:town` 以真实锁测两种街形，`npm run test:core` 显式选择无美术的合成夹具，供 Git 检出测试。实走、完整战斗与离线沙盘验证方法见[游戏交接](../../AstraProjects/Taikou3d/docs/design/ASTRA-TOWN-HANDOFF.md)。旧 Town 图录的独立发布检查仍阻塞，未发布。
