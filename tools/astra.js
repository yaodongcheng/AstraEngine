import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import pkg from '../package.json' with {type:'json'}
import { reviewPath, reviewEntry } from './policy.js'

const root = fileURLToPath(new URL('../',import.meta.url))
const tags = {
  './mass':'实体 批处理 分块 标签 分频 数据列 MassAI entities batch chunks',
  './wind':'风场 阵风 建筑遮风 背风 风速 布料 衣物 烟雾 炊烟 植被 wind gust shelter',
  './focus':'注意力 注视 焦点 眼睛 转头 上身 转身 视线 分层 attention focus gaze lookAt',
  './cloth':'布料 袖子 衣袖 衣摆 下摆 披风 旗帜 固定边 碰撞 重力 惯性 风场 空气阻力 cloth XPBD capsule',
  './mesh-buffers':'网格 顶点 压紧 上传 索引 mesh vertex compact upload static index',
  './mesh-query':'网格 视线 镜头 遮挡 三角形 线段 求交 mesh raycast BVH camera',
  './mesh-sweep':'网格 路径 圆柱 连续扫掠 建筑碰撞 净空 三角形 mesh triangle cylinder sweep clearance',
  './stability':'运动闪烁 细缝 条纹 法线 抗锯齿 多重采样 显存 WebGL2 MSAA antialias shimmer seam aliasing',
  './pose-codec':'骨骼 动作 压缩 四元数 量化 动画 pose clip compression',
  './weather':'积雪 积水 结冰 融冻 降雨 涟漪 斜率 weather freeze rain ripple snow',
  './budget':'资源 包体 去重 预算 下载 贴图 显存 asset budget transfer mipmap',
  './detail':'几何 分簇 轮廓 简化 误差 细节 分页 层次 LOD cluster profile prefetch',
  './surface-fx':'地表材质 水膜 油膜 冰裂纹 毒液 体积火焰 蒸汽 film ice fire volume WebGL2',
  './resources':'异步 资源池 释放 预算 缓存 resource pool loading cache budget',
  './settlement':'城镇 街区 地块 建筑 构件 门洞 遮挡 通行 settlement frontage parcel socket clearance',
  './environment':'自然环境 建筑 光照 雾 天空 阴影 植被 地表 海面 environment mesh lighting fog sky foliage',
  './terrain':'地形 高度场 地面采样 楼梯 脚步 floor 三角网格 terrain height field',
  './geometry':'几何 碰撞 线段 胶囊 连续扫掠 collision sweep',
  './simulation':'固定步 时钟 随机 事件 快照 fixed clock random trace',
  './timeline':'时间线 标记 窗口 循环 timeline markers',
  './input':'输入 队列 缓存 手柄 command buffer stick',
  './motion':'角色移动 转向 插值 决策 movement steering choice',
  './navigation':'寻路 网格 空间分桶 grid A* pathfinding',
  './controls':'3C 角色控制 相机 锁定 第三人称 俯视 camera targeting controls',
  './curves':'曲线 关键帧 插值 生命周期 动画 curve keyframe lifetime',
  './flipbook':'序列帧 图集 插值 纹理 动画 atlas flipbook sprite',
  './effects':'特效 资产 粒子 模块 轨道 轨迹 拖尾 trail effect asset renderer timeline',
  './elements':'元素 地表 状态 反应 压印 覆盖 脚印 surface status reaction coverage',
  './fire':'元素 火灾 燃烧 延烧 风向 湿润 水井 救火 逃离 fire spread water responders',
  './abilities':'技能 施法 投送 投射物 ability cast projectile',
  './audio':'音频 混响 空间 配乐 语音 播放 audio sound mixer music narration',
  './assembly':'角色 装配 换装 分件 装备 挂点 遮蔽 互斥 wardrobe equipment rig sockets',
  './animation-inspector':'动画图 状态机 可视化 检查器 animation controller graph inspector',
  './animation':'动画 根运动 蒙皮 挂点 骨骼 状态机 混合 事件 分层 双骨 逆向运动学 手腕 脚踝 animation root motion pose LOD IK',
  './core':'相机 机位 太阳 日照 帧调度 camera sun frame',
  './water':'WebGL2 水面 波浪 水波 波谱 法线 风浪 菲涅耳 wave spectrum water reflection',
  './webgl':'WebGL2 阴影 着色器 绘制 精灵 shadow shader sprite 水面 洋流 岸浪 噪声 water flow noise',
  './fx':'特效 粒子 发射 风场 火焰 火把 烟尘 萤火 particle emitter fire wind'
}
const paths = Object.values(pkg.exports).map(s=>s.slice(2))
async function catalog() {
  return Promise.all(Object.entries(pkg.exports).map(async ([key,file])=>{
    const id = pkg.name+key.slice(1)
    const symbols = Object.keys(await import(id))
    return { id, file, symbols, tags:tags[key] ?? '' }
  }))
}

function snapshot() {
  const hash = createHash('sha256')
  for (const dir of ['src','examples','tools','tests','docs','.']) {
    for (const e of readdirSync(join(root,dir),{withFileTypes:true,recursive:dir!=='.'})) {
      reviewPath(relative(root,join(e.parentPath,e.name)).split(sep).join('/'))
      if (e.isSymbolicLink()) throw Error('Unexpected link: '+e.name)
      if (e.isFile()) {
        const path = join(e.parentPath,e.name)
        hash.update(path).update(readFileSync(path))
      }
    }
  }
  return hash.digest('hex')
}
function npm(cwd,...args) {
  const cli = process.env.npm_execpath
  if(!cli || !cli.endsWith('npm-cli.js')) throw Error('Run npm run check with npm')
  return execFileSync(process.execPath,[cli,...args,'--offline','--ignore-scripts','--no-audit','--no-fund'],
    {cwd,encoding:'utf8',windowsHide:true})
}
function packagedTest(entries) {
  const parent = realpathSync(tmpdir())
  const dir = mkdtempSync(join(parent,'astra-check-'))
  try {
    const [pack] = JSON.parse(npm(root,'pack','--json','--pack-destination',dir))
    const allowed = ['package.json','README.md',...paths].sort()
    assert.deepEqual(pack.files.map(f=>f.path).sort(),allowed,'Unexpected or missing package files')
    writeFileSync(join(dir,'package.json'),'{"private":true,"type":"module"}')
    npm(dir,'install','./'+pack.filename,'--no-package-lock')
    // The second consumer uses package exports, never absolute source paths.
    const smoke = `
      import {createMassBatch} from '@astra/engine/mass'
      const massProbe=createMassBatch(['a','b'],{x:Float64Array})
      massProbe.flags[1]=2
      if(massProbe.query({all:2})(0,({x},ids,start)=>{x[ids[start]]=3})!==1||massProbe.columns.x[1]!==3)throw Error('mass')
      import {compileAssembly} from '@astra/engine/assembly'
      const dress=compileAssembly({rig:'r',slots:['body'],items:[{id:'a',slot:'body',parts:[7]}]})
      if(dress({body:'a'}).parts[0]!==7)throw Error('assembly')
      import {createWindField} from '@astra/engine/wind'
      if(createWindField({velocity:[3,0,0]}).sample(1,[0,0,0])[0]!==3) throw Error('wind')
      import {createFocusTracker,createAttention} from '@astra/engine/focus'
      const attention=createAttention()
      attention.begin(7)
      if(attention.step(.05,()=>[1,0,1]).target!==7)throw Error('attention')
      if(!(createFocusTracker().step(.1,[0,0,0],0,[1,1,0],'eyes').eyes.yaw>0))throw Error('focus')
      import {createCloth} from '@astra/engine/cloth'
      if(createCloth({limits:[0]}).step(0,[1,2,3])[2]!==3) throw Error('cloth')
      import {createViewRig} from '@astra/engine/controls'
      import {waveSpectrum} from '@astra/engine/water'
      import {createResourcePool} from '@astra/engine/resources'
      import {createMeshQuery} from '@astra/engine/mesh-query'
      import {sweepCylinderPath} from '@astra/engine/mesh-sweep'
      import {compactIndexedTriangles} from '@astra/engine/mesh-buffers'
      const pool=createResourcePool({load:()=>new Uint8Array(1)})
      const lease=pool.acquire('probe')
      await lease.promise
      lease.release()
      pool.close()
      const tri=[0,0,0,1,0,0,0,1,0]
      const compact=compactIndexedTriangles(new Uint16Array([0,1,2]),{position:{array:new Float32Array(tri),itemSize:3}})
      if(!createViewRig()||waveSpectrum().length!==256||compact.count!==3||
        createMeshQuery(tri,[0,1,2]).cast([.2,.2,1],[.2,.2,-1])?.t!==.5||
        sweepCylinderPath([[.2,.2,0]],.1,1,tri)[0]!==0)throw Error('Spatial consumer failed')
      import {sampleStorageBytes,stabilityGLSL} from '@astra/engine/stability'
      if(sampleStorageBytes(8,4,4)!==1024||!stabilityGLSL.includes('astraSeam'))throw Error('Stability consumer failed')
      import {encodePoseClip,decodePoseClip} from '@astra/engine/pose-codec'
      import {createRainSlopes} from '@astra/engine/weather'
      import {textureBytes} from '@astra/engine/budget'
      if(decodePoseClip(encodePoseClip(new Float32Array([0,0,0,0,0,0,1]),1)).frames!==1 ||
        createRainSlopes({size:16}).slopes[0]!==128 || textureBytes(2,2,4)!==20)
        throw Error('Art pipeline consumer failed')
      import {createEnvironmentMesh,environmentPass} from '@astra/engine/environment'
      import {divideFrontage} from '@astra/engine/settlement'
      import {detailLevel} from '@astra/engine/detail'
      if(detailLevel([.02,0],4,500,1)!==1)throw Error('Detail consumer failed')
      const street=divideFrontage({id:'a',x:0,y:0,c:1,s:0,length:6,bay:2,choices:[3],seed:0,depth:4})
      if(street.lots[0]?.width!==6)throw Error('Settlement consumer failed')
      const batch=createEnvironmentMesh()
      batch.box([0,0,0],[1,2,3],[1,.5,.25])
      if(batch.finish().indices.length!==36 || typeof environmentPass!=='function')throw Error('Environment consumer failed')
      import {createHeightField} from '@astra/engine/terrain'
      if(createHeightField({columns:2,rows:2,height:(x,y)=>x*y}).heightAt(.5,.5)!==0)
        throw Error('Terrain consumer failed')
      import {createSweep} from '@astra/engine/geometry'
      import {createFixedClock} from '@astra/engine/simulation'
      import {compileTrack} from '@astra/engine/timeline'
      import {createCommandBuffer} from '@astra/engine/input'
      import {angleDelta} from '@astra/engine/motion'
      import {createGridPlanner,createSpatialGrid} from '@astra/engine/navigation'
      if(!createSweep()||createFixedClock({hz:60}).index||!compileTrack({duration:1})||
        createCommandBuffer().length||angleDelta(1,1)||createGridPlanner(1,1,[1])(0,0).cost!==0)
        throw Error('Simulation consumer failed')
      import {compileCurve} from '@astra/engine/curves'
      if(compileCurve({keys:[[0,0],[1,2]]})(.5)!==1)throw Error('Curve consumer failed')
      import {createFlipbook} from '@astra/engine/flipbook'
      if(createFlipbook({columns:2,rows:1,frames:2,fps:10,width:16,height:8,padding:1}).sample(.1).a!==1)
        throw Error('Flipbook consumer failed')
      import {createEffectPlayer} from '@astra/engine/effects'
      if(createEffectPlayer({}).size!==0) throw Error('Effect consumer failed')
      import {createSurface,createStatuses,createReactions} from '@astra/engine/elements'
      import {createFireWorld,createFireResponse} from '@astra/engine/fire'
      const fire=createFireWorld({sites:[{x:0,y:0,material:'a'}],materials:{a:{duration:5}}},{createSurface,createReactions,createSpatialGrid})
      fire.ignite(0)
      fire.step()
      if(!fire.burning.has(0)||typeof createFireResponse!=='function')throw Error('fire')
      import {createAbilities} from '@astra/engine/abilities'
      if(createSurface(2,2).index(1,1)!==3 || createStatuses({}).size || createAbilities().size) throw Error('Elements consumer failed')
      import {createAnimationInspector} from '@astra/engine/animation-inspector'
      import {animationGraph,createLimbIK,compileAnimationController} from '@astra/engine/animation'
      const graph=compileAnimationController({body:{initial:'run',states:[{name:'run'}]}})()
      if(typeof createAnimationInspector!=='function'||graph.step(.01,'run').body.state!=='run')throw Error('Controller consumer failed')
      const pose=new Float32Array([0,0,0,0,0,0,1, 1,0,0,0,0,0,1, 1,0,0,0,0,0,1])
      createLimbIK([-1,0,1],2)(pose,[1,1,0],[0,1,0])
      if(!pose.every(Number.isFinite) || Math.abs(pose[5])<.5) throw Error('IK consumer failed')
      import {createAudioMixer} from '@astra/engine/audio'
      if(typeof createAudioMixer!=='function') process.exit(1)
      assertGraph()
      function assertGraph(){
        const player = animationGraph({initial:'a',states:{a:{duration:1}}})()
        if(player.state!=='a') throw Error('Animation consumer failed')
      }
      import {createFX} from '@astra/engine/fx'
      import {surfaceFilmGLSL,surfaceVolumeGLSL} from '@astra/engine/surface-fx'
      if(!surfaceFilmGLSL.includes('astraFilm(')||!surfaceVolumeGLSL.includes('astraPlume('))
        throw Error('Surface shader consumer failed')
      import {sunDirection} from '@astra/engine/core'
      import {spritePass} from '@astra/engine/webgl'
      const fx = createFX()
      fx.spawn({burst:2})
      if (fx.count!==2 || sunDirection(0,0)[1]!==-1 || typeof spritePass!=='function') process.exit(1)
      fx.dispose()
    `
    const imported=new Set(Array.from(smoke.matchAll(/from '@astra\/engine\/([\w-]+)'/g),m=>'./'+m[1]))
    assert.deepEqual([...imported].sort(),Object.keys(pkg.exports).sort(),'Missing public entry in offline consumer')
    // Resolve all public symbols from the installed package, including additions
    // to existing entries that the hand-written consumer does not call yet.
    const expected=entries.map(({id,symbols})=>[id,symbols])
    const verifyExports=`
      import {deepStrictEqual} from 'node:assert'
      for(const [id,names] of ${JSON.stringify(expected)}){
        deepStrictEqual(Object.keys(await import(id)),names,id+' installed exports')
      }
    `
    execFileSync(process.execPath,['--input-type=module','-'],{cwd:dir,windowsHide:true,input:smoke+verifyExports})
    console.log('Offline exports OK.',entries.length,'entries,',entries.reduce((n,e)=>n+e.symbols.length,0),'symbols')
    console.log('Offline consumer OK. Package bytes:',pack.size,'unpacked:',pack.unpackedSize)
  } finally {
    if (dirname(dir)!==parent || realpathSync(dir)!==dir) throw Error('Temporary path changed')
    rmSync(dir,{recursive:true,force:true,maxRetries:3})
  }
}

const [, , command = 'search', ...terms] = process.argv
if (command === 'search') {
  const rows = (await catalog()).filter(row=>terms.every(t=>JSON.stringify(row).toLowerCase().includes(t.toLowerCase())))
  console.log(JSON.stringify(rows,null,2))
  if (!rows.length) process.exitCode = 1
} else if (['study','ledger','handoff','status'].includes(command)) {
  const { governance } = await import('./governance.js')
  await governance(command,terms,root,catalog)
} else if (command === 'check') {
  const before = snapshot()
  assert.deepEqual(readdirSync(join(root,'src')).sort(), paths.map(p=>p.slice(4)).sort())
  const entries=await catalog()
  for(const {file,symbols} of entries) {
    assert.ok(symbols.length)
    const source = readFileSync(resolve(root,file),'utf8')
    reviewEntry(source)
  }
  execFileSync(process.execPath,['--test','tests/*.test.js'],{cwd:root,stdio:'inherit'})
  execFileSync('python',['-I','-B','tools/qc/test_gate.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','tools/test_locked_engine.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','tests/taikou_faces_test.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','-m','unittest','discover','-s','tools','-p','test_motion_review.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','-m','unittest','discover','-s','tools','-p','test_jaw_binding.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','-m','unittest','discover','-s','tools','-p','test_flipbook.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  packagedTest(entries)
  assert.equal(snapshot(),before,'Checks modified source inputs')
  console.log('Stable source tree OK')
} else {
  throw Error('Use search, ledger, study, status, handoff or check. See docs/governance.md')
}
