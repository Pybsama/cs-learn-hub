import assert from 'node:assert/strict'
import test from 'node:test'
import { conditions } from '../src/curriculum/conditions'
import { check } from '../src/engine/check'
import { stepsOf } from '../src/engine/rules'

test('a whole-number controller accepts equivalent boundaries and names the first failing input', () => {
  const [gate, tally, alarm] = conditions.steps
  assert.ok(check(gate, '>= 4').ok)
  assert.ok(check(gate, '> 3').ok)
  assert.match(check(gate, '> 4').message, /4/)
  assert.ok(check(alarm, '<= 2').ok)
  assert.ok(check(alarm, '< 3').ok)
  assert.equal(check(alarm, '< 2').ok, false)
  assert.ok(tally.activity.kind === 'rule')
  assert.deepEqual(
    stepsOf(tally.activity).map((s) => [s.value, s.active]),
    [
      [3, false],
      [4, true],
      [2, false],
      [5, true],
    ],
  )
  assert.equal(check(tally, '0101').ok, true)
  assert.match(check(tally, '0111').message, /3/)
})
