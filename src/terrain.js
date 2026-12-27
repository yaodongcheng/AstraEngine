// Z-up. Each cell uses the diagonal joining its east and north vertices.
// Rendering and foot placement share the same piecewise planar surface.
export function createHeightField({columns, rows, spacing=1, origin=[0,0], height}) {
  if (![columns,rows].every(n=>Number.isSafeInteger(n) && n>=2) ||
      columns*rows>0xffffffff/6 || !Number.isFinite(spacing) || spacing<=0 ||
      origin?.length!==2 || !Number.isFinite(origin[0]) || !Number.isFinite(origin[1]) ||
      typeof height!=='function') throw RangeError('Invalid height field')
  const x0=origin[0], y0=origin[1], positions=new Float32Array(columns*rows*3)
  const indices=new Uint32Array((columns-1)*(rows-1)*6)
  for(let j=0,k=0; j<rows; j++) for(let i=0; i<columns; i++) {
    const a=j*columns+i, p=3*a
    const x=positions[p]=Math.fround(x0+i*spacing), y=positions[p+1]=Math.fround(y0+j*spacing)
    if (!Number.isFinite(x) || !Number.isFinite(y) ||
        (i && x<=positions[p-3]) || (j && y<=positions[p-3*columns+1]))
      throw RangeError('Unrepresentable grid')
    const elevation=height(x,y)
    if (!Number.isFinite(elevation) || !Number.isFinite(Math.fround(elevation)))
      throw RangeError('Invalid elevation')
    positions[p+2]=elevation
    if (i+1<columns && j+1<rows) {
      indices[k++]=a; indices[k++]=a+1; indices[k++]=a+columns
      indices[k++]=a+columns; indices[k++]=a+1; indices[k++]=a+columns+1
    }
  }
  function cell(value,start,count,stride,offset) {
    // Correct for float32 rounding at a grid line, including the last edge.
    if (!Number.isFinite(value) || value<positions[offset] || value>positions[offset+(count-1)*stride]) return -1
    let i=Math.min(count-2,Math.max(0,Math.floor((value-start)/spacing)))
    if(i>0 && value<positions[offset+i*stride]) i--
    if(i<count-2 && value>positions[offset+(i+1)*stride]) i++
    return i
  }
  function heightAt(x,y) {
    const i=cell(x,x0,columns,3,0), j=cell(y,y0,rows,columns*3,1)
    if(i<0 || j<0) return undefined
    const a=(j*columns+i)*3, b=a+3, c=a+columns*3
    const u=(x-positions[a])/(positions[b]-positions[a])
    const v=(y-positions[a+1])/(positions[c+1]-positions[a+1])
    return u+v<=1 ? positions[a+2]*(1-u-v)+positions[b+2]*u+positions[c+2]*v :
      positions[c+5]*(u+v-1)+positions[b+2]*(1-v)+positions[c+2]*(1-u)
  }
  return {positions,indices,heightAt}
}
// Static Z-up triangle soup. Index once in mesh-local coordinates and share
// across placements. The caller selects floors and supplies a height ceiling.
export function createFloorSampler(triangles,{cell=1,maxRefs=1000000}={}){
  if(!Number.isFinite(cell)||cell<=0||!Number.isSafeInteger(maxRefs)||maxRefs<1)
    throw RangeError('floor grid')
  const rows=new Map()
  let refs=0
  function index(n){
    const i=Math.floor(n/cell)
    if(!Number.isSafeInteger(i))throw RangeError('floor coordinate')
    return i
  }
  for(const tri of triangles){
    if(tri.length!==9||!Array.from(tri).every(Number.isFinite))throw RangeError('triangle')
    const [x,y,z,x1,y1,z1,x2,y2,z2]=tri
    const a=x1-x,b=y1-y,c=x2-x,d=y2-y,det=a*d-b*c
    if(!det)continue
    const left=index(Math.min(x,x1,x2)),right=index(Math.max(x,x1,x2))
    const low=index(Math.min(y,y1,y2)),high=index(Math.max(y,y1,y2))
    refs+=(right-left+1)*(high-low+1)
    if(refs>maxRefs)throw RangeError('floor reference budget')
    const face={x,y,z,a,b,c,d,det,u:z1-z,v:z2-z}
    for(let i=left;i<=right;i++){
      if(!rows.has(i))rows.set(i,new Map())
      const row=rows.get(i)
      for(let j=low;j<=high;j++){
        if(!row.has(j))row.set(j,[])
        row.get(j).push(face)
      }
    }
  }
  return function floor(x,y,ceiling=Infinity){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!(Number.isFinite(ceiling)||ceiling===Infinity))
      throw RangeError('floor query')
    let top
    const i=index(x),j=index(y)
    for(const f of rows.get(i)?.get(j)??[]){
      const dx=x-f.x,dy=y-f.y
      const u=(f.d*dx-f.c*dy)/f.det,v=(f.a*dy-f.b*dx)/f.det
      if(u< -1e-9||v< -1e-9||u+v>1+1e-9)continue
      const h=f.z+u*f.u+v*f.v
      if(h<=ceiling&&(top===undefined||h>top))top=h
    }
    return top
  }
}
