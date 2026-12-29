import { calculate, scalar } from './code/expression'
import type { Execution, Frame } from './code/machine'

type Write = [target: 'copy' | number, rhs: string]
type Fix = {
  mode: 'fix'
  start: '0' | '1' | 'n - 1'
  paired?: boolean
  delta: number
  starter: string
  cases: { values: number[]; goal: number[] }[]
}
type Prediction = { mode: 'predict'; values: number[]; score: number; writes: Write[] }
export type Shared = { kind: 'shared'; sample: string } & (Prediction | Fix)
export function sharedExample(a: Shared) {
  return a.sample
}
export function sharedStart(a: Shared) {
  return a.mode === 'fix' ? a.starter : ''
}
function cell(idx: number | 'copy') {
  return idx === 'copy' ? 'copy' : `a[${idx}]`
}
export function sharedCode(a: Shared, which: number) {
  const fix = a.mode === 'fix'
  const values = fix ? a.cases[which].values : a.values
  const n = values.length
  const body = fix
    ? [
        `  for (int i = ${a.start}; ?; ${a.paired ? 'i = i + 2' : a.start === 'n - 1' ? 'i--' : 'i++'}) {`,
        `    a[i] = a[i] + ${a.delta};`,
        '  }',
      ]
    : a.writes.map(([t, rhs]) => `  ${cell(t)} = ${rhs};`)
  const helper = [`void update(int a[], int ${fix ? 'n' : 'copy'}) {`, ...body, '}'].join('\n')
  const caller = [
    `int row[${n}] = {${values.join(', ')}};`,
    ...(fix ? [] : [`int score = ${a.score};`]),
    `update(row, ${fix ? n : 'score'});`,
  ].join('\n')
  return { values, helper, caller, source: `${helper}\n\n${caller}` }
}
export function sharedTrace(a: Shared, which: number, answer: string): Execution & { rows: number[][] } {
  const { values, source } = sharedCode(a, which)
  const data = [...values]
  const n = data.length
  const frames: Frame[] = []
  const rows = [data.slice()]
  const call = source.split('\n').length - 1
  let output = ''
  function push(line: number, note: string, locals: Record<string, number>, scope = 'update') {
    frames.push({ line, note, locals, scope, output })
    rows.push(data.slice())
  }
  function bounds(i: number) {
    if (!Number.isInteger(i) || i < 0 || i >= n)
      throw new Error(`Index ${i} is outside 0 through ${n - 1}. Stopped before touching that cell.`)
  }
  try {
    const score: Record<string, number> = a.mode === 'predict' ? { score: a.score } : {}
    push(call, 'Call update with the start of row and a copied integer.', score, 'main')
    if (a.mode === 'predict') {
      let copy = a.score
      push(0, 'a points into row. Only copy is a separate number.', { copy })
      for (const [j, [target, rhs]] of a.writes.entries()) {
        const expression = rhs.replace(/a\[(\d+)\]/g, (_, num: string) => {
          bounds(Number(num))
          return `(${data[Number(num)]})`
        })
        const value = calculate(expression, new Map([['copy', scalar(copy)]])).value
        if (target === 'copy') copy = value
        else {
          bounds(target)
          data[target] = value
        }
        push(
          1 + j,
          target === 'copy'
            ? 'Change the local copy only.'
            : `Write ${value} into row[${target}] through a.`,
          { copy },
        )
      }
    } else {
      push(0, 'a points into row. n tells the function its length.', { n })
      const step = a.paired ? 2 : a.start === 'n - 1' ? -1 : 1
      for (let i = a.start === 'n - 1' ? n - 1 : Number(a.start); ; i += step) {
        const pass = !!calculate(
          answer,
          new Map([
            ['i', scalar(i)],
            ['n', scalar(n)],
          ]),
        ).value
        const outcome = pass ? 'The test passes. Try the next write.' : 'The test fails. Leave the loop.'
        const note =
          a.paired && i < n ? `Count at ${i}. Its partner would be at ${i + 1}. ${outcome}` : outcome
        push(1, note, {
          i,
          n,
        })
        if (!pass) break
        bounds(i)
        data[i] += a.delta
        push(2, `row[${i}] now holds ${data[i]}.`, { i, n })
      }
    }
    output = [...data, ...(a.mode === 'predict' ? [a.score] : [])].join(' ')
    push(call, 'Return to the caller. The array keeps its edits.', score, 'main')
    return { rows, frames, output }
  } catch (e) {
    return { rows, frames, output, error: e instanceof Error ? e.message : 'Check the loop.' }
  }
}
export function sharedError(a: Shared, answer: string) {
  if (a.mode === 'predict') {
    const text = answer.trim().split(/\s+/)
    if (text.length !== a.values.length + 1)
      return `Enter ${a.values.length} row values, then score. Separate the numbers with spaces.`
    const expected = a.sample.split(' ')
    const first = expected.findIndex((s, i) => s !== text[i])
    if (first === a.values.length)
      return 'The row is right. score was copied into a separate local parameter. Does anything write back to score?'
    if (first >= 0)
      return `Start at row[${first}]. You predicted ${text[first]}. Follow the writes to a[${first}] in order.`
    return
  }
  return failedRow(a, answer)?.message
}

export function failedRow(a: Shared & Fix, answer: string) {
  for (const [index, { values, goal }] of a.cases.entries()) {
    const prefix = `For n = ${values.length}. `
    const trace = sharedTrace(a, index, answer)
    if (trace.error) return { index, message: prefix + trace.error }
    const got = trace.rows.at(-1) ?? []
    const diff = goal.findIndex((v, i) => got[i] !== v)
    if (diff >= 0) {
      const hint = a.paired
        ? diff + 1 === values.length
          ? `Its partner would be at index ${diff + 1}, outside this row. Leave this count alone.`
          : `The count has a partner at index ${diff + 1}. Check whether you stopped too soon.`
        : 'Trace the loop near this boundary.'
      return {
        index,
        message: `${prefix}row[${diff}] holds ${got[diff]} instead of ${goal[diff]}. ${hint}`,
      }
    }
  }
}
export function sharedIssues(a: Shared) {
  const errors = []
  const cases = a.mode === 'fix' ? a.cases : [{ values: a.values, goal: [] }]
  if (
    a.mode === 'fix' &&
    (cases.length < 2 || new Set(cases.map((c) => c.values.length)).size !== cases.length)
  )
    errors.push('use multiple distinct lengths')
  if (a.mode === 'fix' && a.paired && a.start !== '0') errors.push('pairs start at index zero')
  for (const [i, { values, goal }] of cases.entries()) {
    if (!values.every(Number.isSafeInteger) || values.length < 1 || values.length > 5)
      errors.push('use 1 to 5 integers')
    if (a.mode === 'fix' && goal.length !== values.length)
      errors.push('goal must match the array length')
    if (
      a.mode === 'fix' &&
      a.paired &&
      values.some((v, i) => goal[i] !== v + (i % 2 === 0 && i + 1 < values.length ? a.delta : 0))
    )
      errors.push('update only the first cell of each complete pair')
    const trace = sharedTrace(a, i, a.sample)
    if (trace.error || trace.output !== (a.mode === 'predict' ? a.sample : goal.join(' ')))
      errors.push('incorrect caller trace')
  }
  return errors
}
