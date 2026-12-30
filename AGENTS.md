# Astra contributor contract

For any model or human, start with README.md. No specific agent, memory service or provider is required.

## 开工先复用已验证成果

- 无历史上下文时先用 `node tools/astra.js ledger 关键词` 看用途、基线、调用和复测入口。用 `node tools/astra.js status --verify --tasks` 核对实际归档与待办。交接运行 `node tools/astra.js handoff --verify`，逐项区分自己的变更、并行进度和本机缺件。新专题按[总账与交接说明](docs/governance.md)登记，不自动签收或改指纹。

- 接手任何研发或美术任务，先运行 `node tools/astra.js status` 和 `node tools/astra.js study 任务关键词`，再查公开接口、实际调用、ResourceLibrary、studies、示例、项目记录和未交接的本机样段。包搜索无结果不能证明工作区没有实现。按[成果复用规则](docs/reuse.md)核对现有最高质量的相关版本、用户认可的具体范围和已否决路线。没有登记时主动查源码与实物，不能让用户反复提供线索。
- 在写替代实现前，先实际运行最相关的成品，向用户简短说明复用入口、保留部分、必要改动和验证办法。默认从已有管线改布局、配置和内容。另起渲染器、降低已达品质或回退为简模前，必须有可复现的阻碍和对照证据，涉及整体美术方向变更先由用户决定。技术占位不能作为美术成果展示。
- 日式城镇、清洲、街道和建筑近景专项先运行 `node tools/astra.js study town --strict`，在本机浏览器复看寺前町 shop、walk、barrel 和运动，按[复看清单](docs/reuse.md)核对构件、材质、地表、光影与稳定性。不能以积木建筑、平涂地面或裸模型加默认灯光交付。缺本机资料时先定位原件，保留缺项。交接更新成果入口、对照图、失败与未验收范围。

## 选用资产与长时任务复核

- **人物选型前运行 `node tools/astra.js ledger 弃用`。** 京之町 `face-01/v5` 及沿用它的换贴图、换五官、换发型、换表情、换文件名或换版本衍生外观均已明确否决。禁止用于新人物、美术基线、交付和发布。I/N/O、R49–R65b 中使用该头模的页面只可作历史技术对照。不得把历史构建参数写入默认脚本或用旧头模回退。新人物必须单独核对来源与绑定，先检查下颌、双侧、耳后和颈部，再评正面。见[专项记录](docs/kyoto-actor-audit.md)。
- **用户明确否决的部分优先排除。** 选型前在专项记录中列出用户要求保留、替换和排除的部分，注明原话出处和对应资产。默认复用只适用于未被否决的部分。区分「尚未评审」和「已被否决」。京之町旧版 `face-01/v5` 头模仅可用于技术联调和历史对照，不再作为人物美术基线。可独立保留骨架、动画和测试设施。
- **技术与美术分项验收。** 人物专项分别记录骨架与绑定、人体、头部、服装与装备、动画、材质和性能的实际来源、版本、验证结果及用户认可范围。沿构建脚本查到成品真正加载的资产。新版本号、换贴图、增加脸型或技术测试通过都不能证明已替换头模。允许先做多人不代表认可旧外观。
- **选型前核查跨项目实物。** 人物、人群、装备、战斗和动画任务要查相关工程及独立实验场的成品、构建入口、共享源码、素材来源与测试记录。大规模角色先对照 Taikou3d 的 `labs/front` 野战与攻城、`labs/emberfall` 和 `src/web/shared/character-render.mjs`。记录可复用部分、骨架与坐标等适配差异、未采用原因和验证办法。按授权范围操作，区分技术复用与素材使用权限。
- **长时任务每 45–60 分钟回看原始要求。** 结合用户最新纠正，在现有进度文档逐项写明核心目标、当前实物证据、偏差和下一步。换阶段、交接或恢复工作时也要复核。发现仍在打磨被否决的方案，立即停止该方向，转向替换或验证其他可用方案。不要用版本数、功能数量或性能成绩抵消未完成的美术要求。
- **核心要求受阻时及时说明。** 向用户说明受影响的目标、具体原因、已核实的限制和仍可推进的方案，并在专项记录中保留原目标、复查条件与未完成状态。临时占位须在评审入口和阶段汇报中标明用途与缺口。继续推进独立工作，不得擅自用替代成果签收原目标。

## 仓库与验收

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
