import { validOptions } from './query'

export type Listener = {
  kind: 'listener'
  starter: string
  extra?: string
  start: number
  events: string
} & ({ mode: 'wire'; sample: string; fields?: number[] } | { mode: 'predict' })
export const listenChoices = [
  { label: 'Listen on', options: ['#bell · button', '#note · text field'], codes: ['bell', 'note'] },
  { label: 'Event', options: ['click', 'input', 'change'], codes: ['click', 'input', 'change'] },
  { label: 'Give the listener', options: ['count', 'count()'], codes: ['pass', 'call'] },
  {
    label: 'Update inside count',
    options: ['n += 1', 'n += 2', 'n -= 1', 'n = 0'],
    codes: ['one', 'two', 'minus', 'clear'],
  },
]
export const eventLabels = {
  B: ['bell', 'click', 'Click the bell'],
  F: ['note', 'click', 'Click the field'],
  T: ['note', 'input', 'Edit the field'],
  C: ['note', 'change', 'Commit the edit'],
} as const
export type Gesture = keyof typeof eventLabels
function binding(plan: string, name: string) {
  const [target, kind, when, op] = plan.split(' ')
  const update = listenChoices[3].options[listenChoices[3].codes.indexOf(op)]
  const code = `function ${name}() {\n  ${update};\n  screenText.textContent = n;\n}\ndocument.querySelector("#${target}")\n  .addEventListener("${kind}", ${name}${when === 'call' ? '()' : ''});`
  return { target, kind, when, op, name, code }
}
function bindings(a: Listener, plan: string) {
  return [binding(plan, 'count'), ...(a.extra ? [binding(a.extra, 'also')] : [])]
}
export function listenerCode(a: Listener, plan: string) {
  return `let n = ${a.start};\nconst screenText = document.querySelector("output");\nscreenText.textContent = n;\n${bindings(
    a,
    plan,
  )
    .map((b) => b.code)
    .join('\n')}`
}

export function eventsRun(a: Listener, plan: string, events = a.events) {
  const listeners = bindings(a, plan)
  let value = a.start
  return ['L', ...events].map((step, i) => {
    const calls: string[] = []
    const [target, kind, label] = i === 0 ? ['', 'load', 'Page load'] : eventLabels[step as Gesture]
    for (const { target: node, kind: event, when, op, name } of listeners) {
      const fire = i === 0 ? when === 'call' : when === 'pass' && node === target && event === kind
      if (!fire) continue
      value = op === 'clear' ? 0 : op === 'minus' ? value - 1 : op === 'two' ? value + 2 : value + 1
      calls.push(`${name} → ${value}`)
    }
    return { order: i, value, calls, label, detail: i === 0 ? 'load' : `#${target} · ${kind}` }
  })
}

export function listenerStart(a: Listener) {
  return a.mode === 'predict' ? '' : a.starter
}
export function listenerExample(a: Listener) {
  return a.mode === 'wire'
    ? a.sample
    : eventsRun(a, a.starter)
        .map((f) => f.value)
        .join(' ')
}
export function listenerDraft(a: Listener, s: string) {
  return a.mode === 'predict'
    ? s.length <= 100 && !/[\r\n]/.test(s)
    : validOptions(listenChoices, a.starter, s, a.fields)
}
export function listenerError(a: Listener, answer: string) {
  if (!listenerDraft(a, answer)) return 'Use the counter controls or a short prediction.'
  const expected = eventsRun(a, a.mode === 'wire' ? a.sample : a.starter)
  const got =
    a.mode === 'wire'
      ? eventsRun(a, answer).map((f) => f.value)
      : answer
          .trim()
          .split(/[,\s]+/)
          .filter(Boolean)
          .map((n) => (/^-?\d+$/.test(n) ? Number(n) : NaN))
  for (const [i, frame] of expected.entries()) {
    const point = i === 0 ? 'On load' : `Step ${i} · ${frame.detail}`
    if (!Number.isFinite(got[i]))
      return `${point} needs a number. Include the initial display first, then one number after each event.`
    if (frame.value === got[i]) continue
    if (!i && a.mode === 'wire')
      return `${point} the display shows ${got[i]} instead of ${frame.value}. Using count() calls the function during setup. What can you pass to run it later?`
    const why =
      a.mode === 'predict'
        ? frame.calls.length
          ? frame.calls.join(', ')
          : 'No function ran. Keep the previous display.'
        : 'Match the element, event and update. Try the same action on the page.'
    return `${point} · ${a.mode === 'wire' ? 'your page showed' : 'you predicted'} ${got[i]}. We need ${frame.value}. ${why}`
  }
  if (got.length > expected.length)
    return 'Give one value on load and one after each event. Leave out the intermediate function calls.'
}
export function listenerIssues(a: Listener) {
  if (!Number.isInteger(a.start) || a.start < 0 || a.start > 9 || !/^[BFTC]{1,8}$/.test(a.events))
    return ['Check the event timeline']
  if (
    !validOptions(listenChoices, a.starter, a.starter) ||
    (a.extra !== undefined && !validOptions(listenChoices, a.extra, a.extra)) ||
    (a.mode === 'wire' && a.fields?.some((i) => !listenChoices[i]))
  )
    return ['Invalid listener']
  if (!listenerError(a, listenerStart(a)) || listenerError(a, listenerExample(a)))
    return ['Listener already works or cannot reach target']
  return []
}
