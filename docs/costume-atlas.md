# 京之町衣装图鉴与装配核查

2026-12-29 · 第 3、4 项人物专项。当前只核实参考资产和分件管线，人物美术、实玩与整城帧率分别验收。

[打开本机图鉴](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/wardrobe/catalog-02/衣装图鉴.html) · [原核查表](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/wardrobe/衣装核查.html) · [离线复看](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/wardrobe/catalog-02/review/) · [整城基线](kyoto-ahead.md)

## 复看顺序

在 Chromium 中打开本机 HTML，保留同目录的衣装图鉴-plates。依次选町人第一套、斜侧、腰包、背面、刀足轻、两组枪足轻。对比单件里的足具、手甲、下装和普通士兵头盔。各套独立取景，不能用画面尺寸比较身高。颜色按分件循环分配，点选按分件号定位。页面不渲染人体、脸或原贴图，不提供换装、透视动画或游戏模型。LOD 数字为当前组合可对齐的完整层级，缺级以横线表示。

- Shokuho 的 545 条穿戴声明对应 536 个网格名。衣甲 242、帽兜 142、足腿 64、手甲 61、肩背 36。其中 26 条为民用衣甲。3 个 ID 重复，保留声明顺序。4 个肩甲材质名未在同模块查到，点选可见 GUID。217 条仅有一级，262 条有六级。不可假设全部按六级提交。
- Taikou 的 107 条声明中同模块解析 71 条，余下 36 条只显示原引用。兵种表 19 胴、15 兜。没有推断跨模块回退或加载次序。
- 旧表 92 组逐项比对。新增织丰同名枪足轻 13 组，共 105 条 XML 装配记录，对应 84 个不同网格序列。保留民用变体。只跟踪五个穿戴槽，未计入兵器、人物和坐骑。
- 町人首组的衣甲有上衣 4,756、袴 2,426、腰饰 5,300 面，衣甲本身 L0 至 L5 为 12,482、9,984、6,240、2,495、1,248、623 面。上衣与袴的包围盒在 Z 高 0.815–1.127 米间重叠。草鞋只覆盖约脚踝以下，XML 明示不遮腿。整组加帽和鞋共 29,060 面。相同材质和面数不足以证明共享顶点、UV 或权重。
- 织丰男成人有 5 条发型与 32 条胡须记录，女成人有 22 条发型记录，均计入空名项。头部遮发 all、type1、type2、type3 分别 24、14、98、6 条。男发髻示例的 cover_type2 指向后缀 type3 的网格。需按实际键读取。只对织丰成人表解释替换，不跨模块套用。
- 织丰刀足轻首组衣甲、手甲、腿甲、兜共 69,953 面。太阁枪足轻的胴甲带袖、腿与鞋，928 面，头部 96 面。兜的 128 个渲染顶点正权重只指向第 13 骨，权重字节合计 32,640。图中权重占比按渲染顶点合计，UV 缝可重复计数，未知骨保留数字。此处核对绑定数据，没有验证形变质量。

## 普通士兵拆件经验

只读追踪 LivingWorldNpcs 的 tools/sw2-pipeline/troop_parts_table.py、build_armors.py、build_helmets.py、check_partition.py 和 tools/armor-pipeline/scripts/build_armor.py。以战国无双 2 路线为例，不把它归入织丰原生制作流程。

1. 先表列例外。L250_SOLDIER1 的 3 号件同时含阵笠与裙，1 号件为衣。L253 的 2 号件同时有铁兜、胴和袖。整件归兜会漏掉衣片。脸与头部混在一起的情况另列。
2. 按连通片累加骨权重。头盔取头区，身体对应排除。整件归属和人工覆盖单列。混合权重的长条可能被主骨误判，逐片检查漏件与重复，另看手腕、发际、腿与鞋。普通兵手部裁到腕部，不能从未装备手甲推断模型自带手。
3. 通过骨名映射重定向并处理权重。头、颈、骨盆、左右上下肢与扭转骨分别对齐，重映射多对一不得丢失权重。原六级 LOD 和实际成品的分件、遮蔽、材质逐级核查。这里没有运行游戏工程的转换或写回脚本。
4. 追到 TaikouTroop.csv、Scripts/taikou_equip_tables.py、Taikou 的 troop_armors.xml 和 spnpccharacters.xml。区分源部件、材质分件、装备槽、兵种实际引用。商户复用町人模板不代表已制作职业套装。

## 来源与差异

records.json 中 59 个模块包、声明与管线文件共 15,979,663,897 字节，含大量无关资产，属于核查输入。sources.json 依照仁王一代历史人物索引的 a10 主包、两份动作版、二代五套带蒙皮造型与四个 NPC 导出文件，读 85 份 glTF / GLB。含外部依赖和四份表共 362 个路径、424,585,301 字节，逐项 SHA-256。范围不含全部原盘、镜像包、整套动作库或工具运行环境。

- 一代两版各 46 段动作，不能累加。a10_0846 旧表 34,700 面，实际九件共 48,854 面，差额 14,154 来自后补的 MODEL_7，见仁王研究 docs/08。未确认者保留原索引的不确定性。
- 二代行商 139,310 面、496 关节。forms.csv 原统计 140,160 面并标出跳过一件。日轮和年轻铠的 GLB 蒙皮关节分别 424、507，与表内骨架骨数 402、490 不同，和 skin_check.txt 一致。不可用表内数字代替调色板长度，未验证跨代重定向。
- 旧人物 a 至 d 及其制作代码保留，用户否决美术。catalog-01 初查正背标反，固定画幅无法容纳 20 件高位分件。catalog-02 改用所有顶点取景并增加斜侧。读取包时有三条 hand_switch 动画元数据被跳过，不宣称已解析动作。
- Chrome 159 离线核查 688 组、2,064 张分件投影均能解码，检查空图、边界和最大编号。人工复看选定套装和交互截图。入口 825,404 字节，另有 688 份延迟加载数据共 189,465,250 字节，合计 190,290,654 字节。页面保留最近 18 组源数据，浏览器缓存和内存未计量。这是研究图鉴成本，与游戏包体分开。全部本机数据留在 Git 和 npm 外。

## 重现

从仓库根目录运行 PowerShell 7。Modules 指向只读安装目录，Export 指向本机仁王研究 export，Playwright 指向已安装模块。使用空的新目录，父目录须有旧表 resolved.json 和 sets.json。读取使用本机 TpacTool.Lib.dll。引擎公开接口和 npm 版本不变。

~~~powershell
$catalog = "ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/wardrobe/catalog-$([guid]::NewGuid())"
pwsh -NoProfile -File tools/costume-atlas/read.ps1 $Modules $catalog
node tools/costume-atlas/index.cjs $catalog $Export
node tools/costume-atlas/build.cjs $catalog
node tools/costume-atlas/verify.cjs $Playwright $catalog
node --test tests/costume-atlas.test.js
node tools/astra.js study --id costume-atlas --strict
~~~

后续单人使用独立衣装和原创脸，保留 R19e 同机位原景、受光、地表和运动验证。单人美术需用户明确认可后再扩展，不将静态图鉴或旧空城帧率作为验收。
