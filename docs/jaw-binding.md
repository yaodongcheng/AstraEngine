# 角色张口与下颌绑定

**判断张口是否成功，看变形后上下唇的间距。** 应答计时器在走、下颌骨在转、牙齿在动，都可能与嘴唇闭合同时发生。

能张口后，按 [NPC 对话表演复用指南](npc-dialogue.md) 检查双唇音、句间停顿、收口和说完后等待回应的眼神。

适用于把带面骨的角色转到只有头骨的简化骨架，并以单轴铰链保留下颌运动。使用 [离线工具](../tools/jaw_binding.py) 和 [无素材测试](../tools/test_jaw_binding.py)，仅依赖 Python 标准库。保留完整面骨的角色直接检查原蒙皮与动画通道，避免二次施加下颌旋转。使用口型形态键的角色先检查目标形状和曲线。

## 骨骼在动，嘴巴没张开

| 观察 | 下一步 |
|---|---|
| 交谈播放，开口量始终为零 | 核对片段是否含面部轨道、事件是否启动、近景裁剪及手动播放时钟。暂停、拖动和退出都要检查。 |
| 下牙移动，下唇不动 | 在原网格选上下内唇各一点，查全部影响骨和父链。确认合并头骨前保存了下唇辅助骨的权重。 |
| 两唇一起下移 | 检查上唇是否误入下颌分支，两个唇面是否被焊成同一排顶点。已焊死的唇线需要先处理拓扑。 |
| 嘴越张越紧、下巴横移或转头时错位 | 检查铰链方向、单位、坐标变换与蒙皮顺序。先在绑定姿态做小角度试转。 |
| 正面有缝，侧面透景或露齿异常 | 查内唇、口腔内壁、上下牙、舌的网格及绑定，低角度与左右侧复看。 |

## 在简化前保留权重

1. 从源骨架定位下颌关节。沿父子关系找整条分支，保留中间未参与蒙皮的节点。检查下唇、下巴、下牙和舌的实际归属。部分角色的唇控骨独立挂在头骨下，这时需单独映射或保留原面部控制。
2. 令 `parents` 覆盖完整父链，`joints` 按皮肤调色板的次序排列。glTF 的 `JOINTS_n` 是这个列表的下标。骨名、节点 ID、顶点索引和调色板下标各有各的用途。
3. 合并同一顶点全部 `JOINTS_n / WEIGHTS_n` 组，检查非负、有限、总和大于零，再统一归一化。汇总属于下颌分支的权重，作为额外标量随顶点保存，之后再合并到头骨。保留嘴角的部分权重。

从仓库根可直接运行下面的独立例子。下唇由辅助骨控制，未直接受下颌骨影响。距离单位取毫米。

```python
from tools.jaw_binding import jaw_mask, lip_gap

parents = {"头": None, "下颌": "头", "下唇": "下颌", "上唇": "头"}
mask = jaw_mask(parents, "下颌", ["上唇", "下唇", "头", "下颌"])
assert mask == (False, True, False, True)

def weight(influences):
    return sum(w for index, w in influences if mask[index])

u = weight([(0, 1.0)])
l = weight([(1, 0.9), (2, 0.1)])
def gap(angle):
    return lip_gap((100, 1), (100, 2), (0, 12), angle, u, l)

assert gap(0) == -1 and gap(-0.1) > 7
```

## 绕下颌转轴张开

将下颌关节的绑定原点和转轴变换到网格绑定空间。若源文件提供逆绑定矩阵，先核实网格节点变换，再从其逆矩阵求关节原点。单位、轴交换、镜像和缩放要与脸部顶点一致。把铰链平面坐标写成「向前、向上」，角度用弧度，正负号用试转确认。

设原点为 `o`、旋转矩阵为 `R`、顶点为 `p`、法线为 `n`、下颌权重为 `w`。先在绑定空间做线性混合，再应用身体蒙皮与世界变换。各渲染通道共用同一变形。

```text
p' = p + w · (R − I) · (p − o)
n' = normalize(n + w · (R − I) · n)
唇缝 = 上内唇变形后的高度 − 下内唇变形后的高度
```

在中线和两侧选相对的内唇点，记录闭合、开口峰值和恢复三帧。闭合时可有轻微重叠。峰值应越过重叠并形成可见间隙，恢复后回到原姿态。数值检查只覆盖所选点与铰链，最后还需在实际渲染中复看遮挡、阴影和口腔。换模型、重排顶点、改比例或换骨架时重新选点和定阈值。

## 京之町复现与边界

[近景应答](../ResourceLibrary/characters/studies/kyoto-cast-local/r22a/京之町.html?shot=portrait) 按 B，或手选「交谈」后按 1 拖动进度。[同机位视频](../ResourceLibrary/characters/studies/kyoto-cast-local/r22a/review/应答对照.mp4) 左为 r21，右为 r22a。原件与样段仅留本机。

- [转换](../tools/kyoto-actor/cast-transfer.py) 在合并为 68 骨前提取下颌分支。r21 只保留 416 与 437–439，漏了 417–436。[着色器](../tools/kyoto-actor/cast-render.js) 在头部蒙皮前绕绑定轴变形。
- [独立回读](../tools/kyoto-actor/cast-check.py) 用锁定原件的源权重交叉核对。11/14 的内唇点 2672、1629 在闭合时重叠 0.67 毫米，在应答峰值分离 9.86 毫米。这些编号和数值仅用于该网格。详见[专项记录](kyoto-actor-audit.md#本轮交接与经验)。
- 49 段市井身体轨道没有逐音素口型。[手动播放](../tools/kyoto-actor/town-controls.js) 复用已有无声应答曲线。语音对口型另需时间标注和对应的口型控制。

无角色素材时可运行前两条。后两条检查本机登记文件与成品数据。

```powershell
node tools/astra.js study --id jaw-binding --shared --strict
python -I -B -m unittest discover -s tools -p test_jaw_binding.py
node tools/astra.js study --id jaw-binding --strict
python -B tools/kyoto-actor/cast-check.py r22a
```
