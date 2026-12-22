# 0.7.0 · 多轨特效

新增独立入口 @astra/engine/effects 和可选粒子材质编号。旧版 createFX 的八浮点实例布局和调用继续可用，按次版本发布，无新增引擎依赖。

~~~js
import {createEffectPlayer} from '@astra/engine/effects'
import {createFX,emitterConfig} from '@astra/engine/fx'
const pool=createFX()
const player=createEffectPlayer({
  sparks:{compile:emitterConfig,spawn:(cfg,p,seed)=>pool.spawn(cfg,p,{seed,style:3})}
})
const asset=player.compile({version:1,tracks:[
  {name:'flash',phase:'impact',renderer:'sparks',settings:{burst:16,life:.2}},
  {name:'fall',phase:'impact',at:.1,duration:.25,renderer:'sparks',settings:{rate:30,gravity:-6}}
]})
const instance=player.play(asset,'impact',[1,2,3],21)
const styles=new Uint8Array(1024)
for(let tick=0;tick<120;tick++){
  pool.update(1/60)
  player.step(1/60)
  const vertices=pool.instances(styles)
}
player.clear()
pool.dispose()
~~~

每个播放器注册具名渲染适配器。compile 接收设置的深拷贝并校验，返回可复用配置。spawn 接收该配置、世界位置和轨道种子，返回有 alive、move、stop、destroy 的句柄，预算不足时可返回空值。适配器负责模拟、绘制、种子使用和资源释放。

版本 1 的资产含 1 到 64 条具名轨道。阶段和渲染器名称由应用定义。可选 enabled、at、duration、offset 控制开关、开始秒数、持续秒数和世界坐标偏移。固定步先更新挂点与表现后端，再推进播放器。延迟和停止量化到步边界，短于一步且未覆盖边界的轨道可能跳过。未指定时长的持续发射由调用方 stop。stop 取消排队轨道并保留已发射粒子，destroy 立即清理。每播放器默认允许 128 个同时存活的阶段，含尾迹。超出计入 dropped，clear 回收并清零。

createFX.spawn 的第三参数和 play 的各轨道可写 style，范围 0–255，默认 0。instances 可传长度至少为当前粒子数的 Uint8Array，填充与实例一一对应的编号。材质语义由宿主定义。回归见 tests/effects.test.js。
