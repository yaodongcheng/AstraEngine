# 自然环境与建筑渲染 · 0.13.0

从仓库根运行 `python -m http.server 8080 --bind 127.0.0.1`，访问[山海之间](http://127.0.0.1:8080/examples/environment/)。WASD 行走，左 Shift 加速，拖动转向，H 隐藏或恢复界面。时段切换保留机位，六向按钮回到同一个观察点。暂停环境动画后仍可走动。

## 可复用的部分

规划街道、地块和建筑落位时，参见[历史城镇地编研究与图册](town-study.md)。这里说明如何绘制已经确定的布局。

场景构建和逐帧绘制分开。地形采样沿用 [terrain](meadow.md)，`@astra/engine/environment` 负责批量几何、材质、天空、日照、局部灯光、雾和深度阴影。布局、配色、灯位和可行走范围由调用方控制。应用可以用同一个 pass 在山林、街巷、室内之间切换。

```js
import * as webgl from '@astra/engine/webgl'
import {createEnvironmentMesh, environmentPass, surfaces} from '@astra/engine/environment'
import {orbitCamera, sunDirection} from '@astra/engine/core'

const gl = canvas.getContext('webgl2', {alpha:false,antialias:true})
const env = environmentPass(gl, webgl, {resolution:2048,seed:341})
const mesh = createEnvironmentMesh()
mesh.box([0,0,-.1], [30,30,.2], [.51,.39,.23], surfaces.soil)
for (const x of [-2,2])
  mesh.rod([x,0,0], [x,0,3.6], .17,.15,[.42,.22,.13],surfaces.timber)
mesh.box([0,0,3.32], [5.8,.43,.23], [.27,.15,.1], surfaces.timber)
env.setScene(mesh.finish())

function draw(seconds) {
  const view=orbitCamera({center:[0,0,1.6],yaw:-Math.PI/2,pitch:.08,radius:6,
    focal:24,aspect:gl.drawingBufferWidth/gl.drawingBufferHeight})
  env.draw({matrix:view.matrix,eye:view.position,sun:sunDirection(112,34),
    time:seconds,center:[0,0,1],extent:16,fog:.009,
    lights:[{position:[-1.6,-.4,1.9],color:[1,.57,.22],radius:4}]})
}
draw(0)
// 后续复用游戏已有的帧循环调用 draw(seconds)，退出时 env.dispose()
```

### 几何与材质

- Z 向上，长度由应用统一，示例按米。颜色均为显示空间的三通道浮点值，常用范围 0–1。光强允许大于 1。该路径使用经验光照。
- `vertex(xyz,rgb,material=0,uv=[0,0],layer=0)` 返回顶点编号，`triangle(a,b,c)` 引用已有顶点。每个三角形使用同一个材质与纹理层号。可直接遍历高度场的 positions、indices。使用实际三角面采样植被根部，避免只取最近顶点造成悬空。
- `quad(a,b,c,d,rgb,material,layer,uv)` 顺着边界给四角，默认 UV 为左下、右下、右上、左上。`box(center,size,rgb,material,angle)` 使用全尺寸，绕 Z 轴转弧度。`rod(a,b,r0,r1,rgb,material,sides)` 生成封口锥台，末端半径可为 0。适合树干、屋柱、桅杆、绳索和枝杈。
- `finish()` 生成独立的 vertices 和 indices 快照。前者为 Float32，每点十个分量，依次为 XYZ、RGB、UV、材质编号、层号。后者为 Uint32。只在布局变化时重建。大场景需要调用方分块，当前一次上传一批，整批提交。
- `surfaces` 提供 matte、timber、bark、stone、soil、sand、snow、foliage、metal、emissive、water、woven、tile、flame。木纹、石纹、土粒和雪面细节由世界坐标与可重复噪声生成。emissive 和 flame 的自发光只改变自身颜色，照亮周边需另外布置 lights。
- `setScene(mesh.finish(),layers)` 替换几何和同尺寸纹理层。无植被时可省略 layers。foliage 的 layer 索引对应传入的画布，示例为 512 × 512。顶端 v=0，根部 v=1。上传时预乘透明并生成 mipmap，材质与层号使用 flat 防止分类跳变。优先打开 MSAA。剪裁枝叶适合不透明密冠。细白穗的连续透明、排序和弯曲草叶仍走[秋野专用通道](../examples/meadow/render.js)。
- water 使用网格实际高度参与深度测试，UV.x 为到岸的距离，远海传大值。sand 使用 waterLevel 判断湿痕，默认 0。海面反射由天空和波纹法线近似，水线泡沫随时间变化，未计算物体镜像、折射和水体动力学。有流速场、屏幕遮罩和离岸距离纹理的场合仍可用 [webgl.waterPass](../README.md#水面与流场020)。

### 绘制与生命周期

- `environmentPass(gl,webgl,{resolution,seed})` 复用 webgl 的 createProgram、noiseTexture 和 shadowMap。显式注入使两个运行时子入口都可以独立内嵌。默认分辨率 2048。示例用 3072。
- `draw` 必须提供列主序透视矩阵 matrix、世界坐标眼点 eye、指向光源的非零向量 sun。时间 time 为秒。天空由 zenith、horizon、clouds、stars 控制。radiance 是方向光，ambient 是环境光，fog、fogColor 控制距离雾，shafts 开启沿视线取样的近距离光束效果。wind 控制叶片位移，emission 控制发光表面。时段配置见 [lighting](../examples/environment/main.js)。
- lights 最多 8 个，每项包含 position、color 和正 radius。局部光随距离衰减，带轻微明暗变化，适合灯火。当前局部光无投影，隔墙可能漏光。
- `sunShadowMatrix(sun,center,extent)` 是定向光的正交投影，extent 是半幅。center 应对准活动范围，深度方向取三倍半幅。更换场景、太阳或阴影范围会重新绘制阴影。静态缓存不跟随树梢小幅摆动。超出覆盖范围时阴影渐隐。没有级联阴影。
- pass 在 target（默认画布）覆盖天空并写入不透明深度。width、height 默认绘图缓冲尺寸。自定义目标应有深度附件并传入对应尺寸。占用纹理单元 0–2、VAO、程序、视口和深度状态。绘制结束后深度测试为 LESS、写入开启，混合、背面剔除和 alpha-to-coverage 关闭，VAO 解绑。下一通道需自行绑定状态。退出时调用 dispose 释放内部 GL 资源，可重复调用。

## 七景验证

| 场景 | 使用的机制 | 观察重点和局限 |
|---|---|---|
| 松林 | 高度场、枝叶遮光、地表散射、薄雾和枯枝 | 树冠透光与地面投影。交叉叶片在极近距离有平面感 |
| 雪原 | 坡地、积雪色材质、疏林、冷色阴影 | 坡背与背光面。积雪没有变形或脚印 |
| 秋野 | 共用高度查询和相机，保留已测过的草叶、芒穗与石路着色器 | 近草闪烁和转向时的透明排序，独立回归 |
| 海滩 | 海岸高度场、湿沙、岸浪、礁石 | 干湿分界、海面遮挡和夕照。没有涨落潮模拟 |
| 海上 | 木甲板、菱形舷窗、桅杆、帆面和缆绳 | 仰望帆索、海面光带。船体静止 |
| 町屋 | 门楼、屋檐、格窗、灯笼和街道路面 | 屋檐遮蔽和夜灯。建筑为街景外立面 |
| 大厅 | 榻榻米、隔扇、木梁、灯台和桌案 | 落地灯光池和格栅。室内仅灯火一组 |

松林、雪原、秋野、海上和町屋各有正午、日落、夜晚。海滩只有正午和日落，大厅只有灯火。18 组 × 6 面，共 108 个观察位置。链接片段格式为 `#snow/1/4`，依次为场景、时段和方向。场景名见 [scenes](../examples/environment/main.js)，时段从 0 起。方向 0、1、2、3、4、5 依次为右、左、上、下、前、后。正方形视口对应 90° 视野。图鉴按同一组六面组织，机位与地物为近似重建。原图只供本机对照，无需将其放进游戏或 npm 包。

## 重放与迁移

1. 在仓库根运行 `npm run search -- 环境`、`npm run check`。离线消费者从包的公开入口创建网格。单元测试覆盖索引增长、锥台、阴影坐标、异常输入和场景复现。
2. 按 README 安装 0.13.0 到仓库外的新目录，保留包和锁文件。运行 `node examples/meadow/standalone.js <消费目录> <新文件.html> environment` 生成七景单文件。省略最后一个参数生成独立秋野。输出必须是新文件。
3. 仅对本机可信样片运行 `python -I -B tests/environment_browser.py <七景.html>`。脚本在临时 Chrome 环境以 256 × 256 逐个切换时段和机位，检查画面非空、不同机位未重复、移动后有变化、首景回放一致及 GL 错误。另用 `python -I -B tests/meadow_browser.py <秋野.html>` 复查芒穗。运行时无新增依赖。
4. 玩法接入时使用游戏自己的相机、照明参数、地图与导航。先在目标机位带角色做遮挡、碰撞、地表接触和性能测试。示例只有限域行走及局部障碍避让，无法替代玩法碰撞或大地图流式加载。现有四个 0.11.1 入口都未调用这一模块，暂不升级。

固定机位的短时帧率不代表战斗负载。离线浏览器检查和参考图并排检查不替代项目独立视觉品控或发布。
