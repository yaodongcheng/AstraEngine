# 0.8.0 序列帧

可选离线工具使用 Python 3 与 Pillow。准备从 0000.png 开始、连续编号、同大小的静态 RGBA 帧，输入采用 sRGB 和直通透明度。先在制作软件中完成色彩转换，工具保留通道值。只使用来源和使用范围明确的素材。

~~~sh
python -B tools/flipbook.py FRAMES OUTPUT puff --fps 24 --author AUTHOR --source SOURCE --license RIGHTS
python -B tools/test_flipbook.py
~~~

工具按行排列，外扩两像素边缘，拒绝全透明帧、缺帧、超过 4096 像素的整张图集及同名覆盖。可选 --columns 调整列数，--loop 4 12 将第 4 至 11 帧设为循环段。输出同名 PNG 和 JSON。sourceHash 是按序连接各帧 SHA-256 原始摘要后再取 SHA-256，sha256 对应整张 PNG。构建端负责校验实际字节、尺寸和去重。源帧、图集和使用许可均留在应用侧。

~~~js
import {createFlipbook} from '@astra/engine/flipbook'
const clip=createFlipbook({width:264,height:132,columns:2,rows:1,padding:2,frames:2,fps:24})
const sample=clip.sample(1/48)
const first=clip.rect(sample.a),second=clip.rect(sample.b)
~~~

sample 接受从零开始的模拟秒数和可选复用对象，返回 a、b、mix、done。非循环末帧保持一帧，结束后 done 为真。循环段尾插值到段首，duration 为 Infinity。rect 接受帧号与可选的四元素输出缓冲，写入左上角 UV 和宽高增量，按像素中心避开边缘。使用线性过滤、禁用自动 mipmap，并按图像左上原点处理 Y。采样后在线性空间预乘透明度再做跨帧插值。宿主负责解码、混合、软深度交界与销毁。运行时无需 Python、渲染库或文件系统。
