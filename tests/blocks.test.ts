import assert from 'node:assert/strict'
import test from 'node:test'
import { traceRoute, type Route } from '../src/engine/blocks'

const dock: Route = {
  kind: 'route',
  mode: 'build',
  trigger: 'bell',
  chooseTrigger: true,
  origin: 'A3',
  goal: 'C2',
  reefs: ['B3'],
  limit: 5,
  blocks: ['bell', 'tap', 'right', 'up', 'down'],
  sample: 'bell up right right',
}
test('a different trigger stays idle and a bad path stops at its first obstruction', () => {
  const idle = traceRoute(dock, 'tap up right right')
  assert.equal(idle.ok, false)
  assert.match(idle.message, /bell/)
  assert.deepEqual(idle.cells, ['A3'])
  const blocked = traceRoute(dock, 'bell right up right')
  assert.deepEqual(blocked.cells, ['A3'])
  assert.match(blocked.message, /B3/)
  const trip = traceRoute(dock, 'bell up right right')
  assert.ok(trip.ok)
  assert.deepEqual(trip.cells, ['A3', 'A2', 'B2', 'C2'])
  assert.equal(traceRoute(dock, 'bell up up up right').ok, false)
})

test('a repeat has a boundary, a finite body and a separate tail', () => {
  const path: Route = {
    ...dock,
    chooseTrigger: false,
    origin: 'A4',
    goal: 'D3',
    reefs: [],
    limit: 4,
    blocks: ['three', 'end', 'right', 'up'],
    sample: 'three right end up',
  }
  assert.deepEqual(traceRoute(path, 'three right end up').cells, ['A4', 'B4', 'C4', 'D4', 'D3'])
  assert.ok(traceRoute(path, 'up three right end').ok)
  assert.deepEqual(traceRoute(path, 'three right up end').cells, [
    'A4',
    'B4',
    'B3',
    'C3',
    'C2',
    'D2',
    'D1',
  ])
  assert.match(traceRoute(path, 'three right up').message, /End repeat/)
  assert.match(traceRoute(path, 'three three end end').message, /inside/)
  assert.equal(traceRoute(path, 'three end').ok, false)
  assert.equal(traceRoute(path, 'three '.repeat(200)).ok, false)
})

import { events, loops } from '../src/curriculum/blocks'
import { check } from '../src/engine/check'
test('the dock accepts two routes, a changed trigger and an unrolled prediction', () => {
  assert.equal(check(events.steps[0], 'bell right up').ok, true)
  assert.equal(check(events.steps[0], 'bell up right').ok, true)
  assert.equal(check(events.steps[1], 'C2').ok, true)
  assert.equal(check(events.steps[2], 'bell down right right').ok, false)
  assert.equal(check(events.steps[2], 'tap down right right').ok, true)
  assert.equal(check(loops.steps[0], 'four right end').ok, true)
  assert.equal(check(loops.steps[1], 'D2').ok, true)
  assert.equal(check(loops.steps[2], 'three up right end').ok, false)
  assert.equal(check(loops.steps[2], 'three right up end').ok, true)
})

import { example } from '../src/engine/author'
import { validDraft } from '../src/engine/check'
import { describeAnswer } from '../src/engine/describe'
import { routeIssues } from '../src/engine/foundationAuthor'
import { dockCells } from '../src/engine/blocks'

const trips = [
  { task: events.reviews[4], cells: ['B2', 'C2', 'C3', 'B3', 'B2'] },
  { task: loops.reviews[2], cells: ['C2', 'D2', 'C2', 'D2', 'C2', 'D2', 'C2', 'C3'] },
  { task: loops.reviews[4], cells: ['A4', 'B4', 'B3', 'C3', 'C2', 'D2'] },
]

test('a round trip, a shuttle and a one-off tail require every landing, in order', () => {
  for (const { task, cells } of trips) {
    const a = task.activity
    assert.ok(a.kind === 'route')
    assert.equal(a.mode, 'trace')
    assert.equal(task.version, 2)
    const moves = cells.slice(1)
    assert.equal(example(task), moves.join(' '))
    assert.ok(check(task, moves.join(' ')).ok)
    assert.ok(!check(task, a.goal).ok)
    assert.deepEqual(traceRoute(a, a.sample).cells, cells)
    assert.equal(describeAnswer(task, moves.join(' ')), cells.join(' → '))
    assert.ok(task.hints[2].includes(moves.join(' → ')))
    for (let i = 0; i < moves.length; i++) {
      const earlier = moves.slice(0, i).join(' ')
      assert.ok(validDraft(task, earlier))
      const missing = check(task, earlier)
      assert.equal(missing.ok, false)
      assert.ok(missing.message.includes(`Move ${i + 1}`), missing.message)
      for (const cell of dockCells) {
        if (cell === moves[i]) continue
        const changed = moves.with(i, cell).join(' ')
        const result = check(task, changed)
        assert.ok(validDraft(task, changed))
        assert.equal(result.ok, false)
        assert.ok(result.message.includes(`Move ${i + 1}`))
        assert.ok(result.message.includes(cells[i]))
        assert.ok(result.message.includes(cell))
      }
    }
    for (const cell of dockCells) {
      const result = check(task, [...moves, cell].join(' '))
      assert.equal(result.ok, false)
      assert.ok(result.message.includes(cell))
      assert.match(result.message, /ended/)
    }
    for (const bad of [
      'A0',
      'B5',
      'F3',
      '1A',
      '   ',
      'A1  D2',
      'B2 C3 ',
      'D3\nC3',
      `${'A1 '.repeat(40)}B1`,
    ]) {
      assert.equal(validDraft(task, bad), false)
      assert.equal(check(task, bad).ok, false)
    }
  }
})

test('feedback distinguishes a repeated block from the move after its last pass', () => {
  const shuttle = loops.reviews[2]
  assert.match(check(shuttle, 'D2 C2 C3').message, /Move 3.*Right.*round 2 of 3/i)
  assert.match(check(shuttle, 'D2 C2 D2 C2 D2 C2 C2').message, /Move 7.*Down.*after the repeat/i)
  assert.match(check(loops.reviews[4], 'B4 B3 C3 C2').message, /Move 5.*Right.*after the repeat/i)
  assert.match(check(events.reviews[4], 'B2').message, /Move 1.*Right/)
})

test('an idle prediction needs a real unmatched event with an otherwise runnable program', () => {
  const a = events.reviews[0].activity
  assert.ok(a.kind === 'route')
  assert.deepEqual(routeIssues(a), [])
  for (const sample of [
    '',
    'right',
    'tap',
    'tap end',
    'tap up up',
    'tap right right',
    'tap tap down',
    'tap left left left',
  ]) {
    assert.ok(routeIssues({ ...a, sample }).length, sample)
  }
  assert.ok(routeIssues({ ...a, mode: 'trace' }).length)
  assert.ok(routeIssues({ ...a, mode: 'trace', sample: 'bell' }).length)
  assert.ok(routeIssues({ ...a, mode: 'predict', sample: 'bell' }).length)
})
