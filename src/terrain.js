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
