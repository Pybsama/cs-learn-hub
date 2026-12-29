import assert from 'node:assert/strict'
import test from 'node:test'
import { codes } from '../src/curriculum/codes'
import { check, initialAnswer } from '../src/engine/check'

test('a short crew message needs every pair, including leading zeros', () => {
  const [send, read, transfer] = codes.steps
  assert.equal(initialAnswer(send), '000000')
  assert.ok(check(send, '000110').ok)
  assert.match(check(send, '000010').message, /pair 2|second pair/i)
  assert.match(check(send, '110').message, /6/)
  assert.ok(check(read, '  less ').ok)
  assert.match(check(read, 'LEAS').message, /3/)
  assert.ok(check(transfer, 'DOCK').ok)
  assert.equal(check(transfer, '0001').ok, false)
})

test('spacing between decoded letters preserves both the message and the location of a wrong group', () => {
  for (const task of [...codes.steps, ...codes.reviews]) {
    const a = task.activity
    if (a.kind !== 'code' || a.mode !== 'decode') continue
    assert.ok(check(task, [...a.word.toLowerCase()].join(' ')).ok)
    assert.equal(check(task, [...a.word].join(',')).ok, false)
    for (let i = 0; i < a.word.length; i++) {
      const wrong = [...a.word].with(i, '?').join(' ')
      assert.match(check(task, wrong).message, new RegExp(`group ${i + 1}`))
    }
  }
  assert.match(check(codes.steps[2], '011 100 000 101').message, /Those are bits/)
})

test('one input letter stands for one code group, even when uppercasing would expand it', () => {
  const message = codes.steps[1]
  for (const answer of ['LEß', 'l e ß', 'LEſS']) {
    const feedback = check(message, answer)
    assert.equal(feedback.ok, false)
    assert.match(feedback.message, /group 3/)
  }
  assert.ok(check(message, 'le s s').ok)
})
