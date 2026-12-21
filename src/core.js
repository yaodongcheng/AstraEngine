/** Z-up, radians for orbit, degrees for sun. Matrices are column-major. */
export function orbitCamera({ center, yaw, pitch, radius, focal, aspect, near = .12, far = 940, frame = 16 / 9 }) {
  if (![...center, yaw, pitch, radius, focal, aspect, near, far, frame].every(Number.isFinite)
      || center.length !== 3 || Math.min(radius, focal, aspect, near, frame) <= 0 || far <= near)
    throw new RangeError('Invalid orbit or frustum')
  const t = Math.cos(pitch), h = Math.sin(pitch), u = Math.cos(yaw), v = Math.sin(yaw)
  const back = [u*t, v*t, h], right = [-v,u,0], up = [-u*h,-v*h,t]
  const position = center.map((x,j) => x + radius * back[j])
  const sx = focal / 18 * Math.min(1, frame / aspect), sy = sx * aspect
  const f = (far + near) / (far - near), g = -2*far*near / (far-near)
  const dot = a => a.reduce((s,x,i) => s+x*position[i], 0)
  const matrix = []
  for (let j=0; j<3; j++) matrix.push(right[j]*sx, up[j]*sy, -f*back[j], -back[j])
  matrix.push(-dot(right)*sx, -dot(up)*sy, f*dot(back)+g, dot(back))
  return { matrix, position, right, up }
}

export function sunDirection(azimuth, elevation) {
  if (![azimuth, elevation].every(Number.isFinite)) throw new RangeError('Invalid sun direction')
  const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180
  return [Math.sin(a)*Math.cos(e), -Math.cos(a)*Math.cos(e), Math.sin(e)]
}

/** One-shot invalidation. A frame may request its successor. Dispose cancels pending work. */
export function frameLoop(render, scheduler = globalThis) {
  let pending = null, disposed = false
  function request() {
    if (!disposed && pending === null) pending = scheduler.requestAnimationFrame(time => {
      pending = null
      if (!disposed) render(time)
    })
  }
  function dispose() {
    disposed = true
    if (pending !== null) scheduler.cancelAnimationFrame(pending)
    pending = null
  }
  return { request, dispose, get pending() { return pending !== null } }
}
