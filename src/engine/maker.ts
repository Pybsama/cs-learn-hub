import { validOptions } from './query'
import {
  type Machine,
  actions,
  actionText,
  digit,
  gates,
  runMachine,
  validMachine,
  gateText,
} from './studio/device'
import {
  type Project,
  createProject,
  encodeProject,
  readProject,
  projectError,
  validProject,
  outcome,
  projectText,
} from './studio/project'

export type Maker = { kind: 'maker'; device: Machine } & (
  | { mode: 'play'; limit: number; end: number; visit?: 1 | 2; sample: string }
  | { mode: 'forecast'; inputs: string[] }
  | { mode: 'fix'; fields: number[]; cases: [string, number, 1 | 2][]; sample: string }
  | { mode: 'build'; sample: Project }
)
const numbers = Array.from({ length: 10 }, (_, i) => String(i))
export const rules = [
  { label: 'Starting number', options: numbers, codes: numbers },
  ...['A', 'B'].map((k) => ({
    label: `Button ${k}`,
    options: actions.map((op) => actionText[op]),
    codes: [...actions],
  })),
  {
    label: 'Show screen 2 when n is',
    options: ['At least', 'Below', 'Exactly', 'Odd'],
    codes: [...gates],
  },
  { label: 'Compare with', options: numbers, codes: numbers },
  { label: 'At the limits', options: ['Stop at 0 or 9', 'Wrap around'], codes: ['stop', 'wrap'] },
]
export function setting(m: Machine) {
  return [m.start, ...m.ops, m.gate, m.target, m.edge].join(' ')
}
export function withRules(m: Machine, plan: string): Machine {
  const [start, a, b, gate, target, edge] = plan.split(' ')
  return {
    ...m,
    start: Number(start),
    ops: [a, b] as Machine['ops'],
    gate: gate as Machine['gate'],
    target: Number(target),
    edge: edge as Machine['edge'],
  }
}
export function makerStart(a: Maker) {
  return a.mode === 'build'
    ? encodeProject(createProject(a.device))
    : a.mode === 'fix'
      ? setting(a.device)
      : ''
}
export function makerExample(a: Maker) {
  if (a.mode === 'build') return encodeProject(a.sample)
  if (a.mode === 'forecast') return a.inputs.map((keys) => outcome(a.device, keys).screen).join(' ')
  return a.sample
}
export function makerDraft(a: Maker, s: string) {
  if (a.mode === 'build') return validProject(s)
  if (a.mode === 'play') return s.length <= a.limit && /^[AB]*$/.test(s)
  if (a.mode === 'forecast') return s.length <= 100 && !/[\r\n]/.test(s)
  return validOptions(rules, setting(a.device), s, a.fields)
}
export function makerDescription(a: Maker, s: string) {
  if (a.mode === 'build') return projectText(readProject(s))
  if (a.mode === 'fix') {
    const m = withRules(a.device, s)
    return `Start at ${m.start}. A · ${actionText[m.ops[0]]}. B · ${actionText[m.ops[1]]}. ${m.edge === 'wrap' ? 'Wrap' : 'Stop'} at the limits. Screen 2 if ${gateText(m)}.`
  }
  return s
}
export function makerError(a: Maker, s: string) {
  if (!makerDraft(a, s)) return 'Use the available controls and keep the test short.'
  if (a.mode === 'build') return projectError(readProject(s))
  if (a.mode === 'play') {
    const frames = runMachine(a.device, s)
    const last = frames.at(-1)
    if (last?.value !== a.end)
      return `You reached ${last?.value}. Aim to finish at ${a.end}. ${s.length === a.limit ? 'Undo a press to make room.' : 'Try a different sequence.'}`
    if (a.visit && !frames.some((r) => r.active === (a.visit === 2)))
      return `You ended at ${a.end}. Visit screen ${a.visit} along the way too.`
  } else if (a.mode === 'forecast') {
    const guesses = s
      .trim()
      .split(/[,\s]+/)
      .filter(Boolean)
    for (const [i, keys] of a.inputs.entries()) {
      const r = outcome(a.device, keys)
      if (guesses[i] !== String(r.screen))
        return `${keys} ends at ${r.value}. That gives screen ${r.screen}. Restart at ${a.device.start} for the next case.`
    }
    if (guesses.length !== a.inputs.length) return 'Give one final screen number per test.'
  } else {
    const m = withRules(a.device, s)
    for (const [keys, expected, screen] of a.cases) {
      const r = outcome(m, keys)
      if (r.value !== expected)
        return `${keys} ends at ${r.value}. It should reach ${expected}. Check the start and the change for each press.`
      if (r.screen !== screen)
        return `${keys} reached the right number but showed screen ${r.screen}. Aim for screen ${screen}. Check the condition at ${expected}.`
    }
  }
}
export function makerIssues(a: Maker) {
  if (!validMachine(a.device)) return ['Invalid project device']
  if (a.mode === 'play' && (!Number.isInteger(a.limit) || a.limit < 1 || a.limit > 12 || !digit(a.end)))
    return ['Check the press limit and goal']
  if (a.mode === 'fix' || a.mode === 'forecast') {
    const rows = a.mode === 'fix' ? a.cases.map((c) => c[0]) : a.inputs
    if (
      rows.length < 2 ||
      rows.length > 6 ||
      rows.some((s) => !/^[AB]{1,12}$/.test(s)) ||
      new Set(rows).size !== rows.length
    )
      return ['Check the test inputs']
    if (a.mode === 'fix' && a.fields.some((i) => !rules[i])) return ['Invalid rule control']
  }
  if (!makerError(a, makerStart(a)) || makerError(a, makerExample(a)))
    return ['Project unreachable or already solved']
  return []
}
