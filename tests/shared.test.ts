import test from 'node:test'
import assert from 'node:assert/strict'
import { sharedTrace, type Shared, sharedError } from '../src/engine/shared'
import { check } from '../src/engine/check'
import { byId } from '../src/curriculum'

test('array writes propagate to the caller and scalar writes stay local', () => {
  const a: Shared = {
    kind: 'shared',
    mode: 'predict',
    values: [3, 5, 1],
    score: 6,
    writes: [
      ['copy', 'copy + 2'],
      [1, 'copy'],
      [0, 'a[1] - 1'],
    ],
    sample: '7 8 1 6',
  }
  const run = sharedTrace(a, 0, '')
  assert.deepEqual(a.values, [3, 5, 1])
  assert.equal(run.output, '7 8 1 6')
  assert.equal(
    run.frames.some((f) => f.locals.copy === 8),
    true,
  )
  assert.deepEqual(run.rows[0], [3, 5, 1])
  assert.deepEqual(run.rows.at(-1), [7, 8, 1])
  assert.match(sharedError(a, '7 8 1 8') ?? '', /copy|score/)
  assert.match(sharedError(a, '3 5 1 6') ?? '', /row\[0\]/)
})
test('one bad boundary cannot read or write beyond a buffer, even during preview', () => {
  const lesson = byId.get('array-calls')
  assert.ok(lesson)
  const task = lesson.steps.find((t) => t.id === 'skip')
  assert.ok(task && task.activity.kind === 'shared')
  assert.match(check(task, 'i <= n').message, /outside/)
  assert.match(check(task, 'i < n - 1').message, /unchanged|instead/)
  assert.ok(check(task, 'i < n').ok)
  assert.ok(check(task, 'i != n').ok)
  assert.match(sharedTrace(task.activity, 0, '1').error ?? '', /outside/)
})

test('all authored array repairs are checked at every length from one to five, including both parities', () => {
  const lesson = byId.get('array-calls')
  assert.ok(lesson)
  for (const t of [...lesson.steps, ...lesson.reviews]) {
    const a = t.activity
    if (a.kind !== 'shared' || a.mode !== 'fix') continue
    assert.deepEqual(a.cases.map((c) => c.values.length).sort(), [1, 2, 3, 4, 5], t.id)
    assert.ok(t.version >= 2)
    const oddOnly = `n % 2 && (${a.sample})`
    assert.equal(check(t, oddOnly).ok, false, t.id)
  }
})

test('a missing partner is a real cell that must survive the update', () => {
  const t = byId.get('array-calls')?.steps.at(-1)
  assert.ok(t && t.activity.kind === 'shared' && t.activity.mode === 'fix')
  const a = t.activity
  for (const [which, row] of a.cases.entries()) {
    const expected = row.values.map((v, i) => (i % 2 === 0 && i + 1 < row.values.length ? v + 1 : v))
    assert.deepEqual(row.goal, expected)
    for (const solution of ['i + 1 < n', 'i <= n - 2', 'i < n - 1'])
      assert.deepEqual(sharedTrace(a, which, solution).rows.at(-1), expected)
  }
  assert.match(check(t, 'i < n').message, /partner/i)
  assert.match(check(t, 'n % 2 && i + 1 < n').message, /n = 2/)
  assert.match(check(t, 'i < 2').message, /n = 1/)
  assert.ok(check(t, 'i + 1 < n').ok)
})
