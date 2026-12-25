/*
 * Interface sound effects, all synthesised: stone, metal, air and bells in a large hall.
 */

export interface Shape {
  /** Position between the ears, -1 to 1. */
  pan?: number
  /** Frequency multiplier. */
  pitch?: number
  /** Loudness multiplier. */
  force?: number
}

/** D minor pentatonic over three octaves, so any order of stars sounds like a melody. */
const SCALE = [0, 3, 5, 7, 10]
/** Height on screen (0 bottom, 1 top) to a note of the scale, in Hz. */
export function noteAt(height: number) {
  const step = Math.round(Math.max(0, Math.min(1, height)) * 13)
  return 220 * 2 ** ((5 + SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12)
}

export function createEffects(audio: BaseAudioContext, out: AudioNode) {
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  const grains = noise.getChannelData(0)
  for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 2 - 1

  // The hall: noise fading over 2.6 s, different in each ear.
  const impulse = audio.createBuffer(2, Math.round(audio.sampleRate * 2.6), audio.sampleRate)
  for (const side of [0, 1]) {
    const data = impulse.getChannelData(side)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2
    }
  }
  const hall = new ConvolverNode(audio, { buffer: impulse })
  hall
    .connect(new BiquadFilterNode(audio, { type: 'lowpass', frequency: 3800 }))
    .connect(new GainNode(audio, { gain: 0.5 }))
    .connect(out)

  /** A place to play into: panned, partly dry, partly through the hall. */
  const spot = (pan: number, echo: number) => {
    const panner = new StereoPannerNode(audio, { pan: Math.max(-1, Math.min(1, pan)) })
    panner.connect(out)
    panner.connect(new GainNode(audio, { gain: echo })).connect(hall)
    return panner
  }
  const envelope = (at: number, rise: number, length: number, volume: number) => {
    const gain = new GainNode(audio, { gain: 0 })
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), at + rise)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    return gain
  }
  const tone = (
    to: AudioNode,
    [from, until]: [number, number],
    delay: number,
    rise: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
  ) => {
    const at = audio.currentTime + delay
    const osc = new OscillatorNode(audio, { type, frequency: from })
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(until, at + length * 0.6)
    osc.connect(envelope(at, rise, length, volume)).connect(to)
    osc.start(at)
    osc.stop(at + length)
  }
  const air = (
    to: AudioNode,
    [from, until]: [number, number],
    q: number,
    delay: number,
    rise: number,
    length: number,
    volume: number,
  ) => {
    const at = audio.currentTime + delay
    const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true })
    const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: from, Q: q })
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(until, at + length)
    source.connect(filter).connect(envelope(at, rise, length, volume)).connect(to)
    source.start(at, Math.random() * 1.5)
    source.stop(at + length)
  }
  /** Struck metal: partials that are not whole multiples, the high ones dying first. */
  const bell = (to: AudioNode, frequency: number, delay: number, length: number, volume: number) => {
    const partials = [[1, 1, 1], [2.01, 0.42, 0.7], [2.99, 0.2, 0.45], [5.42, 0.1, 0.22]]
    for (const [ratio, level, life] of partials) {
      const f = frequency * ratio
      tone(to, [f, f], delay, 0.004, length * life, volume * level)
    }
  }
  /** Tiny changes keep repeated sounds from feeling mechanical. */
  const vary = (amount: number) => 1 + (Math.random() - 0.5) * amount

  return {
    hover({ pan = 0 }: Shape) {
      const to = spot(pan, 0.12)
      air(to, [2600 * vary(0.3), 1700], 3, 0, 0.004, 0.05, 0.11)
      tone(to, [330 * vary(0.08), 250], 0, 0.004, 0.06, 0.035, 'triangle')
    },
    press({ pan = 0 }: Shape) {
      const to = spot(pan, 0.25)
      air(to, [1500, 420], 1.4, 0, 0.003, 0.09, 0.3)
      tone(to, [190 * vary(0.06), 82], 0, 0.003, 0.16, 0.3)
      bell(to, 1180 * vary(0.05), 0.012, 0.25, 0.02)
    },
    move({ pan = -0.4, pitch = 1 }: Shape) {
      const to = spot(pan, 0.2)
      air(to, [1900 * pitch, 700 * pitch], 2, 0, 0.003, 0.07, 0.24)
      tone(to, [300 * pitch, 190 * pitch], 0, 0.003, 0.11, 0.16, 'triangle')
    },
    /** End of a list: nothing further that way. */
    stop({ pan = -0.4 }: Shape) {
      const to = spot(pan, 0.1)
      tone(to, [105, 58], 0, 0.004, 0.17, 0.34)
      air(to, [380, 160], 1, 0, 0.004, 0.09, 0.2)
    },
    open({ pan = 0 }: Shape) {
      const to = spot(pan * 0.7, 0.6)
      air(spot(-pan * 0.5, 0.3), [260, 1900], 1.1, 0, 0.2, 0.55, 0.2)
      tone(to, [86, 41], 0.1, 0.006, 0.9, 0.55)
      air(to, [520, 120], 0.8, 0.1, 0.004, 0.22, 0.32)
      bell(to, 293.66, 0.13, 1.9, 0.045)
      bell(to, 440, 0.2, 1.6, 0.025)
    },
    back({ pan = 0 }: Shape) {
      const to = spot(pan * 0.7, 0.45)
      air(to, [1700, 220], 1.1, 0, 0.05, 0.45, 0.2)
      tone(to, [72, 38], 0.2, 0.006, 0.6, 0.5)
      air(to, [400, 110], 0.8, 0.2, 0.004, 0.16, 0.26)
    },
    /** The sky turning to another constellation: wind crossing from ear to ear. */
    turn({ pan = 1 }: Shape) {
      const at = audio.currentTime
      const to = spot(pan * 0.9, 0.5)
      to.pan.setValueAtTime(pan * 0.9, at)
      to.pan.linearRampToValueAtTime(-pan * 0.9, at + 0.8)
      air(to, [280, 1300], 0.9, 0, 0.3, 0.95, 0.26)
      tone(to, [55, 74], 0, 0.25, 1, 0.24)
      for (const i of [0, 1, 2]) bell(to, noteAt(0.55 + i * 0.16), 0.38 + i * 0.09, 1.3, 0.018)
    },
    star({ pan = 0, pitch = 440, force = 1 }: Shape) {
      bell(spot(pan, 0.9), pitch, 0, 1.1 + force * 1.5, 0.16 * force)
    },
    /** Every star of a constellation has been touched. */
    complete() {
      const notes = [146.83, 220, 293.66, 349.23, 440, 587.33, 880]
      notes.forEach((f, i) => bell(spot((i % 2 ? 0.5 : -0.5) * (i / 6), 1), f, i * 0.085, 3.6, 0.085))
      tone(spot(0, 0.6), [73.42, 73.42], 0.1, 0.5, 3.4, 0.36)
      air(spot(0, 0.8), [900, 5200], 0.8, 0, 0.7, 1.8, 0.06)
    },
    /** A heavy object clicking round as it is turned by hand. */
    ratchet({ pan = 0.4, force = 1 }: Shape) {
      const to = spot(pan, 0.2)
      air(to, [3100 * vary(0.2), 1500], 4, 0, 0.002, 0.035, 0.32 * force)
      tone(to, [240 * vary(0.1), 150], 0, 0.002, 0.05, 0.13 * force, 'triangle')
    },
    grab({ pan = 0.4 }: Shape) {
      const to = spot(pan, 0.3)
      tone(to, [130, 88], 0, 0.004, 0.16, 0.3)
      bell(to, 740 * vary(0.05), 0, 0.6, 0.03)
    },
    /** Leaving for GitHub, LinkedIn or email. */
    confirm({ pan = 0 }: Shape) {
      const to = spot(pan, 0.7)
      bell(to, 587.33, 0, 1.4, 0.1)
      bell(to, 880, 0.09, 1.8, 0.09)
      tone(to, [98, 60], 0, 0.004, 0.3, 0.3)
    },
  }
}

export type Effects = ReturnType<typeof createEffects>
