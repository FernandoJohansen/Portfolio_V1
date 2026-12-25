import { useEffect } from 'react'

/** Standard mapping: button index -> the key it stands for. */
const buttons: [number, string][] = [
  [12, 'ArrowUp'],
  [13, 'ArrowDown'],
  [14, 'ArrowLeft'],
  [15, 'ArrowRight'],
  [1, 'Escape'],
]

function pressedKeys(pad: Gamepad) {
  const keys = new Set<string>()
  for (const [index, key] of buttons) if (pad.buttons[index]?.pressed) keys.add(key)
  const [x = 0, y = 0] = pad.axes
  if (Math.max(Math.abs(x), Math.abs(y)) > 0.6) {
    if (Math.abs(x) > Math.abs(y)) keys.add(x > 0 ? 'ArrowRight' : 'ArrowLeft')
    else keys.add(y > 0 ? 'ArrowDown' : 'ArrowUp')
  }
  return keys
}

/** Lets a controller drive the same shortcuts as the keyboard. Idle until one is connected. */
export function useGamepad() {
  useEffect(() => {
    let frame = 0
    let held = new Set<string>()
    const poll = () => {
      const pad = navigator.getGamepads().find((p) => p?.connected)
      if (!pad) {
        frame = 0
        return
      }
      const now = pressedKeys(pad)
      for (const key of now) {
        if (!held.has(key)) window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }))
      }
      held = now
      frame = requestAnimationFrame(poll)
    }
    const connect = () => {
      if (!frame) frame = requestAnimationFrame(poll)
    }
    window.addEventListener('gamepadconnected', connect)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('gamepadconnected', connect)
    }
  }, [])
}
