import { test } from 'node:test'
import assert from 'node:assert/strict'
import { branch } from '../src/curriculum/c/branch'
import { check } from '../src/engine/check'
import { sweep, programIssues } from '../src/engine/code/activity'
import { runC } from '../src/engine/code/machine'
import { example } from '../src/engine/author'

function task(id: string) {
  const t = [...branch.steps, ...branch.reviews].find((t) => t.id === id)
  assert.ok(t)
  return t
}
test('a rule that matches every original sample but misses the odd depths cannot pass', () => {
  const trip = task('depth')
  const half = 'depth >= 2 && depth <= 6 && depth % 2 == 0'
  assert.equal(check(trip, half).ok, false)
  assert.match(check(trip, half).message, /depth = 3/)
  assert.equal(check(trip, 'depth > 1 && depth < 7').ok, true)
  assert.match(check(task('alarm'), 'temp < -1 || temp > 30').message, /temp = -1/)
  assert.match(check(task('overlap'), 'age == 6 || age == 12').message, /age = 7/)
  assert.match(check(task('edge'), 'hour >= 8 && hour != 17').message, /hour = 17/)
  assert.equal(check(task('tie'), 'ticket % 12 == 0').ok, false)
})

test('the sweep shows the actual outputs, adjacent runs, and the first counterexample, including errors', () => {
  const a = task('depth').activity
  assert.ok(a.kind === 'c')
  const complete = sweep(a, 'depth > 1 && depth < 7')
  assert.ok(complete)
  assert.equal(complete.difference, undefined)
  assert.equal(complete.first, 0)
  assert.equal(complete.last, 20)
  assert.equal(complete.values.length, 21)
  assert.deepEqual(complete.groups, [
    { from: 0, to: 1, output: '0' },
    { from: 2, to: 6, output: '1' },
    { from: 7, to: 20, output: '0' },
  ])
  assert.equal(sweep(a, 'depth > 2 && depth < 7')?.difference, 2)
  const bad = sweep(a, '5 / depth')
  assert.equal(bad?.values[0].error?.includes('zero'), true)
  assert.equal(bad?.values[5].output, '1')
  assert.equal(sweep(a, 'depth && 5 / depth')?.values[0].output, '0')
  assert.ok(programIssues({ ...a, cases: a.cases.slice(1) }).some((e) => e.includes('range')))
})

test('the guest review accepts safe alternatives and finds the first failed input for every group size', () => {
  const review = task('safe')
  const a = review.activity
  assert.ok(a.kind === 'c' && a.mode === 'edit')
  assert.equal(review.version, 2)
  assert.deepEqual(programIssues(a), [])
  for (const other of [...branch.steps, ...branch.reviews])
    if (other !== review) assert.equal(check(review, example(other)).ok, false, other.id)
  assert.match(check(review, '0').message, /guests = 1/)
  assert.match(check(review, a.starter).message, /guests = 0.*zero.*right side/)
  assert.match(check(review, 'slices / guests >= 2').message, /guests = 0.*divisor is zero/)
  assert.match(check(review, 'guests != 0 || slices / guests >= 2').message, /guests = 0.*false/)
  assert.match(
    check(review, 'guests || (slices / guests >= 2 && guests)').message,
    /guests = 0.*&&.*\|\|/,
  )
  assert.match(check(review, 'guests && slices / guests > 2').message, /guests = 3.*goal is “1”/)
  assert.match(check(review, 'guests && slices > 2 * guests').message, /guests = 4.*goal is “1”/)
  assert.match(check(review, 'guests && slices / guests').message, /guests = 5.*goal is “0”/)
  for (const answer of [
    a.sample,
    'guests > 0 && slices / guests > 1',
    '!(guests == 0 || slices / guests < 2)',
    'guests && 2 * guests <= slices',
  ]) {
    assert.ok(check(review, answer).ok, answer)
    assert.deepEqual(sweep(a, answer)?.groups, [
      { from: 0, to: 0, output: '0' },
      { from: 1, to: 4, output: '1' },
      { from: 5, to: 8, output: '0' },
    ])
  }
  for (let n = 0; n <= 8; n++) {
    const miss: string = `(${a.sample}) != (guests == ${n})`
    assert.equal(sweep(a, miss)?.difference, n)
    assert.ok(check(review, miss).message.includes(`guests = ${n}`))
  }
})

test('the displayed condition follows actual evaluation, including a skipped or failed division', () => {
  const a = task('safe').activity
  assert.ok(a.kind === 'c' && a.mode === 'edit')
  const { sample, source } = a
  function observe(guests: number, answer = sample) {
    const steps: string[] = []
    const result = runC(source, { guests }, answer, (step) => steps.push(step))
    assert.deepEqual(result, runC(source, { guests }, answer))
    return steps
  }
  assert.deepEqual(observe(0, a.starter), ['8 / 0 → stopped'])
  assert.deepEqual(observe(0), ['0 != 0 → 0', '0 && … → 0 (right side skipped)'])
  assert.deepEqual(observe(4), ['4 != 0 → 1', '8 / 4 → 2', '2 >= 2 → 1', '1 && 1 → 1'])
  assert.deepEqual(observe(5), ['5 != 0 → 1', '8 / 5 → 1', '1 >= 2 → 0', '1 && 0 → 0'])
  assert.deepEqual(observe(0, 'guests == 0 || slices / guests < 2'), [
    '0 == 0 → 1',
    '1 || … → 1 (right side skipped)',
  ])
})
