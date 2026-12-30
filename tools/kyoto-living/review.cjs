const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [dir,label,revision]=process.argv.slice(2)
assert([label,revision].every(s=>/^[0-9a-z-]+$/.test(s)))
const file=x=>path.join(dir,x),read=x=>fs.readFileSync(file(x),'utf8'),data=x=>JSON.parse(read(x))
const write=(f,s)=>fs.writeFileSync(file(f),s,{flag:'wx'})
const page='index.html',archive='reviews/'+revision+'.html',version=data(label+'/sources.json')
const shops=['米铺','座','大商家','绢铺','纸扇铺','药铺','旅宿','青物','马店']
const districts=['铁匠铺','茶屋','脚店','北山茶亭','上京商家','深草茶屋','稻荷门前铺','太秦米铺','岚山脚店']
const anchor=(label,href)=>'<a href="'+href+'">'+label+'</a>'
const choice=(label,query)=>anchor(label,'@city?light=0&'+query)
const has=f=>fs.existsSync(file(f))
const cmp=['k2/legacy/1280','k2/multi/1280','l/shared/1920','l/partition/1920']
const results=cmp.map((s,i)=>{
 const {summary:a}=data(s+'-all-life.json')
 return '<tr><td>'+anchor(['K2 单水场','K2 多点水波','L 共用列表','L 分开绘制'][i],s+'-all-life.json')+'</td><td>'+(i<2?'720p':'1080p')+'</td>'+
 [a.fps,a.low,a.ms.ai.p95,a.ms.cpu.p95,a.gpu.p95,a.ms.dt.max].map(x=>'<td>'+x.toFixed(2)+'</td>').join('')+'</tr>'
}).join('')
let reports='<div class="data"><table><thead><tr><th>诊断版本与原始记录</th><th>分辨率</th><th>FPS</th><th>1% Low</th><th>AI P95</th><th>CPU P95</th><th>GPU P95</th><th>最慢帧</th></tr></thead><tbody>'+results+'</tbody></table></div>'
reports+='<div class="memo"><p>以上是早期 872 人的独立分项查询，均为 RTX 4060 Ti、4×MSAA、四条固定机位、12 秒。时间单位为毫秒。L 版两次环境反射耗时差异明显，不单独归因于人物绘制。VSync 约 60 FPS 不能说明有性能余量。</p><p>当前自包含整城文件 '+version.reports.map(r=>r.name+' '+r.bytes.toLocaleString('en-US')+' B').join('　')+'。工坊和漫游使用同一页，录像和报告独立存放。</p></div>'
if(has(label+'/report.html'))reports='<p>'+anchor('查阅本版完整实测报告与逐帧原始数据 →',label+'/report.html')+'</p>'+reports
if(has(label+'/size.html'))reports+='<p>'+anchor('查看共享资源、人物增量与解码占用 →',label+'/size.html')+'</p>'
reports='<div class="choices">'+anchor('N1 · 72 组双分辨率性能记录','n1/full.html')+anchor('N1 · 包体与显存','n1/size.html')+anchor('Q3 · 连续昼夜采样','q3/cycle/report.json')+anchor('Q2 · 交易与复访','q2/errand/report.json')+'</div>'+reports
const extraReports=[['Q4 · 跑动、转向、跟随与救火','q4/dynamic.html'],['Q4 · 面板导出样本','q4/profile/capture.json'],['R3 · 送货人 GPU 分项','r3/split.html'],['R3 · 四条至祇园沿路图','r3/route.html'],['R3 · 跨区原始记录','r3/long.html']]
extraReports.push(['R5b · 跟随与转向分项','r5b/detail.html'],['R6 · 新路线图','r6/route.html'],['R6 · 双分辨率跨区','r6/long.html'],['R7b · 全机位对照','r7b/compare.html'],['R8b · 建筑筛选对照','r8b/selection.html'],['R10 · 卸载与驻留','r10/size.html'])
extraReports.push(['R11 · 湿地反射实验','r11clip/reflection.html'],['R11 · 一昼夜原始数据','r11clip/day/report.json'],['R12 · 铺面连拍','r12/details.html'],['R13 · 水桶与火势','r13/details.html'])
extraReports.push(['R14b · 锻打、访亲和夜宿','r14b/details.html'],['R15 · 泼水轨迹','r15/details.html'],['R15 · 整城顶点合并','r15/geometry.html'],['R16 · 绢面与卧席','r16/details.html'],['R16 · 着色器分支','r16/pipelines.html'],['R17 · 双人跟拍','r17/details.html'])
extraReports.push(['R18 · 玩家的托货','r18/details.html'],['R19 · 跟拍货运与名册失败','r19/details.html'],['R20a · 镜像遮挡','r20a/wall.html'],['R21 · 三家答话与发式','r21/details.html'],['R22 · 竹笼和茶叶','r22/details.html'])
extraReports.push(['R23 · 建筑材质表','r23/table.html'],['R24 · 店门遮挡','r24/details.html'],['R26 · 写账与首次步行托货','r26/details.html'],['R27 · 手写与货运复测','r27/details.html'])
extraReports.push(['R28b · 格子门消失','r28b/details.html'],['R29 · 布匹与送货','r29/details.html'],['R29c · 三家格子门','r29c/details.html'],['R31a · 诵念与互礼','r31a/details.html'],['R31a · 标记测试各项','r31a/markers.html'],['R31a · GPU 队列','r31a/depth.html'],['R32 · 合并版连拍','r32/details.html'],['R32 · 昼夜记录','r32/cycle/report.json'])
extraReports.push(['R34 · 卸担与 116 家铺面','r34/details.html'],['R35 · 发型与躲雨','r35/details.html'],['R35 · 队列确认','r35/depth.html'],['R35 · 快转与跑动','r35/submission.html'],['R36 · 门槛、巡店、雨天和查人','r36/details.html'],['R36 · 无标记提交复测','r36/submission.html'])
extraReports.push(['R37 · 碰髻和提前放晴','r37/details.html'],['R38 · 过桥、访人和入铺','r38/details.html'],['R38 · 失去面部贴图的实验记录','r38/hair.html'],['R39 · 布卷交接和街景','r39/details.html'],['R39 · 被遮住的三角形','r39/samples/report.json'])
extraReports.push(['R47 · 后屋地板采样','r47/floor/report.json'],['R47 · 衣下网格首次断言失败','r47/panels/report.json'],['R47 · 复测原始记录','r47/panels2/report.json'],['R48 · 首轮报警记录','r48/first/report.json'])
const highlights=[['R60 · 夜间出店与白天复测','r60/drill.html'],['R60 · 双页源文件复核','r60/audit.json'],['R54 · 走街递物','r54/letters.html'],['R51 · 共用衣下索引','r51/cost.html'],['R50 · 夜间堵门','r50/alarm.html'],['R44 · 昼夜火警','r44/drill.html'],['R49 · 布卷落地与读档','r49/details.html'],['R48 · 街坊避火与回援','r48/details.html'],['R44 · 火警对照','r44/alarm.html'],['R47 · 隐藏衣下网格的成本','r47/cost.html'],['R45 · 散步与地图','r45/details.html'],['R44 · 从买绢到收好','r44/details.html'],['R43 · 鞋底与地面','r43/details.html'],['R42 · 进店与交班','r42/details.html'],['R41 · 三版衣摆对照','r41/knees.html'],['R41 · 雨后鞋面','r41/details.html'],['R40 · 掌柜与伙计','r40/details.html'],['R39 · 人物头部绘制','r39/ranges.html'],['R39 · 跨区与火场','r39/route.html'],['R39 · 近景回归与修复','r39/repair.html'],['R39 · 72 组实测','r39/full.html'],['R39 · 与 R24 对照','r39/compare.html'],['R39 · 资源和内存','r39/size.html'],['R39 · 原机位对照','r39/cameras.html'],['R36 · 五种人像对照','r36/faces.html'],['R24 · 人群负载交互对比','r24/compare.html'],['R24 · 72 组实测与逐帧记录','r24/full.html'],['R10 · 包体、内存和释放','r10/size.html'],['R7b · 78 个原机位','r7b/compare.html'],['R6 · 双分辨率跨区','r6/long.html']]
reports='<div class="choices">'+highlights.filter(([,f])=>has(f)).map(pair=>anchor(...pair)).join('')+'</div><details><summary>各轮实验、失败记录和分项报告</summary><div class="choices">'+extraReports.filter(([,f])=>has(f)).map(pair=>anchor(...pair)).join('')+'</div></details>'+reports
const meetings=[label+'/meet',label+'/pass','r6/pass'].find(d=>has(d+'/report.json')&&data(d+'/report.json').followup)
const real=read(label+'/京之町.html')
const integrated=real.includes("paramsK.has('living')")
const expanded=integrated&&real.includes('id="findTown"')
const market=real.includes("paramsK.has('market')")
const quarter=real.includes("paramsK.has('quarter')")
const bundle=quarter&&real.includes("paramsK.has('silkTour')")
const wander=real.includes('function streetHUD(')
const errands=real.includes('function merchantErrands(')
const bills=errands?`<div class="memo"><h3>接一件四条的差事</h3>
<p>走近柜台，按 X 说话，B 应下差事，U 取货。等托物到手后按 X 告辞，沿街跟着箭头走。到下一家按 X 和 O 交货，等回执再取下一件。最后回到委托人跟前按 B 回话领印。</p>
<div class="cards">
<a class="tile" href="@city?light=0&hour=10.9&wander&letter=greens"><img src="r54/greens/offer.jpg" alt="青物店的阿菊"><h3>阿菊的青菜</h3><p>把青菜送去米铺，再把白米送到座。最后回青物店找阿菊。全程约 170 米。</p></a>
<a class="tile" href="@city?light=0&hour=10.9&wander&letter=fan"><img src="r54/fan/walk1-2.jpg" alt="往旅宿送香囊的路上"><h3>弥七的折扇</h3><p>从纸扇铺到药铺、旅宿，再把草鞋捎回来。全程约 280 米。想连走两趟，先来这里，草鞋会卖完。</p></a>
<a class="tile" href="r54/letters.html"><img src="r54/fan/seal.jpg" alt="弥七收货后回话领印"><h3>查看五张回执</h3><p>两次独立步行实测。游戏中可按 L 查阅差事与回执。领印增加一次往来。</p></a>
</div></div>`:''
const preset=errands?'market&quarter&bundle&errands':bundle?'market&quarter&bundle':quarter?'market&quarter':market?'market':expanded?(real.includes("paramsK.has('streets')")?'streets':'living&yoke&deskLens&locks&complexion&stride&showers'):'living'
const scenes=expanded?`<div class="memo"><h3>搜一位町人，跟一段路</h3><p>按 L 打开町人录，输入姓名、编号、职业或铺名，回车跟随。可用空格组合条件。看卸担要等约二十秒，脚夫回到原处才会取回空担。</p>
<div class="choices">${choice('跟吉松去染布铺','hour=10.9&follow=R10020&attend')}${choice('同檐避雨 · 三秒后下雨','hour=10.9&follow=R10001&showerTour')}${choice('帘后的染布铺','hour=10.9&station=K402678-281493')}${anchor('近看鬓角 · 拖动对比','r36/faces.html')}</div></div>`:''
const trips=market?`<div class="cards">
<a class="tile" href="@city?light=0&hour=10.9&follow=R60800&parasolTour&longRain"><img src="r38/bridge/road29.jpg" alt="雨中木桥"><h3>雨中过桥</h3><p>六秒后落雨，约半分钟走上桥。留意行人怎样迎面错开。场景暂无音轨。</p></a>
<a class="tile" href="@city?light=0&hour=10.9&follow=R10020"><img src="r38/kin/merchant.jpg" alt="町人录显示送货人"><h3>一笔靛布生意</h3><p>按 L 打开町人录，约三十五秒交货后展开往来记录，点进掌柜的名册。按跟随才会换镜头。</p></a>
<a class="tile" href="@city?light=0&fit&motion=撑伞&suit=asagi"><img src="r38/shadow/view0-6.jpg" alt="浅葱色町人撑伞"><h3>撑开一把油纸伞</h3><p>拖动看竹骨和双手的动作。转到侧面，可以看到她先向前撑开伞，再举到头顶。</p></a></div>
<div class="choices">${choice('平地开收伞','hour=10.9&follow=R60300&parasolTour')}${choice('绢铺长途 · 出发六秒后按 Y 降雨','hour=10.9&follow=R62208')}${anchor('过桥与进铺实拍','r38/details.html')}</div>`:''
const features=integrated?`<div class="cards">
<a class="tile" href="@city?hour=10.9&follow=R60003&attend&light=0"><img src="r31a/bow/stage12.jpg" alt="古市甚八与石原阿篠"><h3>祇园社前</h3><p>跟着古市甚八走约二十秒，看两人转身行礼。</p></a>
<a class="tile" href="@city?door=4&closeTour"><img src="r29c/door4/open6.jpg" alt="纸扇铺的格子门"><h3>最后一位客人</h3><p>等五秒，时钟跳到打烊后。看看纸扇铺掌柜怎样拉上格子门。有人出入时会留门。</p></a>
<a class="tile" href="@city?light=0&fit&motion=记账&suit=rice&hands"><img src="r27/brush/hands7.jpg" alt="笔尖与账册"><h3>笔下的买卖</h3><p>从工坊近看落笔与翻页。字样是书写示范，未与每笔交易关联。</p></a></div>
<div class="choices">${choice('天龙寺前 · 持珠诵念','follow=R61902&attend&hour=10.9')}${choice('工坊 · 诵念','fit&motion=诵念&suit=novice')}${choice('工坊 · 开门','fit&motion=开门&suit=rice')}${anchor('三店开关门实测','r29c/details.html')}</div>`:''
const travel=real.includes('life.checkoutView=')?'<div class="memo"><h3>沿着四条走到祇园</h3><p>整条路约一公里，自动行走约四分半。也可以直接去祇园社前跟随古市甚八，看他与其他参拜者会合。</p><div class="choices">'+choice('走完全程','tour=4')+choice('在祇园社参拜','follow=R60003')+choice('回看原人流','legacy1364&tour=4')+'</div></div>':''
const trade=real.includes('life.checkoutView=')?'<div class="memo"><h3>站到柜台旁</h3><p>店里照常营业。送货人到店后放下货品，掌柜接过来，店中存货随之变化。人多时要等候。</p><div class="choices">'+choice('米铺 · 白米','counter=0')+choice('绢铺 · 素绢','counter=3')+choice('青物 · 菜筐','counter=7')+'</div></div>':''
const film=(title,folder)=>{
 const link=folder+'/京之町.webm',f=folder+'/report.json'
 if(!has(link)||!has(f))return ''
 const r=data(f)
 if(r.checkFailure||!r.duration||r.errors.length||r.play.length!==r.scenes.length)return ''
 return '<h3>'+title+'</h3><p>'+folder+' · 实录 '+r.duration.toFixed(1)+' 秒</p><div class="choices">'+anchor('播放录像',link)+anchor('播放核验',f)+'</div>'
}
const tokens={
 features:bills+(bundle?`<div class="memo"><h3>山下阿绢买布回家</h3><p>跟她走约四分钟。她会避雨、进店买细绢，把布卷系在腰间，腾出手撑伞。她重新撑伞后，演示会跳到下午四时半，再放晴，方便接着看她回屋解绳、放下布卷。</p><div class="choices">${choice('跟她去买细绢','hour=10.9&follow=R62208&silkTour&attend')}${anchor('回看完整连拍',has('r49/details.html')?'r49/details.html':'r44/details.html')}</div></div>`:'')+(quarter?`<div class="memo"><h3>伙计回来替班了</h3><p>从店内看掌柜交代手里的活，退到一边歇脚。等约一两分钟，留意伙计离开柜台、掌柜起身的先后。店里有客时，交班会推迟。</p>
<div class="choices">${choice('米铺 · 伙计回来核斗','hour=10.9&relay=R42143')}${choice('染布铺 · 接手理布','hour=10.9&relay=R40973')}${choice('从檐下看雨停','hour=10.9&follow=R10001&showerTour')}${choice('看看泥水溅到脚上','hour=10.9&follow=R10001&showerTour&groundLens')}${choice('上街买细绢 · 按 Y 下雨','hour=10.9&follow=R62208')}</div></div>`:'')+trips+scenes+features,
 directions:real.includes('function walkingBill(')?'出店后照箭头沿街步行，Esc 收起提示，Z 也可直接到收货铺门前。':'Z 直接到收货铺门前。',
 otherShops:real.includes('function walkingBill(')?'<div class="memo"><h3>看掌柜写一笔账</h3><p>大商家当班时会翻开账册。切到工坊可以从笔尖近看示范字，纸上字样不代表实时账目。</p><div class="choices">'+choice('大商家 · 账房','station=2')+choice('近看落笔','fit&motion=记账&suit=rice&hands')+'</div><h3>走访别处的铺子</h3><p>这组试验给另外 208 家铺面装上柜台，存档单独保留。用 L 选人跟随，或拖动镜头走出店门。</p><div class="choices">'+[['太秦米铺','K226769-318305'],['四条米铺','K394682-278908'],['染布 · 蓝','K410186-284284'],['绢铺 · 绿','K402944-276413'],['青物','K392144-283964']].map(([title,uid])=>choice(title,'craftRows&hour=10.9&station='+uid)).join('')+'</div></div>':'',
 replies:real.includes("paramsK.has('speak')")?'<div class="memo"><h3>当面问候掌柜</h3><p>近看店主停下手里的活，按 X 听他们怎么招呼你。对话使用字幕，口型随文字停顿，没有配音。按 U 接委托，Z 到收货处，再走近掌柜按 X 和 O 交货。</p><div class="choices">'+choice('宗兵卫 · 米铺','speak=0')+choice('阿绢 · 绢铺','speak=3')+choice('宗久 · 药铺','speak=5')+'</div></div>':'',
 freight:real.includes('sim.freight=freight')?'<div class="memo"><h3>两岸的买卖</h3><p>跟随行商穿过四条桥，按 L 查看从哪里进货、要送到哪家铺子。雨天和店家歇业都会改变他们的路线。</p><div class="choices">'+choice('送货到旅宿','hour=10.9&follow=R21030')+choice('往东岸取茶','hour=10.9&follow=R22002')+choice('过桥进市','hour=10.9&follow=R22005')+choice('五条桥脚夫','hour=10.9&follow=R30203')+'</div></div>':'',
 families:real.includes('sim.social=social')?'<div class="memo"><h3>家里人来探望</h3><p>跟着佐野六兵卫，约四十秒后看他和八助在铺前碰面。还能用 L 打开町人录，找找城里其他有约的亲友。</p><div class="choices">'+choice('六兵卫与八助','hour=10.9&follow=R10017')+choice('老友谈染布','hour=10.9&follow=R10003')+'</div></div>':'',
 travel,trade:trade+(real.includes('life.stationView=')?'<div class="memo"><h3>在铺里看一会儿</h3><p>掌柜会在客人来时放下手里的活。这些镜头从上工前开始，遇上交货可以等到验货结束再走。</p><div class="choices">'+[[0,'米铺核斗'],[3,'绢铺理布'],[5,'药铺研药'],[7,'青物理菜'],[9,'铁匠锻打']].map(([i,s])=>choice(s,'station='+i)).join('')+'</div><div class="choices">'+anchor('八组工位和交易连拍','r12/details.html')+anchor('宗兵卫的一昼夜','r11clip/details.html')+anchor('弥助泼水救火','r13/details.html')+'</div></div>':''),
 patrol:real.includes('sim.watches=')?'<div class="choices">'+anchor('四条 · 提灯巡夜','@city?hour=21.5&follow=R10048')+anchor('后更 · 雨夜巡查','@city?hour=2.5&weather=rain&follow=R10039')+anchor('深夜 · 车夫归家','@city?hour=23&follow=R10002')+'</div>':'',
 outfits:['nando','kuri','susuki','ai','koke','akane'].map((id,i)=>choice(['纳户色羽织','栗皮短褂','芒色披巾','蓝染重裾','青苔披巾','茜色行袴'][i],'fit&suit='+id+'&motion=行走')).join(''),
 meet:meetings?'<div class="memo"><h3>路上遇见熟人</h3><p>面向近处的行人，按 X 搭话，N 问路，U 问熟人。告辞后，屏幕上方的箭头会标出店门方向与直线距离。按 Esc 收起。</p><div class="choices">'+choice('和送货人搭话','meet=R10000')+choice('听街坊说话','follow=R10003')+anchor('复访记录',meetings+'/report.json')+'</div></div>':'',
 work:shops.slice(0,8).map((s,i)=>choice(s+'当班','work='+i)).join(''),
 version:label,shops:shops.map((s,i)=>choice(s,'shop='+(i===8?'horse':i))).join(''),
 districts:districts.map((s,i)=>choice(s,'follow=R'+(30000+i*100))).join(''),
 motions:['锻打','研药','记账','扫地','称米','取水','泼水','行礼','推车','起身','正坐','盘坐','打盹','侧卧'].map((s,i)=>choice(s,'fit&suit='+['smith','rice','rice','monk','rice','town','town','retainer','porter','ume','ume','rice','ume','rice'][i]+'&motion='+s)).join(''),
 counts:[0,1,10,30,50,78,100,150,200].map(n=>'<option value="'+n+'"'+(n===78?' selected':'')+'>'+n+' 人</option>').join(''),
 screenings:[
  ['夜间的火警','r60/nightfilm',9,'开场前已运行约 49 秒。按 I 报警，站在米铺斜对面看街坊疏散、居民取水回援。'],
  ['街上到米铺','r42/walkfilm',1,'四条起步，跟上送货人，再切到米铺门口，步行进店问候宗兵卫。'],
  ['雨过桥头','r42/bridgefilm',13,'旅人取伞后沿桥前行。演示在第六秒触发降雨，约一分钟时放晴，天气切换偏快。'],
  ['吉松交布','r42/fabricfilm',18,'跟吉松进染布铺，见他把布交出去，再折回取担。进门前有几秒被树干挡住。'],
  ['米铺交班','r42/relayfilm',25,'伙计等到掌柜让位，接手核斗，最后交还柜台。室内光线偏暗。']
 ].map(([title,folder,n,caption])=>{
  if(!film(title,folder))return ''
  const report=folder+'/report.json',clip=folder+'/京之町.webm'
  return '<article><video controls playsinline preload="none" aria-label="'+title+'" src="'+clip+'" poster="'+folder+'/check'+n+'.jpg"></video><small>'+folder.split('/')[0].toUpperCase()+'　/　'+data(report).duration.toFixed(1)+' 秒</small><h3>'+title+'</h3><p>'+caption+'</p>'+anchor('单独播放',clip)+'　'+anchor('回放记录',report)+'</article>'
 }).join(''),
 moreFilms:film('纸扇铺留门 · 跳时至关门中途','r32/closing')+film('学徒交谈与结伴上街','r32/friends')+(film('沿参道走到祇园','r16/road')||film('参道上的行人','r7b/road'))+film('弥助取水回援','r13/brigade')+film('米铺救火','r10/alarm')+film('送货入铺','r10/cargo'),reports,
 gaps:'随身伞仅七名行旅，天气切换偏快。同龄人物外貌仍有重复，耳廓、发际与衣领偏硬，盘坐时衣摆有开口。支撑脚和握具仍会滑动，绢铺远手偶有悬空，部分卧室只能坐睡。R22 西山阿莲跟拍未取到茶，R27 已取到，未拍完回程交货。行人仍会堵路或挡镜头。活动格子门限三铺，诵念无音轨。尚未逐家走进全部铺面，也未完成独立视觉验收。',
 city:label+'/京之町.html',native:label+'/原图全模.html'
}
let html=fs.readFileSync(path.join(__dirname,'review.html'),'utf8')
for(const [k,v] of Object.entries(tokens))html=html.replaceAll('@'+k,()=>v)
if(integrated){
 if(wander)html=html.replace('href="'+tokens.city+'?light=0">入町','href="'+tokens.city+'?light=0&wander&hour=10.9">入町')
  .replace('<span><kbd>H</kbd> 净景</span>','<span><kbd>M</kbd> 地图</span><span><kbd>F2</kbd> 评审工具</span><span><kbd>H</kbd> 净景</span>')
  .replace('<section id="walk">','<div class="choices shortcuts">'+
   anchor('去四条看早市',tokens.city+'?light=0&hour=8.6&wander')+
   anchor('进米铺找宗兵卫',tokens.city+'?light=0&shop=0&hour=10.9&wander')+
   anchor('跟阿绢买布',tokens.city+'?light=0&hour=10.9&follow=R62208&silkTour&attend&wander')+
   anchor('挑选人物与衣装',tokens.city+'?light=0&fit')+
   anchor('回看火警','r48/details.html')+
   anchor('看整城实测','#lab')+'</div><section id="walk">')
  .replace('随身伞仅七名行旅','背回细绢只打通阿绢这一趟，系带有跳变。夜间救火仍可能短暂停步。随身伞仅七名行旅')
  .replace('ASTRA　/　R21　　仅供','ASTRA　/　'+label.toUpperCase()+'　　仅供')
  .replace('｜　Astra R21','｜　Astra '+label.toUpperCase())
 if(bundle)html=html.replace('　R21</strong>','　'+label.toUpperCase()+'</strong>')
 for(const doc of [tokens.city,tokens.native]){
  html=html.replaceAll('href="'+doc+'?',(prefix,start,source)=>{
   const query=source.slice(start+prefix.length).split('"',1)[0]
   return /(?:^|&)(legacy872|legacy1364|living)(?:&|$)/.test(query)?prefix:prefix+preset+'&'
  })
 }
 const hidden=preset.split('&').map(k=>'<input type="hidden" name="'+k+'" value="1">').join('')
 html=html.replace('method="get">','method="get">'+hidden)
 if(expanded)html=html.replace('r21/side/q4.jpg','r36/roots/q4.jpg')
 html=html.replace('这组试验给另外 208 家铺面装上柜台，存档单独保留。','另有 208 家铺面可以看掌柜当班，以下五处可直接入店。')
}
const links=new Set([...html.matchAll(/(?:href|src|poster|action)="([^"]+)"/g)].map(x=>x[1]).filter(x=>!x.startsWith('#')&&!x.startsWith('data:')))
for(const link of links)assert(has(link.split('?')[0]),link)
const signature='<!-- Astra Kyoto Living · generated local review, archive '+revision+' -->\n'
fs.mkdirSync(file('reviews'),{recursive:true})
if(has(page)){
 const old=read(page),id=old.match(/^<!-- Astra Kyoto Living · generated local review, archive ([\w-]+) -->/)?.[1]
 assert(id&&read('reviews/'+id+'.html')===old.replace('<head>','<head><base href="../">'),'Non-generated or edited review')
}
write(archive,signature+html.replace('<head>','<head><base href="../">'))
fs.writeFileSync(file(page),signature+html)
console.log({label,revision,links:links.size})
