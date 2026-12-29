import { Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

type Note = [start: number, hz: number, duration: number, wave: OscillatorType]
const tunes: Record<string, Note[]> = {
  Chime: [
    [0, 523, 0.48, 'sine'],
    [0.13, 659, 0.53, 'sine'],
    [0.29, 784, 0.68, 'sine'],
    [0.46, 1047, 0.58, 'sine'],
  ],
  March: [
    [0, 147, 0.14, 'triangle'],
    [0.2, 220, 0.07, 'triangle'],
    [0.32, 165, 0.09, 'triangle'],
    [0.46, 147, 0.18, 'triangle'],
    [0.72, 196, 0.19, 'triangle'],
  ],
  Hum: [
    [0, 196, 0.83, 'sine'],
    [0.08, 294, 0.86, 'sine'],
  ],
}
export function Band({ sound }: { sound: string }) {
  const audio = useRef<AudioContext | null>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, fail] = useState(false)
  useEffect(
    () => () => {
      const active = audio.current
      audio.current = null
      if (active && active.state !== 'closed') void active.close()
    },
    [],
  )
  async function hear() {
    if (audio.current) return
    const end = () => {
      const active = audio.current
      if (!active) return
      audio.current = null
      if (active.state !== 'closed') void active.close()
      setPlaying(false)
    }
    try {
      const context = new AudioContext()
      audio.current = context
      setPlaying(true)
      await context.resume()
      if (audio.current !== context) return
      const score = tunes[sound]
      const start = context.currentTime + 0.03
      let pending = score.length
      for (const [wait, freq, length, wave] of score) {
        const source = context.createOscillator(),
          gain = context.createGain()
        const t = start + wait
        source.type = wave
        source.frequency.value = freq
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(0.061, t + Math.min(0.018, length / 3))
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
        source.connect(gain).connect(context.destination)
        source.onended = () => {
          if (!--pending && audio.current === context) end()
        }
        source.start(t)
        source.stop(t + length + 0.01)
      }
    } catch {
      end()
      fail(true)
    }
  }
  return failed ? (
    <p className="sql-note" role="status">
      Sound is unavailable. You can still follow the written path.
    </p>
  ) : (
    <button type="button" className="example-case" onClick={hear} disabled={playing}>
      <Volume2 size={19} aria-hidden />
      {playing ? 'Playing…' : `Hear ${sound}`}
    </button>
  )
}
