// Three rolls share a single authored bolt assembly. Match only its original
// broadcloth panels. Ties, cut ends and wooden shafts retain the original tint.
const boltTints=new Map([
 ['靛布',[0x263957,0x2d486d,0x45618a]],
 ['蓝染布',[0x285765,0x346d80,0x568397]],
 ['茜染布',[0x77342d,0x95372a,0xaa5943]],
 ['素绢',[0xb8a88f,0xcbbea3,0xded4bd]],
 ['细绢',[0x978376,0xc2a590,0xddd0b5]],
 ['细麻布',[0x857658,0x9e8763,0xb8a27b]],
 ['绢带',[0x936e45,0x784351,0xc99e69]]
])
export function boltLot(a,xfer){
 if(xfer)return xfer.item
 if(a.motion)return null
 if(a.carry)return a.cargo||a.yoke?.item
 if(a.purchaseItem)return a.purchaseItem
 if(!a.rank)return a.transferItem&&a.activity==='交接'?a.transferItem:a.biz?.showItem?.()||a.biz?.item
 return null
}
export function boltColors(v,item){
 const tint=boltTints.get(item)
 if(!tint||!(v instanceof Float32Array)||v.length%18)throw Error('Invalid bolt material')
 const bytes=new Uint8Array(v.length/6)
 const used=[0,0,0]
 for(let i=0;i<v.length;i+=18){
  const src=(Math.round(v[i+12]*255)<<16)|(Math.round(v[i+13]*255)<<8)|Math.round(v[i+14]*255)
  const panel=v[i+8]!==30?-1:src===0x355257?0:src===0x8d3b2c?1:src===0xc0af91?2:-1
  const c=panel<0?src:tint[panel]
  if(panel>=0)used[panel]++
  const k=i/6
  bytes[k]=c>>16;bytes[k+1]=c>>8;bytes[k+2]=c
 }
 if(!used.every(Boolean))throw Error('Roll layout changed')
 return bytes
}
