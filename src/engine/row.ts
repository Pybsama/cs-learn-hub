import { calculate, scalar } from './code/expression'
export type RowCase = { values: number[]; target: number; i?: number }
export type Row = { kind: 'row'; name: string } & (
  | { mode: 'pick'; values: number[]; target: number }
  | { mode: 'stride'; values: number[]; start: number; step: number }
  | { mode: 'index'; cases: RowCase[]; sample: string; starter: string }
)
type Stride = Extract<Row, { mode: 'stride' }>

export function rowStart(a: Row) {
  return a.mode === 'index' ? a.starter : ''
}
export function rowExample(a: Row) {
  if (a.mode === 'stride') return strideReads(a).join(' ')
  return a.mode === 'pick' ? String(a.target) : a.sample
}

export function strideReads({ values, start, step }: Stride) {
  return values.flatMap((_, i) => (i >= start && (i - start) % step === 0 ? [i] : []))
}

export function strideDraft(a: Stride, answer: string) {
  const n = a.values.length
  // Allow a complete sweep and one extra read at the dashed boundary.
  return (
    answer === '' ||
    (answer.length <= 2 * n + 1 && answer.split(' ').every((s) => /^\d$/.test(s) && Number(s) <= n))
  )
}

export function selectedReads(answer: string) {
  return answer ? answer.split(' ').map(Number) : []
}

function strideError(a: Stride, answer: string) {
  if (!strideDraft(a, answer)) return 'Choose indices from the row or its dashed boundary.'
  if (!answer) return 'Choose the first index the loop reads. Look for the starting value of i.'
  const reads = selectedReads(answer)
  const expected = strideReads(a)
  const n = a.values.length
  for (const [k, i] of expected.entries()) {
    if (reads[k] === i) continue
    if (k === reads.length)
      return `You stopped after ${a.name}[${expected[k - 1]}]. The next test is ${i} < ${n}. Does the loop read again?`
    const reason =
      k === 0
        ? `The loop starts at i = ${a.start} before the first update.`
        : `The update gives ${expected[k - 1]} + ${a.step} = ${i}. Try that index here.`
    return `On read ${k + 1} you chose ${a.name}[${reads[k]}]. ${reason}`
  }
  if (reads.length > expected.length) {
    const next = expected[expected.length - 1] + a.step
    return `You added ${a.name}[${reads[expected.length]}]. The next i is ${next}. Since ${next} < ${n} is false, the loop stops before another read.`
  }
}
export function indexAt(expression: string, n: number, i?: number): { index?: number; error?: string } {
  try {
    const vars = new Map([['n', scalar(n)]])
    if (i !== undefined) vars.set('i', scalar(i))
    const result = calculate(expression, vars)
    if (result.type !== 'int')
      return { error: 'The index needs an integer type. Try an integer calculation.' }
    const index = result.value
    if (index < 0 || index >= n)
      return {
        index,
        error: `Index ${index} lies outside this array. The valid range is 0 through ${n - 1}.`,
      }
    return { index }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Check the expression.' }
  }
}
export function rowLabel(row: RowCase) {
  return `n = ${row.values.length}${row.i === undefined ? '' : `, i = ${row.i}`}`
}
export function rowError(a: Row, answer: string) {
  if (a.mode === 'stride') return strideError(a, answer)
  if (a.mode === 'pick') {
    const n = a.values.length
    if (!/^\d$/.test(answer) || Number(answer) > n)
      return 'Choose a cell from the strip or its dashed boundary.'
    const index = Number(answer)
    if (index === a.target) return
    if (index === n) return `This is one past the end. The last available cell has index ${n - 1}.`
    if (a.target === n)
      return 'That is a valid cell inside the array. Look for the first index without a cell.'
    const gap = Math.abs(index - a.target)
    return `You chose ${a.name}[${index}], which holds ${a.values[index]}. ${gap === 1 ? `You are one cell ${index > a.target ? 'right' : 'left'} of the target.` : 'Count from zero at the left edge.'}`
  }
  for (const row of a.cases) {
    const prefix = `For ${rowLabel(row)}, `
    const { index, error } = indexAt(answer, row.values.length, row.i)
    if (error) return prefix + error
    if (index !== row.target)
      return `${prefix}your index is ${index}. This case needs index ${row.target}. Compare the two positions.`
  }
}
export function rowIssues(a: Row) {
  const errors = []
  if (!/^[a-z]+$/.test(a.name)) errors.push('use a short array name')
  if (
    a.mode === 'index' &&
    (a.cases.length < 2 ||
      new Set(a.cases.map((r) => r.target)).size < 2 ||
      new Set(a.cases.map(rowLabel)).size !== a.cases.length)
  )
    errors.push('vary the array inputs and targets')
  if (
    a.mode === 'stride' &&
    (!Number.isInteger(a.start) ||
      a.start < 0 ||
      !Number.isInteger(a.step) ||
      a.step < 1 ||
      a.start + a.step >= a.values.length)
  )
    errors.push('use a nonnegative starting index and a positive integer step with at least two reads')
  for (const row of a.mode === 'index' ? a.cases : [a]) {
    const n = row.values.length
    if (n < 1 || n > 6 || !row.values.every((v) => Number.isInteger(v) && Math.abs(v) < 100))
      errors.push('use 1 to 6 small integer values')
    if ('mode' in row && row.mode === 'stride') continue
    if (
      !Number.isInteger(row.target) ||
      row.target < 0 ||
      row.target > n ||
      (a.mode === 'index' && row.target === n)
    )
      errors.push('invalid array target')
  }
  return errors
}
