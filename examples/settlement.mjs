import {divideFrontage,partition,validateLots} from '@astra/engine/settlement'

const {lots,conflicts}=divideFrontage({id:'row',x:0,y:0,c:.8,s:.6,length:32,
  bay:2,choices:[2,3],seed:7,alley:1,eave:.4,depth:5,maxRise:.4,heightAt:x=>.02*x,
  reserved:[{id:'tree',x:1,y:4,w:1,d:1}]})
const built=validateLots(lots.map(l=>({...l,gap:1.6,offset:0,...partition(l,{gap:1.6})})))
console.log(JSON.stringify({built,conflicts},null,2))
