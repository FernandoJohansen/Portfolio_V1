import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/*
 * Solid versions of the project emblems. One renderer is shared by every project and
 * its canvas moves to whichever emblem is on screen. Loaded on demand by Emblem.tsx.
 */

type Model = { root: THREE.Object3D; update?: (seconds: number) => void }

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)

/** Mottled grey texture that breaks up reflections like hand-worked metal. */
function hammered() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 700; i++) {
      const [x, y, r] = [Math.random() * size, Math.random() * size, 2 + Math.random() * 7]
      const dent = ctx.createRadialGradient(x, y, 0, x, y, r)
      dent.addColorStop(0, Math.random() > 0.5 ? 'rgb(255 255 255 / 0.16)' : 'rgb(0 0 0 / 0.16)')
      dent.addColorStop(1, 'transparent')
      ctx.fillStyle = dent
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

/** One cool grey for everything: the parts differ only in how light they are. */
function createMaterials() {
  const bumpMap = hammered()
  const metal = (color: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, bumpMap, bumpScale: 0.7 })
  return {
    pale: metal(0xe2e6e9, 0.3),
    steel: metal(0x9ba1a6, 0.26),
    iron: metal(0x565a5e, 0.46),
    wood: new THREE.MeshStandardMaterial({ color: 0x74787c, roughness: 0.75, bumpMap }),
    /** Cut stone lit from inside. */
    gem: (glow = 0.12) =>
      new THREE.MeshPhysicalMaterial({
        color: 0x9da3a8,
        emissive: 0xdfe5e9,
        emissiveIntensity: glow,
        roughness: 0.12,
        clearcoat: 1,
        flatShading: true,
      }),
    glass: (color: number, opacity: number) =>
      new THREE.MeshPhysicalMaterial({
        color,
        opacity,
        transparent: true,
        roughness: 0.06,
        clearcoat: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
  }
}
type Materials = ReturnType<typeof createMaterials>

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, at = V(0, 0)) {
  const m = new THREE.Mesh(geometry, material)
  m.position.copy(at)
  return m
}
function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const m = mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 14), material)
  m.position.copy(a).lerp(b, 0.5)
  m.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize())
  return m
}
const ring = (radius: number, thickness: number, material: THREE.Material, at?: THREE.Vector3) =>
  mesh(new THREE.TorusGeometry(radius, thickness, 18, 72), material, at)
const ball = (radius: number, material: THREE.Material, at?: THREE.Vector3) =>
  mesh(new THREE.SphereGeometry(radius, 28, 20), material, at)

/** Metal frame along the edges of a polyhedron, with a joint on every corner. */
function frame(
  shape: THREE.BufferGeometry,
  bars: THREE.Material,
  joints: THREE.Material,
  thickness: number,
) {
  const group = new THREE.Group()
  const p = new THREE.EdgesGeometry(shape).getAttribute('position')
  const corners = new Map<string, THREE.Vector3>()
  for (let i = 0; i < p.count; i += 2) {
    const [a, b] = [i, i + 1].map((k) => new THREE.Vector3().fromBufferAttribute(p, k))
    group.add(rod(a, b, thickness, bars))
    for (const v of [a, b]) corners.set(v.toArray().map((n) => n.toFixed(2)).join(), v)
  }
  for (const v of corners.values()) group.add(ball(thickness * 2.1, joints, v))
  return group
}

/** A few characters, to be drawn on a sprite so they always face the viewer. */
function textLabel(text: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#fff'
    ctx.font = '700 58px ui-monospace, Consolas, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 48, 34, 94)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Bytes streaming from the centre out through the eight faces of an octahedron. */
function byteStream() {
  const PER_FACE = 5
  const group = new THREE.Group()
  // The start of an Ethernet frame carrying IPv4.
  const labels = ['08', '00', '45', '3C', '1F', 'A6', '40', '06', 'C0', 'A8', '01', 'FF'].map(textLabel)
  const bytes = Array.from({ length: 8 * PER_FACE }, (_, i) => {
    const face = i % 8
    const lane = Math.floor(i / 8)
    const material = new THREE.SpriteMaterial({ color: 0xe8ecef, transparent: true, depthWrite: false })
    const sprite = new THREE.Sprite(material)
    // Fan out a little around the middle of the face.
    const turn = i * 2.4
    const to = V(
      (face & 1 ? 1 : -1) + Math.cos(turn) * 0.38,
      (face & 2 ? 1 : -1) + Math.sin(turn) * 0.38,
      (face & 4 ? 1 : -1) + Math.sin(turn * 1.7) * 0.38,
    ).normalize()
    group.add(sprite)
    return { sprite, material, to, shift: lane / PER_FACE + face * 0.137 }
  })
  const update = (t: number) =>
    bytes.forEach(({ sprite, material, to, shift }, i) => {
      const trip = t * 0.24 + shift
      const k = trip % 1
      // A different byte leaves on every trip.
      material.map = labels[(i * 5 + Math.floor(trip)) % labels.length]
      material.opacity = Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.6)
      sprite.position.copy(to).multiplyScalar(0.3 + k * 1.2)
      const size = 0.09 + k * 0.08
      sprite.scale.set(size * 1.5, size, 1)
    })
  update(0)
  return { group, update }
}

/** Files around the eye: name and corner. */
const LOGS = [
  ['auth.log', -1, 1],
  ['nginx.log', 1, 1],
  ['dns.log', -1, -1],
  ['sshd.log', 1, -1],
] as const
/** How far the eye turns, across and up, to look at a file in a corner. */
const LOOK = [0.9, 0.7]

/** Scent rising from the reeds in wavy threads, made of pieces of code. */
function codeScent() {
  const THREADS = 4
  const PER_THREAD = 11
  const BOTTOM = 0.36
  const RISE = 1.14
  const group = new THREE.Group()
  const labels = ['{', '</>', '=>', ';', '( )', '&&', '#', '}', '[ ]', '==', '$', '/*', '<', '::', '1', '0', '*/'].map(textLabel)
  const pieces = Array.from({ length: THREADS * PER_THREAD }, (_, i) => {
    const thread = i % THREADS
    const material = new THREE.SpriteMaterial({ color: 0xe8ecef, transparent: true, depthWrite: false })
    const sprite = new THREE.Sprite(material)
    group.add(sprite)
    return { sprite, material, thread, shift: Math.floor(i / THREADS) / PER_THREAD + thread * 0.023 }
  })
  const update = (t: number) =>
    pieces.forEach(({ sprite, material, thread, shift }, i) => {
      const trip = t * 0.11 + shift
      const k = trip % 1
      material.map = labels[(i * 5 + Math.floor(trip) * 3) % labels.length]
      material.opacity = Math.min(1, k * 7) * (1 - k) ** 0.8
      // Threads leave the reeds close together, then curl wider as they thin out.
      const around = (thread / THREADS) * Math.PI * 2 + 0.6
      const curl = k * 6.5 - t * 0.7 + thread * 1.9
      const wide = 0.03 + k * 0.2
      const out = 0.2 + k * 0.22
      sprite.position.set(
        Math.cos(around) * out + Math.sin(curl) * wide,
        BOTTOM + k * RISE,
        Math.sin(around) * out + Math.cos(curl) * wide,
      )
      const size = 0.12 + k * 0.07
      sprite.scale.set(size * 1.5, size, 1)
    })
  update(0)
  return { group, update }
}

/** What gets noted down in the meeting, in both languages of the page. */
const NOTES = [
  ['prazo', 'deadline'],
  ['decisão', 'decision'],
  ['cliente', 'client'],
  ['risco', 'risk'],
  ['entrega', 'delivery'],
  ['tarefa', 'task'],
]

/** One word as wide as it needs to be; `marked` puts it dark on a pale label. */
function wordLabel(text: string, marked = false) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font = '700 58px ui-monospace, Consolas, monospace'
  if (ctx) ctx.font = font
  canvas.width = Math.ceil(ctx?.measureText(text).width ?? 200) + 44
  canvas.height = 84
  if (ctx) {
    ctx.fillStyle = '#fff'
    if (marked) {
      ctx.beginPath()
      ctx.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 14)
      ctx.fill()
      ctx.fillStyle = '#11151a'
    }
    // Resizing the canvas has cleared the font.
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, canvas.width / 2, 44)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return { map, aspect: canvas.width / canvas.height }
}

/** Rows of "bla bla bla"; now and then a real word lights up and drops to the bottom. */
function chatter() {
  const ROWS = [0.6, 0.34, 0.08, -0.18]
  const PER_ROW = 5
  const STEP = 0.5
  const SPAN = PER_ROW * STEP
  const HEIGHT = 0.25
  const EVERY = 4.2
  const { smoothstep, lerp, euclideanModulo } = THREE.MathUtils
  const group = new THREE.Group()
  const add = (label: ReturnType<typeof wordLabel>) => {
    const material = new THREE.SpriteMaterial({
      map: label.map,
      color: 0xe8ecef,
      transparent: true,
      depthWrite: false,
    })
    const sprite = new THREE.Sprite(material)
    group.add(sprite)
    return { sprite, material, aspect: label.aspect }
  }
  const bla = wordLabel('bla')
  const words = Array.from({ length: ROWS.length * PER_ROW }, (_, i) => ({ ...add(bla), row: i % ROWS.length, slot: Math.floor(i / ROWS.length) }))
  const notes = NOTES.map((pair) => pair.map((text) => ({ plain: add(wordLabel(text)), marked: add(wordLabel(text, true)) })))

  const speed = (row: number) => 0.2 + (row % 3) * 0.05
  const place = (row: number, slot: number, t: number) =>
    euclideanModulo(slot * STEP + row * 0.21 - t * speed(row), SPAN) - SPAN / 2

  const update = (seconds: number) => {
    // Starts with a word already noted, which is also what reduced motion shows.
    const t = seconds + 2.4
    const round = Math.floor(t / EVERY)
    const k = t - round * EVERY
    // The word replaces whichever "bla" is just right of the middle when the round starts.
    const row = (round * 3 + 1) % ROWS.length
    let slot = 0
    for (let i = 1; i < PER_ROW; i++) {
      const off = (n: number) => Math.abs(place(row, n, round * EVERY) - 0.2)
      if (off(i) < off(slot)) slot = i
    }
    const spoken = smoothstep(k, 0.1, 0.4)
    const pull = smoothstep(k, 1, 1.7)
    const leave = smoothstep(k, EVERY - 0.45, EVERY)
    const from = place(row, slot, round * EVERY) - k * speed(row)

    const lang = document.documentElement.lang.startsWith('pt') ? 0 : 1
    const chosen = notes[round % notes.length][lang]
    for (const { plain, marked } of notes.flat()) plain.sprite.visible = marked.sprite.visible = false
    const x = lerp(from, 0, pull)
    const y = lerp(ROWS[row], -0.56, pull)
    const size = lerp(HEIGHT, 0.32, pull) * (1 + 0.12 * Math.sin(spoken * Math.PI))
    // First just said, then marked, then pulled down.
    const mark = smoothstep(k, 0.55, 0.85)
    for (const [part, opacity] of [[chosen.plain, spoken * (1 - mark)], [chosen.marked, mark * (1 - leave)]] as const) {
      part.sprite.visible = opacity > 0
      part.material.opacity = opacity
      part.sprite.position.set(x, y, 0.02)
      part.sprite.scale.set(size * part.aspect, size, 1)
    }

    const half = (HEIGHT * chosen.plain.aspect) / 2
    for (const word of words) {
      const at = place(word.row, word.slot, t)
      const top = ROWS[word.row]
      // Fade before reaching the ring.
      const edge = smoothstep(Math.sqrt(0.92 - top * top) - Math.abs(at), 0.1, 0.36)
      // Make room for the word while it is still in this row.
      const near = word.row === row ? 1 - smoothstep(Math.abs(at - from), half + 0.1, half + 0.24) : 0
      const room = 1 - near * spoken * (1 - smoothstep(k, 1.3, 2))
      const voice = 0.5 + 0.2 * Math.sin(t * 5 - word.slot * 1.3 + word.row * 2.1)
      word.material.opacity = edge * room * voice
      word.sprite.position.set(at, top + Math.sin(t * 4 + word.slot * 1.7 + word.row) * 0.014, 0)
      word.sprite.scale.set(HEIGHT * word.aspect, HEIGHT, 1)
    }
  }
  update(0)
  return { group, update }
}

/** Where the eye looks: corner (0 is ahead), seconds to get there, seconds it stays. */
const GLANCES = [
  [-1, 1, 0.14, 0.9],
  [-1, -1, 0.12, 0.6],
  [1, -1, 0.2, 0.9],
  [1, 1, 0.12, 0.7],
  // Slowly back along the top, as if comparing the two files.
  [-1, 1, 1.4, 0.4],
  [1, -1, 0.18, 0.8],
  [0, 0, 0.14, 0.9],
].map(([x, y, move, stay]) => [x * LOOK[0], y * LOOK[1], move, stay])
const ROUND = GLANCES.reduce((sum, [, , move, stay]) => sum + move + stay, 0)

/** Quick jumps with pauses in between, the way an eye searches. Starts looking ahead. */
function gaze(t: number) {
  let left = t % ROUND
  let from = GLANCES[GLANCES.length - 1]
  for (const to of GLANCES) {
    const [, , move, stay] = to
    if (left < move + stay) {
      const k = THREE.MathUtils.smoothstep(left, 0, move)
      return { x: from[0] + (to[0] - from[0]) * k, y: from[1] + (to[1] - from[1]) * k }
    }
    left -= move + stay
    from = to
  }
  return { x: from[0], y: from[1] }
}

/** A sheet of paper with the file name under it. */
function fileLabel(name: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 200
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.strokeStyle = ctx.fillStyle = '#fff'
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    // Page with a folded corner and lines of text.
    ctx.stroke(new Path2D('M118 8H178L202 32V122H118ZM178 8V32H202'))
    ctx.stroke(new Path2D('M134 52H186M134 70H172M134 88H186M134 106H160'))
    ctx.font = '700 54px ui-monospace, Consolas, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, 160, 166, 312)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Log files floating around the eye. The one being looked at lights up. */
function logFiles() {
  const group = new THREE.Group()
  const files = LOGS.map(([name, x, y]) => {
    const material = new THREE.SpriteMaterial({
      map: fileLabel(name),
      color: 0xe8ecef,
      transparent: true,
      depthWrite: false,
    })
    const sprite = new THREE.Sprite(material)
    group.add(sprite)
    return { sprite, material, x, y }
  })
  const update = (t: number, look: { x: number; y: number }) =>
    files.forEach(({ sprite, material, x, y }, i) => {
      const off = Math.hypot(look.x - x * LOOK[0], look.y - y * LOOK[1])
      const seen = 1 - THREE.MathUtils.smoothstep(off, 0.1, 0.7)
      material.opacity = 0.42 + 0.58 * seen
      const size = 0.44 * (1 + 0.16 * seen)
      sprite.scale.set(size * 1.6, size, 1)
      // The lower ones sit closer so they clear the title when they swing to the front.
      sprite.position.set(x * 1.13, (y > 0 ? 1.08 : -0.84) + Math.sin(t * 1.2 + i * 1.7) * 0.03, 0)
    })
  return { group, update }
}

const builders: Record<string, (m: Materials) => Model> = {
  /** A watching eye, searching through log files. */
  'soc-copilot': (m) => {
    const root = new THREE.Group()
    const lid = (k: number) => {
      const pts = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2
        return V(Math.cos(a) * 1.16 * k, Math.sin(a) * (0.35 + 0.29 * Math.abs(Math.sin(a))) * k)
      })
      return new THREE.CatmullRomCurve3(pts, true)
    }
    root.add(mesh(new THREE.TubeGeometry(lid(1), 160, 0.065, 14, true), m.pale))
    root.add(mesh(new THREE.TubeGeometry(lid(0.86), 160, 0.025, 10, true), m.steel))
    const logs = logFiles()
    root.add(logs.group)
    const RADIUS = 0.52
    const eyeball = new THREE.Group()
    eyeball.add(ball(RADIUS, m.iron))
    root.add(eyeball)
    /** Depth of the eyeball's surface at a distance from the middle of the iris. */
    const depth = (r: number) => Math.sqrt(RADIUS * RADIUS - r * r)
    const faces: THREE.Group[] = []
    const pupils: THREE.Object3D[] = []
    // The same eye on both faces, so it reads from any side.
    for (let n = 0; n < 2; n++) {
      const face = new THREE.Group()
      face.rotation.order = 'YXZ'
      face.add(ring(0.35, 0.035, m.pale, V(0, 0, depth(0.35))))
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2
        const at = (r: number) => V(Math.cos(a) * r, Math.sin(a) * r, depth(r) + 0.01)
        face.add(rod(at(0.2), at(i % 2 ? 0.33 : 0.29), 0.011, m.steel))
      }
      const pupil = mesh(new THREE.OctahedronGeometry(0.17), m.gem(), V(0, 0, RADIUS))
      pupil.scale.set(0.75, 1.15, 0.6)
      pupils.push(pupil)
      face.add(pupil)
      faces.push(face)
      eyeball.add(face)
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.PI / 18
      if (Math.abs(Math.sin(a)) < 0.3) continue
      const long = i % 2 ? 0.2 : 0.34
      const spike = mesh(new THREE.ConeGeometry(0.042, long, 8), m.pale)
      spike.position.set(Math.cos(a) * 1.02, Math.sin(a) * 0.8 + Math.sign(Math.sin(a)) * long * 0.4, 0)
      spike.rotation.z = a - Math.PI / 2
      root.add(spike)
    }
    return {
      root,
      update: (t) => {
        const look = gaze(t)
        const { x, y } = look
        logs.update(t, look)
        eyeball.position.set(x * 0.2, y * 0.05, 0)
        // Both faces look towards the same point of the room, so it works from behind too.
        faces.forEach((face, i) => face.rotation.set(-y * 0.6, i ? Math.PI - x * 0.55 : x * 0.55, 0))
        pupils.forEach((p) => (p.rotation.y = t * 0.9))
      },
    }
  },

  /** Layers of a packet, one inside the other, with its bytes pouring out. */
  'packet-scope': (m) => {
    const root = new THREE.Group()
    const outer = frame(new THREE.OctahedronGeometry(1.18), m.pale, m.steel, 0.042)
    const middle = frame(new THREE.OctahedronGeometry(0.74), m.steel, m.pale, 0.028)
    const core = mesh(new THREE.OctahedronGeometry(0.36), m.gem())
    const shell = mesh(new THREE.OctahedronGeometry(1.14), m.glass(0xb4babe, 0.09))
    const stream = byteStream()
    root.add(outer, middle, core, shell, stream.group)
    return {
      root,
      update: (t) => {
        stream.update(t)
        middle.rotation.set(t * 0.31, -t * 0.62, 0)
        core.rotation.y = t * 1.1
        core.scale.setScalar(1 + Math.sin(t * 2) * 0.05)
      },
    }
  },

  /** Connected nodes around a core. */
  nexus: (m) => {
    const root = new THREE.Group()
    const shape = new THREE.IcosahedronGeometry(1.08)
    root.add(frame(shape, m.iron, m.pale, 0.03))
    const core = mesh(new THREE.IcosahedronGeometry(0.4), m.gem())
    const belt = ring(0.6, 0.03, m.pale)
    const belt2 = ring(0.68, 0.018, m.steel)
    root.add(core, belt, belt2)
    const p = shape.getAttribute('position')
    const seen = new Set<string>()
    const sparks: { dot: THREE.Mesh; to: THREE.Vector3; shift: number }[] = []
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i)
      const key = v.toArray().map((n) => n.toFixed(2)).join()
      if (seen.has(key)) continue
      seen.add(key)
      root.add(rod(v.clone().multiplyScalar(0.36), v, 0.009, m.steel))
      const dot = ball(0.034, m.gem(1.2))
      sparks.push({ dot, to: v, shift: seen.size * 0.29 })
      root.add(dot)
    }
    return {
      root,
      update: (t) => {
        core.rotation.set(t * 0.4, t * 0.7, 0)
        belt.rotation.set(1.2 + t * 0.5, t * 0.3, 0)
        belt2.rotation.set(-0.4, -t * 0.6, t * 0.2)
        for (const s of sparks) s.dot.position.copy(s.to).multiplyScalar(0.4 + 0.6 * ((t * 0.35 + s.shift) % 1))
      },
    }
  },

  /** A reed diffuser giving off a scent of code. */
  'carolina-viapiana-loja-virtual': (m) => {
    const root = new THREE.Group()
    const turned = (points: [number, number][], material: THREE.Material) =>
      mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64), material)
    const liquid = turned([[0, -1.02], [0.55, -1.02], [0.6, -0.94], [0.6, -0.42], [0, -0.42]], m.glass(0x8b9094, 0.72))
    liquid.renderOrder = 1
    const glass = turned(
      [[0, -1.1], [0.6, -1.1], [0.68, -1.02], [0.69, -0.2], [0.62, -0.04], [0.4, 0.12], [0.25, 0.2], [0.24, 0.36]],
      m.glass(0xe4e8ea, 0.24),
    )
    glass.renderOrder = 2
    root.add(liquid, glass)
    const collar = turned([[0.2, 0.24], [0.31, 0.24], [0.33, 0.29], [0.33, 0.43], [0.3, 0.48], [0.2, 0.48], [0.2, 0.24]], m.pale)
    root.add(collar)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const lean = 0.3 + (i % 3) * 0.08
      root.add(rod(V(-Math.cos(a) * 0.2, -0.85, -Math.sin(a) * 0.2), V(Math.cos(a) * lean, 1.2 - (i % 3) * 0.1, Math.sin(a) * lean), 0.024, m.wood))
    }
    for (const side of [1, -1]) {
      const label = ring(0.24, 0.022, m.pale, V(0, -0.58, 0.69 * side))
      const stone = mesh(new THREE.OctahedronGeometry(0.13), m.gem(), V(0, -0.58, 0.69 * side))
      stone.scale.z = 0.4
      root.add(label, stone)
    }
    const base = ring(0.64, 0.045, m.pale, V(0, -1.08))
    base.rotation.x = Math.PI / 2
    root.add(base)
    // Smaller and lower than the other emblems, to leave room for the scent.
    root.scale.setScalar(0.7)
    root.position.y = -0.42
    const scent = codeScent()
    const whole = new THREE.Group()
    whole.add(root, scent.group)
    return { root: whole, update: scent.update }
  },

  /** A meeting: endless chatter, from which the words that matter are pulled out. */
  'meeting-copilot': (m) => {
    const root = new THREE.Group()
    root.add(ring(1.14, 0.06, m.pale), ring(1.0, 0.022, m.steel))
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      root.add(ball(i % 6 ? 0.024 : 0.07, i % 6 ? m.steel : m.pale, V(Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0.03)))
    }
    const talk = chatter()
    root.add(talk.group)
    return {
      root,
      update: (t) => {
        // The words keep facing the viewer while the ring turns around them.
        talk.group.quaternion.copy(root.quaternion).invert()
        talk.update(t)
      },
    }
  },

  /** An old key. */
  'kof-auth-api': (m) => {
    const root = new THREE.Group()
    const bow = V(0, 0.72)
    root.add(ring(0.36, 0.06, m.pale, bow), ring(0.26, 0.02, m.steel, bow))
    for (const a of [0, Math.PI / 2, Math.PI]) {
      const at = V(Math.cos(a) * 0.5, 0.72 + Math.sin(a) * 0.5)
      root.add(ring(0.13, 0.042, m.pale, at), ball(0.055, m.steel, at))
    }
    const stone = mesh(new THREE.OctahedronGeometry(0.2), m.gem(), bow)
    stone.scale.z = 0.7
    root.add(stone, rod(V(0, 0.36), V(0, -1.16), 0.075, m.pale))
    for (const [y, r] of [[0.3, 0.14], [0.2, 0.11], [-0.42, 0.1], [-1.16, 0.095]]) {
      const collar = ring(r, 0.036, m.steel, V(0, y))
      collar.rotation.x = Math.PI / 2
      root.add(collar)
    }
    const bit = new THREE.Shape()
    const outline = [[0, 0], [0.42, 0], [0.42, -0.14], [0.28, -0.14], [0.28, -0.22], [0.46, -0.22], [0.46, -0.36], [0.24, -0.36], [0.24, -0.44], [0.4, -0.44], [0.4, -0.56], [0, -0.56]]
    outline.forEach(([x, y], i) => (i ? bit.lineTo(x, y) : bit.moveTo(x, y)))
    const teeth = mesh(
      new THREE.ExtrudeGeometry(bit, { depth: 0.09, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 3 }),
      m.pale,
      V(0.04, -0.54, -0.045),
    )
    root.add(teeth, ball(0.07, m.pale, V(0, -1.22)))
    return { root, update: (t) => (stone.rotation.y = t * 0.8) }
  },
}

function createStage() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1
  const scene = new THREE.Scene()
  const studio = new THREE.PMREMGenerator(renderer)
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.62
  studio.dispose()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
  camera.position.z = 6.1
  const key = new THREE.PointLight(0xffffff, 34)
  const rim = new THREE.DirectionalLight(0xdfe5e9, 2.6)
  rim.position.set(-3, 2, -3)
  scene.add(key, rim)

  const materials = createMaterials()
  const models = new Map<string, Model>()
  const pointer = { x: -0.4, y: 0.6 }
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = 1 - (e.clientY / window.innerHeight) * 2
  })
  let shown: Model | null = null
  let since = 0

  return {
    canvas: renderer.domElement,
    has: (id: string) => id in builders,
    show(id: string, host: HTMLElement) {
      let model = models.get(id)
      if (!model) {
        model = builders[id](materials)
        models.set(id, model)
      }
      if (shown) scene.remove(shown.root)
      scene.add(model.root)
      shown = model
      since = performance.now()
      host.append(renderer.domElement)
    },
    /** Draw one frame. Angles in degrees, as in the flat version. */
    draw(angle: number, tilt: number, time: number, still: boolean) {
      const canvas = renderer.domElement
      const size = canvas.clientWidth
      if (!shown || !size) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.floor(size * ratio)) {
        renderer.setPixelRatio(ratio)
        renderer.setSize(size, size, false)
      }
      const enter = still ? 1 : 1 - Math.exp(-(time - since) / 190)
      shown.root.scale.setScalar(0.72 + 0.28 * enter)
      shown.root.rotation.set((-tilt * Math.PI) / 180, (angle * Math.PI) / 180, 0)
      shown.root.position.y = still ? 0 : Math.sin(time * 0.0011) * 0.035
      shown.update?.(still ? 0 : time / 1000)
      key.position.x += (pointer.x * 3.4 - key.position.x) * 0.09
      key.position.y += (pointer.y * 2.6 + 0.8 - key.position.y) * 0.09
      key.position.z = 3.2
      renderer.render(scene, camera)
    },
  }
}

let stage: ReturnType<typeof createStage> | null = null
/** Throws when WebGL is unavailable; the caller then keeps the flat drawing. */
export function getStage() {
  stage ??= createStage()
  return stage
}
