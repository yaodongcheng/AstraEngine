// Applies to the rejected Kyoto portrait lineage only. Never use this to
// decide whether an unrelated character, rig or costume has been approved.
const {createHash}=require('node:crypto')
const source='face-01/v5'
const rejected=source+' 旧头模及衍生外观已否决。禁止新人物选用、精修或发布。仅限历史对照与技术回归。见 docs/kyoto-actor-audit.md'
const flag='--legacy-head-test'
const heads=[
 'c7f321521f9bd2d3935d8c25d72bbb8245114327e42fb3da468cc58233b8c0ab',
 '08b2591cc2a34e5890cb68e8a4bdcb1ec236a0226b73ddc120e9c381fa20b9d4'
]
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
function deny(reason){
 throw Object.assign(new Error(rejected+' '+reason),{code:'KYOTO_HEAD_REJECTED'})
}
// These two builders have a fixed v5 input even if the output is renamed.
function regressionArgs(argv){
 if(argv.length<3||argv.at(-1)!==flag||argv.indexOf(flag)!==argv.length-1)
  deny('已停止默认构建。历史技术复测须在命令末尾显式指定 '+flag)
 console.warn(rejected)
 return argv.slice(0,-1)
}
function record(hash,native){
 if(typeof native!=='boolean'||hash!==heads[+native])deny('头模指纹与该档历史原件不符，不能作为技术对照。')
 return {source,sha256:hash,status:'rejected',usage:'regression-only'}
}
function markPage(text){
 const warning='旧头模已否决 · 仅限技术回归'
 if(!text.includes('</title>')||!text.includes('</body>'))deny('无法标记历史页面。')
 return text.replace('</title>',' · '+warning+'</title>').replace('</body>',
  '<span data-rejected-head="'+source+'" style="all:initial;position:fixed;left:50%;top:3px;transform:translateX(-50%);white-space:nowrap;z-index:2147483647;pointer-events:none;background:#38170eee;color:#fff2d9;padding:4px 9px;font:13px sans-serif">'+warning+'</span></body>')
}
// Leave general-purpose head conversion available to other assets.
function checkUpstream(folder,bytes){
 if(/(^|[\\/])face-01([\\/]|$)/i.test(folder)||bytes&&heads.includes(digest(bytes)))
  deny('禁止继续生成或重打包旧头模。')
}
module.exports={rejected,regressionArgs,record,markPage,checkUpstream}
