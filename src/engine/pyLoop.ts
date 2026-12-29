import type { Frame } from './trace'
export type PyLoop = {
  kind: 'pyLoop'
  mode: 'edit' | 'predict'
  body: 'print' | 'end' | 'sum'
  starter: string
  sample: string
  output: string
  fromC?: string
  items?: number[]
}
export const loopFields = (plan: string) => ({
  inside: plan.startsWith('in '),
  args: plan.slice(plan.indexOf(' ') + 1),
})
export function runPyLoop(body: PyLoop['body'], plan: string) {
  const { inside, args } = loopFields(plan)
  const sum = body === 'sum'
  const startLine = sum ? 1 : 0
  const code = [
    ...(sum ? ['total = 0'] : []),
    `for i in range(${args}):`,
    sum ? '    total += i' : '    print(i)',
    ...(body === 'print' ? [] : [(inside ? '    ' : '') + (sum ? 'print(total)' : 'print("go")')]),
  ].join('\n')
  const frames: Frame[] = []
  const values: number[] = []
  const printed: string[] = []
  const done = (error?: string) => ({ code, frames, values, output: printed.join(' '), error })
  const parts = args
    .trim()
    .replace(/,$/, '')
    .split(',')
    .map((s) => s.trim())
  if (parts.length > 3 || parts.some((s) => !/^[-+]?(?:0+|[1-9]\d*)$/.test(s)))
    return done('Give range one, two or three whole numbers separated by commas. Try 1, 6, 2.')
  const [first, second, stride = 1] = parts.map(Number)
  const start = second === undefined ? 0 : first
  const stop = second ?? first
  if ([start, stop, stride].some((n) => Math.abs(n) > 24))
    return done('For this small simulation use numbers from −24 to 24.')
  if (!stride) return done('ValueError. A step of zero cannot move to the next number.')
  const locals: Record<string, number> = {}
  function record(line: number, note: string) {
    frames.push({ line, note, scope: 'loop', locals: { ...locals }, output: printed.join(' ') })
  }
  if (sum) {
    locals.total = 0
    record(0, 'Start with an empty total.')
  }
  function ending() {
    printed.push(sum ? String(locals.total) : 'go')
    record(
      startLine + 2,
      inside ? 'This indented line runs once per turn.' : 'This line runs once after the loop.',
    )
  }
  for (let i = start; stride > 0 ? i < stop : i > stop; i += stride) {
    values.push(i)
    locals.i = i
    record(startLine, `Take ${i} from the range. The stop, ${stop}, is excluded.`)
    if (sum) {
      locals.total += i
      record(2, `Add ${i} to the total.`)
    } else {
      printed.push(String(i))
      record(1, `Print ${i}.`)
    }
    if (inside && body !== 'print') ending()
  }
  record(
    startLine,
    values.length
      ? `The next step reaches or passes ${stop}. Leave the loop.`
      : 'The first value already fails the range test. Skip the indented lines.',
  )
  if (!inside && body !== 'print') ending()
  return done()
}
export function pyLoopError(a: PyLoop, answer: string) {
  const edit = a.mode === 'edit'
  const trace = runPyLoop(a.body, edit ? answer : a.starter)
  if (trace.error) return trace.error
  const found = edit
    ? trace.output
    : answer
        .trim()
        .split(/[\s,]+/)
        .join(' ')
  const expected = a.output
  if (edit && a.items && trace.values.join(' ') !== a.items.join(' ')) {
    const i = a.items.findIndex((price, index) => price !== trace.values[index])
    return i === -1
      ? 'Every price has been added, but the range visits extra values. Move the stop closer.'
      : `On turn ${i + 1} the range must visit ${a.items[i]}. It reaches ${trace.values[i] ?? 'the end'} instead. Check the individual prices before the total.`
  }
  if (found === expected) return
  if (!edit && !found) return 'Write the printed values in order with a space between them.'
  if (edit && !trace.values.length)
    return 'The range has no turns. A positive step needs a start below the stop. To count down, use a negative step.'
  if (edit && a.body !== 'print' && loopFields(answer).inside !== loopFields(a.sample).inside) {
    return loopFields(answer).inside
      ? 'Your final print is inside the loop. It repeats with each value. Line it up with for to run it just once.'
      : 'Your last line runs only after the loop. Indent it with the body to see each turn.'
  }
  const words = found.split(' '),
    target = expected.split(' ')
  const i =
    Array.from({ length: Math.max(words.length, target.length) }, (_, i) => i).find(
      (i) => words[i] !== target[i],
    ) ?? 0
  return `At print ${i + 1} you have ${words[i] || 'no value'}. The target has ${target[i] ?? 'no more values'}. ${i ? 'Check where the range stops and how far each step moves.' : 'Check the first value before adding the step.'}`
}
export const pyLoopStart = (a: PyLoop) => (a.mode === 'edit' ? a.starter : '')
export const pyLoopExample = (a: PyLoop) => a.sample
export function pyLoopDraft(a: PyLoop, s: string) {
  return a.mode === 'predict'
    ? s.length <= 100
    : /^(in|out) [^\r\n]{0,26}$/.test(s) && (a.body !== 'print' || !loopFields(s).inside)
}
export function pyLoopIssues(a: PyLoop): string[] {
  const editable = { ...a, mode: 'edit' as const }
  if (
    !['print', 'sum', 'end'].includes(a.body) ||
    !['edit', 'predict'].includes(a.mode) ||
    !a.output ||
    !a.sample ||
    !a.starter
  )
    return ['missing loop setting']
  if (!pyLoopDraft(editable, a.starter) || runPyLoop(a.body, a.starter).error)
    return ['unusable starter']
  if (!pyLoopDraft(a, a.sample) || pyLoopError(a, a.sample)) return ['unreachable loop output']
  if (a.mode === 'predict' && runPyLoop(a.body, a.starter).output !== a.output)
    return ['prediction does not match program']
  return []
}
