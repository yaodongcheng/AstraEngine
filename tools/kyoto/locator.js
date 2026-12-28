// Keep north fixed. Base layer is baked once from the same plan as the scene.
const pinCamera=(()=>{
 const marks=[['本能寺',197,342],['二条新御所',366,185],['妙觉寺',290,112],['四条市',246,458],
 ['祇园社',1110,343],['清水寺',1343,678],['八坂塔',1161,563],['六波罗',940,650],['建仁寺',944,499],
 ['四条桥',744,458],['旧五条桥',749,612],['伏见稻荷',930,2050],['东福寺',868,1496],['东寺',-52,1404],
 ['岚山',-2634,45],['天龙寺',-2595,-160],['金阁寺',-758,-1138],['内里',504,-548],['相国寺',554,-943],
 ['西阵',-174,-781],['大德寺',-74,-1274],['上贺茂',510,-1824],['下鸭社',944,-1159],['银阁寺',1722,-704],
 ['北野社',-519,-869],['仁和寺',-1190,-799],['广隆寺',-1450,-52],['松尾社',-2204,660],['壬生寺',-412,546]]
 const map=document.createElement('canvas'),c=map.getContext('2d'),res=.42
 map.width=5200*res;map.height=4400*res
 c.setTransform(res,0,0,res,3240*res,2020*res)
 c.fillStyle='#dfd2af';c.fillRect(-3240,-2020,5200,4400)
 for(let [x,y,w,h] of city.hills)for(let k of [1,.88,.72,.55,.39]){
 c.fillStyle='rgba(49,88,62,.17)';c.beginPath();c.ellipse(x,y,w*k,h*k,0,0,PI*2);c.fill()
 }
 function path(points,color,width=0){
 c.beginPath();for(let [x,y] of points)c.lineTo(x,y)
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 for(let [q,k] of city.fields)path(q,k%2?'#c1bd8c':'#c9c497')
 for(let [x,y,r] of city.trees){c.fillStyle='#62795790';c.beginPath();c.arc(x,y,r+3.8,0,PI*2);c.fill()}
 for(let [x,y,w,h] of city.courts){c.fillStyle='#c1aa80';c.fillRect(x,y,w-x,h-y)}
 path(benten,'#5a8688');path(garden,'#fff0c6',3);path(otowaLoop,'#fff0c6',4)
 for(let [,x,y,a,s,,w,h] of otowaSites){
 c.save();c.translate(x,y);c.rotate(-a*PI/180);c.fillStyle='#944c32';c.fillRect(-w*s/2,-h*s/2,w*s,h*s);c.restore()
 }
 for(let [x,y,a,z,w,h] of city.homes){
 if(otowaCore(x,y))continue
 c.save();c.translate(x,y);c.rotate(a*PI/180);c.fillStyle=['#88472f','#5d5263','#9e5b35','#716347'][z]||'#897857';c.fillRect(-w/2,-h/2,w,h);c.restore()}
 c.lineJoin=c.lineCap='round'
 for(let p of [...farmPaths,...galleryWays,forecourt,templeWay,cloisterWay])path(p,'#ffe8af',3)
 for(let [w,p] of city.roads)path(p,'#a18a65',w+3)
 for(let [w,p] of city.roads)path(p,'#fff1c7',w)
 for(let p of channels)for(let [x,y,r] of p){c.fillStyle='#4e8689';c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 for(let p of city.water)path(p,'#4e8689')
 for(let [w,a,b] of bridges){path([a,b],'#503827',w+6);path([a,b],'#f7cc83',w+1)}
 for(let [x,y,w,h] of courtSpans){c.fillStyle='#b88654';c.fillRect(x-w/2,y-h/2,w,h)}
 for(let {x,y,left:l,right:r,north:n} of precincts){
 path([[x-2.3,y],[l,y],[l,n],[r,n],[r,y],[x+2.3,y]],'#483629',2.45)
 c.fillStyle='#77442d';c.fillRect(x-6.8,y-1.6,13.6,3.2)
 }
 path([[335,217],[354,217]],'#594530',2)
 path([[358,217],[400,217]],'#594530',2)
 const frame=document.createElement('button')
 frame.type='button';frame.id='locator';frame.title='查看全图与路线 · M';frame.setAttribute('aria-label','当前位置，展开京都舆图')
 frame.style.cssText='position:absolute;top:14px;right:16px;z-index:1;padding:3px;background:#192825ec;border:1px solid #cbb37d;box-shadow:0 3px 14px #17170965;border-radius:6px;overflow:hidden'
 frame.innerHTML='<canvas width="456" height="320" style="display:block;position:static;width:clamp(162px,20vw,228px);height:auto;aspect-ratio:456/320;pointer-events:none;border-radius:3px"></canvas><span style="display:block;font:600 13px/25px SimSun,serif;letter-spacing:.06em;color:#fff1ce"></span>'
 $('panel').append(frame)
 const canvasMap=frame.firstChild,g=canvasMap.getContext('2d'),caption=frame.lastChild
 frame.onclick=()=>{$('atlas').click();frame.hidden=true}
 const sty=document.createElement('style')
 sty.textContent='@media(max-width:760px){#locator{right:7px!important;top:49px!important}#locator canvas{width:144px!important}}@media(max-height:440px){#locator canvas{width:125px!important}#locator{top:8px!important}}'
 document.head.append(sty)
 let prev='',last=0
 function draw(eye,yaw,focal,air){
 frame.hidden=!$('guide').hidden
 if($('panel').hidden||frame.hidden)return
 let x=eye[0]+211,y=260-eye[1],h=eye[2],span=air?clamp(460+h*5,460,1520):420,scale=228/span
 let stamp=[Math.round(x*3),Math.round(y*3),Math.round(yaw*140),Math.round(span),Math.round(focal),tour?routeIndex:-1,Math.floor(burn.report().ticks/4),burn.report().wet,burn.report().origin].join()
 if(stamp===prev)return
 let t=performance.now()
 if(t-last<37)return
 prev=stamp;last=t
 const X=114,Y=80
 g.setTransform(2,0,0,2,0,0);g.fillStyle='#8d9578';g.fillRect(0,0,228,160)
 g.drawImage(map,res*(x+3240-X/scale),res*(y+2020-Y/scale),res*228/scale,res*160/scale,0,0,228,160)
 if(tour){
 g.strokeStyle='#9e3521';g.lineWidth=2.25;g.setLineDash([6,3]);g.beginPath()
 for(let [a,b] of routeA)g.lineTo(X+(a-x)*scale,Y+(b-y)*scale)
 g.stroke();g.setLineDash([])
 }
 for(let s of burn.hot()){
 const heat=s.power,wet=!heat&&s.moisture
 if(!heat&&!wet)continue
 const u=X+(s.x-x)*scale,v=Y+(s.y-y)*scale
 g.fillStyle=wet?'#246c73':'#be310d';g.strokeStyle='#fee3a9';g.lineWidth=1
 g.beginPath();g.arc(u,v,wet?2.1:2.7+min(1,heat)*1.4,0,PI*2);g.fill();g.stroke()
 }
 const pos=marks.map(([n,a,b])=>[n,X+(a-x)*scale,Y+(b-y)*scale,hypot(a-x,b-y)]).sort((a,b)=>a[3]-b[3])
 const boxes=[[96,61,132,99],[196,0,228,32],[0,134,78,160]]
 g.font='bold 13px SimSun,serif';g.textBaseline='middle';g.textAlign='center'
 for(let [n,u,v,d] of pos){
 if(u<1||u>227||v<1||v>159)continue
 let w=g.measureText(n).width+8,A=clamp(u,w/2+2,226-w/2)
 g.fillStyle='#753e24';g.beginPath();g.arc(u,v,2.8,0,PI*2);g.fill()
 for(let b of [v-13,v+13]){
 let l=A-w/2,r=A+w/2
 if(b<10||b>150||boxes.some(([a,q,c,k])=>r>a-2&&l<c+2&&b+9>q&&b-9<k))continue
 boxes.push([l,b-9,r,b+9])
 g.lineWidth=3.3;g.lineJoin='round';g.strokeStyle='#fff5d6';g.strokeText(n,A,b);g.fillStyle='#382f23';g.fillText(n,A,b);break
 }
 }
 g.save();g.translate(X,Y);g.rotate(-yaw)
 let spread=Math.atan(18/focal),wash=g.createRadialGradient(0,0,4,0,0,59)
 wash.addColorStop(0,'#b44120af');wash.addColorStop(1,'#cf500f00')
 g.fillStyle=wash;g.beginPath();g.moveTo(0,0);g.arc(0,0,59,-spread,spread);g.fill()
 g.beginPath();g.moveTo(12,0);g.lineTo(-7,7);g.lineTo(-4,0);g.lineTo(-7,-7);g.closePath()
 g.lineWidth=4.4;g.strokeStyle='#59301f';g.stroke();g.strokeStyle='#fff8df';g.lineWidth=2.4;g.stroke();g.fillStyle='#c63a1c';g.fill();g.restore()
 g.fillStyle='#192d29dd';g.beginPath();g.arc(211,16,12,0,PI*2);g.fill();g.fillStyle='#fff5ce';g.fillText('北',211,16)
 let metres=span>930?250:100,w=metres*scale
 g.fillStyle='#172923db';g.fillRect(5,136,w+12,20);g.fillStyle='#fff5ce';g.font='11px sans-serif';g.fillText(metres+' m',11+w/2,144)
 g.fillRect(11,151,w,1.4);g.fillRect(11,148,1,4);g.fillRect(10+w,148,1,4)
 let dist=16,water=''
 for(let i=0;i<channels.length;i++)for(let [a,b,r] of channels[i]){
 let dx=a-x,dy=b-y;if(abs(dx)>60||abs(dy)>60)continue
 let d=hypot(dx,dy)-r
 if(d<dist){dist=d;water=['鸭川','高野川',y<240?'大堰川':'桂川'][i]}
 }
 if(water==='鸭川'&&y< -740)water='贺茂川'
 if(water&&hypot(x-941,y+740)<155)water='两川合流'
 let district=x< -910?'洛西':y>820?'洛南':y< -1000||x<0&&y< -815?'洛北':x>744?'洛东':'洛中'
 let near=pos[0],name=water&&near[3]>35?water:near[3]<214?near[0]:district
 const label=name===district?district+'　·　'+Math.round(x)+' / '+Math.round(y):district+'　·　'+name
 if(caption.textContent!==label)caption.textContent=label
 frame.dataset.location=[x.toFixed(1),y.toFixed(1),yaw.toFixed(3)].join(',')
 }
 return draw
})()
