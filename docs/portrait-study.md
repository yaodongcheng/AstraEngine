# Astra 角色制作与装配工具

京之町使用本工具衍生的 `face-01/v5` 及后续外观已被否决，禁止继续作为新人物来源。通用工具的独立研究另行评估。详见[京之町禁用记录](kyoto-actor-audit.md)。

[离线工具](../tools/portrait.py) 用于评估正面或小角度的角色立绘。模型、参考图、输出与评审记录由内容项目管理。角色工具不在 [npm 包的公开导出](../package.json)中。Astra 0.5.0 的 `createLimbIK` 可解算肢体姿态，模型加载、GPU 蒙皮和角色装配仍由外部适配层负责。

## 当前可复用能力

第五版预览已完成从单幅立绘拟合面部、装配上半身到导出动画 GLB 的开发验证。项目可以单独使用面部提取，也可以在外部预览器中继续试装。现有样本和检查结果见[角色装配验证](quality-progress.md#角色装配验证)。

| 任务 | 通用工具提供 | 内容项目提供或判断 |
|---|---|---|
| 从头像或半身图取脸 | 统一拓扑、姿态对齐、原图纹理投影、遮挡侧补色 | 选择画风和阶段底图，多脸时指定鼻尖，核对眼神、脸形和遮挡 |
| 制作动态表情 | 从驱动底图和表情帧求形变，按时间混合，叠加眨眼 | 提供对应表情参考图和名称，校对不同年龄和画风下的表情强度 |
| 接入体型 | 补建后脑，按颈口环连接头颈，插值骨骼权重，联动肩宽、胸深和颈围 | 提供骨架、颈口和坐标映射。当前只接入过候选模型的颈带，尚未驱动完整人体 |
| 选择发型与装备 | 7 种发型按头皮重建，头盔、胸甲、肩甲、披风独立显隐 | 按阶段选发型、颜色和装备模板。发型、甲片结构和衣服背面都需要人工设定 |
| 提取服装参考 | 可选的二维可见服装区域 `clothes.png` | 复查分割，另行制作可穿戴网格、绑定和遮挡规则 |
| 交付模型 | 半身 GLB 带当前可见部件、骨骼、形变和动画。发型 GLB 带网格和可重建参数 | 另存各阶段的可选部件和穿戴状态。半身 GLB 不包含被隐藏的部件 |

**跨阶段复用。** 建议内容项目分别记录人物标识、阶段、画风和装配选择。同一个人可以在不同阶段更换底图、表情驱动和装束。戴盔立绘遮住额头时，可以另选同一人物的无盔图做脸并记录来源。当前工具逐图拟合，不自动识别人物关系，也未保证多张图具有完全一致的脸形。

## 复现

试验环境为 Python 3.12、MediaPipe 0.10.14（使用 solutions.face_mesh）、NumPy、Pillow。另取 [MediaPipe 标准脸 OBJ](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj)。需要衣服时再准备 [SelfieMulticlass 模型](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite)。工具不联网，文件由调用方提供。

在外部项目写一个 JSON 数组。图片路径相对清单，按行号生成目录，顺序从 0 开始。模型与清单在命令中按工作目录解析。

```json
[
  {
    "image": "painted.png",
    "driver": "realistic/neutral.png",
    "expressions": {"happy": "realistic/happy.png", "angry": "realistic/angry.png"},
    "clothes": true,
    "blink": true
  },
  {"image": "portrait.dds"}
]
```

```sh
python -B tools/portrait.py input.json canonical_face_model.obj new-output --selfie selfie.tflite
python -I -B tests/portrait_test.py
```

输出目录必须尚未创建。遇到错误会停在相应行，已写入的行会保留。单人图如果因头饰等检出多张脸，可给该行添加 `"nose": [x, y]`。坐标从原图左上角起算，工具只接受离提示点小于短边 6% 的唯一候选。表情图和驱动底图需各自只检出一张脸。

- `face.gltf` 包含开放的 468 点面部、898 个三角面、原图投影 UV 和完整内嵌原图。按 glTF 的 Y 向上和米制导出，进入 Astra 时可在根节点将 (x,y,z) 转成 (x,-z,y)。材质为 unlit，保留原图光影。制作发布资产前需处理遮挡、侧面拉伸、眼球、口腔、后脑和纹理授权。
- `driver` 默认为 `image`。先将各帧的眼角、太阳穴和鼻梁对齐到同一参考系，再用表情帧减去对应的驱动底图。将差值用作 glTF 形变目标，名称保存在 mesh.extras.targetNames。可用同一形象的不同画风做对照，也可用同一人物的无盔形象做脸、戴盔形象做表情驱动。须检查年龄、胡须、嘴型和光照差异。原图自带笑容时，零权重仍会微笑。
- `clothes.png` 仅在启用 clothes 时生成。[分类模型](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter) 的第 4 类与原图透明度相交。PNG 的透明区仍保留源 RGB。头盔、披风、武器和手部可能漏分或误分。发布前须单独打包可用区域。

## 侧脸与动态装配

工具用两侧颊点的相对深度检测明显转头。默认把对称化后的斜脸几何向标准头模收敛 35%。脸部 glTF 保留原图 UV，并在 mesh.extras.faceProjection 中记录标准展开、镜像对应点及补色权重。[装配时](../tools/portrait-surface.js)在同一张展开图上混合两侧采样的颜色，逐渐补全被遮挡的外侧脸颊和太阳穴。保留原图双眼各自的视线，避免整眼镜像导致瞳孔方向相反。通用查看器直接打开脸部 glTF 时只能看到原始投影，导出装配后的 GLB 才包含烘焙结果。

单张图无法推断被完全遮住的眼睛，也无法让瞳孔独立追视。大角度转向背光侧、单边伤疤、遮眼发束和不对称光照仍需审校，可对相应行设 `"repair": false`。表情驱动单独去除姿态、对称化、限制异常位移并在轮廓处衰减。开启 blink 会增加一个眼睑闭合形变，需要标准脸的顶点编号和镜像关系。

[装配试验](../tools/portrait-rig.js) 仅供外部离线预览。已用 Three.js 0.170.0 和对应 GLTFLoader、GLTFExporter 试验，未加入 npm 运行时依赖。需要 DOM 和可供 Canvas 读取的图片。生成的组内用厘米，根节点缩放到米，Y 向上。

从 `portrait-rig.js` 引入 `createBust`、`facialMotion` 和 `exportBust`。用 GLTFLoader 读入 `face.gltf` 后，将其中的单个脸部 Mesh 作为 `faceMesh`。当前装配代码要读取位置形变目标。若没有表情参考图，至少在清单中启用 `"blink": true`。上例第二行只演示静态取脸，不能直接用于装配。

```js
const rig = createBust(THREE, faceMesh, {build: 0})
scene.add(rig.root)
rig.equip(['Cuirass', 'Pauldrons', 'Mantle'])
const step = facialMotion()
// 每次模拟步，角度为弧度，dt 为秒
rig.pose(yaw, pitch, step(dt, 'cycle', .9, true))
const bytes = await exportBust(THREE, GLTFExporter, rig)
```

- `build` 为 -1 至 1。`equip(parts)` 每次接收完整的穿戴列表，传空数组卸下四个装备槽。内袍常驻，Helmet 隐藏整个发型，Cuirass 隐藏交领。肩甲和披风独立显隐。部件由几何模板生成。尚未模拟肩臂动作、布料碰撞、眼球、牙齿和舌头。
- 面部边界和后脑因 UV 分缝而分开索引。两边匹配位置、法线、形变和权重。发根取自头皮轮廓。后脑与颈口共用边界索引，头和躯干之间插值蒙皮。衣物有厚度与活动余量，紧贴层下的遮挡区域需收进衣领。接缝零间距无法证明材质连续或衣物全程无穿插。
- 外部项目可传 `profile`。先把目标体型转到头部局部坐标系，`base` 与 `pivot` 为颈和头关节的三维位置，`shoulder` 为两侧上臂关节距离的一半。`vertices` 每项为 [x,y,z,头骨权重]，其余权重折算到颈骨。前 36 项从后颈中点出发，经过正 X 一侧到喉部，再回到另一侧。原有颈口点数不同时在源边上插值，并同步切分相邻三角面。`triangles` 保存使用该圈顶点的颈带三角索引。通用导入前仍需验证环的顺序、坐标轴、比例和关节映射。
- `painted` 增加立绘贴图的底光，`highCollar` 使用高翻领披风，`beard:'pointed'` 在下巴处挂接短须，`roll` 为头部侧倾弧度。这些选项由内容项目按阶段配置。
- 预览可从 cycle 切换到 neutral、happy、angry、sad、surprised。导出的 GLB 只保留当前可见部件，附一段以导出时头部姿态为中心、单独采样的 12 秒循环表情与转头动画。调用方管理场景、纹理、材质、骨架、网格和导出数据的生命周期。

## 独立发型

[发型组件](../tools/portrait-hair.js) 在头骨的局部空间中生成。发型参数由内容项目根据立绘选择，角色编号和阶段映射留在项目侧。

[发根与发片](../tools/portrait-fibres.js) 在装配时从头内向静止头模发射射线，用命中点校正额头、太阳穴、耳后及后颈的发根。发根沿射线向外留 0.72 毫米，减少与皮肤重叠引起的闪烁。这是首行引导点的偏移量。引导线之间的插值、表情变化和散发仍需从多角度检查。射线漏采时沿用模板点。

根部渐变和散发由透明发片 Hair_fibres 表现，发量主体 Hair_volume 使用不透明材质写入深度，避免后脑发片透到前额。Hair_tie 单独包含束绳和额带。导出和加载需保留子网格、双面材质、顶点色和带透明度的贴图。每套组件独立释放 GPU 纹理，生成纹理用的画布在同一页面内复用。贴图和引导线由程序生成，发束走向及发髻形状为手工设定。

```js
const rig = createBust(THREE, faceMesh, {hairStyle:'crest'})
rig.hairstyle.set('high')
rig.equip(['Helmet', 'Cuirass'])
rig.hairstyle.set('parted')   // 戴盔时可以换发
rig.equip(['Cuirass'])        // 摘盔显示当前选择
const bytes = await exportHair(THREE, GLTFExporter, rig)
const {spec, color} = hairRecipe(bytes)
anotherRig.hairstyle.set(spec, color)
rig.hairstyle.set(null)       // 卸下并释放部件资源
```

- 从 portrait-hair.js 引入 exportHair 和 hairRecipe。内置 crest 红绳散髻、high 红绳长马尾、parted 散鬓高马尾、band 白额带短髻、tuft 剃额散髻、fan 高束扇髻、short 青绳小髻。可用 `rig.hairstyle.set({...hairStyles.high, ribbon:0x315679}, 0x241c19)` 定制束绳与发色。
- 头盔只控制整个发型挂点的可见性。更换发型不改变脸、体型、表情或装备。替换时释放原发型独占的缓冲、贴图和材质。外层销毁角色时，仍需遍历当前可见和隐藏部件释放资源。
- 单独导出保留当前发型，包含米制静态网格及节点 extras.astraHair。导入读取该组件的版本、样式与颜色，在目标头皮上重建。任意第三方 GLB、手工修改过的顶点或材质不参与参数重建。完整人物 GLB 按可见部件导出，戴盔时不会打包隐藏发型。
- 发型按可见轮廓手工拟合，后脑和被头盔遮挡的部位由模板补全。发束随头骨刚性运动。头发动力学、长发与衣领碰撞、面部原贴图里残留的鬓角和配饰仍需单独处理。

## 复查清单

在引擎根目录运行 `node --test tests/portrait-rig.test.js` 和 `python -I -B tests/portrait_test.py`。前者覆盖发片分层、发型切换与释放、引导线、导入参数、颈口和表情时序。后者使用合成数据检查双侧斜脸、眼区保护、形变导出与多脸定位。Python 测试需要 NumPy 和 Pillow，无需下载人脸模型。

以下检查需要外部预览器和对应素材。仓库只保存通用工具及回归测试。

1. 固定机位、转角、表情和光照，对齐原画与渲染图的眼睛高度。分别核对双眼视线、眉形、发际线和发髻轮廓。切到另一侧检查贴图拉伸、发根悬空及耳后缺面。
2. 按体型切换发型，戴盔时换发再摘盔。确认脸、胸甲和表情保持，摘盔显示刚选的发型。逐一切换装备组合，转头观察领口、下颌和鬓角。显隐正确与没有穿插要分开记录。
3. 分别导出半身和发型，重新加载 GLB。检查动画首帧、表情变化、透明发丝和后脑遮挡。把发型参数导入另一头型，再查额头与太阳穴。格式校验不能发现发片遮挡顺序引起的前额暗带。

## 接入建议

| 环节 | 可复用项目 | Astra 的边界 |
| --- | --- | --- |
| 定位和初始脸形 | [MediaPipe Face Mesh](https://github.com/google-ai-edge/mediapipe/wiki/MediaPipe-Face-Mesh) | 按风格拟合同拓扑头模，保留同一人的身份参数和单独的阶段修正。单视图深度为估计值 |
| 完整头部 | [MPFB2](https://github.com/makehumancommunity/mpfb2) 可作 Blender 人体底模候选。[PanoHead](https://github.com/SizheAn/PanoHead) 可研究补全视角 | 优先选有眼球、牙齿和标准颈口的可绑定底模。生成的背面需要审校。[DECA](https://github.com/yfeng95/DECA) 声明仅用于非商业科研，排除出默认生产依赖 |
| 表情 | [VRM 1.0 expressions](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/expressions.md) | 参考语义绑定，表情名映射到多个形变权重。动作图处理状态和时序，渲染层处理顶点形变。形变应在蒙皮前完成 |
| 部件提取 | [SAM 2](https://github.com/facebookresearch/sam2) 支持点和框提示。[SewFormer](https://github.com/sail-sg/sewformer) 研究从单图推断衣片 | 提取可见纹样、配色与轮廓。遮挡区、背面、活动关节和甲片结构由服装模板补齐。单件分割和纸样预测均不能证明可穿戴 |
| 穿脱与防穿模 | [MPFB2 ClothesService](https://github.com/makehumancommunity/mpfb2/blob/master/docs/services/clothesservice.md) 包含衣物拟合、权重插值和遮挡组。[Modular Avatar](https://modular-avatar.nadena.dev/docs/reference/merge-armature) 可参考同骨架服装合并 | 刚性装备挂骨点。贴身衣物复用关节与绑定姿势。每次更换先校验骨架、体型和互斥槽，再从所有在穿部件重新计算隐藏面并集，避免脱一件就露出另一件覆盖的部分 |

已验证 MediaPipe 导出与离线上半身试验。其余项目为调研候选。正式验证应分别检查同人跨阶段辨识、无盔脸与头发接缝、侧视与极端表情、双层衣物拆装顺序、抬臂转身穿插，以及资源切换后的显存释放。剧情阶段、图片编号、取样点、模型权重与授权记录留在内容项目。
