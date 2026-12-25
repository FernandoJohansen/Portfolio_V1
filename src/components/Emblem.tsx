import { useEffect, useRef, type ReactNode } from 'react'
import { play } from '../sound'

const drawings: Record<string, ReactNode> = {
  // a watching eye
  'soc-copilot': (
    <>
      <path d="M10 60Q60 12 110 60Q60 108 10 60Z" />
      <circle cx="60" cy="60" r="19" />
      <path d="M60 46L68 60L60 74L52 60Z" />
      <path d="M60 8V24M60 96V112M28 18L36 31M92 18L84 31M28 102L36 89M92 102L84 89" />
    </>
  ),
  // nested layers of a packet
  'packet-scope': (
    <>
      <path d="M60 8L112 60L60 112L8 60Z" />
      <path d="M60 26L94 60L60 94L26 60Z" />
      <path d="M60 44L76 60L60 76L44 60Z" />
      <path d="M60 8V44M60 76V112M8 60H44M76 60H112" />
    </>
  ),
  // connected nodes
  nexus: (
    <>
      <path d="M60 12L102 36V84L60 108L18 84V36Z" />
      <path d="M60 12V60L102 84M60 60L18 84M18 36L60 60L102 36M60 60V108" />
      <circle cx="60" cy="60" r="9" />
      <circle cx="60" cy="12" r="4" />
      <circle cx="102" cy="84" r="4" />
      <circle cx="18" cy="84" r="4" />
    </>
  ),
  // a diffuser bottle
  'carolina-viapiana-loja-virtual': (
    <>
      <path d="M48 52V42H72V52L90 68V106H30V68Z" />
      <path d="M30 82H90M54 42L42 8M60 42V6M66 42L78 8" />
      <path d="M60 88L66 94L60 100L54 94Z" />
    </>
  ),
  // a voice
  'meeting-copilot': (
    <>
      <circle cx="60" cy="60" r="50" />
      <path d="M24 52V68M36 42V78M48 28V92M60 36V84M72 22V98M84 42V78M96 52V68" />
    </>
  ),
  // a key
  'kof-auth-api': (
    <>
      <circle cx="60" cy="32" r="22" />
      <path d="M60 20L70 32L60 44L50 32Z" />
      <path d="M56 54V112H64V54M64 86H80V94H64M64 100H76V108H64" />
    </>
  ),
}

/** Copies of the drawing stacked in depth give it thickness. */
const LAYERS = [-9, -6, -3, 0, 3, 6, 9]

/** Spin the element slowly; dragging takes over and keeps its momentum on release. */
function spin(handle: HTMLElement, solid: HTMLElement, id: string) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const IDLE = 0.022
  let angle = -28
  let tilt = -8
  let speed = IDLE
  let grabbed = false
  let notch = 0
  let last = 0
  let frame = 0
  let stage: ReturnType<typeof import('../emblems3d').getStage> | null = null
  let gone = false

  // Phones and desktops use different places for the emblem: only the visible one is modelled.
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || stage) return
    import('../emblems3d').then(
      ({ getStage }) => {
        if (gone || stage) return
        try {
          const next = getStage()
          if (!next.has(id)) return
          next.show(id, handle)
          stage = next
          handle.classList.add('modelled')
        } catch {
          // no WebGL: the line drawing stays
        }
      },
      () => {},
    )
  })
  seen.observe(handle)

  const draw = (time: number) => {
    const dt = Math.min(50, time - last)
    last = time
    if (!grabbed && !still.matches) {
      angle += speed * dt
      speed += (IDLE - speed) * (1 - Math.exp(-dt / 700))
      tilt += (-8 - tilt) * (1 - Math.exp(-dt / 900))
    }
    // Clicks as it is turned by hand or still spinning from a throw.
    const now = Math.floor(angle / 24)
    if (now !== notch && (grabbed || Math.abs(speed) > 0.07)) {
      play('ratchet', { force: Math.min(1, 0.3 + Math.abs(speed) * 1.6) })
    }
    notch = now
    if (!stage) solid.style.transform = `rotateX(${tilt}deg) rotateY(${angle}deg)`
    else if (stage.canvas.parentElement === handle) stage.draw(angle, tilt, time, still.matches)
    frame = requestAnimationFrame(draw)
  }
  const down = (e: PointerEvent) => {
    grabbed = true
    play('grab')
    handle.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!grabbed) return
    angle += e.movementX * 0.6
    tilt = Math.max(-50, Math.min(50, tilt - e.movementY * 0.4))
    speed = Math.max(-0.7, Math.min(0.7, e.movementX * 0.04))
  }
  const up = () => {
    grabbed = false
  }
  frame = requestAnimationFrame(draw)
  handle.addEventListener('pointerdown', down)
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', up)
  handle.addEventListener('pointercancel', up)
  return () => {
    gone = true
    seen.disconnect()
    if (stage?.canvas.parentElement === handle) stage.canvas.remove()
    cancelAnimationFrame(frame)
    handle.removeEventListener('pointerdown', down)
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', up)
    handle.removeEventListener('pointercancel', up)
  }
}

/** Object shown above a project, turning like an inspected item. Drag to rotate it. */
export default function Emblem({ id }: { id: string }) {
  const handle = useRef<HTMLDivElement>(null)
  const solid = useRef<HTMLDivElement>(null)
  useEffect(
    () => (handle.current && solid.current ? spin(handle.current, solid.current, id) : undefined),
    [id],
  )
  return (
    <div className="emblem" ref={handle} aria-hidden="true">
      <div ref={solid}>
        {LAYERS.map((z) => (
          <svg
            key={z}
            viewBox="0 0 120 120"
            style={{ transform: `translateZ(${z}px)`, opacity: Math.abs(z) === 9 ? 1 : 0.22 }}
          >
            {drawings[id] ?? <path d="M60 8L112 60L60 112L8 60Z" />}
          </svg>
        ))}
      </div>
    </div>
  )
}
