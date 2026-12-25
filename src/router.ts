import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { projects } from './data/projects'
import { slug } from './data/slug'
import { play, playDiscovery, playIntro } from './sound'

export type Screen = 'menu' | 'projetos' | 'skills' | 'formacao' | 'sobre'

export const AREAS = ['projetos', 'skills', 'formacao', 'sobre'] as const

// posição de cada tela em volta do menu
export const PLACE: Record<Screen, readonly [x: number, y: number]> = {
  menu: [0, 0],
  skills: [0, -1],
  projetos: [1, 0],
  formacao: [0, 1],
  sobre: [-1, 0],
}

export interface Route {
  screen: Screen
  sub: string
  discovered: readonly Screen[]
  fresh: boolean
}

function parse(): { screen: Screen; sub: string } {
  const [head, sub = ''] = window.location.hash.slice(1).split('/')
  // link antigo #contato ainda funciona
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
    // ignora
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
if (route.fresh) playDiscovery()

function subscribe(notify: () => void) {
  const onChange = () => {
    const from = route
    const to = next(from)
    const apply = () => {
      route = next(route)
      saveDiscovered(route.discovered)
      flushSync(notify)
    }
    if (to.screen === from.screen) {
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
    // apertar rápido cancela a transição e o ready rejeita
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

export function select(hash: string) {
  window.location.replace(`#${hash}`)
}
