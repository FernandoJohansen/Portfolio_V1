/*
 * Turns the line engravings into lit reliefs. Each drawing is rasterised once into a
 * height map; a fragment shader then shades it every frame under a moving light.
 */

/** Space around the drawing, in percent of its size, where its shadow can fall. */
export const MARGIN = 8
const SIZE = 512

/** Draw the engraving with the given style and return one channel, 0 to 1. */
async function raster(markup: string, style: string) {
  const box = `${-MARGIN} ${-MARGIN} ${100 + MARGIN * 2} ${100 + MARGIN * 2}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="${box}" preserveAspectRatio="none"><style>${style}</style>${markup}</svg>`
  const image = new Image()
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('2d canvas unavailable')
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.drawImage(image, 0, 0)
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE)
  return Float32Array.from({ length: SIZE * SIZE }, (_, i) => data[i * 4] / 255)
}

const maps = new Map<string, Promise<Float32Array>>()

/** Texels are: height, coverage, surrounding height (for occlusion), raised lines. */
async function buildMap(markup: string) {
  const solid = await raster(markup, '*{fill:none;stroke:none}.body{fill:#fff;fill-opacity:.42}')
  const lines = await raster(
    markup,
    '*{fill:none;stroke:#fff;stroke-width:.75}.fine{stroke-width:.4;stroke-opacity:.7}.bough{stroke-width:1.5}.body{stroke:none}',
  )
  return new Promise<Float32Array>((resolve, reject) => {
    const worker = new Worker(new URL('./relief.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<Float32Array>) => {
      resolve(e.data)
      worker.terminate()
    }
    worker.onerror = () => {
      reject(new Error('Relief worker failed'))
      worker.terminate()
    }
    worker.postMessage({ solid, lines, size: SIZE }, [solid.buffer, lines.buffer])
  })
}

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1. - p.y);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D map;
uniform float aspect;
uniform float power;
uniform vec3 light;
uniform vec4 star;
uniform vec3 tint;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float surface(vec2 p) {
  vec2 q = vec2(p.x * aspect, p.y);
  return texture(map, p).r + (grain(q * 90.) + grain(q * 210.) * .5) * .006;
}
/* How much of the light at a point survives the relief standing in its way. */
float visibility(vec2 p, float h, vec2 to, float rise) {
  float blocked = 0.;
  float jitter = hash(gl_FragCoord.xy);
  for (int i = 0; i < 16; i++) {
    float t = (float(i) + .3 + jitter * .7) / 16. * .2;
    vec2 at = p + vec2(to.x / aspect, to.y) * t;
    float over = texture(map, at).r * .3 - (h * .3 + t * rise) - .004;
    // Softer and fainter the further the shadow falls.
    blocked = max(blocked, over / (t * .5 + .012) * (1. - t / .2));
  }
  return 1. - clamp(blocked, 0., 1.);
}
void main() {
  vec4 m = texture(map, uv);
  const float e = 1.4 / 512.;
  vec3 normal = normalize(vec3(
    (surface(uv - vec2(e, 0)) - surface(uv + vec2(e, 0))) / aspect,
    surface(uv - vec2(0, e)) - surface(uv + vec2(0, e)),
    .042));
  vec2 q = vec2(uv.x * aspect, uv.y);

  vec3 toLight = vec3(light.xy - q, light.z);
  float away = length(toLight.xy);
  vec3 l = normalize(toLight);
  float seen = visibility(uv, m.r, toLight.xy / max(away, .001), light.z / max(away, .05));
  float reach = 1. / (1. + 2.6 * dot(toLight, toLight));
  float diffuse = max(dot(normal, l), 0.);
  float shine = pow(max(dot(normal, normalize(l + vec3(0, 0, 1))), 0.), 38.);
  float hollow = clamp(1. - (m.b - m.r) * 3.2, .35, 1.15);

  vec3 toStar = vec3(star.xy - q, .1);
  float starReach = star.w / (1. + 34. * dot(toStar, toStar));
  float starLight = max(dot(normal, normalize(toStar)), 0.) * starReach;

  vec3 stone = mix(tint, vec3(.8, .86, .9), .34);
  vec3 lit = stone * hollow * (.13 + 1.15 * diffuse * seen * reach);
  lit += vec3(1., .96, .88) * shine * seen * reach * .55;
  lit += vec3(1., .86, .62) * starLight * .95;
  lit += stone * m.a * .16;

  float body = m.g * power;
  vec2 edge = smoothstep(vec2(0), vec2(.09), uv) * smoothstep(vec2(0), vec2(.09), 1. - uv);
  float shadow = (1. - m.g) * (1. - seen) * .5 * edge.x * edge.y * power;
  float opacity = body * .8 + shadow;
  color = vec4(lit * body, opacity);
}`

async function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  // Where supported, wait for the driver without blocking the page.
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    await new Promise((resolve) => setTimeout(resolve, 16))
  }
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program
  console.warn('Relief shader failed:', gl.getProgramInfoLog(program))
  return null
}

export interface ReliefState {
  active: boolean
  /** Selected star in percent of the drawing, which then gives off light of its own. */
  star: { x: number; y: number } | null
}

/** Where a drawing coordinate (0 to 100) falls in the padded canvas (0 to 1). */
const place = (v: number) => (v + MARGIN) / (100 + MARGIN * 2)

/** Start lighting a drawing inside `host`. Does nothing where WebGL 2 is missing. */
export function startRelief(
  host: HTMLElement,
  id: string,
  markup: string,
  glow: string,
  state: { current: ReliefState },
) {
  let frame = 0
  let stopped = false
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: 0, y: 0, at: -1e9 }
  const onPointer = (e: PointerEvent) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.at = performance.now()
  }

  const run = async (texels: Float32Array) => {
    if (stopped || !gl) return
    const program = await compile(gl)
    if (stopped || !program) return
    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SIZE, SIZE, 0, gl.RGBA, gl.FLOAT, texels)
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, key, value)
    }
    const at = (name: string) => gl.getUniformLocation(program, name)
    const u = { aspect: at('aspect'), power: at('power'), light: at('light'), star: at('star') }
    const rgb = glow.split(' ').map((c) => Number(c) / 255)
    const peak = Math.max(...rgb)
    gl.uniform3f(at('tint'), rgb[0] / peak, rgb[1] / peak, rgb[2] / peak)
    host.append(canvas)
    host.parentElement?.classList.add('lit-up')

    const light = { x: 0.3, y: 0.1 }
    const star = { x: 0.5, y: 0.5, power: 0 }
    let power = 0
    let last = 0
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      const dt = Math.min(50, time - last)
      last = time
      const { active, star: picked } = state.current
      power += ((active ? 1 : 0) - power) * (1 - Math.exp(-dt / (active ? 650 : 220)))
      if (!active && power < 0.01) return

      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height) return
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(650000 / (width * height)))
      const w = Math.round(width * scale)
      const h = Math.round(height * scale)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
      const aspect = width / height

      // The light follows the pointer; left alone, it circles the drawing.
      const orbit = still.matches ? 3.9 : time * 0.00055
      let x = 0.5 + Math.cos(orbit) * 0.42
      let y = 0.42 + Math.sin(orbit * 1.3) * 0.36
      if (time - pointer.at < 4000 && !still.matches) {
        const box = host.getBoundingClientRect()
        x = Math.max(-0.3, Math.min(1.3, (pointer.x - box.left) / box.width))
        y = Math.max(-0.3, Math.min(1.3, (pointer.y - box.top) / box.height))
      }
      const follow = still.matches ? 1 : 1 - Math.exp(-dt / 170)
      light.x += (x - light.x) * follow
      light.y += (y - light.y) * follow
      if (picked) {
        star.x = place(picked.x)
        star.y = place(picked.y)
      }
      star.power += ((picked ? 1 : 0) - star.power) * (1 - Math.exp(-dt / 260))

      // A slight flicker, like a torch.
      const flicker = still.matches ? 1 : 1 + 0.05 * Math.sin(time * 0.011) * Math.sin(time * 0.0047)
      gl.uniform1f(u.aspect, aspect)
      gl.uniform1f(u.power, power)
      gl.uniform3f(u.light, light.x * aspect, light.y, 0.24 * flicker)
      gl.uniform4f(u.star, star.x * aspect, star.y, 0, star.power * (0.9 + 0.1 * Math.sin(time * 0.003)))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    window.addEventListener('pointermove', onPointer)
    window.addEventListener('pointerdown', onPointer)
    frame = requestAnimationFrame(draw)
  }

  if (gl) {
    let map = maps.get(id)
    if (!map) {
      map = buildMap(markup)
      maps.set(id, map)
    }
    map.then(run, () => {
      // No height map: the plain engraving stays visible.
      maps.delete(id)
    })
  }
  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerdown', onPointer)
    host.parentElement?.classList.remove('lit-up')
    canvas.remove()
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
