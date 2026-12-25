/* Height map maths for relief.ts, off the main thread so animations keep running. */

/** Two box blurs per axis: close to a gaussian, in floating point so slopes stay smooth. */
function blur(source: Float32Array, radius: number, size: number) {
  let from = source
  for (let pass = 0; pass < 4; pass++) {
    // Writing transposed makes the next pass run along the other axis.
    const to = new Float32Array(from.length)
    for (let row = 0; row < size; row++) {
      const start = row * size
      let sum = 0
      for (let i = -radius; i <= radius; i++) sum += from[start + Math.max(0, i)]
      for (let i = 0; i < size; i++) {
        to[i * size + row] = sum / (radius * 2 + 1)
        sum += from[start + Math.min(size - 1, i + radius + 1)] - from[start + Math.max(0, i - radius)]
      }
    }
    from = to
  }
  return from
}

onmessage = (e: MessageEvent<{ solid: Float32Array; lines: Float32Array; size: number }>) => {
  const { solid, lines, size } = e.data
  const cover = solid.map((v) => Math.min(1, v * 2.6))
  const dome = blur(cover, 13, size)
  const steps = blur(solid, 3, size)
  const ridges = blur(lines, 1, size)
  const height = dome.map((v, i) => 0.42 * v * v + 0.34 * steps[i] + 0.2 * ridges[i])
  const around = blur(height, 7, size)
  const texels = new Float32Array(size * size * 4)
  for (let i = 0; i < height.length; i++) {
    texels[i * 4] = height[i]
    texels[i * 4 + 1] = Math.max(cover[i], Math.min(1, lines[i]))
    texels[i * 4 + 2] = around[i]
    texels[i * 4 + 3] = ridges[i]
  }
  postMessage(texels, { transfer: [texels.buffer] })
}
