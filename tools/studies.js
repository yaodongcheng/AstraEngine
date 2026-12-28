import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

const area='ResourceLibrary/architecture/jp-sengoku/studies/'
const pc=area+'pc-town/'
const registry=[
  {
    id:'town',title:'寺前町 PC 整街与 V21 木桶',
    tags:'清洲 城镇 城下町 寺前町 日式建筑 近景 布景 町屋 街区 河岸 店铺 商屋 地表 木桶 积水 车辙 光照 渲染 瓦当 施工 建筑群 町内 材质 井院 俯视 菜畦 米铺 河仓 town street kiyosu temple village japanese',
    entry:pc+'playable/Town.html',
    views:[pc+'playable/Town.html?clean&light=0#shop',pc+'playable/Town.html?clean&light=0#walk',
      area+'temple-street-v21/Temple.html?clean#barrel'],
    candidate:area+'kiyosu-speed/清洲桥市.html',
    entrance:area+'kiyosu-speed/清洲城町入口.html',
    packedCandidate:area+'kiyosu-pack/清洲桥市.html',
    memoryCandidate:area+'kiyosu-life/清洲桥市.html',
    memory:'清洲内存优化 往返 临时缓冲 GPU 释放 440283 字节。运行时复测用 kiyosu-life 普通入口，?check 另留碰撞检测数据。保留 kiyosu-pack 原版和 kiyosu-speed，对照见 docs/jp-kiyosu-construction.md。',
    packing:'清洲无损压缩 单文件 500K 439701 字节。整个 kiyosu-speed 及双入口图。直接打开先看地图，?entry=town 和 ?entry=castle 进入同一场景。原版用于日常调试，打包版另测展开耗时。详见 docs/jp-kiyosu-construction.md。',
    yardCandidate:area+'kiyosu-yard/清洲桥市.html',
    performance:'清洲性能 帧率 帧时间 地形分块 倒影 遮挡 实例合批 远景 LOD。与 kiyosu-yard 同机位复测米铺门内货物、馆前桥、屋瓦、俯瞰、练兵场、城主间和完整巡场。保留近景原网格，远景细节有区别。',
    priorKeep:area+'kiyosu-jo/清洲桥市.html',
    yard:'巡场 练兵场 草靶 木刀架 练习枪 置盾 武家宅 候见 守卫间 城主间。67 至 81 号机位，?view=66 起，?view=73 复看室内。按巡场走南阶，复测进馆、候见与西宅出勤。沿用原单郭，尚无 NPC、门禁或攻城。',
    castlePlan:area+'kiyosu-plan/清洲城郭三图.html',
    planning:'功能分区 练兵场 弓靶 木刀 练习枪 置盾 武家宅 城主间 攻守关系 曲轮 本丸 一之丸 二之丸 三之丸 出丸 天守 扩建。图册 #yard 可看器具摆位，#defense 与 #growth 是图上推演。三维现状仍看清洲桥市。',
    previousCandidate:area+'kiyosu-earth/清洲桥市.html',
    marketCandidate:area+'kiyosu-market/清洲桥市.html',
    castle:'清州 清洲城 城町一体化 町入口 西桥 城入口 南门 护城河 武家屋敷 主馆 支城 孤城。49 至 66 号复看。两个入口共享一张图，核对进城和返町，参阅 docs/jp-kiyosu-entries.md。',
    roadCandidate:area+'kiyosu-road/清洲桥市.html',
    earth:'井院东巷 空地 墙脚 草簇 碎土 运料巷。37 至 48 号机位复看支路和空地，G 切换地表。保留踩实通路、湿泥、浅车辙和路肩的层次。装饰不参与通行判定。',
    courtyard:area+'kiyosu-court/清洲桥市.html',
    layoutCandidate:area+'kiyosu-a/清洲桥市.html',
    market:'商业街 商街 桥市横街 本町通 逛市 井西米铺 柳井屋 清洲之座 招牌 量斗 布肆 摊棚 市札。先看 29 至 36 号机位，检查字号、货品、过沟踏板和柜前通行。',
    road:'米铺前街、本町通。G 同机位切换路面，复看漫反射、法线、粗糙度、高光与贴花，细节不改变走路高度。',
    scope:'整街是复用参照。V21 木桶运动稳定已确认。整街美术、其他版本与清洲未获整体验收。',
    preserve:'复看瓦口、门槛、库存与手推车、木纹、沟沿、车辙、积水、檐下遮蔽、近远阴影、慢转桶箍。先改布局与落点。飞看井院与菜畦，落地复走取水、运料和回桥路线，检查地形是否穿过桥面。',
    files:['docs/stability.md','docs/jp-building-guide.md','docs/jp-kiyosu-construction.md',pc+'README.md',pc+'build.py',
      ...'house town site light craft foliage expand street rooms temple season weather meter draw-unit'.split(' ').map(k=>pc+'src/'+k+'.js'),
      pc+'src/ui.html',pc+'src/trail.glsl',
      ...['panels.json','street.bin','branch.webp','surface.webp'].map(k=>pc+'data/'+k)],
    fingerprints:{
      [pc+'src/house.js']:'4d5a29cb06a713a7e888d57496b2e9b14da112cca32241194b9586f241681883',
      [pc+'src/light.js']:'54fbb55bc97bebeef3f833c0bd0fa256f3bf69538b6d76d8070abe1d4380efbf',
      [pc+'src/street.js']:'c7f0a4c68015649747141212b1b544fbc28d14a3ef2fe1493ecbcbe665f87d3c',
      [pc+'src/town.js']:'63db634862209f2c807edd737f5d7aa473fbafd49894cf513ae05745a6c3dce4',
      [pc+'src/craft.js']:'5fb526cd3ce4ebd959bfa3cee5a915e55cd18c84081060e7d51c3f73dc78c99c',
      [pc+'src/trail.glsl']:'5e4d3333ce9846601b6c7da948739740631300e3a2ab2410b81a81ebcb945134',
      [pc+'data/street.bin']:'b13f937f9f6846aad065408ecdcd04a4f88d07ee3e08a4b3d581dc45f0168283',
      [pc+'data/surface.webp']:'5a056d3de641a137b41fc45e500ffa5c54efe6a502c2e560054e9c7ccaa876c4',
      [pc+'playable/Town.html']:'3cfbd4ae49b83750f97e59e01ed01282a7436b8812d71f4b2913ad9939f16efb',
      [area+'temple-street-v21/Temple.html']:'cbe310068e2bd32e96d6847f64a750b4e764e37dd0cb9f5167cf2f96cad7f0cc'
    }
  },
  {id:'environment',title:'自然环境与建筑渲染示例',tags:'环境 植被 天空 地形 光照 渲染 environment terrain',entry:'examples/environment/index.html',files:['docs/environment.md','docs/stability.md']},
  {id:'elements',title:'三维元素反应实验场',tags:'元素 反应 地表 积水 粒子 特效 elements weather',entry:'examples/elements/index.html',files:['examples/elements/README.md','docs/quality-progress.md']},
  {id:'art',title:'美术资源与动作管线',tags:'资源 美术 角色 动画 动作 音频 战斗 art motion audio',entry:'docs/art-pipeline.md',files:['docs/quality-progress.md','ResourceLibrary/README.md']}
]
export function inspectStudies(root,terms=[],entries=registry){
  return entries.filter(r=>terms.every(t=>JSON.stringify(r).toLowerCase().includes(t.toLowerCase()))).map(r=>{
    const missing=[],changed=[]
    const views=(r.views??[]).map(url=>url.split(/[?#]/)[0])
    for(const path of new Set([r.entry,...views,...r.files,...Object.keys(r.fingerprints??{})])){
      const file=join(root,path)
      if(!existsSync(file)){missing.push(path);continue}
      const expected=r.fingerprints?.[path]
      if(expected&&createHash('sha256').update(readFileSync(file)).digest('hex')!==expected)changed.push(path)
    }
    return {...r,missing,changed,candidatePresent:r.candidate?existsSync(join(root,r.candidate)):undefined}
  })
}
