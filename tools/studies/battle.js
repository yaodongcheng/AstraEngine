import { area, town } from './town.js'
const campTools=['models.cjs','cloth.glsl','embed.cjs','survey.cjs'].map(f=>'tools/field-camp/'+f)
// Work from the concurrent study, not part of the shared governance checkout.
// Promote each path to shared requirements when its owning study lands.
export const pendingBattleFiles=new Set([
  ...campTools,'tests/field-camp.test.js','docs/jp-field-camp.md',
  ...['study','pass','relief','field'].map(part=>'docs/jp-okehazama-'+part+'.md')
])
export const battleGuide='docs/jp-okehazama.md'
export const battle=[
  {id:'okehazama',title:'桶狭间战场地理与预警试算',tags:'桶狭間 织田 信长 今川 义元 雨夜 釜谷 太子根 战场地理 okehazama',
    entry:'docs/jp-okehazama.md',files:['docs/jp-okehazama-study.md'],localCandidate:true,
    candidate:'input/okehazama/index.html',scope:'本机离线研究图。现代标高与明治低湿地叠绘，路线与哨位是假设，未复原古地表或验收三维场景。'},
  {id:'okehazama-pass',title:'桶狭间 · 釜谷关卡与双方眼高观察',tags:'桶狭間 织田 今川 雨夜 前哨 东坡 关卡设计',
    entry:'docs/jp-okehazama-pass.md',files:['docs/jp-okehazama-study.md','input/okehazama/air.html','input/okehazama/pass/build.cjs','input/okehazama/pass/tests.cjs'],
    candidate:'input/okehazama/pass/index.html',scope:'本机甲案末段。对照谷道、东坡和预警处置，止于接触或失去目标。角色为识别测试，未验收战斗及美术。',
    fingerprints:{
      'input/okehazama/pass/index.html':'492501b1a1bed3516c520102fddcdaf1ea2eaff182e8ad1189ba681bb21477c2',
      'input/okehazama/pass/simulation.js':'3d089baebd3d502a8dd78513b78bddda5a6bf26d8afcf90e1dc326d015860bfd'
    }},
  {id:'okehazama-relief',title:'桶狭间 · 今川本阵与回援推演',tags:'桶狭間 高根山 先阵 大营 雨夜 大高 鸣海 关卡设计',
    entry:'docs/jp-okehazama-relief.md',files:['docs/jp-okehazama-pass.md','input/okehazama/relief/build.cjs','input/okehazama/relief/test.cjs','input/okehazama/relief/map.js','input/okehazama/relief/layout.html','input/okehazama/relief/deployment.cjs','input/okehazama/relief/numbers.cjs'],
    views:['input/okehazama/relief/deployment.html','input/okehazama/relief/numbers.html'],
    candidate:'input/okehazama/relief/index.html',scope:'甲案全战区、拦路与营区平面。本机假设推演，未接入三维战斗。',
    fingerprints:{
      'input/okehazama/relief/index.html':'a5cc0db43818f92d42972b94fc1a23fc6ad724adeddf7347d38906c131c5640c',
      'input/okehazama/relief/study.js':'f6b6d8c92c925de8ae73163c85fa6b8d3f32328be31eccb7f966d6295b511f20',
      'input/okehazama/relief/deployment.html':'562b0c26fff2706c661d0f62d0c1df0aa6aa29c84375ac2fad5092c5460298f8',
      'input/okehazama/relief/numbers.html':'225b14cf3fa4a61fcd69be4a28361bc064635871a971dd4960ab4c9e3930d6e0'
    }},
  {id:'okehazama-field',title:'桶狭间 · 今川大营三维环境',tags:'桶狭間 战场环境 阵门 外营 本阵 釜谷 雨夜 写实',
    entry:'docs/jp-okehazama-field.md',files:['docs/jp-okehazama-study.md','input/okehazama/heights.raw','input/okehazama/model.js',
      ...campTools,area+'kiyosu-pack/prepare.cjs',area+'kiyosu-life/build.cjs',
      ...'build.cjs layout.json world.js banks.js country.js cover.js bank.glsl place.js walk.js locator.js tour.js road.glsl meadow.glsl'
        .split(' ').map(f=>area+'kyoto-fields/'+f),
      ...['build.cjs','survey.cjs','land.js','site.js','grove.js','glow.glsl','view.js','hud.html'].map(f=>'input/okehazama/field/'+f)],
    views:['view0','view1','view2','view3','view4','view5','view6','view7','rain','night','dusk','noon'].map(f=>'input/okehazama/field/'+f+'.png'),
    candidate:'input/okehazama/field/index.html',scope:'本机离线 WebGL2 看景。现代高程加工、营位假设，未接入兵力、战斗及碰撞。',
    fingerprints:{
      [town.candidate]:town.fingerprints[town.candidate],
      [town.entrance]:town.fingerprints[town.entrance],
      'input/okehazama/field/index.html':'1b58a85d3adc8ed0b8fa1da265115844e8ad97407e5fbb22a06796c4c5200e98',
      'input/okehazama/heights.raw':'1ce7befe842809423e5d08061603f2b6979621d87605d66d66eb086777ec92a6',
      'input/okehazama/model.js':'9b6da0817c1305c2e0b935a6d11826f155f0b2896ad3f7bd13837da1ecfc0d07',
      'input/okehazama/field/site.js':'8225a5dff6ad2d7cb33baacf88cd6bf62c2efce7edd8ddcb64c09cfe685f5efc',
      'input/okehazama/field/land.js':'16c9fefbc33ec587fa14ecd987aed50ea242164bc987979907bc64addf5b500c',
      'input/okehazama/field/build.cjs':'428887669998eec769431c34ea041fc509eae61ba2653e8a59f8197c411a12fc',
      'input/okehazama/field/survey.cjs':'57a1ba3476e74fb68608d3fdd59ccd6998b9e5beaaa84f7414f36af0418caa4b'
    }},
  {id:'field-camp',title:'战国野营构件与营具贴地检查',tags:'军营 帷幕 军幕 旗帜 营帐 辎重车 地表高差 占地检查 camp',
    entry:'docs/jp-field-camp.md',files:[...campTools,'tests/field-camp.test.js'],
    scope:'仓库内离线生成工具。可独立测试，出图沿用本机 HD 模板。未发布引擎接口。'},
]
