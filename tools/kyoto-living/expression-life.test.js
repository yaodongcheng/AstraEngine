import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('prayer lowers eyelids and gaze, uses quiet mouth movement only during recitation',()=>{
 const prayerFace=Function(fs.readFileSync(new URL('expression-life.js',import.meta.url),'utf8')+';return prayerFace')()
 const f={near:true,gain:1,gaze:[.4,.2],weights:[.5,.51,.34,0],blink:.02,jaw:0,tilt:.05}
 const before=structuredClone(f)
 prayerFace(f,{chant:0,eyes:0,voice:.9})
 assert.deepEqual(f,before)
 prayerFace(f,{chant:1,voice:.6,eyes:.83})
 assert(f.jaw>.19&&f.jaw<.32&&f.gaze[1]<0&&f.blink===.83)
 prayerFace(f,{bow:1,voice:.96})
 assert.equal(f.jaw,0)
 f.near=false
 const off=structuredClone(f)
 prayerFace(f,{chant:1,voice:.95})
 assert.deepEqual(f,off)
})
const {speechBeats,spokenPose,socialFace}=Function(fs.readFileSync(new URL('expression-life.js',import.meta.url),'utf8')+';return {speechBeats,spokenPose,socialFace}')()
test('speech lengths, breath groups, syllable closure and bounded short turns',()=>{
 const a=speechBeats('米铺。',5),b=speechBeats('米，铺。',5)
 assert(b.end>a.end+.13)
 const s=speechBeats('米，铺。你走到哪儿了？',9,1.6)
 assert(s.end<=1.6)
 assert.deepEqual(spokenPose(a,.072),[0,0])
 assert.deepEqual(spokenPose(a,1.8),[0,0])
 assert(spokenPose(a,.184)[0]>.23)
 assert.notEqual(s.end,a.end)
})
const f=()=>({near:true,weights:[0,0,0,0],gain:1,nod:0,tilt:0,gaze:[0,0],jaw:.78})
const eye=[0,1,1.62]
test('waiting, another speaker, nearby alarm and culling',()=>{
 const a={id:8,uid:'R8',activity:'交谈',strength:0,chatUntil:3,partner:'R9',speech:1.9}
 const b={id:9,uid:'R9',z:0,height:1}
 const sim={clock:0,mode:'life',byId:new Map([['R9',b]]),encounters:{actions:{overhear:()=>({speaker:b,text:'等我一会。'})}}}
 let state=f()
 socialFace(a,state,sim,eye,1.54)
 assert.equal(state.jaw,0);assert.equal(a.cue.emotion,'倾听')
 a.activity='避火';sim.clock=4
 for(let i=0;i<20;i++){sim.clock+=1/60;state=f();socialFace(a,state,sim,eye,1.54)}
 assert.equal(a.cue.emotion,'受惊');assert.equal(state.weights[0],0);assert(state.weights[1]>.8)
 state.near=false;socialFace(a,state,sim,eye,1.54)
 assert.equal(a.cue,null)
})
