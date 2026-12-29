"""Stock is additive. Feed its prototype spans through the same upload, sight and grid."""
def furnish(name,src,patch,local):
    def sub(a,b):
        nonlocal src
        src=patch(src,a,b)
    if name=='house.js':
        sub('function workshop(seed=71){','function workshop(seed=71,stockOnly=false){')
        for t,n in [('799824:869454','110000'),('1668975:1929456','270000')]:
            src=src.replace('(lean?'+t+')','(stockOnly?'+n+':lean?'+t+')')
        sub('return {joinStaves:', 'return {stock:()=>({v:v.subarray(0,nv*9),idx:idx.subarray(0,ni)}),joinStaves:')
    if name=='town.js':
        sub('async function town(',local('stock.js')+'\nasync function town(')
        sub('const data=w.finish(),triangles=', '''const original=w.finish()
 const {data,trade}=furnish(original,workshop,placements,groups,models)
 const triangles=''')
        sub('w.joinStaves()', '''w.joinStaves()
 // Copy the final joint attributes as well, after the original seam pass.
 const sourceCount=new Uint32Array(original,0,1)[0]*9
 pts.set(new Float32Array(original,8,sourceCount))''')
        sub('meta:{views,groups,placements,triangles,','meta:{views,groups,placements,triangles,trade,')
    if name=='street.js':
        sub('const {meta,base,grid,floors,sight}=await town(recipe,bed,page),clusters=models(meta,bed)', '''const {meta,base,grid,floors,sight}=await town(recipe,bed,page),clusters=models(meta,bed)
 const furniture=meta.trade.added.filter(([name])=>/Rack$|Chest$/.test(name))
 if(furniture.length>20)throw Error('check furniture lighting capacity')
 const furniturePos=new Float32Array(80),furnitureAxis=new Float32Array(80)
 furniture.forEach(([name,x,y,a,z,s],i)=>{
   furniturePos.set([x,y,z,s],4*i)
   furnitureAxis.set([Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180),name.endsWith('Rack')?1.62:1.47,name.endsWith('Rack')?2.12:.87],4*i)
 })''')
        sub("gl.uniform1fv(u['sizes[0]'],sizes)", """gl.uniform1fv(u['sizes[0]'],sizes)
    gl.uniform4fv(u['casePos[0]'],furniturePos)
    gl.uniform4fv(u['caseAxis[0]'],furnitureAxis)""")
        sub('stats.catalog=meta.catalog.stats;', 'stats.trade=meta.trade;stats.catalog=meta.catalog.stats;')
    if name=='light.js':
        sub('uniform sampler2D printMap;','uniform vec4 casePos[20],caseAxis[20];uniform sampler2D printMap;')
        sub(' vec3 color=albedo*(indirect+direct*sunlit);',local('cabinet.glsl')+'\n vec3 color=albedo*(indirect+direct*sunlit);')
        sub(' float mu=max(0.,dot(-V,sun));',local('glaze.glsl')+'\n float mu=max(0.,dot(-V,sun));')
        sub('vec3 crafted(inout',local('merchant.glsl')+'\nvec3 crafted(inout')
        sub(' bool stave=m==27;', ' if(m>=28)return wares(m,slot%32,st,N,rough);\n bool stave=m==27;')
        sub('   rough=.87;\n   return pow(cloth*(.98+.38*(g.r-.5)+slub),vec3(2.18));',local('print.glsl'))
    return src
