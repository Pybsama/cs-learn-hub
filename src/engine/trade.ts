import { type Deck, steps, program, deckIssues, validProgram } from './sequence'

export const plans = ['total', 'log', 'recent'] as const
type Plan = (typeof plans)[number]
export const planNames: Record<Plan, string> = {
  total: 'Total only',
  log: 'Event log',
  recent: 'Total + recent',
}
export const measures = ['slots', 'reads', 'writes', 'undo'] as const
type Measure = (typeof measures)[number]
type Metrics = Record<Measure, number>
export const titles: Record<Measure, string> = {
  slots: 'File slots',
  reads: 'Reopen reads',
  writes: 'Edit writes',
  undo: 'Undos kept',
}
export type Argument = {
  plan: Plan
  keep: number
  benefit: Measure | ''
  cost: Measure | ''
  proof: string
  note?: string
}
export type Trade = { kind: 'trade'; edits: number[] } & (
  | ({ mode: 'pair' } & Deck)
  | { mode: 'recover'; plan: Plan; keep: number; test: number }
  | {
      mode: 'argue'
      limits: Partial<Metrics>
      opponent: 'total' | 'log'
      test: number
      sample: Argument
    }
)
export type Brief = Trade & { mode: 'argue' }
export function signed(n: number) {
  return n > 0 ? `+${n}` : String(n)
}

// Each saved number takes one slot. A log starts at a known zero. The
// recent design writes the running total and one circular buffer cell.
export function restart(edits: number[], plan: Plan, keep: number) {
  const total = edits.reduce((sum, n) => sum + n, 0)
  const n = edits.length
  const history = plan === 'total' ? [] : plan === 'recent' ? edits.slice(-keep) : edits.slice()
  const metrics: Metrics = {
    slots: history.length + (plan === 'log' ? 0 : 1),
    reads: plan === 'log' ? n : 1,
    writes: plan === 'recent' ? 2 * n : n,
    undo: history.length,
  }
  const values = [total]
  for (const delta of history.slice().reverse()) values.push(values[values.length - 1] - delta)
  return { total, metrics, history, values }
}
export function comparePlans(a: Brief, d: Argument) {
  return { chosen: restart(a.edits, d.plan, d.keep), rival: restart(a.edits, a.opponent, 0) }
}
export function decodeArgument(s: string): Argument {
  return JSON.parse(s)
}
export function encodeArgument(arg: Argument) {
  return JSON.stringify(arg)
}
export function tradeStart(a: Trade) {
  return a.mode === 'argue'
    ? encodeArgument({ plan: a.opponent, keep: 1, benefit: '', cost: '', proof: '' })
    : a.mode === 'pair'
      ? program(a.starter ?? [])
      : ''
}
export function tradeExample(a: Trade) {
  if (a.mode === 'pair') return program(a.sample)
  if (a.mode === 'recover')
    return restart(a.edits, a.plan, a.keep)
      .values.slice(0, a.test + 1)
      .join(' ')
  return encodeArgument(a.sample)
}
export function tradeDraft(a: Trade, s: string) {
  if (a.mode === 'pair') return validProgram(a, s)
  if (a.mode === 'recover') return s.length <= 100 && !/[\r\n]/.test(s)
  if (s.length > 3000) return false
  try {
    const d = decodeArgument(s)
    return (
      !!d &&
      Object.keys(d).every((k) => ['plan', 'keep', 'cost', 'benefit', 'proof', 'note'].includes(k)) &&
      plans.includes(d.plan) &&
      Number.isInteger(d.keep) &&
      d.keep >= 1 &&
      d.keep <= a.edits.length &&
      [d.cost, d.benefit].every((k) => k === '' || measures.includes(k)) &&
      typeof d.proof === 'string' &&
      d.proof.length <= 12 &&
      !/[\r\n]/.test(d.proof) &&
      (d.note === undefined || (typeof d.note === 'string' && d.note.length <= 400))
    )
  } catch {
    return false
  }
}

function breaksLimit(k: Measure, score: number, limit: number | undefined) {
  return limit !== undefined && (k === 'undo' ? score < limit : score > limit)
}
export function targets(a: Brief) {
  return measures
    .filter((k) => a.limits[k] !== undefined)
    .map((k) => `${titles[k]} ${k === 'undo' ? '≥' : '≤'} ${a.limits[k]}`)
}
export function choiceName(d: Argument) {
  return planNames[d.plan] + (d.plan === 'recent' ? ` (${d.keep})` : '')
}
export function writing(a: Brief, d: Argument) {
  const { chosen, rival } = comparePlans(a, d)
  function amount(n: number, unit: string) {
    return `${n} ${unit}${n === 1 ? '' : 's'}`
  }
  function fact(key: Measure | '') {
    if (key === '') return '…'
    const own = chosen.metrics[key],
      other = rival.metrics[key]
    if (key === 'undo') return `I can undo ${amount(own, 'edit')} instead of ${other}`
    if (key === 'writes') return `saving takes ${amount(own, 'write')} instead of ${other}`
    if (key === 'reads') return `reopening takes ${amount(own, 'read')} instead of ${other}`
    return `the file needs ${amount(own, 'slot')} instead of ${other}`
  }
  return `I chose ${choiceName(d)} over ${planNames[a.opponent]} because ${fact(d.benefit)}. The trade-off is that ${fact(d.cost)}. ${a.test ? `After ${amount(a.test, 'undo')}` : 'On reopening'} I expect ${d.proof || '…'}.${d.note ? `\n${d.note}` : ''}`
}
export function tradeError(a: Trade, s: string) {
  if (!tradeDraft(a, s)) return 'Check the storage choices or use a short answer.'
  if (a.mode === 'pair') {
    const other = restart(steps(s).map(Number), 'log', 0)
    const wanted = restart(a.edits, 'log', 0)
    if (other.total !== wanted.total || other.history.length < 1)
      return `The reference ends at ${wanted.total}. Make your edits reach the same number before comparing histories.`
    if (other.values[1] === wanted.values[1])
      return 'Both histories still give the same value after one undo. Can you finish with a different last edit?'
    return
  }
  if (a.mode === 'recover') {
    const { values } = restart(a.edits, a.plan, a.keep)
    const got = s
      .trim()
      .split(/[,\s]+/)
      .filter(Boolean)
    for (let i = 0; i <= a.test; i++)
      if (got[i] !== String(values[i]))
        return i === 0
          ? `On reopening, the total should be ${values[i]}. Check what the design stored.`
          : `Undo ${i} should leave ${values[i]}. Reverse the newest remaining edit first.`
    if (got.length !== a.test + 1) return 'Stop after the requested number of undos.'
    return
  }
  const d = decodeArgument(s)
  const { chosen, rival } = comparePlans(a, d)
  for (const key of measures) {
    const score = chosen.metrics[key]
    if (breaksLimit(key, score, a.limits[key]))
      return `${titles[key]} · ${score} breaks the limit. You need ${key === 'undo' ? 'at least' : 'at most'} ${a.limits[key]}. Try another design or adjust how many changes you keep.`
  }
  if (!d.benefit) return 'Choose a measure where your design meets a limit that the other one breaks.'
  if (!breaksLimit(d.benefit, rival.metrics[d.benefit], a.limits[d.benefit]))
    return `${planNames[a.opponent]} does not break a limit on ${titles[d.benefit].toLowerCase()}. Cite the requirement it misses.`
  if (!d.cost) return 'Which measurement gets worse with your choice?'
  const key = d.cost
  const worse =
    key === 'undo' ? chosen.metrics[key] < rival.metrics[key] : chosen.metrics[key] > rival.metrics[key]
  if (!worse)
    return `Compare ${titles[key].toLowerCase()} again. Your design has ${chosen.metrics[key]} against ${rival.metrics[key]}. Choose a real drawback.`
  if (d.proof.trim() !== String(chosen.values[a.test]))
    return `The test leaves ${chosen.values[a.test]}. Start from ${chosen.total} ${a.test ? `and reverse the last ${a.test} ${a.test === 1 ? 'edit' : 'edits'}, newest first` : 'on reopening'}.`
}
export function tradeIssues(a: Trade) {
  if (
    a.edits.length < 2 ||
    a.edits.length > 9 ||
    a.edits.some((n) => !Number.isInteger(n) || n === 0 || Math.abs(n) > 5)
  )
    return ['Use a short list of small edits']
  if (a.mode === 'pair') {
    if (deckIssues(a).length || a.commands.some((c) => !/^[+-][1-5]$/.test(c)))
      return ['Choose a small set of signed edits']
  } else {
    if (!Number.isInteger(a.test) || a.test < 0 || a.test > a.edits.length)
      return ['Choose a reachable test']
    if (
      a.mode === 'recover' &&
      (!plans.includes(a.plan) ||
        !Number.isInteger(a.keep) ||
        a.keep < 1 ||
        a.keep > a.edits.length ||
        restart(a.edits, a.plan, a.keep).metrics.undo < a.test)
    )
      return ['Undo history too short']
    if (
      a.mode === 'argue' &&
      (!['log', 'total'].includes(a.opponent) ||
        Object.values(a.limits).some((n) => !Number.isInteger(n) || n < 0) ||
        a.test > (a.limits.undo ?? 0))
    )
      return ['Invalid comparison constraints']
  }
  if (!tradeError(a, tradeStart(a)) || tradeError(a, tradeExample(a)))
    return ['Check the worked argument and the alternative']
  return []
}
