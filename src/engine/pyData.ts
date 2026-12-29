type Ledger = {
  kind: 'pyData'
  mode: 'ledger'
  columns: [string, string, string]
  rows: [string, string, number][]
  goal: Record<string, number>
  starter: string
  sample: string
}
type ListActivity = {
  kind: 'pyData'
  values: string[]
  starter: string
  sample: string
} & ({ mode: 'slice'; goal: string } | { mode: 'lookup'; prices: Record<string, number> })
export type PyData = Ledger | ListActivity
export const priorExpressions = ['d.get(key, 0)', 'd[key]', '0']
const priorCodes = ['get', 'read', 'zero']

export function ledgerChoices(a: Ledger) {
  return [
    { label: 'Key for each total', options: a.columns.slice(0, 2), codes: ['0', '1'] },
    { label: 'Previous amount', options: priorExpressions, codes: priorCodes },
    { label: 'Add on each visit', options: ['1', a.columns[2]], codes: ['1', 'n'] },
  ]
}
export function runLedger(a: Ledger, plan: string) {
  const [keyIndex, read, inc] = plan.split(' ')
  const [x, y, n] = a.columns
  const k = keyIndex === '1' ? 1 : 0
  const prev = priorExpressions[priorCodes.indexOf(read)]
  const code = `d = {}\nfor ${x}, ${y}, ${n} in log:\n    key = ${a.columns[k]}\n    old = ${prev}\n    d[key] = old + ${inc === '1' ? '1' : n}`
  const totals = new Map<string, number>()
  const frames: {
    key: string
    previous?: number
    add: number
    dict: Map<string, number>
    note: string
  }[] = []
  let error: string | undefined
  for (const [i, row] of a.rows.entries()) {
    const key = row[k]
    const before = totals.get(key)
    const add = inc === '1' ? 1 : row[2]
    if (before === undefined && read === 'read') {
      error = `KeyError on row ${i + 1}. “${key}” has no entry yet. Give new keys a starting value before adding.`
      frames.push({ key, add, dict: new Map(totals), note: error })
      break
    }
    const previous = read === 'zero' ? 0 : (before ?? 0)
    totals.set(key, previous + add)
    const reason =
      before === undefined
        ? 'New key'
        : read === 'zero'
          ? `Reset from ${before}`
          : 'Found a previous total'
    frames.push({
      key,
      previous,
      add,
      dict: new Map(totals),
      note: `${reason} for ${key}. ${previous} + ${add} = ${previous + add}.`,
    })
  }
  return { code, frames, totals, error }
}
export function pyDataError(a: PyData, answer: string) {
  if (a.mode !== 'ledger') return listError(a, answer)
  if (!/^[01] (get|read|zero) (1|n)$/.test(answer))
    return 'Choose a key, a previous amount and an increment.'
  const run = runLedger(a, answer)
  if (run.error) return run.error
  for (const [i, frame] of run.frames.entries()) {
    const { key } = frame
    if (!Object.hasOwn(a.goal, key))
      return `Row ${i + 1} creates “${key}” as a key. Which column names the groups you need?`
    if (
      answer.includes(' zero ') &&
      i > 0 &&
      run.frames[i - 1].dict.has(key) &&
      run.totals.get(key) !== a.goal[key]
    )
      return `On row ${i + 1}, “${key}” already has an entry. Starting from zero resets it. Read its previous total first.`
  }
  for (const [name, expected] of Object.entries(a.goal)) {
    const value = run.totals.get(name)
    if (value !== expected)
      return `For “${name}” you got ${value ?? 'no entry'} and need ${expected}. Do you need one per row or the quantity in the row?`
  }
}

/** Unlike JS slice, Python also accepts a negative step. The implicit reverse
 * stop is a sentinel just before zero, distinct from the written index -1. */
export function slicePositions(n: number, text: string): { indices: number[]; error?: string } {
  const parts = text.split(':').map((s) => s.trim())
  const indices: number[] = []
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => p && !/^[-+]?(?:0+|[1-9]\d*)$/.test(p)))
    return {
      indices,
      error:
        'Use start:stop or start:stop:step inside the brackets. Leave a bound empty to use its default.',
    }
  const step = Number(parts[2] || 1)
  if (step === 0)
    return { indices, error: 'A slice step cannot be zero. Use 1 for forward or −1 for backward.' }
  const low = step > 0 ? 0 : -1,
    high = step > 0 ? n : n - 1
  function bound(input: string, fallback: number) {
    if (!input) return fallback
    const i = Number(input)
    return Math.min(high, Math.max(low, i < 0 ? n + i : i))
  }
  const first = bound(parts[0], step > 0 ? 0 : n - 1)
  const stop = bound(parts[1], step > 0 ? n : -1)
  for (let i = first; step > 0 ? i < stop : i > stop; i += step) indices.push(i)
  return { indices }
}
export function runList(a: ListActivity, text = a.starter) {
  const { indices, error } = slicePositions(a.values.length, text)
  const selected = indices.map((i) => a.values[i])
  const lookup = a.mode === 'lookup'
  const output = lookup ? selected.map((x) => a.prices[x]).join(' ') : selected.join(' ')
  const code = `items = ${JSON.stringify(a.values)}\n${lookup ? `d = ${JSON.stringify(a.prices)}\n` : ''}for key in items[${text}]:\n    print(${lookup ? 'd[key]' : 'key'})`
  return { indices, selected, output, code, error }
}
function listError(a: ListActivity, answer: string) {
  const edit = a.mode === 'slice'
  const result = runList(a, edit ? answer : a.starter)
  if (result.error) return result.error
  if (!edit && !answer.trim())
    return 'Trace the slice first, then write each number with a space between values.'
  const found = edit
    ? result.output
    : answer
        .trim()
        .split(/[\s,]+/)
        .join(' ')
  const want = edit ? a.goal : a.sample
  if (found === want) return
  const actual = found ? found.split(' ') : []
  const expected = want.split(' ')
  const miss = expected.findIndex((word, i) => word !== actual[i])
  const i = miss < 0 ? expected.length : miss
  const got = actual[i] ?? 'no value'
  if (!edit && i < result.indices.length)
    return `At print ${i + 1}, position ${result.indices[i]} supplies key “${result.selected[i]}”. Its dictionary value is ${expected[i]}. You wrote ${got}.`
  return `At print ${i + 1}, you have ${got}. We need ${expected[i] ?? 'no more items'}. Check the start and remember that the slice excludes its stop.`
}
export const pyDataStart = (a: PyData) => (a.mode === 'lookup' ? '' : a.starter)
export const pyDataExample = (a: PyData) => a.sample
export function pyDataDraft(a: PyData, s: string) {
  if (a.mode === 'ledger') return /^[01] (get|read|zero) (1|n)$/.test(s)
  return s.length <= (a.mode === 'slice' ? 24 : 100)
}
export function pyDataIssues(a: PyData): string[] {
  const name = (s: string) => /^[A-Za-z]{1,7}$/.test(s)
  const amount = (x: number) => Number.isInteger(x) && x > 0 && x < 1000
  if (!pyDataDraft(a, pyDataStart(a)) || !pyDataDraft(a, a.sample) || !a.sample)
    return ['invalid data settings']
  if (a.mode === 'ledger') {
    if (
      a.rows.length < 2 ||
      a.rows.length > 6 ||
      !a.rows.every(([a, b, c]) => name(a) && name(b) && amount(c)) ||
      a.columns.length !== 3 ||
      new Set(a.columns).size !== 3 ||
      !a.columns.every(name) ||
      !Object.entries(a.goal).every(([k, v]) => name(k) && amount(v))
    )
      return ['invalid ledger']
  } else {
    if (a.values.length < 2 || a.values.length > 6 || !a.values.every(name)) return ['invalid list']
    const start = runList(a)
    if (start.error) return ['invalid starting slice']
    if (
      a.mode === 'lookup' &&
      (start.output !== a.sample ||
        !a.values.every((k) => Object.hasOwn(a.prices, k) && amount(a.prices[k])))
    )
      return ['incorrect lookup']
  }
  return pyDataError(a, a.sample) ? ['unreachable collection result'] : []
}
