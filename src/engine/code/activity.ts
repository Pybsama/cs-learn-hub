import type { Inputs } from './machine'
import { runC } from './machine'
import { zeroDivisor } from './expression'

export interface Program {
  kind: 'c'
  calls?: { name: string; inputs: string[]; count: number }
  interval?: { name: string; first: number; last: number }
  source: string
  mode: 'predict' | 'edit'
  cases: { inputs: Inputs; expected: string }[]
  sample: string
  starter: string
  traps: [string, string][]
}

export function inputsText(inputs: Inputs) {
  return Object.entries(inputs)
    .map(([name, v]) => `${name} = ${v}`)
    .join(', ')
}

// Show the learner's own program across the complete interval. Keep the first
// difference in the same test order used by the checker.
export function sweep(a: Program, answer: string) {
  if (!a.interval) return
  const { name, first, last } = a.interval
  let difference: number | undefined
  const values = a.cases
    .map(({ inputs, expected }) => {
      const { output, error } = runC(a.source, inputs, answer)
      const input = inputs[name]
      if (difference === undefined && (error || output !== expected)) difference = input
      return { input, output, error }
    })
    .sort((a, b) => a.input - b.input)
  const groups: { from: number; to: number; output: string }[] = []
  for (const value of values) {
    const output = value.error ? 'error' : value.output
    const prior = groups.at(-1)
    if (prior?.output === output) prior.to = value.input
    else groups.push({ from: value.input, to: value.input, output })
  }
  return { name, first, last, values, groups, difference }
}
function normal(text: string) {
  return text.trim().replace(/\s+/g, ' ')
}
export function outputMismatch(expected: string, answer: string) {
  const actual = normal(answer)
  const wanted = normal(expected)
  if (!actual) return 'Enter the printed numbers, separated by spaces if there is more than one.'
  if (actual === wanted) return
  const values = actual.split(' ')
  const target = wanted.split(' ')
  const first = target.findIndex((value, i) => value !== values[i])
  if (first === -1)
    return `Your first ${target.length} values match. Which part of the program would print the extra value?`
  if (values[first] === undefined)
    return `The first ${first} values match. Look for one more print before the program stops.`
  if (Number(values[first]) === Number(target[first]))
    return 'The value matches. Check the print format for the exact number of decimal places.'
  return `The first difference is at printed value ${first + 1}. You wrote ${values[first]}. Follow the variables up to that print.`
}

export function programError(a: Program, answer: string) {
  const specific = a.traps.find(([match]) => normal(answer) === normal(match))?.[1]
  if (a.mode === 'predict') {
    const mismatch = outputMismatch(a.cases[0].expected, answer)
    return mismatch ? (specific ?? mismatch) : undefined
  }
  if (!answer.trim()) return 'Write the expression that belongs in the gap.'
  for (const test of a.cases) {
    const result = runC(a.source, test.inputs, answer)
    if (result.error) {
      if (!a.interval) return result.error
      const stopped = `With ${inputsText(test.inputs)}, the program stops. ${result.error}`
      if (result.error.endsWith(zeroDivisor)) {
        if (answer.includes('&&') && answer.includes('||'))
          return `${stopped} A false left side skips the right side of &&. A true left side skips the right side of ||. Which test protects this division?`
        if (answer.includes('&&'))
          return `${stopped} Only the right side of && can be skipped. What must be false before the division?`
        if (answer.includes('||'))
          return `${stopped} A false left side of || makes the right side run. Which side needs to be skipped?`
      }
      return stopped
    }
    if (a.calls) {
      const { name, inputs, count } = a.calls
      const calls = result.calls.filter((call) => call.name === name)
      if (calls.length !== count)
        return `With ${inputsText(test.inputs)}, the trace enters ${name} ${calls.length} ${calls.length === 1 ? 'time' : 'times'}. Use ${count} ${count === 1 ? 'call' : 'calls'} to ${name}.`
      for (const [i, [parameter, actual]] of Object.entries(calls[0].parameters).entries()) {
        const input = inputs[i]
        if (actual !== test.inputs[input])
          return `In ${name}, ${parameter} receives ${actual}. For this input it should receive ${test.inputs[input]} from ${input}. Check which value goes into each position.`
      }
      for (let i = 1; i < count; i++) {
        const prior = calls[i - 1]
        const value = Object.values(calls[i].parameters)[0]
        const label = `${name}(${Object.values(prior.parameters)[0]})`
        if (value !== prior.returned)
          return `${label} returned ${prior.returned}, but the next call received ${value}. How can you pass the first result on?`
        if (prior.argumentOf !== name)
          return `Both calls receive the right numbers. Make the second call use the result of ${label} directly so it also works if the rule changes.`
      }
    }
    if (normal(result.output) !== normal(test.expected)) {
      const before = result.output ? `“${result.output}”` : 'nothing'
      const after = test.expected ? `“${test.expected}”` : 'nothing'
      return `With ${inputsText(test.inputs)}, your expression prints ${before}. The goal is ${after}. ${specific ?? 'Try tracing this input.'}`
    }
  }
}

export function programIssues(a: Program) {
  const errors: string[] = []
  if (!a.source.trim() || a.source.length > 1600 || a.source.split('\n').length > 28)
    errors.push('use a short C program')
  if (!['predict', 'edit'].includes(a.mode) || !a.cases.length)
    errors.push('missing program mode or cases')
  if (a.mode === 'predict' && (a.source.includes('?') || a.cases.length !== 1))
    errors.push('a prediction needs one fixed program')
  if (
    a.mode === 'edit' &&
    (a.source.split('?').length !== 2 ||
      a.cases.length < 2 ||
      new Set(a.cases.map((c) => c.expected)).size < 2)
  )
    errors.push('an edit needs one gap and cases with different outcomes')
  if (a.starter.length > 100 || a.sample.length > 100) errors.push('expression is too long')
  if (a.interval) {
    const { name, first, last } = a.interval
    const values = new Set(a.cases.map((c) => c.inputs[name]))
    if (
      a.mode !== 'edit' ||
      !Number.isSafeInteger(first) ||
      !Number.isSafeInteger(last) ||
      last <= first ||
      last - first >= 64 ||
      last - first + 1 !== a.cases.length ||
      values.size !== a.cases.length ||
      a.cases.some(
        ({ inputs, expected }) =>
          Object.keys(inputs).length !== 1 ||
          !Number.isInteger(inputs[name]) ||
          inputs[name] < first ||
          inputs[name] > last ||
          !/^[-]?\d{1,3}$/.test(expected),
      )
    )
      errors.push('use a complete integer range of 2 to 64 single inputs and short numerical outputs')
  }
  if (a.calls) {
    const { inputs, name, count } = a.calls
    if (
      a.mode !== 'edit' ||
      !Number.isSafeInteger(count) ||
      count < 1 ||
      !inputs.length ||
      (count > 1 && inputs.length !== 1) ||
      a.cases.some((c) => inputs.some((key) => !Object.hasOwn(c.inputs, key))) ||
      runC(a.source, a.cases[0]?.inputs, a.sample)
        .calls.filter((c) => c.name === name)
        .some((c) => Object.keys(c.parameters).length !== inputs.length)
    )
      errors.push('check the helper inputs and call count')
  }
  for (const c of a.cases) {
    if (typeof c.expected !== 'string' || !Object.values(c.inputs).every(Number.isInteger))
      errors.push('invalid C test case')
    const result = runC(a.source, c.inputs, a.mode === 'edit' ? a.sample : '')
    if (result.error || result.output !== c.expected)
      errors.push(
        `trace and expected output disagree. ${result.error ?? `${result.output} vs ${c.expected}`}`,
      )
  }
  return errors
}
