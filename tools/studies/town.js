import { kyoto } from './kyoto.js'
import { kiyosu } from './kiyosu.js'

export const area='ResourceLibrary/architecture/jp-sengoku/studies/'
const pc=area+'pc-town/'
const city=kyoto(area)
export const town={
    id:'town',title:'寺前町 PC 整街与 V21 木桶',
    ...city,
    tags:'清洲 城镇 城下町 寺前町 日式建筑 近景 布景 町屋 街区 河岸 店铺 商屋 地表 木桶 积水 车辙 光照 渲染 瓦当 施工 建筑群 町内 材质 井院 俯视 菜畦 米铺 河仓 town street kiyosu temple village japanese',
    entry:pc+'playable/Town.html',
    views:[pc+'playable/Town.html?clean&light=0#shop',pc+'playable/Town.html?clean&light=0#walk',
      area+'temple-street-v21/Temple.html?clean#barrel'],
    ...kiyosu(area),
    scope:'整街是复用参照。V21 木桶运动稳定已确认。整街美术、其他版本与清洲未获整体验收。',
    preserve:'复看瓦口、门槛、库存与手推车、木纹、沟沿、车辙、积水、檐下遮蔽、近远阴影、慢转桶箍。先改布局与落点。飞看井院与菜畦，落地复走取水、运料和回桥路线，检查地形是否穿过桥面。',
    files:['docs/stability.md','docs/jp-building-guide.md','docs/jp-kiyosu-construction.md','docs/jp-kyoto.md',pc+'README.md',pc+'build.py',
      ...'house town site light craft foliage expand street rooms temple season weather meter draw-unit'.split(' ').map(k=>pc+'src/'+k+'.js'),
      pc+'src/ui.html',pc+'src/trail.glsl',
      ...['panels.json','street.bin','branch.webp','surface.webp'].map(k=>pc+'data/'+k)],
    fingerprints:{
      ...city.fingerprints,
      // Verified build inputs and outputs. Tests cross-check the independent kiyosu tools.
      [area+'kiyosu-speed/清洲城町入口.html']:'88138d7e387d1937eaeabcbe9e3de9bc73e9923e485d97f72966210779724600',
      [area+'kiyosu-speed/清洲桥市.html']:'9a4e87b0e4ecd314e7303e40b8cd572488c86398f9816e6fe583536ef743394c',
      [area+'kiyosu-pack/清洲桥市.html']:'a221b7c0f9bba0357f3ab1b6f7f7c1b19f2bef53d953f1f6f573e140ba83dc7d',
      [area+'kiyosu-life/清洲桥市.html']:'1eb2418280b603ca78a931cddb9926438c674a1e45faa883b7c638da759d0514',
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
}
