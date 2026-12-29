import {
  type Machine,
  actionText,
  deck,
  validMachine,
  showState,
  step,
  runMachine,
  hasKeys,
  digit,
} from './device'

export type TestCase = { keys: string; expect: number | null; screen: 1 | 2 | null }
type Tests = [TestCase, TestCase]
type Trial = { device: Machine; tests: Tests }
export type Project = Trial & { version: 1; goal: string; reason: string; first?: Trial; result?: Trial }
export const testLength = 12
export function createProject(device: Machine): Project {
  return {
    version: 1,
    device: structuredClone(device),
    goal: '',
    reason: '',
    tests: [
      { keys: '', expect: null, screen: null },
      { keys: '', expect: null, screen: null },
    ],
  }
}
export function starterProject() {
  return createProject(deck[0])
}
export function encodeProject(p: Project) {
  return JSON.stringify(p)
}
export function readProject(s: string): Project {
  return JSON.parse(s)
}
function validTrial(value: Trial) {
  return (
    hasKeys(value, ['device', 'tests']) &&
    validMachine(value.device) &&
    Array.isArray(value.tests) &&
    value.tests.length === 2 &&
    value.tests.every(
      (test) =>
        hasKeys(test, ['keys', 'expect', 'screen']) &&
        typeof test.keys === 'string' &&
        /^[AB]{0,12}$/.test(test.keys) &&
        (test.expect === null || digit(test.expect)) &&
        (test.screen === 1 || test.screen === 2 || test.screen === null),
    )
  )
}
export function validProject(s: string) {
  if (s.length > 15000) return false
  try {
    const p = readProject(s)
    return (
      p?.version === 1 &&
      Object.keys(p).every((k) =>
        ['version', 'device', 'goal', 'reason', 'tests', 'first', 'result'].includes(k),
      ) &&
      [p.goal, p.reason].every((text) => typeof text === 'string' && text.length <= 400) &&
      validTrial({ device: p.device, tests: p.tests }) &&
      (p.first === undefined || (validTrial(p.first) && completeCases(p.first))) &&
      (p.result === undefined || (validTrial(p.result) && completeCases(p.result)))
    )
  } catch {
    return false
  }
}
export function outcome(m: Machine, keys: string) {
  const end = runMachine(m, keys).at(-1)
  return { value: end?.value ?? m.start, screen: end?.active ? 2 : 1 }
}
export function experiment(m: Machine, test: TestCase) {
  const { value, screen } = outcome(m, test.keys)
  return { value, screen, ok: value === test.expect && screen === test.screen }
}
export function completeCases(t: Trial) {
  return t.tests.every((test) => !!test.keys && test.expect !== null && test.screen !== null)
}
export function tryTests(p: Project): Project & { result: Trial } {
  return { ...p, result: { device: p.device, tests: p.tests } }
}
export function freezeFirst(p: Project): Project {
  return !p.first && completeCases(p) && currentResult(p) ? { ...p, first: p.result } : p
}
export function currentResult(p: Project) {
  const r = p.result
  return (
    !!r &&
    p.tests.every(
      (test, i) =>
        test.keys === r.tests[i].keys &&
        test.screen === r.tests[i].screen &&
        test.expect === r.tests[i].expect,
    ) &&
    !checkDifference(r.device, p.device)
  )
}
/** Breadth-first comparison. Equal prefixes have the same numeric state,
 * leaving at most ten distinct states to explore, even on wrapped counters. */
export function checkDifference(a: Machine, b: Machine) {
  const seen = new Set<number>()
  const queue = [{ old: a.start, now: b.start, keys: '' }]
  for (const { old, now, keys } of queue) {
    const before = showState(a, old)
    const after = showState(b, now)
    if (old !== now || before.active !== after.active) return { keys, before, after }
    if (seen.has(now)) continue
    seen.add(now)
    for (const key of ['A', 'B'] as const)
      queue.push({ old: step(a, old, key), now: step(b, now, key), keys: keys + key })
  }
}
export function reachability(m: Machine) {
  const routes = new Map<number, string>([[m.start, '']])
  for (const [n, path] of routes)
    for (const key of ['A', 'B'] as const) {
      const next = step(m, n, key)
      if (!routes.has(next)) routes.set(next, path + key)
    }
  return [...routes].map(([n, keys]) => ({ n, keys, screen: showState(m, n).active ? 2 : 1 }))
}

// A press depends only on the number before it and the button, however we got here.
export function untriedPresses({ device, tests }: Project) {
  const tried = new Set<string>()
  for (const { keys } of tests) {
    const states = runMachine(device, keys)
    for (const [i, key] of [...keys].entries()) tried.add(states[i].value + key)
  }
  return reachability(device).flatMap((state) =>
    (['A', 'B'] as const).filter((key) => !tried.has(state.n + key)).map((key) => ({ ...state, key })),
  )
}

// Every required test includes a press. The starting screen may never be reachable again.
export function screenIssue(m: Machine) {
  const seen = reachability(m)
  if (seen.every((v) => v.screen === seen[0].screen))
    return `Only screen ${seen[0].screen} can appear. Try a different condition or button in Rules.`
  const after = new Set(
    seen.flatMap(({ n }) => (['A', 'B'] as const).map((k) => showState(m, step(m, n, k)).active)),
  )
  if (after.size === 1)
    return `Screen ${after.has(true) ? 1 : 2} appears only at the start. Change a button or condition in Rules so a press can bring it back.`
}

function identityIssue({ device: m, goal }: Project) {
  if (!goal.trim()) return 'In Idea, write a goal. Who might use this and what should happen?'
  if (!m.title.trim() || deck.some((s) => s.title.toLowerCase() === m.title.trim().toLowerCase()))
    return 'In Idea, give your creation a name of your own.'
  if (m.buttons.some((b) => !b.trim()) || m.buttons[0].trim() === m.buttons[1].trim())
    return 'Give the two buttons different names so a player can tell them apart.'
  if (m.messages.some((b) => !b.trim()) || m.messages[0].trim() === m.messages[1].trim())
    return 'Give the two screens different messages so the change is clear even without the art.'
}
function caseIssue(p: Project) {
  if (!completeCases(p))
    return 'In Tests, give both experiments a button sequence, a number and a screen to predict.'
  if (p.tests[0].keys === p.tests[1].keys)
    return 'Choose two different sequences so you test more than one path.'
  if (!p.first || !completeCases(p.first))
    return 'Run two tests and keep the first version. A failing test is fine. Use what you find to make a revision.'
  if (!checkDifference(p.first.device, p.device))
    return 'Change a rule so some input gives a different number or screen than in your first version. Then run the tests again.'
}
function resultIssue(p: Project) {
  const problem = screenIssue(p.device)
  if (problem) return problem
  if (!currentResult(p))
    return 'Run both tests again on this version. Changing a rule or prediction can change the result.'
  for (const test of p.tests) {
    const end = experiment(p.device, test)
    if (!end.ok)
      return `${test.keys} gave ${end.value} on screen ${end.screen}. You expected ${test.expect} on screen ${test.screen}. Follow the steps and decide whether the rule or your prediction needs a change.`
  }
  const sequence = p.tests.map((t) => t.keys).join('')
  if (!sequence.includes('A') || !sequence.includes('B') || p.tests[0].screen === p.tests[1].screen)
    return 'Use both buttons across the two tests. End on a different screen each time. Check Rules to see whether both screens are reachable.'
}
export function projectChecklist(p: Project) {
  const cases = caseIssue(p)
  return [
    { label: 'Give it a name and purpose', issue: identityIssue(p) },
    { label: 'Keep a test run and revise a rule', issue: cases },
    {
      label: 'Test both buttons and both screens',
      issue: cases ? 'Finish the first run and revision.' : resultIssue(p),
    },
    {
      label: 'Explain your change',
      issue:
        p.reason.trim() && p.reason.trim() !== p.goal.trim()
          ? undefined
          : 'In Reflect, explain how your change helped and what the tests showed.',
    },
  ].map((item) => ({ ...item, done: !item.issue }))
}
export function projectError(p: Project) {
  return projectChecklist(p).find((r) => !r.done)?.issue
}
export function projectText(p: Project) {
  return [
    p.device.title || 'Unnamed creation',
    p.goal,
    p.device.buttons
      .map((b, i) => `${i ? 'B' : 'A'} · ${b} → ${actionText[p.device.ops[i]]}`)
      .join(' / '),
    ...p.tests
      .filter((t) => t.keys)
      .map((t) => `${t.keys} · predicted ${t.expect ?? '?'} on screen ${t.screen ?? '?'}`),
    p.reason,
  ]
    .filter(Boolean)
    .join('\n')
}
