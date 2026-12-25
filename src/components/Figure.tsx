import type { ReactNode } from 'react'

/*
 * Engravings revealed behind each constellation. They share the 100 x 100 space
 * of the stars in data/constellations.ts, so a star sits on the matching detail.
 */

const n = (v: number) => v.toFixed(2)
const range = (count: number) => Array.from({ length: count }, (_, i) => i)

/** Deterministic random numbers: the drawing is identical on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** Draws a half and its reflection around the vertical axis. */
function Mirrored({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(100 0) scale(-1 1)">{children}</g>
    </>
  )
}

/* ---------- AI: the all-seeing eye ---------- */
const iris = range(64)
  .map((i) => {
    const a = (i / 64) * Math.PI * 2
    const from = i % 2 ? 7.6 : 9.4
    const to = i % 4 ? 13 : 14.6
    const [x, y] = [Math.cos(a), Math.sin(a) * 1.12]
    return `M${n(50 + x * from)} ${n(50 + y * from)}L${n(50 + x * to)} ${n(50 + y * to)}`
  })
  .join('')

/** Lashes and rays leave the lids, following their curve. */
const rays = range(25)
  .map((i) => {
    const t = (i + 1) / 26
    const x = 12 + 76 * t
    const lift = 104 * t * (1 - t)
    const lean = (x - 50) * 0.22
    const long = i % 2 ? 7 : 14
    const top = `M${n(x + lean * 0.35)} ${n(46 - lift)}L${n(x + lean)} ${n(46 - lift - long)}`
    const bottom = `M${n(x + lean * 0.35)} ${n(54 + lift)}L${n(x + lean)} ${n(54 + lift + long * 0.7)}`
    return top + bottom
  })
  .join('')

const eye = (
  <>
    <path className="body" d="M12 50Q50 -2 88 50Q50 102 12 50Z" />
    <path d="M12 50Q50 -2 88 50Q50 102 12 50Z" />
    <path className="fine" d="M17 50Q50 7 83 50Q50 93 17 50Z" />
    <path d="M4 47Q50 -16 96 47" />
    <ellipse cx="50" cy="50" rx="16" ry="17.9" />
    <ellipse className="body" cx="50" cy="50" rx="16" ry="17.9" />
    <ellipse className="fine" cx="50" cy="50" rx="14.8" ry="16.6" />
    <ellipse cx="50" cy="50" rx="6.2" ry="6.9" />
    <path className="fine" d={iris} />
    <path className="fine" d={rays} />
  </>
)

/* ---------- Backend and languages: the great tree ---------- */
const crown = (() => {
  const lobes = 17
  const at = (i: number) => {
    const a = (i / lobes) * Math.PI * 2 + Math.PI / 2
    const swell = 1 + 0.05 * Math.sin(i * 2.4)
    return [50 + Math.cos(a) * 46 * swell, 37 + Math.sin(a) * 34 * swell]
  }
  const [x0, y0] = at(0)
  const arcs = range(lobes).map((i) => {
    const [x, y] = at(i + 1)
    return `A9.4 8.4 0 0 1 ${n(x)} ${n(y)}`
  })
  return `M${n(x0)} ${n(y0)}${arcs.join('')}Z`
})()

const leaves = (() => {
  const rand = seeded(41)
  return range(190)
    .map(() => {
      const a = rand() * Math.PI * 2
      const r = 0.28 + 0.72 * Math.sqrt(rand())
      const x = 50 + Math.cos(a) * 45 * r
      const y = 36 + Math.sin(a) * 33 * r
      const turn = a + (rand() - 0.5) * 1.6
      const [dx, dy] = [Math.cos(turn) * 3, Math.sin(turn) * 3]
      const [px, py] = [-dy * 0.33, dx * 0.33]
      const mid = [x + dx / 2, y + dy / 2]
      const tip = `${n(x + dx)} ${n(y + dy)}`
      return `M${n(x)} ${n(y)}Q${n(mid[0] + px)} ${n(mid[1] + py)} ${tip}Q${n(mid[0] - px)} ${n(mid[1] - py)} ${n(x)} ${n(y)}`
    })
    .join('')
})()

const TRUNK =
  'M45 73C46 80 45 88 38 93C33 96 26 96 20 99C30 99 37 99 42 96C43 98 42 100 41 102C45 100 48 98 50 95C52 98 55 100 59 102C58 100 57 98 58 96C63 99 70 99 80 99C74 96 67 96 62 93C55 88 54 80 55 73C56 68 60 65 63 61C58 63 54 65 51 69C49 64 45 60 41 57C44 63 45 68 45 73Z'
const BRANCHES =
  'M46 76C38 72 28 71 17 64C11 60 8 54 7 47M54 76C62 72 72 71 83 64C87 60 85 50 75 44M24 68C20 56 18 40 12 25M41 57C36 52 29 49 24 43C25 35 29 28 31 20C35 15 40 11 46 8M51 69C51 60 55 52 57 44C58 38 58 33 57 27M63 61C68 56 72 51 75 44C80 40 86 34 88 27C84 19 77 13 68 9'
const tree = (
  <>
    <path className="body" d={crown} />
    <path d={crown} />
    <path className="fine" d={leaves} />
    <path className="body" d={TRUNK} />
    <path d={TRUNK} />
    <path className="bough" d={BRANCHES} />
    <path
      className="fine"
      d="M48 72C49 80 48 88 45 94M50.500 72C51 80 50 86 50 93M53 73C52 80 53 88 56 94M43 93C38 95 34 96 29 97.500M57 93C62 95 66 96 71 97.500"
    />
  </>
)

/* ---------- Frontend: the stained glass window ---------- */
const ARCH = 'M20 90V46C20 26 34 12 50 5C66 12 80 26 80 46V90Z'
/** Petals of the rose, then the small rounds between their tips. */
const petals = range(8).map((i) => {
  const point = (turn: number, r: number) => {
    const a = ((i + turn) / 8) * Math.PI * 2 - Math.PI / 2
    return `${n(50 + Math.cos(a) * r)} ${n(31 + Math.sin(a) * r * 1.12)}`
  }
  const petal = (inner: number, side: number, wide: number, tip: number) =>
    `M${point(0, inner)}C${point(-side, wide)} ${point(-side, tip * 0.93)} ${point(0, tip)}C${point(side, tip * 0.93)} ${point(side, wide)} ${point(0, inner)}Z`
  const [cx, cy] = point(0.5, 11).split(' ')
  return { outer: petal(4.4, 0.5, 8, 12.6), inner: petal(5.8, 0.32, 8.4, 11.2), cx, cy }
})
const lancet = (c: number, w: number, foot: number, spring: number, tip: number) =>
  `M${c - w} ${foot}V${spring}C${c - w} ${spring - 5} ${c - w / 2} ${tip + 3} ${c} ${tip}C${c + w / 2} ${tip + 3} ${c + w} ${spring - 5} ${c + w} ${spring}V${foot}Z`
/** Diamond leading, kept inside each light. */
const leading = [30, 50, 70]
  .flatMap((c) =>
    range(4).map((i) => {
      const y = 62 + i * 7
      return `M${c - 7} ${y}L${c} ${y - 5}L${c + 7} ${y}L${c} ${y + 5}Z`
    }),
  )
  .join('')
const halo = range(19)
  .map((i) => {
    const a = Math.PI + ((i + 0.5) / 19) * Math.PI
    const [x, y] = [Math.cos(a), Math.sin(a)]
    const to = i % 2 ? 47 : 42
    return `M${n(50 + x * 36)} ${n(46 + y * 43)}L${n(50 + x * to)} ${n(46 + y * (to + 7))}`
  })
  .join('')
const stainedGlass = (
  <>
    <path className="body" d={ARCH} />
    <path d={ARCH} />
    <path d="M17 90V46C17 24 32 9 50 1.500C68 9 83 24 83 46V90" />
    <path className="fine" d="M22 90V46C22 28 35 14.500 50 7.500C65 14.500 78 28 78 46V90" />
    <path className="fine" d={halo} />
    <path d="M14 90H86V94H14ZM11 94H89V97H11ZM15.500 46H21.500M78.500 46H84.500M16 48.500H21M79 48.500H84" />
    <ellipse className="body" cx="50" cy="31" rx="14.500" ry="16.200" />
    <ellipse cx="50" cy="31" rx="14.500" ry="16.200" />
    <ellipse className="fine" cx="50" cy="31" rx="13.400" ry="15" />
    <ellipse cx="50" cy="31" rx="4.200" ry="4.700" />
    {petals.map((petal) => (
      <g key={petal.outer}>
        <path d={petal.outer} />
        <path className="fine" d={petal.inner} />
        <ellipse className="fine" cx={petal.cx} cy={petal.cy} rx="1.200" ry="1.350" />
      </g>
    ))}
    {[30, 50, 70].map((c) => (
      <g key={c}>
        <path className="body" d={lancet(c, 8.5, 88, 60, 49.5)} />
        <path d={lancet(c, 8.5, 88, 60, 49.5)} />
        <path className="fine" d={lancet(c, 7.3, 86.5, 60.5, 51.5)} />
      </g>
    ))}
    <path className="fine" d={leading} />
    <Mirrored>
      <ellipse cx="28.500" cy="42" rx="4" ry="4.500" />
      <path className="fine" d="M28.500 38.500C30.500 40 30.500 41 28.500 42C30 40 32 41 31.800 42C32 43.500 30 44 28.500 42C30.500 43 30.500 44.500 28.500 45.500C26.500 44.500 26.500 43 28.500 42C27 44 25 43.500 25.200 42C25 41 27 40 28.500 42C26.500 41 26.500 40 28.500 38.500Z" />
    </Mirrored>
  </>
)

/* ---------- Security and systems: the shield ---------- */
const half = (k: number) => {
  const p = (x: number, y: number) => `${n(50 + (x - 50) * k)} ${n(48 + (y - 48) * k)}`
  return `M${p(50, 8)}C${p(60, 14)} ${p(72, 17)} ${p(82, 15)}C${p(85, 45)} ${p(78, 72)} ${p(50, 88)}`
}
const rivets = range(8).map((i) => {
  const t = i / 7.5
  const u = 1 - t
  const x = u ** 3 * 82 + 3 * u * u * t * 85 + 3 * u * t * t * 78 + t ** 3 * 50
  const y = u ** 3 * 15 + 3 * u * u * t * 45 + 3 * u * t * t * 72 + t ** 3 * 88
  return { x: 50 + (x - 50) * 0.93, y: 48 + (y - 48) * 0.93 }
})
const shield = (
  <>
    <Mirrored>
      <path className="body" d={`${half(1)}V8Z`} />
      <path d={half(1)} />
      <path d={half(0.86)} />
      <path className="fine" d={half(0.82)} />
      {rivets.map((r) => (
        <ellipse key={r.y} cx={n(r.x)} cy={n(r.y)} rx="0.9" ry="1" />
      ))}
      {/* engraved lozenge and chevrons in each half */}
      <path d="M67 38L74 50L67 62L60 50Z" />
      <path className="fine" d="M67 42L71.700 50L67 58L62.300 50ZM67 46.500L69 50L67 53.500L65 50Z" />
      <path className="fine" d="M58 66L66 71M58 69.500L64.500 73.500M58 73L62.500 76" />
      <path className="fine" d="M60 24L77 21M60 26.500L77 23.500M60 29L68 27.500" />
      {/* sword, half of it */}
      <path className="body" d="M50 37H54V68L50 79Z" />
      <path d="M50 20C52.500 20 53 23 51.500 24.500V33H61C62.500 33 62.500 37 61 37H54V68L50 79" />
      <path className="fine" d="M51.200 39V72M50 26.500H51.500M50 28.500H51.500M50 30.500H51.500" />
    </Mirrored>
  </>
)

const figures: Record<string, ReactNode> = {
  ia: eye,
  backend: tree,
  frontend: stainedGlass,
  seguranca: shield,
}

export default function Figure({ id }: { id: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {figures[id]}
    </svg>
  )
}
