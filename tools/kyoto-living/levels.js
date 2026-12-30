// Re-index the exact authored panels. Keep the final row/column of every
// UV island and every joint boundary. Face landmarks retain their vertex IDs.
export function panelLevels(v,i,stride,pieces){
 const levels=[i,[],[],[]]
 function patch(start,columns,rows,part,no,flip=false){
  for(let lod=1;lod<=3;lod++){
   const list=levels[lod]
   const fine=part===10||part===13
   if(fine&&(lod===3||no%[1,3,9][lod]))continue
   if(part===11&&no>=70&&lod>1&&no%[1,1,2,5][lod])continue
   const sx=Math.min(Math.max(1,Math.floor((columns-1)/(fine?1:3))),[1,2,4,7][lod])
   const sy=Math.min(rows-1,[1,2,4,7][lod])
   for(let y=0;y<rows-1;y+=sy){
    const r=start+y*columns,b=start+Math.min(rows-1,y+sy)*columns
    for(let x=0;x<columns-1;x+=sx){
     const e=Math.min(columns-1,x+sx)
     if(flip)list.push(r+x,b+x,b+e,b+e,r+e,r+x)
     else list.push(r+x,r+e,b+e,b+e,b+x,r+x)
    }
   }
  }
 }
 if(stride===12){
  for(const {base,count,first,triangles,name} of pieces){
   const cols=i[first+2]-base-1,rows=count/cols
   if(!Number.isInteger(rows)||triangles!==2*(cols-1)*(rows-1))throw Error('Cloth grid '+name)
   patch(base,cols,rows,0,0)
  }
 }else{
  let offset=0,last=-1,no=0
  while(offset<i.length&&v[i[offset]*stride+8]<14){
   const start=i[offset],part=v[start*stride+8]
   if(last!==part){last=part;no=0}
   const cols=i[offset+1]-start
   let end=offset,high=start
   while(end<i.length&&Math.min(i[end],i[end+1],i[end+2])<=high){
    high=Math.max(high,i[end],i[end+1],i[end+2]);end+=3
   }
   const n=high+1-start
   const rows=n/cols
   if(cols<2||!Number.isInteger(rows)||rows<2)throw Error('Hair island '+[part,no,cols,rows])
   patch(start,cols,rows,part,no++,true)
   if(end-offset!==6*(cols-1)*(rows-1))throw Error('Non rectangular hair island')
   offset=end
  }
  for(let k=offset;k<i.length;k+=3){
   const part=v[i[k]*stride+8]
   for(let j=1;j<=3;j++)if(!(j>1&&part===18))levels[j].push(i[k],i[k+1],i[k+2])
  }
 }
 return levels.map((a,j)=>j?new Uint32Array(a):a)
}
