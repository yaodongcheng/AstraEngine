# Astra 能力总账与交接

从仓库根运行，默认查旁边的 AstraProjects。总账按需生成，快照和聊天记录不作为当前状态。先判断要复用的用途，看到具体入口后再看源码和成品。

## 退回与弃用

`node tools/astra.js ledger 弃用` 列出已登记 `rejected` 的专题。`node tools/astra.js ledger face-01/v5` 可按退回说明中的资产名查找。保留原有成品、失败样本与复测入口。登记齐全只反映证据是否存在。

在 [专题索引](../tools/studies/topics.js) 的 `rejected` 中写明被否决的部分、仍可复用的部分及依据。若同一素材影响多个入口，各入口引用同一条决定。仅待评审、效果未验证、实验被替代等情况单独记录，避免误标为用户否决。清洲保留 A 案布局，退回简化渲染。京之町保留动画与骨架工具，退回旧头模及衍生外观。

退回记录负责检索。若构建器会自动选择已否决的输入，还需在该输入进入构建前阻止默认复用，在测试中覆盖新版本名、间接引用和允许的历史用途。[京之町实例](../tools/kyoto-actor/legacy-head.cjs) 同时约束单人和整城页。新资产独立登记，不能通过删退回记录或改历史指纹放行。

## 开工三步

```powershell
node tools/astra.js status --verify --tasks
node tools/astra.js ledger 木桶
node tools/astra.js study --id temple-barrel --strict
```

换成任务关键词或准确的导出符号。无关键词的 `ledger` 列出全部公开模块和专题。带词返回首选、机位、范围、回归、项目引用和命中的原待办。`--json` 提供结构化明细。`--project <目录>` 可限定一个游戏或实验目录，`--verify` 另查归档。原 `npm run search -- 关键词` 查工作树真实导出。零结果时继续查相邻源码、工作树、资源锁和未登记目录。

| 问题 | 查询与判断 |
|---|---|
| 木桶的认可范围和接入样本 | `ledger 木桶` 分别看 temple-barrel、temple-engine。V21 选 PC 标准转镜，V22 查公共接口。人物接触另用 pc-contact |
| 天气、人物、建筑与动作 | `ledger 天气`、`ledger 人物`、`ledger 建筑`、`ledger 动作`。用专题中的 compare 找历史对照。资料与发布资格分别核对 |
| 清洲、京都和战场 | `ledger 清洲` 按开发、打包、回收选。京都常态 kyoto-gallery，火灾 kyoto-elements。桶狭间地图、pass、relief、field 是不同验证范围。野营工具 field-camp 可独立检查 |
| 旧版是否具有某函数 | `ledger createFloorSampler --verify`。先看入口是否存在、模块字节，再看导出声明。相同模块名不能保证旧锁支持新增函数 |
| 实际接入与未完项 | `status --tasks` 回到项目 docs/PROGRESS.md 行号。`status --json` 看 tasks、groups 和 rows。聚合只提示重叠、阻塞或局部过时，保留非标准原文及完成记录，不替游戏关单 |
| 研究缺件和遗漏 | `study --strict` 查全部登记。`study --inventory --strict` 另查日式建筑 studies 一级目录和每个历史入口。新目录列为 unregistered。保留其他本机成果，按需读 [ResourceLibrary](../ResourceLibrary/README.md) 和 input，勿递归操作外部联接 |

## 怎样判读检查

- `study 关键词` 保留宽搜和旧 town 字段。严格模式对所有命中项检查，精确检查用 `study --id <id> --strict`。entry、candidate、views、files、旧页面字段、fingerprints 键均需为普通文件。URL 片段和查询不参与路径。missing、localMissing、changed 任一非空都导致严格失败。optionalMissing 只提示。脚本只读验证已登记输入，不声称追踪所有动态依赖、帧时或像素。
- 干净克隆先跑 `study --shared --strict`，仅审共享资料，跳过的本机路径明列 unchecked。该结果不能批准本机重放。申报重放时必须去掉 --shared 并复跑实物。全量未通过时可以定位独立专题，不能据局部成功覆盖其他失败。
- 桶狭间及野营有并行专项。共享仓保留任务书、索引和已有校验依据，`workspace` 列出单独交接的文档、营具源码及测试，`workspaceMissing` 显示实缺。共享检查仍须找到任务书，完整重放须找齐上述全部关联文件。交接的 `workspace.outsideHead` 与 `reviewForShared` 区分尚未进入提交和已由专项提交的路径。后者从 [pendingBattleFiles](../tools/studies/battle.js) 移出并重跑共享检查，保留在专题必需清单中。
- `status [目录]` 默认检查声明、npm lock、归档摘要、安装版本及同版公开字节。旧版提示，锁或安装错误非零。`--verify` 用 [Python 读取器](../tools/locked_engine.py) 在内存解包，不执行消费方代码，另逐项核实所有版本的导出及已声明的 resource-kit。游戏 vendor 和 labs 共享的开发工具包均按实际声明核对。验证模式零入口非零。`--strict` 还要求扫描范围非空、全部版本和字节一致。冻结旧版可以保留，必须说明原因。
- `ledger` 的 locations 按字面路径定位，区分 src、工具和其他文件。重复出现只显示每个文件首处。它可能命中文本或遗漏构建替换、别名和动态嵌入。comparison 对工作树比字节，different 时只列找到的独立函数与常量声明。项目未安装、未找到声明、缺少实物或证据无法访问时，需核对构建器和调用方。技术测试、源码引用、成品内嵌、正式回写、用户认可相互独立。
- 实物检查显式传页，避免开工时遍历大包。按页面最近的已锁入口解读内嵌 importmap，逐模块比较安装文件。无映射、外链、其他装配格式视为未知，需另查构建器。报告只在 candidate 全摘要一致时显示其状态。无报告时 consistent 只涉及发现的映射。它不保证模块齐全、实际执行或发布。严格模式下不一致、未知或传入的报告未通过均非零，并保留原有范围内版本要求。正式放行只认[独立品控](../tools/qc/README.md)。

```powershell
$game = '../AstraProjects/Taikou3d'
node tools/astra.js status $game --verify --json --artifact "$game/dist/world.html"
node tools/astra.js status $game --verify --json --artifact "$game/candidate/index.html" --report D:/AstraQC/Taikou3d/latest/report.json
node tools/resource-kit/cli.js check "$game/resources.lock.json"
node tools/resource-kit/cli.js check "$game/architecture.lock.json"
```

## 如何沉淀一次变更

### 跨模块复用检查

开工用 `node tools/astra.js ledger 太阁风姿` 从研究查模块和项目待办，用 `node tools/astra.js ledger @astra/engine/assembly --verify` 从包入口查关联专题、真实导出、测试、各项目的安装版本和源码引用。用 `ledger compileAssembly` 查具体符号。项目待办按项目路径与行号关联，保留原文和完成状态。

- 新研究在专题中填写相关的 `modules`，记录能复用的能力、边界、验证证据和项目仍需处理的部分。未完成的提炼或接入在项目进度里登记，按需要在 [work-items.js](../tools/work-items.js) 补上路由。只有本机素材的研究只共享合法的说明、核验方法和无素材测试。不要为了通过关联检查虚构已接入的运行时接口。
- `npm run check` 检查公开入口与专题之间的双向关联。独立离线消费者从安装后的包解析所有公开模块，逐一比对导出名，再结合各模块的行为测试判断可用性。公开机制仍需契约测试和真实调用方验证。项目不必加载无关功能。
- `node tools/astra.js handoff --verify --json` 的 `handoff.reuse` 列出登记缺口、未归类的开放事项和逐项目的缺失模块、字节差异、无法比对及源码引用。未知模块、缺少专题关联或路由指向不存在的专题会使验证失败。兼容索引 town 单独由历史入口检查覆盖。旧版项目的差异单列，需要统一版本时再运行 `status --strict --verify`。没有安装样本时不能判断实际项目可用性。
- 需要共享给其他项目时，在干净检出运行 `study --shared --strict`，再按项目锁和实机结果判断是否迁移。本机检查通过的未提交研究仍须由对应专项交接。安装声明、源码引用、画面、性能与用户认可分别记录。

### 交接清单

1. **运行时**以 exports 和实际文件为准。分类和检查边界见 [ledger.js](../tools/ledger.js)，领域词在 astra.js。新增入口随契约测试、独立消费样例和版本决定一起审。避免同号重新发包。用干净输入在空目录构建一次，归档以实际 vendor 与锁摘要为准，严查换行、导出和内容差异。升级与回退按[同步规则](engine-plan.md#引擎与项目同步规则)成组处理。
2. **研究**在 [tools/studies](../tools/studies/) 下按主题扩展，由 studies.js 统一检查。保持旧 ID。记录用途、分类、入口、必要输入、适用版本、机位、对照、失败理由、重查条件。modules 仅作关联，不能推断直接调用。认可须给出处及范围。新增历史入口补 history 映射。保留旧指纹和失败记录，候选单列，禁止自动更新参照。受限内容只保留相对入口，不随代码打包。
3. **项目**负责专属适配与待办。继续用 `- [ ] [Astra] 调用点 | 缺口 | 验证 | 暂缓原因及触发条件`，实际闭环后由项目记录结果。任务 ID 是项目相对路径与原文摘要，改写会变，行号只定位当前文件。引擎只读聚合。资源工具和内容包独立锁定。
4. **交接**运行 `npm run check`、相应的实物验证和 `node tools/astra.js handoff --verify`。后者按 Git 当前差异自动生成变更、关联专题、版本核对、未登记目录、缺件和项目待办摘要，支持 --json，不写报告文件。无 Git 元数据时明确提示。区分并行变更，按需将新决策和长期证据补回原专题。缺件、待办、历史对照和用户签收均不会被自动覆盖。

## 无上下文复查

在无私有资源的临时副本运行 `node --test tests/governance.test.js` 和 `npm run check`。从文档与命令应能辨认 V21、V22 和角色样段，查出火灾的正式接入缺口，区分推演和看景，识别无项目环境。回到工作站后加查实际锁包、实物、全部 study 和目录。通过的测试仅覆盖相应断言。历史问题及当时现场见[第一阶段审计](governance-audit.md)。

### 首次演练记录（2026-12-29）

基于 `45ce15c` 加当时工作树，含未提交的桶狭间和营具资料。临时复制 233 个共享文件，排除 Git 元数据、游戏、PC 私有记录、input、preview 和资源原件。用 CLI 和回归测试模拟无聊天上下文交接，未由另一个会话独立盲测。此记录只说明当次结果，不能用已有提交单独恢复这一版本。

| 演练 | 当次观察与边界 |
|---|---|
| 缺本机资料 | 共享检查 34 项通过。木桶和桶狭间地图的本机严格检查均退出 1，目录检查指出 48 个历史入口不可用。七组查询均可定位，消费方显示未知 |
| 工作站反查 | 木桶、人物、火灾、桶狭间、createFloorSampler 五次 `ledger --verify --json` 含进程启动单次约 1.2 秒。区分 V21 局部认可、V22 迁移、PC 接触、京都独立预览及桶狭间推演和三维看景。上述用例未见错误升级或漏报，不覆盖任意自然语言 |
| 复用与回归 | 临时离线安装后直接导入全部 32 个模块，含资源池获取与释放、三角面查询和圆柱扫掠。清洲单文件在临时目录复建，摘要以原构建器为准。京都火灾和烟柱专项运行通过。未重写参考件，未新增视觉签收 |
| 版本与接入 | 主项目 0.27.0，三个 labs 0.19.0 缺 createFloorSampler 声明。四处归档验证通过，全同版检查退出 1。29 条开放项归 15 组，新增旗帜与布面一项。完整待办仍属原项目 |
| 页面核对 | world 的 terrain、input，sortie 的 terrain，release 的 webgl、fx 与安装字节有差异。主 candidate 的三项一致，匹配报告仍为 BLOCKED。elements 候选的 14 项与其旧版一致，未据此放行 |

更换工作树、游戏锁、内嵌页、报告或本机原件后重跑对应检查。复核旧页时将示例中的 `--artifact` 依次指向 `dist/sortie.html`、`release/index.html`、`labs/elements/candidate/index.html`，不要沿用其他页面的报告。检查器只读消费项目，未迁移或重构游戏，未发布新包。

### 从 Git 恢复治理工具

从本地仓库独立克隆到新的空目录，勿复制原工作树、游戏、node_modules、input 或本机资源。先运行 `npm run check` 和 `node tools/astra.js study --shared --strict`。在没有游戏的环境下 `ledger 木桶` 应能区分 V21 与 V22，并提示未发现消费入口。`study --id field-camp --strict` 和 `study --id temple-barrel --strict` 在缺件时必须返回非零。若要核对原工作站的安装，显式传入 `status D:/AstraProjects --verify`。Git 检出时的 LF 规范化可能让同版模块出现仅换行的差异，详情见[第一阶段审计](governance-audit.md)。仍按字节报告差异，不覆盖已锁定的包。
