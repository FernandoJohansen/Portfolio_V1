import { useCallback, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Figure from '../components/Figure'
import Relief from '../components/Relief'
import { constellations, type Star } from '../data/constellations'
import { noteAt } from '../effects'
import { projects } from '../data/projects'
import { slug } from '../data/slug'
import { strings } from '../i18n/strings'
import { useLang } from '../i18n/context'
import { select } from '../router'
import { play } from '../sound'
import { useKeys } from '../useKeys'

/** Each star has its own note: higher on screen, higher in pitch. */
function ring(star: Star, force: number) {
  play('star', { pitch: noteAt(1 - star.y / 100), pan: (star.x / 50 - 1) * 0.7, force })
}

export default function Skills({ sub }: { sub: string }) {
  const { t } = useLang()
  const [picked, setPicked] = useState('')
  /** Stars rung so far, as "constellation/star". Ringing a whole constellation completes it. */
  const [rung, setRung] = useState<ReadonlySet<string>>(new Set())
  const index = Math.max(0, constellations.findIndex((c) => c.id === sub))
  const current = constellations[index]
  const star = current.stars.find((s) => s.name && s.name === picked)
  const usedIn = projects.filter(
    (p) => star?.projects?.includes(p.title) || p.tags.some((tag) => star?.tags?.includes(tag)),
  )

  const named = current.stars.filter((s) => s.name)
  const complete = named.every((s) => rung.has(`${current.id}/${s.name}`))
  const pick = useCallback(
    (target: Star) => {
      const before = current.stars.filter((s) => s.name && !rung.has(`${current.id}/${s.name}`))
      setPicked(target.name ?? '')
      setRung(new Set(rung).add(`${current.id}/${target.name}`))
      ring(target, 1)
      if (before.length === 1 && before[0] === target) play('complete')
    },
    [current, rung],
  )

  const turn = useMemo(() => {
    const by = (step: number) => () => {
      const to = (index + step + constellations.length) % constellations.length
      play('turn', { pan: step })
      select(`skills/${constellations[to].id}`)
    }
    return { ArrowLeft: by(-1), ArrowRight: by(1) }
  }, [index])
  const keys = useMemo(() => {
    const stars = current.stars.filter((s) => s.name)
    const step = (by: number) => () => {
      const at = stars.findIndex((s) => s.name === picked)
      pick(stars[at === -1 ? 0 : (at + by + stars.length) % stars.length])
    }
    return { ...turn, ArrowUp: step(-1), ArrowDown: step(1) }
  }, [current, picked, pick, turn])
  useKeys(keys)

  // Dragging sideways turns the sky. A press that barely moves is still a click on a star.
  const orbit = useRef<HTMLDivElement>(null)
  const grab = useRef<{ x: number; moving: boolean } | null>(null)
  const onDown = (e: PointerEvent) => {
    grab.current = { x: e.clientX, moving: false }
  }
  const onMove = (e: PointerEvent) => {
    const g = grab.current
    if (!g || !orbit.current) return
    const dx = e.clientX - g.x
    if (!g.moving && Math.abs(dx) > 8) {
      g.moving = true
      orbit.current.setPointerCapture(e.pointerId)
      orbit.current.classList.add('dragging')
    }
    if (g.moving) orbit.current.style.setProperty('--drag', `${dx}px`)
  }
  const release = (e: PointerEvent) => {
    const g = grab.current
    grab.current = null
    if (!g?.moving || !orbit.current) return
    orbit.current.classList.remove('dragging')
    orbit.current.style.setProperty('--drag', '0px')
    const dx = e.clientX - g.x
    if (e.type === 'pointercancel') return
    if (dx < -60 && index < constellations.length - 1) turn.ArrowRight()
    if (dx > 60 && index > 0) turn.ArrowLeft()
  }

  return (
    <div className="heavens">
      <h1 tabIndex={-1} className="sr-only">
        {t(strings.nav.skills)}
      </h1>
      <div
        className="orbit"
        ref={orbit}
        style={{ '--i': index } as CSSProperties}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {constellations.map((c, i) => (
          <section
            key={c.id}
            className={`constellation${i === index ? ' current' : ''}${i === index && complete ? ' complete' : ''}`}
            inert={i !== index}
            aria-label={t(c.name)}
          >
            <div
              className={i === index && star ? 'figure zoomed' : 'figure'}
              style={i === index && star ? { transformOrigin: `${star.x}% ${star.y}%` } : undefined}
            >
            <Relief
              id={c.id}
              glow={c.glow}
              delay={i === index ? 550 : 1500 + i * 400}
              active={i === index}
              star={i === index && star ? star : null}
            />
            <Figure id={c.id} />
            <svg className="links-map" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {c.lines.map(([a, b]) => (
                <line
                  key={`${a}-${b}`}
                  x1={c.stars[a].x}
                  y1={c.stars[a].y}
                  x2={c.stars[b].x}
                  y2={c.stars[b].y}
                  className={star && (c.stars[a] === star || c.stars[b] === star) ? 'lit' : undefined}
                />
              ))}
            </svg>
            {c.stars.map((s) => {
              const at: CSSProperties = { left: `${s.x}%`, top: `${s.y}%` }
              return s.name ? (
                <button
                  key={s.name}
                  type="button"
                  className="star"
                  style={at}
                  aria-pressed={star === s}
                  onClick={() => pick(s)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !grab.current?.moving) ring(s, 0.3)
                  }}
                >
                  {s.name}
                </button>
              ) : (
                <span key={`${s.x}-${s.y}`} className="star dim" style={at} aria-hidden="true" />
              )
            })}
            </div>
          </section>
        ))}
      </div>
      <div className="plaque">
        <button type="button" className="turn" aria-label={t(strings.skills.prev)} onClick={turn.ArrowLeft}>
          ‹
        </button>
        <h2 aria-live="polite">{t(current.name)}</h2>
        <button type="button" className="turn" aria-label={t(strings.skills.next)} onClick={turn.ArrowRight}>
          ›
        </button>
      </div>
      <div className="star-info" aria-live="polite">
        {star ? (
          <>
            <strong>{star.name}</strong>
            {usedIn.length > 0 && (
              <p>
                {t(strings.skills.usedIn)}{' '}
                {usedIn.map((p, i) => (
                  <span key={p.title}>
                    {i > 0 && ', '}
                    <a href={`#projetos/${slug(p.title)}`}>{p.title}</a>
                  </span>
                ))}
              </p>
            )}
          </>
        ) : (
          <p>{t(strings.skills.hint)}</p>
        )}
        <p className="tally">
          {t(complete ? strings.skills.complete : strings.skills.lit)}{' '}
          {!complete && `${named.filter((s) => rung.has(`${current.id}/${s.name}`)).length}/${named.length}`}
        </p>
      </div>
    </div>
  )
}
