import { useSyncExternalStore } from 'react'
import { createAmbience } from './ambience'
import { createEffects, type Effects, type Shape } from './effects'
import introUrl from './assets/intro.mp3'
import questUrl from './assets/quest-update.mp3'

const STORAGE_KEY = 'sound'
const listeners = new Set<() => void>()
let enabled = true
let ctx: AudioContext | null = null
let effects: Effects | null = null

try {
  enabled = localStorage.getItem(STORAGE_KEY) !== 'off'
} catch {
  // storage unavailable: keep the default
}

const INTRO_KEY = 'intro-played'
const intro = new Audio(introUrl)
const quest = new Audio(questUrl)

/** Clips the browser refused to play because the visitor hasn't interacted yet. */
const waiting = new Set<HTMLAudioElement>()
const GESTURES = ['pointerdown', 'pointerup', 'click', 'keydown'] as const

function playClip(clip: HTMLAudioElement) {
  if (!enabled) return
  clip.currentTime = 0
  clip.play().then(
    () => {
      if (clip !== intro) return
      try {
        localStorage.setItem(INTRO_KEY, 'yes')
      } catch {
        // it will simply play again next time
      }
    },
    (error: DOMException) => {
      if (error.name === 'NotAllowedError') waiting.add(clip)
    },
  )
}

for (const gesture of GESTURES) {
  const flush = () => {
    // Empty the queue first, so press and release don't start the same clip twice.
    const clips = [...waiting]
    waiting.clear()
    clips.forEach(playClip)
    if (enabled) {
      start()
      if (ctx?.state === 'suspended') void ctx.resume()
    }
  }
  window.addEventListener(gesture, flush, { capture: true })
}

/** Greeting for the first time someone opens the site in this browser. */
export function playIntro() {
  try {
    if (localStorage.getItem(INTRO_KEY)) return
  } catch {
    // storage unavailable: treat it as a first visit
  }
  playClip(intro)
}

/** An area was entered for the first time. Quieter while the greeting is still speaking. */
export function playDiscovery() {
  quest.volume = intro.paused && !waiting.has(intro) ? 0.4 : 0.2
  playClip(quest)
}

function start() {
  if (ctx) return
  ctx = new AudioContext()
  const master = new GainNode(ctx, { gain: 0.6 })
  // Keeps many simultaneous sounds from distorting.
  master.connect(new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 5 })).connect(ctx.destination)
  effects = createEffects(ctx, master)
  const audio = ctx
  const queue = createAmbience(audio, master)
  queue(audio.currentTime + 4)
  // The audio clock stops while suspended, so nothing piles up in the meantime.
  window.setInterval(() => queue(audio.currentTime + 4), 1000)
}

const lastPlayed = new Map<string, number>()

export function play(cue: keyof Effects, shape: Shape = {}) {
  if (!enabled) return
  // Hovering is not a gesture: the browser keeps audio locked until the first click or key.
  if (cue === 'hover' && !effects) return
  start()
  if (!ctx || !effects) return
  if (ctx.state === 'suspended') void ctx.resume()
  const now = performance.now()
  if (now - (lastPlayed.get(cue) ?? -1e9) < 28) return
  lastPlayed.set(cue, now)
  effects[cue](shape)
}

/** Everything clickable answers the mouse, from the side of the screen where it is. */
function listenToPage() {
  const panOf = (el: Element) => {
    const box = el.getBoundingClientRect()
    return ((box.left + box.width / 2) / window.innerWidth) * 2 - 1
  }
  const find = (e: Event) => (e.target instanceof Element ? e.target.closest('a, button') : null)
  let over: Element | null = null
  window.addEventListener('pointerover', (e) => {
    const el = find(e)
    if (el === over) return
    over = el
    // Stars ring with their own note instead; see Skills.
    if (!el || e.pointerType !== 'mouse' || el.classList.contains('star')) return
    play('hover', { pan: panOf(el) })
  })
  window.addEventListener('click', (e) => {
    const el = find(e)
    if (!el || el.classList.contains('star')) return
    const leaves = el instanceof HTMLAnchorElement && !el.getAttribute('href')?.startsWith('#')
    play(leaves ? 'confirm' : 'press', { pan: panOf(el) })
  })
}
listenToPage()

export function toggleSound() {
  enabled = !enabled
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    // not persisting is fine
  }
  if (enabled) play('open')
  else {
    void ctx?.suspend()
    intro.pause()
    quest.pause()
    waiting.clear()
  }
  listeners.forEach((notify) => notify())
}

document.addEventListener('visibilitychange', () => {
  if (!ctx || !enabled) return
  void (document.hidden ? ctx.suspend() : ctx.resume())
})

export function useSound() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => enabled,
  )
}
