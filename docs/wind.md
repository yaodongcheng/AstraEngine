# 风场与布料空气阻力 · Astra 0.31.0

[布料与风场能力总览](cloth.md)记录接入顺序、清洲验证范围与已知限制。[独立示例](../examples/cloth-wind.mjs)可用 Node.js 运行。

0.31.0 起从 @astra/engine/wind 导入 createWindField({velocity,up=2,gust=0,period=5,wavelength=20,phase=0,obstacles=[],wake=8,feather=.6})。世界空间 XYZ，米和秒，up 为竖轴下标。velocity 指向下风，竖轴分量为零。gust 为 0 至 1 的相对振幅，period 为主周期，wavelength 为主波长，phase 为弧度。两组正弦沿风向传播，采样无内部时钟。

sample(time,point,out,open) 返回世界风速 XYZ，可复用输出。固定点可预存 exposure(point) 为 open。遮挡输入为轴对齐的 {min,max} 世界盒，内部衰减至零，屋顶和边缘由 feather 过渡，背风侧按 wake 距离恢复。遮挡按最强遮蔽物取值。风向或建筑改变时重建并重新缓存。此模型不解室内通风、绕流和涡流。

@astra/engine/cloth 新增 clothGrid(positions,columns,{wrap,stretch,cross,shear,bend})。行主序 XYZ，返回 links、triangles，可展开传入 createCloth。wrap 用于闭环，至少五列。相邻行、相邻列、对角、隔点距离的柔度依次为 stretch、cross、shear、bend。默认为 0、同 stretch、0.0002、0.001。

createCloth 新增 airDrag（默认 0，每米）与平坦三角形索引 triangles。step(dt,targets,capsules,wind) 最后一项为布片采样的世界风速，默认静风。逐子步以风速减去粒子世界速度，按两侧法向投影和切向阻力作有界速度更新。未给面时各方向等效。不要再减角色速度。原 drag 仍为速度阻尼，动布用相同单位，注意独立调试。固定边和复位规则见 [布料](cloth.md)。

运行 `node --test tests/wind.test.js tests/cloth.test.js` 核对风影、相对速度、双面受风、固定肩边、绕缝及跨帧率。清洲在每只袖子、下摆、旗面和厨房烟源处分别采样。植被可缓存固定点的遮挡系数，人物移动时应重新计算。场景按材质分配形变幅度，粒子可通过 `fx.update` 接收风速。
