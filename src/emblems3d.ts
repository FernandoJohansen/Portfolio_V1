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

function createMaterials() {
  const bumpMap = hammered()
  const metal = (color: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, bumpMap, bumpScale: 0.7 })
  return {
    gold: metal(0xd2a458, 0.3),
    silver: metal(0xd5dce2, 0.26),
    iron: metal(0x59616b, 0.46),
    wood: new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.75, bumpMap }),
    /** Cut stone lit from inside. */
    gem: (color: number, glow = 0.42) =>
      new THREE.MeshPhysicalMaterial({
        color,
        emissive: color,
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

const builders: Record<string, (m: Materials) => Model> = {
  /** A watching eye. */
  'soc-copilot': (m) => {
    const root = new THREE.Group()
    const lid = (k: number) => {
      const pts = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2
        return V(Math.cos(a) * 1.16 * k, Math.sin(a) * (0.35 + 0.29 * Math.abs(Math.sin(a))) * k)
      })
      return new THREE.CatmullRomCurve3(pts, true)
    }
    root.add(mesh(new THREE.TubeGeometry(lid(1), 160, 0.065, 14, true), m.gold))
    root.add(mesh(new THREE.TubeGeometry(lid(0.86), 160, 0.025, 10, true), m.silver))
    const white = ball(0.56, m.iron)
    white.scale.z = 0.62
    root.add(white)
    const pupils: THREE.Object3D[] = []
    // The same eye on both faces, so it reads from any side.
    for (const side of [1, -1]) {
      const face = new THREE.Group()
      face.position.z = 0.27 * side
      if (side < 0) face.rotation.y = Math.PI
      face.add(ring(0.37, 0.035, m.gold))
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2
        const at = (r: number) => V(Math.cos(a) * r, Math.sin(a) * r, 0.03)
        face.add(rod(at(0.2), at(i % 2 ? 0.35 : 0.31), 0.011, m.silver))
      }
      const pupil = mesh(new THREE.OctahedronGeometry(0.17), m.gem(0x12b36a), V(0, 0, 0.06))
      pupil.scale.set(0.75, 1.15, 0.6)
      pupils.push(pupil)
      face.add(pupil)
      root.add(face)
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.PI / 18
      if (Math.abs(Math.sin(a)) < 0.3) continue
      const long = i % 2 ? 0.2 : 0.34
      const spike = mesh(new THREE.ConeGeometry(0.042, long, 8), m.gold)
      spike.position.set(Math.cos(a) * 1.02, Math.sin(a) * 0.8 + Math.sign(Math.sin(a)) * long * 0.4, 0)
      spike.rotation.z = a - Math.PI / 2
      root.add(spike)
    }
    return { root, update: (t) => pupils.forEach((p) => (p.rotation.y = t * 0.9)) }
  },

  /** Layers of a packet, one inside the other. */
  'packet-scope': (m) => {
    const root = new THREE.Group()
    const outer = frame(new THREE.OctahedronGeometry(1.18), m.gold, m.silver, 0.042)
    const middle = frame(new THREE.OctahedronGeometry(0.74), m.silver, m.gold, 0.028)
    const core = mesh(new THREE.OctahedronGeometry(0.36), m.gem(0x1a6cf0))
    const shell = mesh(new THREE.OctahedronGeometry(1.14), m.glass(0x7fb4e6, 0.09))
    root.add(outer, middle, core, shell)
    return {
      root,
      update: (t) => {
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
    root.add(frame(shape, m.iron, m.gold, 0.03))
    const core = mesh(new THREE.IcosahedronGeometry(0.4), m.gem(0x7a35ea))
    const belt = ring(0.6, 0.03, m.gold)
    const belt2 = ring(0.68, 0.018, m.silver)
    root.add(core, belt, belt2)
    const p = shape.getAttribute('position')
    const seen = new Set<string>()
    const sparks: { dot: THREE.Mesh; to: THREE.Vector3; shift: number }[] = []
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i)
      const key = v.toArray().map((n) => n.toFixed(2)).join()
      if (seen.has(key)) continue
      seen.add(key)
      root.add(rod(v.clone().multiplyScalar(0.36), v, 0.009, m.silver))
      const dot = ball(0.034, m.gem(0xb58cff, 1.2))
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

  /** A reed diffuser. */
  'carolina-viapiana-loja-virtual': (m) => {
    const root = new THREE.Group()
    const turned = (points: [number, number][], material: THREE.Material) =>
      mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64), material)
    const liquid = turned([[0, -1.02], [0.55, -1.02], [0.6, -0.94], [0.6, -0.42], [0, -0.42]], m.glass(0xe08a3a, 0.72))
    liquid.renderOrder = 1
    const glass = turned(
      [[0, -1.1], [0.6, -1.1], [0.68, -1.02], [0.69, -0.2], [0.62, -0.04], [0.4, 0.12], [0.25, 0.2], [0.24, 0.36]],
      m.glass(0xdcecf2, 0.24),
    )
    glass.renderOrder = 2
    root.add(liquid, glass)
    const collar = turned([[0.2, 0.24], [0.31, 0.24], [0.33, 0.29], [0.33, 0.43], [0.3, 0.48], [0.2, 0.48], [0.2, 0.24]], m.gold)
    root.add(collar)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const lean = 0.3 + (i % 3) * 0.08
      root.add(rod(V(-Math.cos(a) * 0.2, -0.85, -Math.sin(a) * 0.2), V(Math.cos(a) * lean, 1.2 - (i % 3) * 0.1, Math.sin(a) * lean), 0.024, m.wood))
    }
    for (const side of [1, -1]) {
      const label = ring(0.24, 0.022, m.gold, V(0, -0.58, 0.69 * side))
      const stone = mesh(new THREE.OctahedronGeometry(0.13), m.gem(0xf08a24, 0.4), V(0, -0.58, 0.69 * side))
      stone.scale.z = 0.4
      root.add(label, stone)
    }
    const base = ring(0.64, 0.045, m.gold, V(0, -1.08))
    base.rotation.x = Math.PI / 2
    root.add(base)
    return { root }
  },

  /** A voice, moving. */
  'meeting-copilot': (m) => {
    const root = new THREE.Group()
    root.add(ring(1.14, 0.06, m.gold), ring(1.0, 0.022, m.silver))
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      root.add(ball(i % 6 ? 0.024 : 0.07, i % 6 ? m.silver : m.gold, V(Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0.03)))
    }
    const bars = Array.from({ length: 9 }, (_, i) => {
      const centre = Math.abs(i - 4)
      const bar = mesh(new THREE.CapsuleGeometry(0.062, 1, 8, 18), centre % 2 ? m.silver : m.gem(0x19b4c4, 0.4), V((i - 4) * 0.195, 0))
      root.add(bar)
      return { bar, tall: 1.15 - centre * 0.2 }
    })
    return {
      root,
      update: (t) =>
        bars.forEach(({ bar, tall }, i) => {
          const wave = 0.6 + 0.4 * Math.sin(t * 2.6 + i * 0.9) * Math.sin(t * 1.1 + i * 0.4)
          bar.scale.y = Math.max(0.12, tall * wave)
        }),
    }
  },

  /** An old key. */
  'kof-auth-api': (m) => {
    const root = new THREE.Group()
    const bow = V(0, 0.72)
    root.add(ring(0.36, 0.06, m.gold, bow), ring(0.26, 0.02, m.silver, bow))
    for (const a of [0, Math.PI / 2, Math.PI]) {
      const at = V(Math.cos(a) * 0.5, 0.72 + Math.sin(a) * 0.5)
      root.add(ring(0.13, 0.042, m.gold, at), ball(0.055, m.silver, at))
    }
    const stone = mesh(new THREE.OctahedronGeometry(0.2), m.gem(0xd81e1e), bow)
    stone.scale.z = 0.7
    root.add(stone, rod(V(0, 0.36), V(0, -1.16), 0.075, m.gold))
    for (const [y, r] of [[0.3, 0.14], [0.2, 0.11], [-0.42, 0.1], [-1.16, 0.095]]) {
      const collar = ring(r, 0.036, m.silver, V(0, y))
      collar.rotation.x = Math.PI / 2
      root.add(collar)
    }
    const bit = new THREE.Shape()
    const outline = [[0, 0], [0.42, 0], [0.42, -0.14], [0.28, -0.14], [0.28, -0.22], [0.46, -0.22], [0.46, -0.36], [0.24, -0.36], [0.24, -0.44], [0.4, -0.44], [0.4, -0.56], [0, -0.56]]
    outline.forEach(([x, y], i) => (i ? bit.lineTo(x, y) : bit.moveTo(x, y)))
    const teeth = mesh(
      new THREE.ExtrudeGeometry(bit, { depth: 0.09, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 3 }),
      m.gold,
      V(0.04, -0.54, -0.045),
    )
    root.add(teeth, ball(0.07, m.gold, V(0, -1.22)))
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
  const key = new THREE.PointLight(0xffe2b8, 34)
  const rim = new THREE.DirectionalLight(0x86b4e8, 2.6)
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
