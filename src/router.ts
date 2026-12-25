import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { projects } from './data/projects'
import { slug } from './data/slug'
import { play, playDiscovery, playIntro } from './sound'

export type Screen = 'menu' | 'projetos' | 'skills' | 'formacao' | 'sobre'

/** Everything reachable from the menu. */
export const AREAS = ['projetos', 'skills', 'formacao', 'sobre'] as const

/** Where each screen sits around the menu. The camera travels between these points. */
export const PLACE: Record<Screen, readonly [x: number, y: number]> = {
  menu: [0, 0],
  skills: [0, -1],
  projetos: [1, 0],
  formacao: [0, 1],
  sobre: [-1, 0],
}

export interface Route {
  screen: Screen
  /** Second hash segment, e.g. the project in #projetos/nexus. */
  sub: string
  /** Areas already opened in this browser, on this visit or a previous one. */
  discovered: readonly Screen[]
  /** True while the current area is being visited for the first time. */
  fresh: boolean
}

function parse(): { screen: Screen; sub: string } {
  const [head, sub = ''] = window.location.hash.slice(1).split('/')
  // #contato was a section of the previous layout: keep old links working.
  const name = head === 'contato' ? 'sobre' : head
  const screen = AREAS.find((area) => area === name) ?? 'menu'
  return { screen, sub }
}

const STORAGE_KEY = 'discovered'

function loadDiscovered(): Screen[] {
  try {
    const saved = (localStorage.getItem(STORAGE_KEY) ?? '').split(',')
    return AREAS.filter((area) => saved.includes(area))
  } catch {
    return []
  }
}

function saveDiscovered(areas: readonly Screen[]) {
  try {
    localStorage.setItem(STORAGE_KEY, areas.join(','))
  } catch {
    // not persisting is fine
  }
}

function next(prev: Route | null): Route {
  const { screen, sub } = parse()
  const discovered = prev?.discovered ?? loadDiscovered()
  if (prev?.screen === screen) return { ...prev, sub }
  const fresh = screen !== 'menu' && !discovered.includes(screen)
  return { screen, sub, fresh, discovered: fresh ? [...discovered, screen] : discovered }
}

let route = next(null)
saveDiscovered(route.discovered)
playIntro()
// Someone arrived through a direct link, e.g. #projetos.
if (route.fresh) playDiscovery()

function subscribe(notify: () => void) {
  const onChange = () => {
    const from = route
    const to = next(from)
    const apply = () => {
      // Read the address again: it may have changed while the transition was starting.
      route = next(route)
      saveDiscovered(route.discovered)
      flushSync(notify)
    }
    if (to.screen === from.screen) {
      // The constellation screen plays its own turning sound, as it knows the direction.
      if (to.screen === 'projetos') {
        const at = projects.findIndex((p) => slug(p.title) === to.sub)
        play('move', { pitch: 1.3 - Math.max(0, at) * 0.07 })
      }
      apply()
      return
    }
    if (to.fresh) playDiscovery()
    play(to.screen === 'menu' ? 'back' : 'open', {
      pan: PLACE[to.screen][0] - PLACE[from.screen][0],
    })
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || !document.startViewTransition) {
      apply()
      return
    }
    const root = document.documentElement.style
    root.setProperty('--dx', String(PLACE[to.screen][0] - PLACE[from.screen][0]))
    root.setProperty('--dy', String(PLACE[to.screen][1] - PLACE[from.screen][1]))
    // A quick second key press skips the running transition, which rejects `ready`.
    document.startViewTransition(apply).ready.catch(() => {})
  }
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute() {
  return useSyncExternalStore(subscribe, () => route)
}

export function go(hash: string) {
  window.location.hash = hash
}

/** Change the selection inside a screen without adding a history entry. */
export function select(hash: string) {
  window.location.replace(`#${hash}`)
}
