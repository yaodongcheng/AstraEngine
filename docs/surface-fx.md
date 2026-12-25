# 地表薄膜与体积着色器

从 `@astra/engine/surface-fx` 导入 `surfaceFilmGLSL` 或 `surfaceVolumeGLSL`。两者是独立的 GLSL ES 3.00 源码字符串，可在片元着色器中置于 `main` 前。宿主提供 WebGL 2 上下文、采样器、相机和模拟时间。没有隐式纹理绑定、材质编号、游戏规则或第二个时钟。

## 表面

```glsl
vec3 astraFilm(sampler2D noiseMap, sampler2D mirrorMap, vec2 uv, vec2 p,
               vec3 eye, vec3 base, vec4 coat, vec2 disturbance, float seconds)
```

- Z 向上，世界平面坐标 `p` 用米，`eye` 为指向相机的单位向量。基底 `base` 和返回值使用线性 RGB，留到最后统一做色调映射。
- `noiseMap` 可使用 `@astra/engine/webgl` 的 `noiseTexture`，设置为重复采样。`mirrorMap` 是线性 RGB 平面反射，`uv` 为当前片元在反射目标的归一化坐标。示例把几何的高度取反，用当前投影绘制到独立的半分辨率目标。
- `coat` 的 RGBA 分别为油、水、冰和毒液的 0–1 覆盖率。全零返回原基底。边缘可线性过滤，叠加顺序为水、油、冰、毒液。`disturbance` 为额外的二维法线斜率。冲击、行走涟漪和地砖采样由调用方提供。
- 冰板分区固定在世界坐标。移动相机只改变投影和反射，时间不会重排裂缝。

## 体积

```glsl
vec4 astraPlume(sampler2D fieldMap, sampler3D turbulence, vec4 bounds,
                vec3 endPoint, vec3 eyeDir, float t, float jitter, int steps)
```

- `fieldMap` 的 R、G 为地表燃烧与蒸汽强度。XY 按 `bounds = (起点 x, 起点 y, 宽, 高)` 映射，宽高非零。场外不贡献密度。传入可重复、线性采样的三维单通道噪声。
- 从场景深度重建不透明命中点 `endPoint`，`eyeDir` 指向上方相机。适用于基面 z=0、命中点位于地面或其上方的俯视场景。体积上界 2.1 米，最多采样 48 步。没有有效步数、视线平行或背离上方、前景完全挡住体积时返回零。
- `t` 用秒，`jitter` 是 0–1 的采样偏移。结果为预乘辐射与不透明度，合成为 `background * (1.0 - plume.a) + plume.rgb`。示例用 32 步，先用低分辨率密度判断空区，再对受热背景做扰动。

## 调用与验证

[三维实验场](../examples/elements/README.md) 负责地表类型映射、灯光、反射、噪声、热扰动和资源回收。切换相机不改变模拟网格。浏览器需支持 WebGL 2 和导入映射。版本采用新增子入口，原有导出契约不变，未使用这个模块的项目无需改动。

执行 `npm run check` 核对离线装包与示例内嵌内容。另运行 `python -I -B tests/surface_fx_browser.py`，可用环境变量 `CHROME_PATH` 指定 Chrome。它验证独立着色器的输出差异、时间响应、遮挡和重播，不替代真实场景的画面检查。
