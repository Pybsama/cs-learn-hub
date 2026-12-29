import type { Frame } from './trace'
export type PyInput = {
  kind: 'pyInput'
  mode: 'edit' | 'predict'
  action: 'double' | 'next' | 'echo'
  fields?: number[]
  starter: string
  sample: string
  cases: [string, string][]
}

export const inputChoices = [
  { label: 'Read as', options: ['raw', 'int(raw)'], codes: ['raw', 'int'] },
  {
    label: 'Catch and print “retry”',
    options: ['No handler', 'ValueError', 'TypeError'],
    codes: ['none', 'ValueError', 'TypeError'],
  },
  {
    label: 'Accept when',
    options: ['Always', 'n >= 0', 'n > 0', '1 <= n <= 4'],
    codes: ['any', 'nonnegative', 'positive', 'small'],
  },
]

export function runPyInput(action: PyInput['action'], plan: string, text: string) {
  const [kind, handler, guard] = plan.split(' ')
  const conversion = kind === 'int',
    guarded = guard !== 'any',
    catching = handler !== 'none'
  const expression = action === 'double' ? 'n * 2' : action === 'next' ? 'n + 1' : 'n'
  const test = inputChoices[2].options[inputChoices[2].codes.indexOf(guard)]
  const pad = catching ? '    ' : ''
  const lines = ['raw = input()']
  if (catching) lines.push('try:')
  const read = lines.push(pad + (conversion ? 'n = int(raw)' : 'n = raw')) - 1
  if (guarded) lines.push(`${pad}if ${test}:`)
  const print = lines.push(`${pad}${guarded ? '    ' : ''}print(${expression})`) - 1
  if (guarded) lines.push(`${pad}else:`, `${pad}    print("range")`)
  if (catching) lines.push(`except ${handler}:`, '    print("retry")')
  const code = lines.join('\n')
  const frames: Frame[] = []
  const locals: Frame['locals'] = { raw: JSON.stringify(text) }
  let output = ''
  function record(line: number, note: string) {
    frames.push({ line, scope: 'input', locals: { ...locals }, note, output })
  }
  function done(fault?: string) {
    return { code, frames, output, fault, error: fault ? `${fault} stopped this run.` : undefined }
  }
  function exception(line: number, error: 'TypeError' | 'ValueError', note: string) {
    record(line, `${error}. ${note}`)
    if (handler !== error) return done(error)
    record(lines.length - 2, `This handler catches ${error}. Skip the rest of the try block.`)
    output = 'retry'
    record(lines.length - 1, 'Ask for another entry. This small program ends here.')
    return done()
  }
  record(0, 'input() returns a string, even when it looks like a number.')
  if (!/^[ -~]{0,12}$/.test(text)) return done('Use at most 12 printable ASCII characters')
  if (conversion && !/^[+-]?[0-9](?:_?[0-9])*$/.test(text.trim()))
    return exception(read, 'ValueError', 'This text cannot be read as a decimal integer.')
  const n = conversion ? Number(text.replaceAll('_', '')) : text
  locals.n = typeof n === 'string' ? JSON.stringify(n) : n
  record(
    read,
    conversion
      ? 'The conversion succeeds. n is an integer.'
      : 'n is still text, including any leading zeros.',
  )
  if (guarded) {
    if (typeof n === 'string')
      return exception(read + 1, 'TypeError', 'Python cannot order a string and an integer.')
    const fits = guard === 'small' ? 1 <= n && n <= 4 : guard === 'nonnegative' ? n >= 0 : n > 0
    record(read + 1, `${test} is ${fits ? 'true' : 'false'} for ${n}.`)
    if (!fits) {
      output = 'range'
      record(print + 2, 'Conversion worked. The number falls outside the accepted range.')
      return done()
    }
  }
  if (action === 'next' && typeof n === 'string')
    return exception(print, 'TypeError', 'Python cannot add an integer to a string.')
  const repeat = action === 'double' && typeof n === 'string'
  output =
    action === 'echo'
      ? String(n)
      : repeat
        ? text.repeat(2)
        : String(action === 'next' ? Number(n) + 1 : Number(n) * 2)
  record(
    print,
    repeat
      ? 'Multiplying text repeats it.'
      : action === 'echo'
        ? 'Print the value.'
        : 'Calculate and print a number.',
  )
  return done()
}

export function pyInputError(a: PyInput, answer: string) {
  if (a.mode === 'predict') {
    if (!answer.trim()) return 'Write the printed result or the name of the error.'
    const expected = a.cases[0][1]
    if (answer.trim() === expected) return
    const run = runPyInput(a.action, a.starter, a.cases[0][0])
    return `This run ${run.fault ? `stops with ${run.fault}` : `prints “${run.output}”`}. ${run.frames.at(-1)?.note}`
  }
  for (const [text, expected] of a.cases) {
    const run = runPyInput(a.action, answer, text)
    const input = `For ${text ? JSON.stringify(text) : 'empty input'}`
    if (run.fault)
      return `${input} the program stops with ${run.fault}. ${run.frames.at(-1)?.note} The handler must match the error.`
    if (run.output !== expected) {
      const clue = answer.startsWith('raw ')
        ? 'The value is still text. Check how Python handles the operation on a string.'
        : a.action === 'echo'
          ? 'Converting the entry to an integer discards its original spelling.'
          : 'Check which numbers should pass the condition. An invalid number and invalid text take different paths.'
      return `${input} you printed “${run.output}”. We need “${expected}”. ${clue}`
    }
  }
}

export const pyInputStart = (a: PyInput) => (a.mode === 'edit' ? a.starter : '')
export const pyInputExample = (a: PyInput) => a.sample
export function pyInputDraft(a: PyInput, s: string) {
  if (a.mode === 'predict') return s.length <= 100
  const parts = s.split(' '),
    locked = a.starter.split(' ')
  return (
    parts.length === 3 &&
    inputChoices.every(
      (field, i) =>
        field.codes.includes(parts[i]) && (!a.fields || a.fields.includes(i) || parts[i] === locked[i]),
    )
  )
}
export function pyInputIssues(a: PyInput) {
  if (
    !a.cases.length ||
    a.cases.length > 8 ||
    !a.cases.every(([s, result]) => /^[ -~]{0,12}$/.test(s) && result) ||
    new Set(a.cases.map(([s]) => s)).size !== a.cases.length ||
    !['echo', 'double', 'next'].includes(a.action) ||
    !['edit', 'predict'].includes(a.mode) ||
    !pyInputDraft({ ...a, mode: 'edit' }, a.starter) ||
    !pyInputDraft(a, a.sample) ||
    a.fields?.some((index) => !inputChoices[index])
  )
    return ['invalid input settings']
  if (a.mode === 'predict') {
    const [[text, want]] = a.cases
    const result = runPyInput(a.action, a.starter, text)
    if (a.cases.length !== 1 || (result.fault ?? result.output) !== want) return ['incorrect prediction']
  }
  return pyInputError(a, a.sample) ? ['unreachable input result'] : []
}
