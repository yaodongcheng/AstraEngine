// Z up, metres. Each caller owns its field. The same bytes can feed an R8 texture.
// Terrain supplies local depths after slope, drainage and shelter are applied.
export function contactField({width, height, cell, compression}) {
  if (![width,height].every(n=>Number.isSafeInteger(n) && n>0) ||
      !Number.isFinite(cell) || cell<=0 || !Number.isFinite(compression) ||
      compression<0 || compression>1) throw RangeError('Invalid surface')
  const bytes = new Uint8Array(width*height)
  function sample({x,y,ground,snow,water}) {
    if (![x,y,ground,snow,water].every(Number.isFinite) || snow<0 || water<0)
      throw RangeError('Invalid surface sample')
    const i=Math.floor(x/cell), j=Math.floor(y/cell)
    const packed=i>=0 && j>=0 && i<width && j<height ? bytes[j*width+i]/255 : 0
    const loose=snow*(1-compression*packed)
    return {ground, loose, surface:ground+Math.max(loose,water)}
  }
  // Stamp an oriented ellipse at cell centres. Repeated pressure saturates.
  function press({x,y}, {angle,along,across,strength}) {
    if (![x,y,angle,along,across,strength].every(Number.isFinite) ||
        along<=0 || across<=0 || strength<0 || strength>1) throw RangeError('Invalid stamp')
    const c=Math.cos(angle), s=Math.sin(angle), r=Math.max(along,across)
    const right=Math.min(width-1,Math.floor((x+r)/cell))
    const top=Math.min(height-1,Math.floor((y+r)/cell))
    for (let j=Math.max(0,Math.floor((y-r)/cell)); j<=top; j++) {
      for (let i=Math.max(0,Math.floor((x-r)/cell)); i<=right; i++) {
        const dx=(i+.5)*cell-x, dy=(j+.5)*cell-y
        const q=((dx*c+dy*s)/along)**2+((dy*c-dx*s)/across)**2
        if (q>=1) continue
        const k=j*width+i
        bytes[k]+=Math.round((255-bytes[k])*strength*(1-q))
      }
    }
  }
  return {bytes, sample, press, clear(){ bytes.fill(0) }}
}

// Call once per animation contact, after advancing the authoritative simulation.
// Capture the undisturbed surface for the burst. Effects never own terrain state.
export function footContact(field, point, sole, fx, bursts) {
  const {loose,surface}=field.sample(point)
  if (point.snow>0) field.press(point,sole)
  const kind=loose>point.water ? 'snow' : point.water>0 ? 'water' : 'dry'
  if (fx && kind!=='dry') fx.spawn(bursts[kind],[point.x,point.y,surface])
  return kind
}
