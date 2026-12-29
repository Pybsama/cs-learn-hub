import results from '../curriculum/cs50p/results.json' with { type: 'json' }
import type { Execution } from './trace'

export type PyLab = {
  kind: 'pyLab'
  mode: 'build' | 'predict'
  code: string
  slots?: { label: string; options: string[] }[]
  cases: { label: string; run: string; output: string }[]
  notes?: string[]
}

// Successful cases hold stdout. A failing option may have printed something before it stopped.
export type PyLabResult = string | { error: string; line: number; output: string }
type Event =
  | 'test'
  | 'item'
  | 'catch'
  | 'return'
  | 'yield'
  | 'break'
  | 'continue'
  | 'assert'
  | 'raise'
  | 'store'
  | 'run'
export type PyLabStep = [
  line: number,
  scope: string,
  locals: Record<string, string>,
  output: string,
  event: Event,
  value?: string,
]
export type PyLabResults = Record<string, { rows: PyLabResult[][]; steps?: PyLabStep[][] }>
export const maxPrediction = 160

// Keep the executable inputs themselves in the key. Changing any line, option or case
// invalidates its fixture, even if the number of combinations stays the same.
export function pyLabKey(a: PyLab) {
  return JSON.stringify([a.code, a.slots?.map((s) => s.options) ?? [], a.cases.map((c) => c.run)])
}

export function pyLabVariants(a: PyLab) {
  return (a.slots ?? []).reduce<string[][]>(
    (rows, slot) => rows.flatMap((row) => slot.options.map((option) => [...row, option])),
    [[]],
  )
}

export function pyLabCode(a: PyLab, choices: string[]) {
  return a.code.replace(/\{\{(\d+)\}\}/g, (_, index) => choices[Number(index)])
}

function matches(a: PyLab, row: PyLabResult[]) {
  return a.cases.every(({ output }, index) => output === row[index])
}

function recording(a: PyLab) {
  return (results as unknown as PyLabResults)[pyLabKey(a)]
}

function note(event: Event, value: string | undefined, printed: boolean) {
  switch (event) {
    case 'test':
      return `The condition is ${value}. ${value === 'True' ? 'Enter this block.' : 'Skip its body.'}`
    case 'item':
      return 'Take the next item and start another turn.'
    case 'catch':
      return `This handler catches ${value}. Continue inside its block.`
    case 'return':
      return `Return ${value} to the caller.`
    case 'yield':
      return `Yield ${value} and pause until the next request.`
    case 'break':
      return 'Leave the loop here.'
    case 'continue':
      return 'Skip the rest of this turn.'
    case 'assert':
      return 'Check this assertion. If it fails, Python raises AssertionError.'
    case 'raise':
      return 'Raise an exception and look for a handler.'
    case 'store':
      return 'Read the values after this assignment.'
    case 'run':
      return printed ? 'The call adds to the printout.' : 'The call has finished.'
  }
}

export function pyLabTrace(a: PyLab, index: number): Execution | undefined {
  const steps = recording(a)?.steps?.[index]
  if (!steps?.length) return
  const frames = steps.map(([line, scope, locals, output, event, value], i) => ({
    line: line - 1,
    scope,
    locals,
    output,
    note: note(event, value, output !== (steps[i - 1]?.[3] ?? '')),
  }))
  return { frames, output: frames[frames.length - 1].output }
}

export function pyLabStart(a: PyLab) {
  return JSON.stringify(
    a.mode === 'predict' ? a.cases.map(() => '') : (a.slots?.map((slot) => slot.options[0]) ?? []),
  )
}

export function pyLabExample(a: PyLab) {
  if (a.mode === 'predict') return JSON.stringify(a.cases.map((c) => c.output))
  const index = recording(a)?.rows.findIndex((row) => matches(a, row))
  if (index === undefined || index < 0) throw new Error('No Python program matches every case.')
  return JSON.stringify(pyLabVariants(a)[index])
}

export function pyLabValues(a: PyLab, answer: string): string[] | undefined {
  if (answer.length > 20000) return
  try {
    const values: unknown = JSON.parse(answer)
    if (!Array.isArray(values)) return
    if (a.mode === 'predict') {
      if (values.length !== a.cases.length) return
      if (
        values.some(
          (value, i) =>
            typeof value !== 'string' ||
            value.length > maxPrediction ||
            value.includes('\r') ||
            (value.includes('\n') && !a.cases[i].output.includes('\n')),
        )
      )
        return
    } else if (
      !a.slots ||
      values.length !== a.slots.length ||
      !values.every((value, i) => a.slots?.[i].options.includes(value))
    )
      return
    return values
  } catch {
    return
  }
}

export function pyLabDraft(a: PyLab, answer: string) {
  return !!pyLabValues(a, answer)
}

// Only look up a recorded combination. No learner-supplied text runs in a Python interpreter.
export function pyLabRun(a: PyLab, choices: string[]) {
  if (a.mode !== 'build' || !a.slots || choices.length !== a.slots.length) return
  let index = 0
  for (const [i, slot] of a.slots.entries()) {
    const choice = slot.options.indexOf(choices[i])
    if (choice < 0) return
    index = index * slot.options.length + choice
  }
  return recording(a)?.rows[index]
}

function predictionClue(guess: string, output: string) {
  if (!guess.trim()) return 'Enter what Python prints.'
  if (guess.slice(1, -1) === output && /^(["']).*\1$/s.test(guess))
    return 'Check the quotation marks. Python uses them to mark the edges of a string in code.'
  if (guess.toLowerCase() === output.toLowerCase())
    return 'Check the capital and lowercase letters in the printout.'
  if (guess.replace(/\s/g, '') === output.replace(/\s/g, ''))
    return 'The characters are right. Check the spaces and line breaks between them.'
  const lines = output.split('\n')
  const entered = guess.split('\n')
  if (lines.length !== entered.length)
    return `The program prints ${lines.length} lines. Write each one on a separate line.`
  if (lines.length > 1)
    return `Follow the program to printed line ${lines.findIndex((line, i) => line !== entered[i]) + 1}. That’s the first difference.`
  return 'Follow the values down to the print call. Which value reaches it?'
}

export function pyLabLocation(a: PyLab, line: number) {
  const length = a.code.split('\n').length
  return line <= length ? `line ${line}` : `line ${line - length} of the case`
}

function printDifference(label: string, actual: string, target: string) {
  const got = actual ? actual.split('\n') : []
  const want = target.split('\n')
  const first = got.findIndex((line, i) => line !== want[i])
  const index = first < 0 ? got.length : first
  const position = Math.max(got.length, want.length) > 1 ? ` on line ${index + 1}` : ''
  const show = (line?: string) => (line === undefined ? 'nothing' : line ? `“${line}”` : 'a blank line')
  return `Check the output${position} for “${label}”. You got ${show(got[index])}. The target is ${show(want[index])}. Follow this case through the highlighted code.`
}

export function pyLabError(a: PyLab, answer: string) {
  const values = pyLabValues(a, answer)
  if (!values) return 'Choose the supplied code or enter an output for each case.'
  const row = a.mode === 'predict' ? values : pyLabRun(a, values)
  if (!row) return 'The results for this program are unavailable. Try reopening the lesson.'
  for (const [i, { label, output }] of a.cases.entries()) {
    const result = row[i]
    if (typeof result !== 'string')
      return `“${label}” stops with ${result.error} on ${pyLabLocation(a, result.line)}. Check what that line receives.`
    if (result === output) continue
    if (a.mode === 'predict')
      return `Look at “${label}”. ${predictionClue(result, output)} You can replay the recorded steps in the Python panel.`
    return printDifference(label, result, output)
  }
}

export function pyLabDescription(a: PyLab, answer: string) {
  const values = pyLabValues(a, answer)
  if (!values) return 'An earlier answer in an unavailable format'
  if (a.mode === 'build') return pyLabCode(a, values)
  return a.cases.map(({ label }, i) => `${label} → ${values[i] || 'blank'}`).join('\n')
}

function distinct(values: string[]) {
  return new Set(values).size === values.length
}

// Used both before creating the offline table and when auditing it for publication.
export function pyLabSettings(a: PyLab) {
  const text = (s: string) => typeof s === 'string' && !!s.trim()
  if (!['predict', 'build'].includes(a.mode) || !text(a.code) || a.code.length > 3000)
    return ['invalid Python program or mode']
  if (
    !Array.isArray(a.cases) ||
    !a.cases.length ||
    a.cases.length > 8 ||
    !a.cases.every(
      (c) =>
        text(c?.label) &&
        typeof c.run === 'string' &&
        text(c.output) &&
        c.output.length <= maxPrediction &&
        !c.output.includes('\r') &&
        (a.mode === 'build' || c.output === c.output.trim()),
    ) ||
    !distinct(a.cases.map((c) => c.label)) ||
    !distinct(a.cases.map((c) => c.run))
  )
    return ['use 1–8 different Python cases with a label and printed output']
  if (a.notes && (!Array.isArray(a.notes) || !a.notes.every(text) || !distinct(a.notes)))
    return ['invalid Python notes']
  const slots = a.slots ?? []
  if (
    !Array.isArray(slots) ||
    slots.length > 4 ||
    (a.mode === 'build' ? slots.length === 0 : slots.length > 0) ||
    !slots.every(
      (s) =>
        text(s?.label) &&
        Array.isArray(s.options) &&
        s.options.length >= 2 &&
        s.options.every((option) => text(option) && option.length <= 160 && !/[\n\r]/.test(option)) &&
        distinct(s.options),
    ) ||
    !distinct(slots.map((s) => s.label)) ||
    slots.reduce((size, s) => size * s.options.length, 1) > 128
  )
    return ['invalid Python slots or too many combinations']
  const markers = new Set([...a.code.matchAll(/\{\{(\d+)\}\}/g)].map((m) => m[1]))
  if (markers.size !== slots.length || slots.some((_, i) => !markers.has(String(i))))
    return ['each Python slot must have a matching numbered marker']
  return []
}

export function pyLabIssues(a: PyLab) {
  const issues = pyLabSettings(a)
  if (issues.length) return issues
  const rows = recording(a)?.rows
  if (
    !rows ||
    rows.length !== pyLabVariants(a).length ||
    rows.some((row) => row.length !== a.cases.length)
  )
    return ['missing or stale Python results. Regenerate the Python table.']
  if (!rows.some((row) => matches(a, row))) return ['no Python program matches every expected output']
  if (a.mode === 'build' && matches(a, rows[0])) return ['Python starter already matches every case']
  if (a.mode === 'predict' && a.cases.some((c, i) => pyLabTrace(a, i)?.output !== c.output))
    return ['recorded Python steps must end at the expected output']
  return []
}
