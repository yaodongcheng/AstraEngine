// Routing hints only. Project files own completion, priorities and acceptance.
const routes=[
  ['旗帜与布面',/旗帜|布面与风动/,'field-camp'],
  ['火灾与响应',/火灾|救火/,'kyoto-elements'],
  ['分块与切换',/切店|整片一次性解码|换布局时 UV/,'pc-surface'],
  ['静态上传',/顶点压紧|compactIndexedTriangles/,'pc-surface'],
  ['碰撞与落脚',/mesh-sweep|createFloorSampler|门面碰撞/,'pc-contact'],
  ['镜头与遮挡',/身高构图|屋盖独立隐藏/,'pc-contact'],
  ['动作格式',/world-motion|pose-codec/,'resources'],
  ['人物装配',/角色装配|actor_buffers|map_company|跨骨架/,'temple-actor'],
  ['天气',/weather\.js|验证天气|雪面沉降|融冻/,'temple-weather'],
  ['战区调度与回写',/跨区权属|第二战区|日程或规划器/,'combat'],
  ['街区分簇与原件',/TOWN-HANDOFF|temple-street-v0[56]/,'temple-hd'],
  ['商屋构造',/temple-street-v08|精细建筑/,'buildings'],
  ['水面衔接',/reflectingWater/,'water'],
  ['翻页',/翻页|装订/,'art'],
  ['地形与植被性能',/分级网格|压缩格式选择/,'environment']
]
export function groupWork(tasks){
  const result=new Map()
  for(const task of tasks){
    if(task.done)continue
    const [topic,,study]=routes.find(([,test])=>test.test(task.text))??['待分类']
    const key=task.project+'\n'+topic
    if(!result.has(key))result.set(key,{project:task.project,topic,study,lines:[],duplicates:[],review:[]})
    const row=result.get(key)
    row.lines.push(task.line)
    if(tasks.some(t=>t!==task&&t.id===task.id))row.duplicates.push(task.line)
    if(/未通过|仍堵|尚无路|未获许可/.test(task.text))row.review.push({line:task.line,reason:'检查阻塞条件'})
    if(/见下方待办/.test(task.text)&&tasks.some(t=>t.done&&t.project===task.project&&t.line>task.line&&
      /融冻/.test(t.text)&&/融冻/.test(task.text)))row.review.push({line:task.line,reason:'下方已有融冻完成记录，复核剩余范围'})
  }
  return [...result.values()]
}
