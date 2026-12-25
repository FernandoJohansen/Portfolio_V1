/** Slow chords in D minor, as frequencies in Hz. */
const CHORDS = [
  [73.42, 146.83, 220, 349.23],
  [58.27, 146.83, 233.08, 349.23],
  [87.31, 130.81, 220, 349.23],
  [65.41, 130.81, 196, 329.63],
]
const CHORD_SECONDS = 14
/** Overall level: audible, but under the voice clip and the discovery sound. */
const VOLUME = 1.7
/** Notes that sit well over every chord above. */
const NOTES = [440, 523.25, 587.33, 698.46, 880]

/**
 * Original background sound, generated live: wind, long chords and a few distant notes.
 * Returns a function that queues the music up to a given time of the audio clock.
 */
export function createAmbience(audio: BaseAudioContext, out: AudioNode) {
  const bus = new GainNode(audio, { gain: 0 })
  bus.gain.setValueAtTime(0, audio.currentTime)
  bus.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + 5)
  bus.connect(out)

  // Wind: filtered noise whose colour drifts, so the loop is never noticed.
  const buffer = audio.createBuffer(1, audio.sampleRate * 7, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = new AudioBufferSourceNode(audio, { buffer, loop: true })
  const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 380, Q: 0.9 })
  for (const [frequency, depth] of [[0.06, 170], [0.023, 90]]) {
    const drift = new OscillatorNode(audio, { frequency })
    drift.connect(new GainNode(audio, { gain: depth })).connect(filter.frequency)
    drift.start()
  }
  noise.connect(filter).connect(new GainNode(audio, { gain: 0.05 })).connect(bus)
  noise.start()

  // Echo that makes the notes feel far away.
  const echo = new DelayNode(audio, { delayTime: 0.62, maxDelayTime: 1 })
  const feedback = new GainNode(audio, { gain: 0.5 })
  echo.connect(feedback).connect(echo)
  echo.connect(bus)
  const warm = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 700 })
  warm.connect(bus)

  const voice = (
    frequency: number,
    at: number,
    rise: number,
    length: number,
    volume: number,
    type: OscillatorType,
    into: AudioNode[],
  ) => {
    const osc = new OscillatorNode(audio, { frequency, type, detune: Math.random() * 10 - 5 })
    const gain = new GainNode(audio, { gain: 0 })
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + rise)
    gain.gain.linearRampToValueAtTime(0, at + length)
    osc.connect(gain)
    into.forEach((node) => gain.connect(node))
    osc.start(at)
    osc.stop(at + length)
  }

  let next = audio.currentTime + 0.5
  let step = 0
  return (until: number) => {
    while (next < until) {
      for (const frequency of CHORDS[step % CHORDS.length]) {
        // Chords overlap, so one melts into the next.
        voice(frequency, next, 5, CHORD_SECONDS + 6, 0.016, 'triangle', [warm])
      }
      for (let i = 0; i < 2; i++) {
        const note = NOTES[Math.floor(Math.random() * NOTES.length)]
        const at = next + 3 + i * 6 + Math.random() * 4
        voice(note, at, 0.06, 3.2, 0.012, 'sine', [bus, echo])
      }
      next += CHORD_SECONDS
      step++
    }
  }
}
