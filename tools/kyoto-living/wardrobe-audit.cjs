// Save a witness to a fresh local folder without touching any old experiment.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict')
const label=process.argv[2]
assert(/^[a-z0-9][a-z0-9-]*$/.test(label||''))
const output=path.resolve(__dirname,'../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit')
const folder=path.join(output,label)
fs.mkdirSync(output,{recursive:true});fs.mkdirSync(folder)
const hashes={},files=['wardrobe.js','wardrobe-contact.cjs','wardrobe-check.cjs','wardrobe-size.cjs','wardrobe-coverage.cjs','motion.js','../kyoto-actor/humanoid.js','../kyoto-actor/bind.cjs','../kyoto-actor/cloth.cjs','../../src/animation.js','../../src/mesh-query.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/cut-m.cjs']
files.push('wardrobe-material.cjs','wardrobe-audit.cjs','wardrobe-seams.cjs','material.cjs','levels.js','../kyoto-actor/render.js','../kyoto-actor/columns.js')
const withShops=process.argv.includes('--shops')
const withExchange=process.argv.includes('--exchange')
const withScalp=process.argv.includes('--scalp')
const withCarry=process.argv.includes('--carry')
const withInspection=process.argv.includes('--inspection')
const withBedding=process.argv.includes('--bedding')
const withCoiffure=process.argv.includes('--coiffure')
const withHamper=process.argv.includes('--hamper')
const withLedger=process.argv.includes('--ledger')
if(withLedger)files.push('wardrobe-ledger.cjs','wardrobe-fingers.cjs','wardrobe-elbow.cjs','district-map.cjs','district.js','render.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r24/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r26/brush/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r26/shopbook/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/ledger-lines/manifest.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/四条町人.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/inputs.json')
if(withHamper)files.push('wardrobe-hamper.cjs','district-map.cjs','district.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r21/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r21/sources.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-a/wardrobe.js.txt','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r19/pack/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs')
if(withCoiffure)files.push('wardrobe-coiffure.cjs','collar.js','../kyoto-actor/portrait-fit.js','render.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/comb-before/wardrobe.js.txt','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/profiles.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/faces/profiles.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/四条町人.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/inputs.json')
if(withBedding)files.push('wardrobe-bedding.cjs','render.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/四条町人.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/inputs.json')
if(withInspection)files.push('wardrobe-inspection.cjs','district-map.cjs','district.js','render.js','shops.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/greens/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r10/rice/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs')
if(withCarry)files.push('wardrobe-carry.cjs','district-map.cjs','district.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8b/greens/report.json','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/lantern-b/wardrobe.js.txt')
if(withScalp)files.push('wardrobe-scalp.cjs','render.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/handoff-a/wardrobe.js.txt','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-life-r20/actor-01/n/四条町人.html')
if(process.argv.includes('--lantern'))files.push('wardrobe-lantern.cjs','render.js','district-map.cjs','district.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs')
if(withExchange)files.push('wardrobe-exchange.cjs','district-map.cjs','district.js','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/r8deskb/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kiyosu-pack/prepare.cjs')
if(withShops)files.push('district.js','district-fixture.cjs','wardrobe-shops.cjs','wardrobe-sight.cjs','../../src/navigation.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/n1/visits/report.json')
if(process.argv.includes('--belt'))files.push('wardrobe-belt.cjs')
if(process.argv.includes('--fold'))files.push('wardrobe-fold.cjs','render.js','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/q4/京之町.html','../../ResourceLibrary/architecture/jp-sengoku/studies/kyoto-living-r21/wardrobe-audit/counter-belt/wardrobe.js.txt')
if(!withShops&&process.argv.includes('--fold'))files.push('district.js','district-fixture.cjs','../../src/navigation.js')
function hash(file){return crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,file))).digest('hex')}
for(const file of files)hashes[file]=hash(file)
for(const name of new Set(files.filter(f=>!f.includes('/'))))fs.copyFileSync(path.join(__dirname,name),path.join(folder,name+'.txt'),fs.constants.COPYFILE_EXCL)
function save(file,text){fs.writeFileSync(path.join(folder,file),text,{flag:'wx'})}
save('manifest.json',JSON.stringify({date:new Date(),node:process.version,hashes},null,2))
if(withCoiffure){
 const raw=cp.execFileSync(process.execPath,['wardrobe-coiffure.cjs','--json'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
 save('wardrobe-coiffure.json',raw)
 console.log('Coiffure',JSON.parse(raw).after.summary)
}
if(withHamper){
 const raw=cp.execFileSync(process.execPath,['wardrobe-hamper.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-hamper.json',raw)
 console.log('Hamper',JSON.parse(raw).summary)
}
if(withLedger){
 for(const name of ['wardrobe-fingers','wardrobe-elbow','wardrobe-ledger']){
  const raw=cp.execFileSync(process.execPath,[name+'.cjs','--json','--city'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
  save(name+'.json',raw)
  const r=JSON.parse(raw)
  console.log(name,r.city?.count||r.drawn||r.summary?.all)
 }
}
if(withBedding){
 const raw=cp.execFileSync(process.execPath,['wardrobe-bedding.cjs','--json'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
 save('wardrobe-bedding.json',raw)
 console.log('Bedding',JSON.parse(raw).summary)
}
if(withInspection){
 const raw=cp.execFileSync(process.execPath,['wardrobe-inspection.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-inspection.json',raw)
 console.log('Inspection',JSON.parse(raw).counts)
}
if(withCarry){
 const raw=cp.execFileSync(process.execPath,['wardrobe-carry.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-carry.json',raw)
 console.log('Back slot',JSON.parse(raw).summary)
 for(const prior of [true,false]){
  const raw=cp.execFileSync(process.execPath,['wardrobe-contact.cjs','--json','--carry',...(prior?['--prior-back']:[])],{cwd:__dirname,encoding:'utf8'})
  save('wardrobe-carry-'+(prior?'before':'after')+'.json',raw)
  console.log('Carry contact',prior?'before':'after',JSON.parse(raw).stats.kago.groups)
 }
}
if(process.argv.includes('--lantern')){
 const raw=cp.execFileSync(process.execPath,['wardrobe-lantern.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-lantern.json',raw)
 console.log('Lantern',JSON.parse(raw).byAction)
}
if(withScalp){
 const raw=cp.execFileSync(process.execPath,['wardrobe-scalp.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-scalp.json',raw)
 console.log('Scalp',JSON.parse(raw).summary)
}
if(withExchange){
 const raw=cp.execFileSync(process.execPath,['wardrobe-exchange.cjs','--json'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
 save('wardrobe-exchange.json',raw)
 const {summary,swap,live}=JSON.parse(raw)
 console.log('Exchange',summary,swap,live.summary)
}
for(const script of ['wardrobe-check','wardrobe-contact','wardrobe-size','wardrobe-coverage','wardrobe-seams']){
 const raw=cp.execFileSync(process.execPath,[script+'.cjs','--json'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
 save(script+'.json',raw)
 const data=JSON.parse(raw)
 if(script==='wardrobe-coverage')for(const [id,s] of Object.entries(data.groups))console.log(id,s.misses+'/'+s.rays,s.byProbe)
 else if(script==='wardrobe-size')console.log({allBytes:data.allBytes,compactBytes:data.compactBytes,source:data.sourceBytes,levels:data.levels})
 else if(script==='wardrobe-check')console.log(data)
 else if(script==='wardrobe-seams')console.log(data.groups)
 else for(const [id,s] of Object.entries(data.stats))console.log(id,s.contactFrames+'/'+s.frames,s.edgeHits+'/'+s.edgeTests,Math.round(s.minHeight*1000),s.groups)
}
if(process.argv.includes('--p1')){
 const control=cp.execFileSync(process.execPath,['wardrobe-contact.cjs','--json','--only=kago,apron,tanner','--p1'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-contact-p1.json',control)
}
if(withShops){
 const trace=cp.execFileSync(process.execPath,['wardrobe-shops.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-shops.json',trace)
 console.log(JSON.parse(trace).summary)
 const sight=cp.execFileSync(process.execPath,['wardrobe-sight.cjs','--json'],{cwd:__dirname,encoding:'utf8'})
 save('wardrobe-sight.json',sight)
 console.log('Projected views',JSON.parse(sight).views)
}
if(process.argv.includes('--belt')){
 for(const variant of ['earlier','current']){
  const raw=cp.execFileSync(process.execPath,['wardrobe-belt.cjs','--json','--'+variant],{cwd:__dirname,encoding:'utf8'})
  save('wardrobe-belt-'+variant+'.json',raw)
  console.log('Waist overlap',variant,Object.values(JSON.parse(raw).groups).reduce((n,g)=>n+g.upperOverlap,0))
 }
}
if(process.argv.includes('--fold')){
 const raw=cp.execFileSync(process.execPath,['wardrobe-fold.cjs','--json'],{cwd:__dirname,encoding:'utf8',maxBuffer:8*1024*1024})
 save('wardrobe-fold.json',raw)
 const {before,after,stats}=JSON.parse(raw)
 console.log('Static sets',before.distinct,after.distinct,'peak',before.peak,after.peak,'below after correction',Object.values(stats).reduce((n,s)=>n+s.remaining,0))
}
for(const file of files)assert.equal(hash(file),hashes[file],'Source changed during capture: '+file)
console.log(folder)
