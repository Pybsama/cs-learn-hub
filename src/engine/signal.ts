import type { Activity } from './types'

export type SignalRule = Exclude<Extract<Activity, { kind: 'switches' }>['target'], number>

export function bitSum(bits: string) {
  return Number.parseInt(bits, 2)
}

export function places(bits: string) {
  return [...bits].map((_, i) => 2 ** (bits.length - i - 1))
}

/** Power depends on which lamps are on. Editing depends on which bits differ from the start. */
export function setting(target: SignalRule, start: string, bits: string) {
  const value = bitSum(bits)
  const changed = 'changes' in target
  const count = [...bits].filter((b, i) => b !== (changed ? start[i] : '0')).length
  const fits = value >= target.min && (!changed || value <= target.max)
  const works = fits && count === (changed ? target.changes : target.lit)
  return { bits, value, count, fits, works }
}

/** The optional comparison uses the same rules as the task. A board has at most five bits. */
export function inspectSignal(target: SignalRule, start: string, bits: string) {
  const result = setting(target, start, bits)
  const peers = Array.from({ length: 2 ** start.length }, (_, i) =>
    setting(target, start, i.toString(2).padStart(start.length, '0')),
  ).filter((p) => p.count === result.count)
  return { ...result, peers }
}
