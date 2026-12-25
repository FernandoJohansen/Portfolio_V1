import { useEffect, useRef } from 'react'

type Point = readonly [number, number]

/** Small deterministic generator, so the mountains look the same on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** Midpoint displacement ridge, as an SVG path in a 1024 x 300 box. */
function ridge(seed: number, base: number, height: number) {
  const rand = seeded(seed)
  let points = [base, base - height * 0.6, base]
  let spread = height
  for (let step = 0; step < 7; step++) {
    const out: number[] = []
    for (let i = 0; i < points.length - 1; i++) {
      out.push(points[i], (points[i] + points[i + 1]) / 2 + (rand() - 0.5) * spread)
    }
    out.push(points[points.length - 1])
    points = out
    spread *= 0.52
  }
  const dx = 1024 / (points.length - 1)
  const line = points.map((y, i) => `L${(i * dx).toFixed(1)} ${y.toFixed(1)}`).join('')
  return `M0 300${line}L1024 300Z`
}

const ridges = [ridge(11, 150, 170), ridge(29, 205, 130), ridge(83, 255, 80)]

/** How far each mountain layer follows the camera, far to near. */
const DEPTH = [0.25, 0.55, 1]

/**
 * One loop moves everything behind the interface: the camera eases towards the
 * current screen, the pointer adds a small tilt, and stars and snow are redrawn.
 */
function runScene(sky: HTMLElement, target: { current: Point }) {
  const canvas = sky.querySelector('canvas')
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return () => {}
  const layers = [...sky.querySelectorAll<SVGElement>('.mountains')]
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: 0, y: 0 }
  const cam = { x: target.current[0], y: target.current[1], px: 0, py: 0 }
  let stars: { x: number; y: number; r: number; a: number; speed: number }[] = []
  let snow: { x: number; y: number; z: number; sway: number }[] = []
  let ratio = 1
  let frame = 0
  let last = 0

  const resize = () => {
    ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = window.innerWidth * ratio
    canvas.height = window.innerHeight * ratio
    const rand = seeded(7)
    const area = window.innerWidth * window.innerHeight
    stars = Array.from({ length: Math.min(340, Math.round(area / 4200)) }, () => ({
      x: rand(),
      y: rand(),
      r: 0.35 + rand() ** 3 * 1.1,
      a: 0.25 + rand() * 0.65,
      speed: 0.0004 + rand() * 0.0014,
    }))
    snow = Array.from({ length: Math.min(80, Math.round(area / 13000)) }, () => ({
      x: rand(),
      y: rand(),
      z: 0.3 + rand() * 0.7,
      sway: rand() * 6.28,
    }))
  }

  const draw = (time: number) => {
    const dt = Math.min(50, time - last)
    last = time
    const ease = still.matches ? 1 : 1 - Math.exp(-dt / 260)
    cam.x += (target.current[0] - cam.x) * ease
    cam.y += (target.current[1] - cam.y) * ease
    cam.px += (pointer.x - cam.px) * ease
    cam.py += (pointer.y - cam.py) * ease

    layers.forEach((layer, i) => {
      const x = -(cam.x * 5 + cam.px * 1.1) * DEPTH[i]
      // Looking up at the sky drops the mountains out of view; looking down raises them.
      const y = cam.y < 0 ? -cam.y * (70 + 45 * DEPTH[i]) : -cam.y * 16 * DEPTH[i]
      layer.style.transform = `translate3d(${x}%, ${y - cam.py * 2 * DEPTH[i]}%, 0)`
    })

    const { width: w, height: h } = canvas
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#e8ecf0'
    const up = Math.max(0, -cam.y)
    const wrap = (n: number) => ((n % 1) + 1) % 1
    for (const s of stars) {
      const near = 0.02 + s.r * 0.03
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(time * s.speed + s.x * 900)) * (0.5 + up * 0.5)
      ctx.beginPath()
      ctx.arc(
        wrap(s.x - (cam.x + cam.px * 0.2) * near) * w,
        wrap(s.y - (cam.y * 3 + cam.py * 0.2) * near) * h,
        s.r * ratio,
        0,
        6.2832,
      )
      ctx.fill()
    }
    if (!still.matches) {
      for (const f of snow) {
        f.y = wrap(f.y + dt * 0.000045 * f.z)
        f.x = wrap(f.x + dt * (0.000018 + 0.00001 * Math.sin(time * 0.0006 + f.sway)) * f.z)
        ctx.globalAlpha = 0.42 * f.z * (1 - Math.min(1, up))
        ctx.beginPath()
        ctx.arc(
          wrap(f.x - (cam.x * 0.3 + cam.px * 0.03) * f.z) * w,
          wrap(f.y - (cam.y * 0.4 + cam.py * 0.03) * f.z) * h,
          f.z * 1.7 * ratio,
          0,
          6.2832,
        )
        ctx.fill()
      }
    }
    frame = requestAnimationFrame(draw)
  }

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || still.matches) return
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  resize()
  frame = requestAnimationFrame(draw)
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', onPointer)
  }
}

/** Fixed backdrop: stars, coloured nebula, mountains, mist and snow. */
export default function Sky({ glow, place }: { glow: string; place: Point }) {
  const ref = useRef<HTMLDivElement>(null)
  const target = useRef(place)
  useEffect(() => {
    target.current = place
  }, [place])
  useEffect(() => (ref.current ? runScene(ref.current, target) : undefined), [])
  return (
    <div className={place[1] < 0 ? 'sky night' : 'sky'} aria-hidden="true" ref={ref}>
      <div className="nebula" style={{ backgroundColor: `rgb(${glow})` }} />
      {ridges.map((d, i) => (
        <svg key={i} className="mountains" viewBox="0 0 1024 300" preserveAspectRatio="none">
          <path d={d} />
        </svg>
      ))}
      <div className="mist" />
      <canvas />
    </div>
  )
}
