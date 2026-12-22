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
  './controls':'3C 角色控制 相机 锁定 第三人称 俯视 camera targeting controls',
  './curves':'曲线 关键帧 插值 生命周期 动画 curve keyframe lifetime',
  './flipbook':'序列帧 图集 插值 纹理 动画 atlas flipbook sprite',
  './effects':'特效 资产 粒子 模块 轨道 effect asset renderer timeline',
  './elements':'元素 地表 状态 反应 surface status reaction',
  './abilities':'技能 施法 投送 投射物 ability cast projectile',
  './audio':'音频 混响 空间 audio sound mixer',
  './animation':'动画 骨骼 状态机 混合 事件 分层 双骨 逆向运动学 手腕 脚踝 animation pose LOD IK',
  './core':'相机 机位 太阳 日照 帧调度 camera sun frame',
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
function packagedTest() {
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
      import {compileCurve} from '@astra/engine/curves'
      if(compileCurve({keys:[[0,0],[1,2]]})(.5)!==1)throw Error('Curve consumer failed')
      import {createFlipbook} from '@astra/engine/flipbook'
      if(createFlipbook({columns:2,rows:1,frames:2,fps:10,width:16,height:8,padding:1}).sample(.1).a!==1)
        throw Error('Flipbook consumer failed')
      import {createEffectPlayer} from '@astra/engine/effects'
      if(createEffectPlayer({}).size!==0) throw Error('Effect consumer failed')
      import {createSurface,createStatuses} from '@astra/engine/elements'
      import {createAbilities} from '@astra/engine/abilities'
      if(createSurface(2,2).index(1,1)!==3 || createStatuses({}).size || createAbilities().size) throw Error('Elements consumer failed')
      import {animationGraph,createLimbIK} from '@astra/engine/animation'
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
      import {sunDirection} from '@astra/engine/core'
      import {spritePass} from '@astra/engine/webgl'
      const fx = createFX()
      fx.spawn({burst:2})
      if (fx.count!==2 || sunDirection(0,0)[1]!==-1 || typeof spritePass!=='function') process.exit(1)
      fx.dispose()
    `
    execFileSync(process.execPath,['--input-type=module','-e',smoke],{cwd:dir,windowsHide:true})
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
} else if (command === 'check') {
  const before = snapshot()
  assert.deepEqual(readdirSync(join(root,'src')).sort(), paths.map(p=>p.slice(4)).sort())
  for(const {file,symbols} of await catalog()) {
    assert.ok(symbols.length)
    const source = readFileSync(resolve(root,file),'utf8')
    reviewEntry(source)
  }
  execFileSync(process.execPath,['--test','tests/*.test.js'],{cwd:root,stdio:'inherit'})
  execFileSync('python',['-I','-B','tools/qc/test_gate.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  execFileSync('python',['-I','-B','-m','unittest','discover','-s','tools','-p','test_flipbook.py'],{cwd:root,stdio:'inherit',windowsHide:true})
  packagedTest()
  assert.equal(snapshot(),before,'Checks modified source inputs')
  console.log('Stable source tree OK')
} else {
  throw Error('Use npm run search -- [terms] or npm run check')
}
