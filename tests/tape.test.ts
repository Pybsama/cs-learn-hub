import test from 'node:test'
import assert from 'node:assert/strict'
import { readTape, tapeExample, tapeError, type Tape } from '../src/engine/tape'
import { byId } from '../src/curriculum'
import { check } from '../src/engine/check'

test('a null byte stops before a later character even when a printable zero comes first', () => {
  assert.deepEqual(readTape('B0_A_'), { display: 'B0', length: 2, capacity: 5, terminated: true })
  assert.equal(readTape('BOAT').terminated, false)
  assert.equal(readTape('_LIME').length, 0)
  const a: Tape = { kind: 'tape', mode: 'repair', bytes: 'B_ZZA', target: 'B0', keepTail: true }
  assert.equal(tapeExample(a), 'B0_ZA')
  assert.equal(tapeError(a, 'B0_ZA'), undefined)
  assert.match(tapeError(a, 'B0___') ?? '', /after|preserve/)
  assert.match(tapeError(a, 'B00ZA') ?? '', /null|stop/)
  assert.match(tapeError(a, 'B__ZA') ?? '', /1/)
  assert.equal(tapeError({ ...a, keepTail: false }, 'B0_00'), undefined)
})

test('the learner can repair a truncated badge without corrupting the next record', () => {
  const lesson = byId.get('strings')
  assert.ok(lesson)
  const challenge = lesson.steps.at(-1)
  assert.ok(challenge)
  assert.equal(check(challenge, 'FOX_AB').ok, true)
  assert.equal(check(challenge, 'FOX___').ok, false)
  assert.equal(check(challenge, 'FOX0AB').ok, false)
})
