# Astra 公共资源工具 1.1.0

[执行依据](resource-library.md) · [资源树](../ResourceLibrary/README.md) · [实现](../tools/resource-kit/index.js) · [回归](../tests/resource-kit.test.js)

## 首次试用

Node 22.14+，离线工具包 `@astra/resource-kit` 独立于 `@astra/engine`，无第三方依赖。从 Astra 根执行下列 PowerShell 命令。示例仅使用原创三段字节，创建新目录，导入、选段、打包、隔离原库、离线验证、恢复。两个逻辑 ID 共用 59 字节源，选段后两个引用共用 8 字节输出，含清单 604 字节。

```powershell
$demo = Join-Path ([IO.Path]::GetTempPath()) ('astra-demo-' + [guid]::NewGuid())
node examples/resource-kit.mjs $demo
node tools/resource-kit/cli.js verify "$demo/package"
node --test tests/resource-kit.test.js tests/resource-audit.test.js
```

## 入库与消费

默认从同级 AstraProjects 下的项目定位 Astra/ResourceLibrary。机器可用环境变量 `ASTRA_RESOURCE_ROOT` 指定受控库，不能来自游戏存档。库内 `objects/前两位/完整哈希` 只收可分发对象，分类下的 `records` 保存版本与来源。已知来源和许可由操作人核实。工具防止锁文件自行扩大权限，无法替代对原始授权或可信备份的审查。

1. **登记。** `node tools/resource-kit/cli.js register 本机描述.json`。描述文件置于忽略区。字段为 `id`、`version`（三段数字）、`path`、`scope`、`origin`、`license`，可指定 `expected` 校验源 SHA-256。ID 以 animation、architecture、characters、materials、audio 或 effects 开头，以斜杠分层，仅小写字母、数字、短横和下划线。已有本机原件用 `scope=local` 且 `reference=true`，只记录外部路径。新获准分发对象用 `scope=distribute`，不建可写硬链接。版本不可覆盖。来源、许可、内容或分段定义变更应另发新版本。
2. **依赖与选段。** 将依赖登记后返回的完整引用放入描述的 `deps` 数组。可用 `segments` 数组定义 `{name,start,bytes}`，起点和长度均按解码后字节。默认 raw，`script-deflate` 只解析指定 Base64 数据壳并限长解压，需给 `decodedBytes`。不执行资产脚本。未选段时返回原文件。已压缩整组需解压后选段，节省交付空间，仍有整组解码峰值。
3. **锁定。** `search 关键词` 查版本。用 `lock 选用表.json resources.lock.json` 产生新锁。选用表为对象数组，每项给 `id`、`version`，可加有序 `select` 片段名数组。锁格式 1 记录递归依赖、源及元数据 SHA-256，禁止添加路径和权限。一个锁中一个 ID 只能选一个版本。没有自动升级。回退时恢复与调用代码配套的内容锁及工具锁。
4. **读取。** `check resources.lock.json [ID ...]` 校验选中依赖，省略 ID 校验全部。构建脚本用 `library().get(lock,id)` 或 CLI `read resources.lock.json ID` 读取二进制。使用 Node 直接接收 stdout，避免文本重编码。开发预览仅在 127.0.0.1 随机端口上把指定页面和显式选中的路由映射到 ID，每次请求校验原件。退出进程关闭服务。
5. **备份与恢复。** `backup resources.lock.json 受控备份目录 [ID ...]` 存完整源对象和索引。另存经过审查的锁和代码版本。新机先恢复 Git 中的代码及 vendor 包，离线安装锁定版本。设置新库路径，执行 `restore resources.lock.json 受控备份目录 [ID ...]`，再 `check`。命令只恢复指定依赖闭包。只读研究源不参与备份、恢复或发行，需从原获准来源恢复，再由适配器重新登记。若原机路径变化，使用新的空索引目录重新登记并验证旧锁。
6. **交付。** `pack resources.lock.json 新候选目录 ID ...` 选出入口，按最终字节去重。省略 ID 表示锁内全部，含受限来源时拒绝。输出只含相对路径的 manifest.json 和 objects。先断开库执行 `verify 新候选目录`，再走游戏候选与独立验收。失败目录不能续写或交付。校验能发现损坏或额外文件，清单本身须从可信存储取得。工具没有发布命令。

## 首批接入与备份

- 接收前核对动作清单 955e0c5d36a1 的 20 组、7 项输入、14 项消费者，城镇源码快照 83254f572f4b 的 23 项，以及参考清单 0804cdcef6c6 的 5 项项目输入与 70 项研究资料。备份位于本机 AstraProjects/Backups 下的 Astra-migration-01a2affe 和 Taikou3d-town-83254f572f4b。两份源码 ZIP 分别 382581 和 2301487 字节，逐项解压读回核验。未复制研究素材。该备份用于同机回退，不能防止整盘损坏。
- 首批主工程与道馆共用 vendor/astra-resource-kit-1.0.0.tgz，6038 字节，SHA-256 为 `1718b8006e4478d99349ffcaddbb5f49ea4d40ad13b05527a8cd78e517876f12`。两入口各自锁定开发依赖，包中只有 JS 和 package.json。两个空目录离线安装已测，实验场的 Three 与 Quarks 需要本机 npm 缓存或从锁定来源恢复。
- 游戏根执行 `node tools/register-resources.mjs`，首次建立资源锁，后续严格核对。首次登记 26 个只读原件共 446056340 字节，私有索引 236854 字节，内容锁 7671 字节。未生成额外动作副本、转换缓存或发行包。道馆独立候选保留 322495684 字节分组副本，开发可在 labs/elements 执行 `node build.mjs --serve-arsenal` 按需读取。原双击版仍用 `npm run build` 与 `npm run check`。沙盘执行 `npm run build -- --world`。对照旧读取可临时设置 `TAIKOU_LEGACY_MOTION=1`，不自动降级。
- 源库、独立候选、最终发行与备份分开计数。构建前 world.html 为 147354752 字节，道馆 index.html 为 106329543 字节。首次比对沙盘角色序列化结果 10050591 字节相等，道馆 `node build.mjs --verify` 匹配原候选。未释放旧占用。

## 1.1.0 动作适配

独立子入口 [motion](../tools/resource-kit/motion.js)，运行 `node --test tests/resource-motion.test.js`。skeleton 记录父序、逆绑定、朝上轴和单位。motionIndex 以来源、包号和片段为键，search 检索，select 收窄资源锁选段。splitTracks 接收帧优先、每骨 xyz + xyzw 的 Float32 数据，身体后接同帧率、帧数的武器轨。根位移另存，previewFrame 调用消费方的 samplePose。retargetLocal 仅做同轴同单位、显式映射的局部静止姿势旋转差，未映射骨保留目标静止姿势。

主工程与道馆锁同一份 8366 字节开发包，SHA-256 为 `4e147fc7ad5a184d4d827da1fc6ff4819e836cac2639ee8ce4b0b7495908f4a5`。无新增素材副本。游戏 labs/elements 下运行 `node check-motion.mjs`。20 组 2524 条中有 20 条超长事件，索引分列，保留原记录。3661 双段 268128 字节与旧版姿态、根位移和接缝一致。198 对锁镰共 15617 帧通过，实测 2000 和 5211 握点最大偏差约 2 mm。新旧读取同版沙盘 147361146 字节一致，离线浏览器与道馆回归见游戏交接书。原包保留，回退需同时还原两处锁和适配器。

## Git 审查

接收期间游戏仓更换为源码基线 cf1b080。复核时该基线已包含动作适配与 1.1.0 开发包。原 assets 图片与 input 没有在新基线跟踪，旧工程和旧素材保留在本机。material-grades.json 为色阶数值，roads.js 为地名和道路数据。六个已选 tgz 均为本地代码依赖。当前建筑恢复入口见[建筑接入记录](settlement.md)。

运行 `node tools/audit-resources.js 仓库路径` 查看待审项，另核对 `git status --short`、`git diff --cached --name-status`、`git ls-files -- ResourceLibrary input`。检查工具提示长编码、数字数组、二进制和本机路径，不能代替人工逐项审查。首次核对时 Astra 的 ResourceLibrary 与 input 均无已跟踪内容，未忽略的资源树仅三份 README。examples/elements/index.html 的 12 段内嵌内容为 JavaScript 模块。游戏历史已跟踪 assets/materials 15 项、assets/town 156 项与 labs/elements/atlases 6 项图像，未改历史。新文件 material-grades.json、world.json 和 roads.js 含密集数值，需结合来源审查。不要批量暂存工作树或忽略区。
