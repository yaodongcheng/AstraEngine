# 京之町 · 人物资产与千人场景整合交接

**当前决定优先于以下历史交接。** `face-01/v5` 及其衍生外观已否决，旧构建默认中止。[退回范围、统一骨架与实测记录](kyoto-actor-audit.md) 以 Astra Engine 为唯一运行和验收环境，UE4 小白人只定义骨架标准。先查 `node tools/astra.js ledger 弃用`。

## 四条市女子近景 · r119

[本机试装](../ResourceLibrary/reference/studies/kyoto-cast-local/r119/京之町.html) · [顾盼实录](../ResourceLibrary/reference/studies/kyoto-cast-local/r119/portrait.mp4) · [发根与眼部](../ResourceLibrary/reference/studies/kyoto-cast-local/r119/roots.jpg) · [晨昏对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r119/compare.jpg)。头顶与刘海按同一组曲线梳理，增加面部局部细分、皮肤扩散和眼球光学近似。对照图与 r113 比较，页面的「看原版」仍切换到较早的发型与材质，保留细分。未推广至路人库，详见[人物审计](kyoto-actor-audit.md#本轮交接与经验)。

## 四条市女子发际线 · r113

[试装近景](../ResourceLibrary/reference/studies/kyoto-cast-local/r113/京之町.html) · [分缝前后对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r113/roots.jpg) · [顾盼抽帧](../ResourceLibrary/reference/studies/kyoto-cast-local/r113/sequence.jpg)。用户指出 r110 有假发感，额头露出旧发茬。新候选仅修订试装女子，待评。[复查方法及范围](kyoto-actor-audit.md#本轮交接与经验)。

## 四条市女子发型与眼神光 · r110

[单人近景](../ResourceLibrary/reference/studies/kyoto-cast-local/r110/京之町.html) · [同机位对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r110/compare.jpg) · [转面与光线](../ResourceLibrary/reference/studies/kyoto-cast-local/r110/hair.jpg) · [顾盼](../ResourceLibrary/reference/studies/kyoto-cast-local/r110/portrait.mp4)。用「看原版」复查 r106 的拢发和脸部光照。仅作用于试装女子，仍待美术评审。见[人物审计](kyoto-actor-audit.md#本轮交接与经验)。

## 四条市女子表情 · r106

[表情与顾盼](../ResourceLibrary/reference/studies/kyoto-cast-local/r106/京之町.html) · [实机片段](../ResourceLibrary/reference/studies/kyoto-cast-local/r106/portrait.mp4) · [与 r102 对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r106/compare.jpg)。保留原肤质和相邻资源目录，单人试装待评。技术范围见[人物审计](kyoto-actor-audit.md)。

## 四条市女子近景肤质 · r102

[肤质试装](../ResourceLibrary/reference/studies/kyoto-cast-local/r102/京之町.html) · [同光照切换](../ResourceLibrary/reference/studies/kyoto-cast-local/r102/pair.jpg) · [晨光、日光与暮色](../ResourceLibrary/reference/studies/kyoto-cast-local/r102/light.jpg)。r96 肤质未通过。r102 仅作本机单人候选，复用 r96 和 r90，保留原入口。见[试装记录](kyoto-actor-audit.md)。

## 四条市女子单人试装 · r96

[本机试装页](../ResourceLibrary/reference/studies/kyoto-cast-local/r96/京之町.html) · [原脸对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r96/pair.jpg) · [四套衣装](../ResourceLibrary/reference/studies/kyoto-cast-local/r96/wardrobe.jpg)。沿用 r90 街景和人群数据，依赖相邻 r90/residents.js。仅固定成年女试装用户提供的面部，保留原人群入口。来源、复现与不足见[人物审计](kyoto-actor-audit.md)。

## 乌帽修正 · 四条市 r90

[进入四条市](../ResourceLibrary/reference/studies/kyoto-cast-local/r90/京之町.html) · [町人图鉴](../ResourceLibrary/reference/studies/kyoto-cast-local/r90/町人图鉴.html) · [图版 34 三角度对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r90/views/hat-diff.jpg)。仅修正乌帽染色与前沿穿插，原模型正面尖顶保留。下面的 r89 供对照。

## 町人候选 · 四条市 r89

[54 人图鉴](../ResourceLibrary/reference/studies/kyoto-cast-local/r89/町人图鉴.html) 从「试穿」直接进该人物。[街道](../ResourceLibrary/reference/studies/kyoto-cast-local/r89/京之町.html) 默认 36 人，可选 18、54 人。保留相邻 residents.js 和 voice 目录。头具、上身、下身与鞋子可单换，允许跨角色复用相容部件。[来源、测试与缺口](kyoto-actor-audit.md#四条市--路人身份与四槽复用) · `node tools/astra.js study --id kyoto-shijo-residents --strict`。本轮限四条市，未改全城和 Taikou3d。

## 路人材质候选 · 四条市 r84

[同机位对照](../ResourceLibrary/reference/studies/kyoto-cast-local/r84/材质对照.html) · [进入街道](../ResourceLibrary/reference/studies/kyoto-cast-local/r84/京之町.html) · [无声实录](../ResourceLibrary/reference/studies/kyoto-cast-local/r84/四条市实录.webm)。复用 r82 六人、动作与街道，调整受光、材质和局部遮蔽。可运行 `node tools/astra.js study --id kyoto-shijo-material --strict` 核对实物。[复看记录](kyoto-actor-audit.md#四条市--人物与街道材质)包含缺口。这轮限四条市，美术待评。

## 路人候选 · 四条市 r82

[四条市实景](../ResourceLibrary/reference/studies/kyoto-cast-local/r82/京之町.html) 点「逛市」跟拍，或看[无声实录](../ResourceLibrary/reference/studies/kyoto-cast-local/r82/逛市.webm)。[接入与复核](kyoto-actor-audit.md#四条市--角色库与街道行为)记录角色库六套、49 段市井动作、停步让路、摊前互动及三档实测。仅四条市，未替换全城。旧人物研究目录现位于 ResourceLibrary/reference/studies。

## 对话候选 · 四条市 r80

接手人物表演先看 [NPC 对话表演复用指南](npc-dialogue.md)，再用 [两人同框和三种情绪近景](../ResourceLibrary/characters/studies/kyoto-cast-local/r80/持续注意/持续注意.html) 复看完整交谈。R80 绑定对面客人，含句间、换镜头和等回应。R78 的招呼录像会过早看回镜头，只复用其分层转向演示。六条录音、全城调度和美术认可范围见[本轮交接](kyoto-actor-audit.md#本轮交接与经验)。

运行 `node examples/focus.mjs` 可独立检查目标切换。运行 `node tools/astra.js study --id kyoto-shijo-reactions --strict` 核对本机实物。

## 历史对照 · 四条市 r65

[三十种情绪反应](../ResourceLibrary/characters/studies/kyoto-cast-local/r65/表情实测/情绪评阅.html) · [六格速览](../ResourceLibrary/characters/studies/kyoto-cast-local/r65/表情实测/六格速览.mp4) · [实景](../ResourceLibrary/characters/studies/kyoto-cast-local/r65/京之町.html)。运行 `node tools/astra.js study --id kyoto-shijo-reactions --strict`。r64 近景录像保留，r65 复查实景对话间歇的眼神。详见[人物审计](kyoto-actor-audit.md#本轮交接与经验)，尚未签收。

## 历史对照 · 四条市 r62

[成年男女实录](../ResourceLibrary/characters/studies/kyoto-cast-local/r62/表情实测/成年男女.mp4) · [六人笑容评阅](../ResourceLibrary/characters/studies/kyoto-cast-local/r62/表情实测/笑容评阅.html) · [实景](../ResourceLibrary/characters/studies/kyoto-cast-local/r62/京之町.html)。运行 `node tools/astra.js study --id kyoto-shijo-laugh --strict`。r61 大笑被否决。本次按用户第二张图重做谈笑时的眼睑、脸颊、口型和后仰，待用户复看。

## 历史对照 · 四条市 r61 大笑已退回

[六人笑容评阅](../ResourceLibrary/characters/studies/kyoto-cast-local/r61/表情实测/笑容评阅.html) · [新旧录像](../ResourceLibrary/characters/studies/kyoto-cast-local/r61/表情实测/笑容前后对照.mp4) · [实景](../ResourceLibrary/characters/studies/kyoto-cast-local/r61/京之町.html)。运行 `node tools/astra.js study --id kyoto-shijo-laugh --strict`。保留 r57 的体型和动作，调整谈笑时的眉眼、颊部与口型。重点复看长者眼周、成年男露齿和两个孩子的差异，尚未签收。见[人物审计](kyoto-actor-audit.md#本轮交接与经验)。

## 上一版 · 四条市 r57

[儿童新旧对照](../ResourceLibrary/characters/studies/kyoto-cast-local/r57/童子对照.html) · [动作实录](../ResourceLibrary/characters/studies/kyoto-cast-local/r57/童子街景.mp4) · [最新街景](../ResourceLibrary/characters/studies/kyoto-cast-local/r57/京之町.html)。先运行 `node tools/astra.js study --id kyoto-shijo-child --strict`。儿童已恢复上传原件的颈部、手脚与独立骨距，市井 49 段仍共用 68 骨。详见[人物审计](kyoto-actor-audit.md#本轮交接与经验)。优先复查活动时的领口、肩部、手持道具与脚底。成人保持 r53 体型。

## 上一版 · 四条市 r53

用户已在当前会话上传九套角色包。[动态评阅](../ResourceLibrary/characters/studies/kyoto-cast-local/r53/町人小记.html) · [29 秒实录](../ResourceLibrary/characters/studies/kyoto-cast-local/r53/四条市实录.mp4) · [可操作街景](../ResourceLibrary/characters/studies/kyoto-cast-local/r53/京之町.html)。进入近景默认选择 11/38。保留 49 段动作和手部接触，已核对六套源脸与贴图。先运行 `node tools/astra.js study --id kyoto-shijo-source --strict`。见[分件、绑定、实测和局限](kyoto-actor-audit.md#本轮交接与经验)。

本机试演仍待用户复看。待查宽袖、腰封和内衬、儿童体型及表情细节。保留下方纠偏要求，禁止用历史生成头补缺。当前六人共用部分四肢和鞋，未验收完整城市与全部动作混穿组合。

## 纠偏记录 · 先核对成年女头来源

用户在复看 r49a 后明确指出「根本没有用仁王的女头」。保留原任务，**排除 r49a 的程序生成头身及其换色、改形衍生版本**。r49a 只供技术对照。未经用户同意不要更换人物来源。r47 作为已接入 11/14 的街景和动作对照。不要把 r49a 的六个人物选项当成六套来源已经接入。

1. 首个可复看结果应是成年女性的来源对照。11/38 目前核到的是无蒙皮预览。a10_0814 是带绑定候选，需核对眼区和实际使用条件。记录源文件、指纹、面部图元与材质、转换步骤、成品近远景网格以及运行时实际选中的角色。若受限于文件、绑定或可用范围，明确说明缺什么，继续独立的验证工作，不用自制头模顶替。
2. 用同一张脸对照原件、中性近景、侧面、眨眼、张口和微笑。先确认脸的来源与外观，再评表情。可保留 r49a 的注视、对话轮次和镜头逻辑。其眼口形变依赖自制网格，需要在实际人脸上重新验证。
3. `node tools/kyoto-actor/shijo-origin.cjs r49a` 可复查历史样段。对同格式新页面加 `--exclude-generated` 可拦截完全相同的生成几何。未命中仍需核对来源与成品，不能作为指定角色已接入的证据。

## 历史技术对照 · 四条市 r49a

[町人小记](../ResourceLibrary/characters/studies/kyoto-cast-local/r49a/町人小记.html) 可进入街口、双人谈笑、人物近景或试穿。下拉选择六位人物，H 隐藏或恢复控制条，空格暂停。三段无声录像和六人镜位图也在页内。独立复核用 `node tools/astra.js study --id kyoto-shijo --strict`。[来源、版本、复测与局限](kyoto-actor-audit.md#四条市谈笑与试穿--r49a)。

**角色来源不符合要求。** 上一会话说明未收到上传模型，随即改用原创头身。用户未授权这项替换。现有换装基于织丰衣装变体，仍缺指定原衣拆件。保留原始资源、r45、r47 和下方原任务。

## 原任务 · 四条市男女老少、表情和分件衣装

用户希望新会话直接把男女老少接入京之町，让他们有合理的表情，并把仁王原服饰拆成符合织丰分件方式的上下装。角色先用本机仁王模型占位，表情由 Astra 自研，身体动作继续用用户的市井动作库。以下任务交给新会话执行，本节优先于后面的历史记录。

**从本机 `D:/Astra` 继续。** 上一阶段已推送的基线为 `450a2a1`。本次导入预查和任务书在当前工作区，保留未提交改动和并行工作。先读仓库约定、[候选预查](kyoto-actor-audit.md#本轮交接与经验)和[下颌绑定](jaw-binding.md)。运行 `node tools/astra.js study --id kyoto-street-crowd --strict`，实看下方 r47 和已有动作对照。在独立新目录构建，保留 r47、r45 及原始资源。研发副本限本机，运行时从 Astra 加载。

### 角色与服装

研究目录为 `D:/BrainMaker/仁王资产解包分析`。二代角色编号写作档案号和序号。一代以模型目录名标识。优先验证下列候选，按实际外观和绑定决定是否采用。

| 目标 | 先看哪些实物 | 已核实的限制 |
| --- | --- | --- |
| 成年男、女 | 二代 11/14、11/12，11/38 粉衣女性。一代 a10_0814 可对照 | 11/14 已在街上。11/12 为带蒙皮整身。0814 旧预览眼区发黑。 |
| 老婆婆、老爷爷 | 二代 11/40 米色衣女性、11/42 白须男性。一代 a10_0846 可对照 | 40 为年长女性外观候选，未确认年龄。40、42 的源索引均记有 316 骨，头段 139 骨。索引数字不代表现成可播放。 |
| 男童、女童外观 | 一代 a10_0828 蓝衣、a10_0830 红衣 | 先验证年龄感、眼球和四肢比例，不能仅凭衣色和高度定性。用适合儿童身材的步幅、服装和日常行为。 |

二代 38、40、42 见 `work/human_probe/png/a11_编号.png` 和同级 `glb` 目录。实读这些 GLB 均无 skin、关节权重流和动画。应优先查已有带蒙皮源文件或在独立副本上重新绑定，核对面部区域与衣下缺面。不能把静态预览当成可驱动角色。个别候选不能用时，继续完成其他角色，在交接中注明缺口和实测原因。

**织丰分件兼容。** 样本为 `ResourceLibrary/characters/studies/kyoto-cast-local/sho_peasant_outfit_a/parts.json`。已核对 `tools/kyoto-actor/cast-outfit.ps1`、`cast-outfit.py`、`cast-build.cjs` 和 `cast-render.js`。沿用 Astra 现有织丰加载和穿戴规则。当前范围是本地可互换部件，未要求导出原生 TPAC 包。

| 分件 | 对照材质 | 现行运行时编号 |
| --- | --- | --- |
| 上装，含袖领 | sho_peasant_kimono_a | 9 |
| 下装，袴或裙摆 | sho_kosodehakama | 10 |
| 腰带、腰包等附件 | sho_kimono_props_a | 11 |

保留仁王原服装和成套对照。逐件记录来源、材质、UV、蒙皮、适用体型、遮蔽区域与腰口。连身衣沿腰封下建立有重叠的腰口，补足接缝和内侧，保留花纹及衣摆运动。无法独立混穿的组合明确标为配套限制。不要直接套用 11/14 专用的袖口和腰围变形。用实际换穿验证同一人只换上装、只换下装、还原原套、与适配体型的织丰衣装混穿，检查抬臂、转身、走跑、弯腰和搬物时的腰缝、领口、穿插与掉件。

### 实施与交付

1. 先用一男一女跑通多模型加载和同场对话，再逐步接齐老年及幼年角色。用统一骨序和各自中性姿势，保留每张脸的独立权重、转轴和表情控制。沿用市井库，避免逐动作硬调手腕或生成新的身体动作替代原片。
2. 让表情跟随正在发生的事。路人自然扫视，搬物者专注，交谈者目光相遇、轮流开口，听者可点头、迟疑或会意微笑，两人先后笑再收回。验证上下唇、嘴角、脸颊、眉眼、视线的联动。避免集体同步或一直咧嘴。下方保留了双人表演和实测要求。
3. 回到完整京之町街景，在默认人群里能实际找到各类人物。保留街口、铺前、俯看、跟拍、换人和暂停，补人物及换装复看入口。分别录制街景、双人说笑近景和动态换装对照。检查 18、36、54 人同机位的实时帧率、帧间隔 P95、可见人数和显存变化。固定时步录像与实时性能分开。
4. 交付可操作页面、动态视频、来源与验证清单、尚未解决的问题。先做成可复看的版本再汇报。禁止将本机受限素材、衍生页面及录像提交或公开。技术测试和用户的美术验收分别记录。

## 本阶段收尾 · 四条市 r47

用户原话「下一阶段是做更多的男女老少，还有让他们脸上有不同的情绪 有说有笑 现在都是僵尸人」。本阶段收尾止于多人技术验证。**用户认为人物神态仍然僵硬，外观、情绪和交谈表现均未验收。** 以下安排优先于文末的历史任务。

先看 [12.8 秒实录](../ResourceLibrary/characters/studies/kyoto-cast-local/r47/市井人群实录.mp4)，再打开 [可操作街景](../ResourceLibrary/characters/studies/kyoto-cast-local/r47/京之町.html)。执行 `node tools/astra.js study --id kyoto-street-crowd --strict` 查本机实物。Git 保留构建与检查工具、测试和记录，模型、动作包、成品页与录像仅在本机。复测命令、机位和数据见[人物专项记录](kyoto-actor-audit.md#本轮交接与经验)。

- **动作与接触**　49 段市井动作共 5,830 帧，单人动态图录可逐段回放。r45 尝试用手和道具的接触几何统一适配，11 段采用解算结果，锻打因腕角超限被拒绝。称米目前为侧夹。仍有穿插，不能由骨骼回读一致推断抓握全部正确。保留 [r45 同帧对照](../ResourceLibrary/characters/studies/kyoto-cast-local/r45/review/手与道具对照.html)。
- **多人**　r47 在同一街段调度 18、36 或 54 人，默认 24 名行人和 12 名路边人物，选用 11 段库动作。已有独立步相、随身物件、让行和交替说话。视锥内人数、街段人数与旧整城逻辑人口分开记录。未将新人物铺到全城。
- **脸部**　[下颌绑定](jaw-binding.md)已验证说话时唇缝能打开。r47 仍共用 11/14 男性头身、织丰衣型，局部换色、头饰和缩放。交谈沿用无声口型，眉眼、脸颊、嘴角和听者反应不足。保留现有骨架、库动作、接触求解和渲染检查。

## 下一阶段 · 男女老少和有回应的交谈

1. **先选人。** 查现有本机资源与使用范围，按成年男女、长者、儿童分别记录头身来源、体态、面部骨骼或表情形变、衣装和可复用动作。不能只给同一张脸改色或缩放。逐人检查下颌、双侧、耳后和颈缝，再看正脸、站姿和走路。旧头模继续排除。
2. **先让两个人聊起来。** 用一对不同人物预演「看见对方 → 招呼 → 讲到趣事 → 听者会意微笑 → 两人先后笑起来 → 恢复平静」。检查视线、眉眼、脸颊、嘴角与下颌的配合。另录平静倾听和疑惑回应，确认能看出谁在讲、谁在听、情绪何时改变。沿用市井身体动作。缺少表情轨道、面部绑定或音频时单独列出，沿用无声预览也要标明。
3. **再放回人群。** 同一光照与机位保留双人近景、侧面和街口动态对照。避免全街同时开口、齐笑或全程微笑。复测不同身材的落脚、握持、遮挡、远近切换和三档帧时间。人物辨识度与情绪可读性分开交给用户复看。

选源已明确为仁王本机占位角色，表情由 Astra 自研。见[男女老少导入预查](kyoto-actor-audit.md#本轮交接与经验)。已核对候选蒙皮与下脸响应，幼年外观的年龄和眼部仍待核，未开始场景替换或表情制作，未约定配音或新增发布范围。

## 历史续接位置 · 单人和旧整城对照

单人入口为 [r22a 京之町](../ResourceLibrary/characters/studies/kyoto-cast-local/r22a/京之町.html)，点「应答」查看修复的下唇绑定，或手选「交谈」再按 1。口型沿用无声应答曲线。[49 段市井动态图录](../ResourceLibrary/characters/studies/kyoto-cast-local/r22a/市井动作图录.html) 可同屏循环并放大慢看，旧图录地址同步更新，静态原版另存。49 段身体轨道，52 个名称。单人和整城技术回归共用市井库，口型修复仅用于单人 11/14。复测、道具限制及旧头模边界见[专项记录](kyoto-actor-audit.md#本轮交接与经验)。以下为前一轮单行走记录。

先读[本轮交接与经验](kyoto-actor-audit.md#本轮交接与经验)。最新要求改用自有库。r18 的 11/14 町人和整城空手流动路人技术回归共用《市井动作 1.0.0》行走轨道。[同机位对照](../ResourceLibrary/characters/studies/kyoto-cast-local/r18/walk-ab.mp4)左为 r17 的 CMU 02_01，右为 r18。旧版摆肩幅度检查未通过。r15 只做步频试验，外部日式前走没有接入。保留整城旧页作为历史技术对照。单人未签收前不扩展到居民全体。

## 任务书第三节修订 · 仁王人物研究素材

本节记录用户对原任务书第三节中素材使用范围的最新修订。原任务书中的研究对象、调查要求与其他章节继续有效。

- **原件保护。** `D:\BrainMaker\仁王资产解包分析` 原始研究目录保持只读。不得覆盖、移动或删除原件。Taikou3d 原工程继续只读。
- **项目授权。** 用户允许在本机制作独立工作副本，并在副本上修改、适配和验证。项目不再以文件是否通过会话上传来划定用户授权范围。
- **使用范围。** 仅限本机研发。受限原件、副本、转换缓存和衍生成品不得进入 Git、npm 或公开发布。Astra 运行时不得依赖原始研究目录或 Taikou3d 工作树。

以上记录的是用户授予的项目操作权限。素材自身的许可和使用工具的适用限制分别核对。实际完成情况以[专项记录](kyoto-actor-audit.md)为准。

## 先看什么

[本机评审首页](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/index.html) 对应 [R49 留档](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/reviews/r49-film.html)。按 WASD 行走，鼠标观察，L 查看町人录，X 招呼，M 看地图，H 隐藏界面，F2 切换评审工具。实测覆盖自由行走、访店、追踪、工坊和原图页等入口。网页内的外观说明保留当时状态，旧头部现已被否决。

完整时序、复现参数、历史失败见[专项日志](kyoto-living.md)。下文相对路径从 `ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/` 进入。R21 是目录代号。R49 是首页版本，R60 是有昼夜火警报告的一轮，R64 是此次最后构建。各轮参数不同，不能把实验成绩合成一版。清单可用 `node tools/astra.js study --id kyoto-living --strict` 检查。无本机素材的检出会报告缺件。

## 人物资产与复用边界

用户在原任务第四节明确要求保留有价值的骨架、动画、材质和测试设施，上一阶段的程序化人体和服装未获认可。晨间复盘明确否决旧头模。21:39 决策直接沿用 N 版，遗漏了战场共享管线的前置对照，也没有把替换头部设为独立验收项。取消单人美术签收门槛只授权并行研发。下次需按 [AGENTS.md](../AGENTS.md#选用资产与长时任务复核) 分开核验。

| 项目 | 实物与结论 | 后续边界 |
| --- | --- | --- |
| 头部 | R49、R64 标准页的 `sources.json` 都指向 N 版角色页 SHA-256 `072cd6489a6678bc13bbaab8b3392cba705c6a128586c85eecadcd9a17ae12ed`。旧构建从 `kyoto-life-r20/face-01/v5/` 取标准 `view02/head-webp.glb` 或原图 `head.glb`。多人构建见 [build.cjs](../tools/kyoto-living/build.cjs)。8 组 468 点拟合仍用旧网格 | **已否决**。仅供联调、复现和对照。京之町未换入仁王头模 |
| 身体与装备 | 沿用 N 版人体及工作服，新增分件、遮蔽和 30 套装配，可在整城工坊切换 | 装配逻辑可复用。人体、衣摆、手脚和握具仍待替换或评审 |
| 骨架与绑定 | Astra 68 骨，Z 向上、米制。已有逆绑定、挂点与局部重定向验证 | 独立保留技术成果，不预设所有来源都必须压进 68 骨 |
| 动画 | 姿态图、接触、表情、职业动作和交接事件已接入本机候选 | 尚未将战场动作库移植到京之町，急转滑步、接物、衣物穿插未解决 |
| 材质 | 自有图集、肤色、发须、布纹、湿痕与光影试验 | 暗室和发际仍有问题，技术检查不构成美术签收 |
| 生活与性能 | R19e 完整城镇中模拟 758 名经营者、82 名常住及 865 名流动人物。四条八店和异街样本可交互 | 1,705 是逻辑人数。尚未逐一走访所有经营者，也没有 1,705 人同屏的实测 |

## 后续实测与失败记录

| 版本 | 已核对的本机证据 | 结果和局限 |
| --- | --- | --- |
| R39 | [72 组矩阵](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/full.html) · [78 机位三版](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r39/cameras.html) | RTX 4060 Ti、4×MSAA，720p、1080p 各 36 组。1080p 营业时 200 人集中与全城分散 GPU P95 为 15.01、11.94 ms。全城营业可见峰值 69。第 58 机位地面细节有差异。保留早期 O 版 216.7 ms 卡顿 |
| R42–49 | [买绢、携带、收纳及旧档](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r49/details.html) · `r42/{walkfilm,bridgefilm,fabricfilm,relayfilm}/京之町.webm` | 四段无声录像已回放。R49 跟拍有 121 张，约 131.57 秒成交、218.50 秒放下。演示途中跳到 16:30。只核这一户，出铺和门帘前仍会挡镜头 |
| R47–51 | [衣料索引对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r51/cost.html) · `r51/{standard,spans}/report.json` | 40 组工坊姿势记录一致。R51 共用索引节省 561,528 B。1080p 四轮关、开、开、关，200 人营业 GPU P95 为 16.80、16.36、16.19、16.52 ms，跑动为 17.62、17.52、17.48、17.69 ms。跑动仍超预算，提交次数上升 |
| R52–54 | [两次送货步行](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r54/letters.html) · [库存与回执](../tools/kyoto-living/errand-book.md) | 阿菊两次交付，弥七三次。分别从两家柜台起步，约 89、140 秒领印。R52 久等后草鞋售罄，R54 为已接差事保留最后一份。接单前仍可能售罄 |
| R57 | [过桥与跟拍对照](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r57/compare.html) · `r57/orders/report.json` | 天气日光系数最大单帧变化 0.935 降至 0.00368。镜头至居民线段与树干相交 4.53 降至 0.60 秒，门帘遮挡仍在。快速 X、B 后未接单，撤单按钮隐藏导致超时，保留失败 |
| R58–59 | [归档复核](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r60/audit.json) · [足锁复算](../tools/kyoto-living/plant-report.md) | R24–60 中 35 份可读清单，R33 单页，34 对中 R58 街区逻辑不同，禁作双档对照。R59 两档复核通过。4,677 对固定接触的滑移 P95 从 1.319 降至 0.459 mm，扩大回放后急转仍有约 46.7 mm 峰值 |
| R59 | `r59/{direct,buffered}/report.json` | 同一青物差事分别步行 170.48、174.24 米，均领印。相机距同高度行人中心不足 0.30 米的采样为 236/5,379、0/5,477。仅一条路线，两次独立运行 |
| R44、R50、R59–60 | [窄门复盘](../tools/kyoto-living/district-alarm.md) · [R60 夜间录像](../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r60/nightfilm/京之町.webm) | R44 夜间发生重叠，R50 夜间 17 人中 7 人未出店。R59 夜间 16/16 出店，31/31 越过 24 米。R60 夜间 17/17、32/32，白天 4/4、28/28。明火分别在 32.41、37.81 秒消失。按键瞬间的名册不同。夜间录像约 39.74 秒，自动回放采样 27 次 |
| R61–64 | `r61` 至 `r64` 下两份 HTML 与各自的 `sources.json` | 三列矩阵上传、折扇香囊草鞋托盘、工坊回城参数、快速接单校验已构建。矩阵与托盘有单元测试。**未完成这四版的实机回归**，未证明性能收益、柜台穿插改善或 R57 故障消失 |

## 下一会话先做的对照

晨间仅核对了源码、打包数据和本机研究清单，尚未完成下列跨场景运行验收。Taikou3d 只读。先对照本机实际成品，不从实验场目录建立运行时依赖。

1. 从 Taikou3d 的 `labs/front/candidate/index.html` 复看野战和攻城，另看 `labs/emberfall/candidate/index.html`。沿 `labs/front/{prepare.py,actors.js,army.js}`、`labs/emberfall/{cast.js,company.js,footsteps.js,winch.js}` 与 `src/web/shared/character-render.mjs` 对照实际调用。两套战场共享 56 骨及两个装备挂点。主装配五档 55,344、9,475、5,001、2,190、963 三角面，烬关复用第 1、2、4 档。战场近景全模上限和动作降频不可直接充当城市预算。
2. 本机仁王研究第 11、17、18 篇及 `export/nioh2/{heads,people}` 有一代足轻 `a10_0802` 的研究线索、二代 15 份静态头部样本和四份带蒙皮人物。12 为农民候选，14 匹配随从，34 与 36 的士兵匹配并列，48 身份未定。四份整身 GLB 未内嵌动作。区分静态几何、蒙皮、动作和已验证的角色身份。素材使用范围见本文的任务书第三节修订。
3. 先比较 Three.js Y 向上与京之町 WebGL Z 向上、关节映射、权重、绑定姿势、脸部辅助骨和共享动画的取舍。给出实物对照、允许使用的资产清单与阻碍。建议先确认选型，再在原城做单人近景、运动和室内外对照，确认外观后再批量验证。暂不扩展玩法。

## 复核命令

在仓库根目录执行。工具源码和测试可独立检出。整城重建、归档对照和回放需要本机 R19e、R20、火场、图集及研究记录，Git 不提供这些输入。历史版本直接复看原页，当前源码重建使用全新目录。不要覆盖历史报告。

```powershell
node tools/astra.js study --id kyoto-living --strict
node --test tools/kyoto-living/*.test.js tools/kyoto-living/*.test.cjs tests/studies.test.js
$o = 'ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21'
node tools/kyoto-living/pair-audit.cjs $o 59 60
node tools/kyoto-living/plant-verify.cjs rig=r59 clip=r59/plant --pair
```

重现失败对照用 `node tools/kyoto-living/pair-audit.cjs $o 24 60`，预期退出码 1 并列出 R33、R58。归档校验值针对当时的文件。入库前清理了 `district.js`、`underdress.js` 等文件末尾空行，重建页面另记哈希，不回填历史清单。

后续实机优先复跑 `letter-ledger` 的快速按键、`wares-view` 的回城与 `body-probe` 的矩阵对照。基于[日志中的复现起点](kyoto-living.md#复现起点)设置 `$pw`、`$t`、`$o`、`$run`，确认新目录名不存在后运行。

```powershell
node "$t/build.cjs" $o $run both --legacy-head-test # 仅历史技术回归
node "$t/inspect.cjs" $pw "$o/$run" orders 'light=0&quarter&bundle&hour=10.9&wander&errands&letter=fan&wares&fastKeys' letter-ledger
node "$t/inspect.cjs" $pw "$o/$run" tray 'light=0&quarter&bundle&errands&wares&fit&motion=交接&suit=rice&tray=fanTray' wares-view
node "$t/inspect.cjs" $pw "$o/$run" normal 'light=0&quarter&bundle&fit' body-probe
node "$t/inspect.cjs" $pw "$o/$run" packed 'light=0&quarter&bundle&fit&affine' body-probe
```
