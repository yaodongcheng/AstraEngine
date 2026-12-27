# Astra contributor contract

For any model or human, start with README.md. No specific agent, memory service or provider is required.

- 跨项目资源从 [ResourceLibrary](ResourceLibrary/README.md) 进入，在 Astra 工作区维护清单、版本和来源。引擎 npm 包与内容包分开，游戏锁定所选资源。本机研究原件、转换缓存和未获共享许可的素材留在原处。

- Run `npm run search` to inspect public exports. Check examples and tests before adding an API. Prefer configuring existing modules.
- 涉及游戏新能力或引擎升级时，开工与交接运行 `node tools/astra.js status`，按[引擎与项目同步规则](docs/engine-plan.md#引擎与项目同步规则)处理待办。明确的通用机制直接在 Astra 实现，探索先在项目验证。引擎变更需跟进实际调用方和回归结果。
- Keep src independent of games, file paths and external dependencies. Change a public contract with a regression test and a version decision. Game projects lock a packed release.
- Put probes in a unique OS temporary directory. Clean only your own outputs. Never reset user changes, overwrite a released package or replace a baseline to silence a failure.
- Run `npm run check` before handoff. Check visible changes in a browser separately. Report what passed, what was not exercised and any new dependencies.
- For visual delivery see tools/qc/README.md. Only a complete independent run on the actual candidate counts. Never edit a contract, pin, referee, or evidence to make a candidate pass. Keep game data and QC reports outside this repository.
- 对比严禁弄虚作假。按 [引擎对比原则](docs/engine-plan.md#对比真实性) 锁定范围、依赖、计量口径和全部原机位。禁止用小样替代整景、把压缩冒充生成、漏算共享资源或挑图报喜。逐张检查并保留失败证据，任一缺失或明显差异都不能宣称等效通过。
- Read only relevant files. Keep permanent behavior in code and tests. Retire model-specific advice when controlled tests no longer justify it.

## 战斗音频交接

- Astra 的 `@astra/engine/audio` 提供空间混音。样本、合成脚本和事件映射由游戏项目维护。改音频前查 [品质记录](docs/quality-progress.md) 和 Taikou3d 的 `AGENTS.md`。
- 《阵前》采用原创程序合成音，《烬关》采用本机《只狼》音包选段。保留各场景的选源，合成音优化暂缓。参考采样、衍生混音及内嵌音频的游戏成品均不进入引擎仓库或 npm 包。
