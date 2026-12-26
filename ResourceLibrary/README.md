# Astra 公共资源库 · ResourceLibrary

[Astra agent 完整交接任务](../docs/resource-library.md) · [引擎与游戏的分工](../docs/engine-plan.md)

Git 默认忽略资源实体与本机索引，仅跟踪经审查的三份说明。游戏用版本与哈希引用公共对象，开发时只读共享。独立成品只带实际依赖。

统一根目录为 `D:\Astra\ResourceLibrary`，在 Astra 工作区直接维护。打开 Astra 的 agent 先读[引擎约定](../AGENTS.md)，再按类别查阅下表。目录随引擎仓管理，资源包独立版本化。

| 入口 | 用途 |
|---|---|
| [animation](animation/README.md) | 共用骨架、动作、兵器配对轨与重定向配置 |
| [architecture/jp-sengoku](architecture/jp-sengoku/README.md) | 战国日式建筑构件和街区配方 |

角色、材质、音频和特效分别使用 `characters/`、`materials/`、`audio/`、`effects/`。已接入[资源工具、导入与恢复示例](../docs/resource-kit.md)。首批本机研究索引不具有分发许可。

## 从交接到使用

1. 在 Astra 根目录运行 `node tools/astra.js status`，读取发起项目登记的交接书和验证入口。进度仍在游戏的 `docs/PROGRESS.md` 维护。
2. 逐包记录稳定 ID、版本、来源、许可及用途、依赖、相对路径和校验值。可共享的内容按实际需要入库。本机研究资料、受限原件与其转换文件留在原处，机器专用索引留在本机。
3. 生成器、导入与检查工具由 Astra 的 `src/` 和 `tools/` 维护。资源按内容版本和依赖清单单独交付，不加入 `@astra/engine`。游戏只锁定和携带选用的版本，玩家运行时无需访问本目录。
