import assert from 'node:assert/strict'
import test from 'node:test'
import { actions, deck, explainPress, runMachine, step, type Machine } from '../src/engine/studio/device'
import {
  type Project,
  createProject,
  starterProject,
  tryTests,
  projectError,
  validProject,
  projectText,
  experiment,
  projectChecklist,
  checkDifference,
  readProject,
  encodeProject,
  untriedPresses,
} from '../src/engine/studio/project'

const original: Machine = {
  ...deck[0],
  title: 'Ready for lift-off',
  buttons: ['Fuel', 'Use'],
  messages: ['Tank low', 'Launch!'],
  target: 4,
}
const project: Project = {
  ...createProject(original),
  goal: 'Help a pilot notice when there is enough fuel.',
  reason: 'Two units at a time make it possible to launch with two presses.',
  tests: [
    { keys: 'AA', expect: 4, screen: 2 },
    { keys: 'AAB', expect: 3, screen: 1 },
  ],
}
const final: Project = tryTests({
  ...project,
  device: { ...original, ops: ['plus2', 'minus'] },
  first: tryTests(project).result,
})

test('compare the same two experiments on an early and a revised machine', () => {
  assert.equal(validProject(encodeProject(final)), true)
  assert.deepEqual(readProject(encodeProject(final)), final)
  assert.deepEqual(experiment(final.device, project.tests[0]), { value: 4, screen: 2, ok: true })
  assert.equal(projectError(final), undefined)
  assert.ok(projectChecklist(final).every((r) => r.done))
  assert.match(projectText(final), /Ready for lift-off.*AA/s)
  assert.ok(checkDifference(original, final.device))
  assert.equal(checkDifference(original, { ...original, title: 'label only' }), undefined)
  assert.equal(projectError(tryTests({ ...final, first: undefined }))?.includes('version'), true)
})
test('changing a test or behaviour requires running it again and failed predictions are explained', () => {
  const changed: Project = { ...final, device: { ...final.device, ops: ['plus2', 'reset'] } }
  assert.match(projectError(changed) ?? '', /run/i)
  assert.match(projectError(tryTests(changed)) ?? '', /AAB.*0.*3/)
  assert.match(
    projectError({ ...final, tests: [{ keys: 'BA', expect: 2, screen: 1 }, final.tests[1]] }) ?? '',
    /run/i,
  )
  assert.match(projectError({ ...final, tests: [final.tests[0], final.tests[0]] }) ?? '', /different/i)
  assert.match(projectError({ ...final, goal: '  ' }) ?? '', /goal/i)
  assert.match(projectError({ ...final, reason: '' }) ?? '', /explain/i)
  assert.match(
    projectError({
      ...final,
      device: { ...final.device, pictures: [...deck[1].pictures], ops: ['plus', 'minus'] },
    }) ?? '',
    /change|run/i,
  )
  assert.equal(projectError({ ...final, device: { ...final.device, theme: 'plum' } }), undefined)
})
test('two tests must cover both outcomes and both buttons, including meaningful original decisions', () => {
  const d: Project = { ...final, tests: [{ keys: 'AAA', expect: 6, screen: 2 }, final.tests[0]] }
  assert.match(projectError(tryTests(d)) ?? '', /both/i)
  assert.ok(projectError(tryTests({ ...final, first: tryTests(final).result })))
  assert.match(
    projectError({ ...final, device: { ...final.device, messages: ['Hello', 'Hello'] } }) ?? '',
    /message/i,
  )
  assert.ok(!projectChecklist(starterProject()).every((r) => r.done))
})
test('partial work is restorable while incompatible project files are rejected', () => {
  const blank = starterProject()
  assert.ok(validProject(encodeProject(blank)))
  for (const v of [
    'bad',
    '{}',
    'null',
    JSON.stringify({ ...final, goal: 'x'.repeat(401) }),
    JSON.stringify({ ...final, tests: [] }),
    JSON.stringify({ ...final, device: {} }),
    JSON.stringify({ ...final, reason: [] }),
    JSON.stringify({ ...final, result: { ok: true } }),
    JSON.stringify({ ...final, version: 42 }),
  ])
    assert.equal(validProject(v), false)
})

test('warn when a screen can only be seen before any presses, or never', async () => {
  const { screenIssue } = await import('../src/engine/studio/project')
  const vanish: Machine = { ...original, gate: 'equal', start: 0, target: 0, ops: ['plus', 'plus2'] }
  assert.match(screenIssue(vanish) ?? '', /screen 2.*only.*start/i)
  assert.match(screenIssue({ ...vanish, gate: 'below' }) ?? '', /only screen 1/i)
  assert.equal(screenIssue({ ...vanish, edge: 'wrap' }), undefined)
  assert.equal(screenIssue({ ...vanish, ops: ['plus', 'reset'] }), undefined)
  const unreachable = { ...final, device: vanish }
  assert.match(projectError(tryTests(unreachable)) ?? '', /screen 2.*start/i)
  assert.match(projectText(final), /Fuel → Add 2/)
})

test('new experiments skip every button and number pair already tried, including mid-run presses', () => {
  const toggle: Project = {
    ...project,
    device: { ...original, ops: ['flip', 'zero'] },
    tests: [
      { keys: 'AAA', expect: 9, screen: 2 },
      { keys: 'AB', expect: 0, screen: 1 },
    ],
  }
  // A toggles between 0 and 9. B sets either value to zero.
  assert.deepEqual(untriedPresses(toggle), [{ n: 0, keys: '', screen: 1, key: 'B' }])
  assert.deepEqual(
    untriedPresses({ ...toggle, tests: [toggle.tests[0], { ...toggle.tests[1], keys: 'BAB' }] }),
    [],
  )
  assert.deepEqual(
    untriedPresses({
      ...toggle,
      tests: [
        { ...toggle.tests[0], keys: 'B' },
        { ...toggle.tests[1], keys: 'A' },
      ],
    }),
    [
      { n: 9, keys: 'A', screen: 2, key: 'A' },
      { n: 9, keys: 'A', screen: 2, key: 'B' },
    ],
  )
})

test('a press explains its operation before and after applying the limits', () => {
  const m: Machine = { ...original, start: 1, ops: ['twice', 'minus2'] }
  assert.deepEqual(explainPress(m, 7, 'A'), { action: 'Double', raw: 14, value: 9 })
  assert.deepEqual(explainPress({ ...m, edge: 'wrap' }, 7, 'A'), { action: 'Double', raw: 14, value: 4 })
  assert.deepEqual(explainPress({ ...m, edge: 'wrap' }, 1, 'B'), {
    action: 'Subtract 2',
    raw: -1,
    value: 9,
  })
  assert.deepEqual(explainPress({ ...m, ops: ['reset', 'zero'] }, 5, 'A'), {
    action: 'Return to start',
    raw: 1,
    value: 1,
  })
})

test('every reachable experiment has a shortest route across all operations, limits and starts', () => {
  const p = starterProject()
  p.tests[0].keys = 'ABBAB'
  p.tests[1].keys = 'AAABA'
  for (const a of actions)
    for (const b of actions)
      for (const edge of ['stop', 'wrap'] as const)
        for (let start = 0; start < 10; start++) {
          const m: Machine = { ...p.device, start, edge, ops: [a, b] }
          // Enumerate all paths through length nine. A longer one repeats a number.
          const shortest = new Map<number, number>()
          function visit(n: number, count: number) {
            shortest.set(n, Math.min(count, shortest.get(n) ?? Infinity))
            if (count === 9) return
            visit(step(m, n, 'A'), count + 1)
            visit(step(m, n, 'B'), count + 1)
          }
          visit(start, 0)
          const unused = new Set<string>()
          for (const n of shortest.keys()) for (const key of ['A', 'B']) unused.add(`${n}${key}`)
          for (const { keys } of p.tests) {
            let n = start
            for (const key of keys) {
              unused.delete(`${n}${key}`)
              n = step(m, n, key === 'A' ? 'A' : 'B')
            }
          }
          for (const { n, keys, screen, key } of untriedPresses({ ...p, device: m })) {
            const before = runMachine(m, keys).at(-1)
            assert.ok(unused.delete(`${n}${key}`))
            assert.equal(before?.value, n)
            assert.equal(before?.active, screen === 2)
            assert.equal(keys.length, shortest.get(n))
          }
          assert.equal(unused.size, 0)
        }
})
