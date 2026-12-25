import { useEffect, useRef } from 'react'
import { startRelief, type ReliefState } from '../relief'

interface ReliefProps extends ReliefState {
  id: string
  glow: string
  delay: number
}

export default function Relief({ id, glow, delay, active, star }: ReliefProps) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef<ReliefState>({ active, star })
  useEffect(() => {
    state.current = { active, star }
  }, [active, star])
  const wait = useRef(delay)
  useEffect(() => {
    let stop = () => {}
    const timer = setTimeout(() => {
      const markup = host.current?.parentElement?.querySelector('.art')?.innerHTML
      if (host.current && markup) stop = startRelief(host.current, id, markup, glow, state)
    }, wait.current)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [id, glow])
  return <div className="relief" ref={host} aria-hidden="true" />
}
