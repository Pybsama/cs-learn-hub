import { bitSum } from './base'
export const stages = ['index', 'read', 'allow', 'balance', 'stored', 'shown'] as const
type Stage = (typeof stages)[number]
export const stageName: Record<Stage, string> = {
  index: 'Decode index',
  read: 'Read count',
  allow: 'Accept?',
  balance: 'Calculate',
  stored: 'Stored count',
  shown: 'Page count',
}
type Fault = 'reverse' | 'next' | 'strict' | 'single' | 'lost' | 'stale'
export type Pipeline = {
  kind: 'pipeline'
  unit: string
  labels: string[]
  stock: number[]
  initial: string
  limit?: number
} & (
  | { mode: 'forecast'; fault: 'none' }
  | { mode: 'reach'; fault: 'none'; goal: { slot: number; after: number }; sample: string }
  | { mode: 'diagnose' | 'expose'; fault: Fault; sample: string }
)
export function requestParts(s: string) {
  const [bits, n, stage, ...answer] = s.split(' ')
  return { bits, n: Number(n), stage, value: answer.join(' ') }
}
function run(a: Pipeline, bits: string, n: number, fault: Fault | 'none') {
  const index = bitSum(fault === 'reverse' ? [...bits].reverse().join('') : bits)
  const count = a.stock[fault === 'next' ? (index + 1) % 4 : index]
  const space = a.limit === undefined ? count : a.limit - count
  const allowed = fault === 'strict' ? n < space : n <= space
  const step = fault === 'single' ? 1 : n
  const balance = allowed ? count + (a.limit === undefined ? -step : step) : count
  const stored = allowed && fault !== 'lost' ? balance : a.stock[index]
  const shown = fault === 'stale' ? count : stored
  return {
    index: String(index),
    read: String(count),
    allow: allowed ? 'Yes' : 'No',
    balance: String(balance),
    stored: String(stored),
    shown: String(shown),
  }
}
export function trail(a: Pipeline, s: string) {
  const { bits, n } = requestParts(s)
  const expected = run(a, bits, n, 'none')
  const actual = run(a, bits, n, a.fault)
  const first = stages.find((k) => actual[k] !== expected[k])
  return { actual, expected, first }
}

export function pipelineStart(a: Pipeline) {
  if (a.mode === 'reach') return a.initial
  return a.mode === 'forecast' ? '' : `${a.initial} ? `
}
export function pipelineExample(a: Pipeline) {
  if (a.mode !== 'forecast') return a.sample
  const { expected } = trail(a, a.initial)
  return stages.map((k) => expected[k]).join(' ')
}
export function pipelineDraft(a: Pipeline, s: string) {
  if (s.length > 100 || /[\r\n]/.test(s)) return false
  if (a.mode === 'forecast') return true
  if (a.mode === 'reach') return /^[01]{2} [1-4]$/.test(s)
  const { bits, n } = requestParts(s)
  return (
    /^[01]{2} [1-4] (\?|index|read|allow|balance|stored|shown) .{0,16}$/.test(s) &&
    (a.mode !== 'diagnose' || a.initial === `${bits} ${n}`)
  )
}
function reason(a: Pipeline, key: Stage) {
  switch (key) {
    case 'index':
      return 'The left bit weighs 2. The right bit weighs 1.'
    case 'read':
      return 'Check the count at the decoded index. Start counting rows at 0.'
    case 'allow':
      return a.limit
        ? `A full container is allowed up to ${a.limit}.`
        : 'It is OK to use the last available item.'
    case 'balance':
      return `${a.limit ? 'Add' : 'Subtract'} the entire amount if accepted. Otherwise keep the previous value.`
    case 'stored':
      return 'An accepted change should reach storage. Compare the calculated and stored counts.'
    case 'shown':
      return 'The page should show the stored count after the request.'
  }
}
export function pipelineError(a: Pipeline, s: string) {
  if (!pipelineDraft(a, s)) return 'Use a two-bit signal, a quantity from 1 to 4 and a short answer.'
  const { actual, expected, first } = trail(a, a.mode === 'forecast' ? a.initial : s)
  if (a.mode === 'reach') {
    if (Number(actual.index) !== a.goal.slot)
      return `The signal goes to ${a.labels[Number(actual.index)]}. Aim for ${a.labels[a.goal.slot]} instead.`
    if (actual.allow === 'No') return 'The server refused this amount. Try a smaller request.'
    if (Number(actual.stored) !== a.goal.after)
      return `This leaves ${actual.stored}. Aim for ${a.goal.after} by changing the amount.`
    return
  }
  if (a.mode === 'forecast') {
    const answers = s
      .trim()
      .toLowerCase()
      .split(/[,\s]+/)
      .filter(Boolean)
    for (const [i, k] of stages.entries())
      if (answers[i] !== expected[k].toLowerCase())
        return `Step ${i + 1} · ${stageName[k]} should give ${expected[k]}. ${reason(a, k)}`
    if (answers.length !== stages.length) return 'Include just one value for each of the six stages.'
    return
  }
  if (!first)
    return 'These results agree with a healthy run. Change the input to make the fault visible.'
  const { stage, value } = requestParts(s)
  if (!stages.some((k) => k === stage))
    return 'Select the earliest stage with a wrong value, then enter what should have appeared there.'
  if (stage !== first)
    return stages.indexOf(stage as Stage) > stages.indexOf(first)
      ? `Look earlier than ${stageName[stage as Stage]}. An earlier value has already gone wrong.`
      : `${stageName[stage as Stage]} still agrees with a healthy run. Continue tracing from there.`
  if (value.trim().toLowerCase() !== expected[first].toLowerCase())
    return `You found the stage. ${stageName[first]} should give ${expected[first]} instead of ${actual[first]}. ${reason(a, first)}`
}
export function pipelineIssues(a: Pipeline) {
  if (
    a.labels.length !== 4 ||
    new Set(a.labels).size !== 4 ||
    a.stock.length !== 4 ||
    !a.unit.trim() ||
    a.labels.some((n) => !n.trim()) ||
    a.stock.some((n) => !Number.isInteger(n) || n < 0 || n > (a.limit ?? 9)) ||
    (a.limit !== undefined && (!Number.isInteger(a.limit) || a.limit < 1 || a.limit > 9)) ||
    !/^[01]{2} [1-4]$/.test(a.initial)
  )
    return ['Invalid inventory']
  if (a.mode === 'expose' && trail(a, a.initial).first)
    return ['Start a counterexample hunt with an input that works']
  if (!pipelineError(a, pipelineStart(a)) || pipelineError(a, pipelineExample(a)))
    return ['Invalid request exercise']
  return []
}
