import type { Action } from '../game/types'

// MIDI pitches. The quarter, chapter and ending share the opening's D–A–E motif.
const phrases = {
  open: [62, 69],
  close: [64, 57],
  apply: [69, 76],
  step: [81],
  undo: [76, 69, 62],
  error: [53, 49],
  hardware: [45, 50],
  research: [74, 81, 88],
  training: [50, 57, 62, 69],
  launch: [62, 69, 76, 78],
  market: [81, 86],
  turn: [62, 69, 76],
  complete: [62, 69, 76, 78, 81],
  win: [50, 57, 64, 66, 69, 74, 81],
  loss: [62, 60, 57, 53, 50],
}
export type SoundCue = keyof typeof phrases

const actions: Partial<Record<Action['type'], SoundCue>> = {
  fleet: 'hardware',
  facility: 'hardware',
  route: 'hardware',
  project: 'hardware',
  research: 'research',
  assess: 'research',
  trial: 'research',
  train: 'training',
  tune: 'training',
  distill: 'training',
  sprint: 'launch',
  pilot: 'launch',
  deploy: 'launch',
  capital: 'market',
  mission: 'market',
  campaign: 'market',
  cancel: 'undo',
  next: 'turn',
}
export const actionSound = (action: Action): SoundCue => actions[action.type] ?? 'apply'

type Track = 'navigation' | 'effect' | 'score'
let context: AudioContext | undefined
let noise: AudioBuffer | undefined
const playing = new Set<{ track: Track; stop: (fade: number) => void }>()
const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)

// Each phrase owns its output and all future notes. Stopping it also cancels
// scheduled attacks, even if the user skips scenes while audio is unlocking.
function instruments(ac: AudioContext, track: Track) {
  const out = ac.createGain()
  out.connect(ac.destination)
  const sources = new Set<AudioScheduledSourceNode>()
  const phrase = { track, stop }
  let fading = false
  let start = 0
  if (!playing.size) document.addEventListener('visibilitychange', silence)
  playing.add(phrase)

  function finish() {
    out.disconnect()
    playing.delete(phrase)
    if (!playing.size) {
      document.removeEventListener('visibilitychange', silence)
      void ac.suspend().catch(() => {})
    }
  }

  function stop(fade: number) {
    if (!sources.size) return finish()
    // Shorten prior crossfades on rapid skips, without restarting the envelope.
    out.gain.setTargetAtTime(0, ac.currentTime, fading ? 0.002 : fade / 5)
    if (!fading) for (const source of sources) source.stop(ac.currentTime + fade)
    fading = true
  }

  function voice(
    source: AudioScheduledSourceNode,
    node: AudioNode,
    t: number,
    length: number,
    level: number,
    attack: number,
  ) {
    const env = ac.createGain()
    node.connect(env).connect(out)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + attack)
    env.gain.exponentialRampToValueAtTime(level * 0.001, t + length)
    sources.add(source)
    source.onended = () => {
      sources.delete(source)
      if (!sources.size) finish()
    }
    source.start(t)
    source.stop(t + length)
  }

  function note(
    at: number,
    pitch: number,
    length: number,
    level: number,
    shape: OscillatorType = 'sine',
    attack = 0.005,
    slide = 0,
  ) {
    const osc = ac.createOscillator()
    const t = start + at
    osc.type = shape
    osc.frequency.setValueAtTime(hz(pitch), t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz(pitch + slide), t + length * 0.55)
    voice(osc, osc, t, length, level, attack)
  }
  function noiseBurst(at: number, frequency: number, length: number, level: number, attack = 0.002) {
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const src = ac.createBufferSource()
    src.buffer = noise
    const filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    src.connect(filter)
    voice(src, filter, start + at, length, level, attack)
  }
  return {
    note,
    noiseBurst,
    stop,
    begin() {
      start = ac.currentTime + 0.008
      return playing.has(phrase)
    },
  }
}

function play(track: Track, arrange: (synth: ReturnType<typeof instruments>) => void) {
  if (
    typeof AudioContext === 'undefined' ||
    document.hidden ||
    navigator.userActivation?.hasBeenActive === false
  )
    return
  try {
    if (!context || context.state === 'closed') context = new AudioContext()
    for (const phrase of playing) {
      if (phrase.track === track) phrase.stop(track === 'score' ? 0.18 : 0.025)
    }
    const synth = instruments(context, track)
    void context
      .resume()
      .then(() => {
        if (synth.begin()) arrange(synth)
      })
      .catch(() => {
        synth.stop(0.012)
      })
  } catch {
    // Audio is optional on restricted browsers and file URLs.
  }
}

export function silence() {
  for (const phrase of playing) phrase.stop(0.012)
}

export function sound(cue: SoundCue) {
  const navigation = cue === 'open' || cue === 'close'
  play(navigation ? 'navigation' : 'effect', ({ note, noiseBurst }) => {
    const finale = cue === 'win' || cue === 'loss'
    const flourish = finale || cue === 'complete' || cue === 'turn' || cue === 'launch'
    const gap = finale ? 0.22 : flourish ? 0.115 : 0.056
    const tail = finale ? 1.9 : flourish ? 0.9 : cue === 'research' ? 0.56 : 0.22
    const bright = cue === 'market' || cue === 'research' || flourish
    if (flourish) {
      note(0, 48, 0.45, 0.095, 'sine', 0.008, -18)
      note(0, 38, tail * 1.7, 0.065, 'triangle', 0.04)
      noiseBurst(0, 850, tail * 0.75, 0.07, 0.03)
    }
    if (cue === 'training') note(0, 38, 0.52, 0.065, 'triangle', 0.06, 20)
    phrases[cue].forEach((pitch, i) => {
      const t = i * gap
      if (cue === 'hardware') noiseBurst(t, i ? 1100 : 2800, 0.1, 0.17)
      note(t, pitch, tail, 0.052, cue === 'training' || cue === 'hardware' ? 'triangle' : 'sine')
      if (bright) note(t, pitch + 12.05, tail * 0.45, 0.012)
    })
  })
}

// Four short movements, no looping score. Two slightly detuned voices per
// chord tone give the pad a slow beat underneath the plucked melody.
const movements = [
  { chord: [38, 45, 52, 57], melody: [62, 69, 76] },
  { chord: [34, 41, 50, 57], melody: [65, 69, 74, 72] },
  { chord: [31, 43, 50, 58], melody: [55, 62, 69, 70, 74] },
  { chord: [38, 45, 54, 64], melody: [62, 69, 76, 78, 81] },
]
export function introSound(index: number) {
  const movement = movements[index]
  if (!movement) return
  play('score', ({ note, noiseBurst }) => {
    note(0, 48, 0.8, 0.13, 'sine', 0.015, -22)
    noiseBurst(0, 720, 1.94, 0.075, 0.48)
    movement.chord.forEach((pitch, i) => {
      note(0.04 * i, pitch, 8, 0.048, 'triangle', 0.86)
      note(0.04 * i, pitch + 0.065, 8, 0.032, 'sine', 1.18)
    })
    movement.melody.forEach((pitch, i) => {
      const t = 0.08 + i * 0.62
      note(t, pitch, 2.6, 0.052, 'triangle', 0.036)
      note(t + 0.31, pitch + 12, 1.8, 0.014, 'sine', 0.018)
    })
  })
}
