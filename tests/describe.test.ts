import test from 'node:test'
import assert from 'node:assert/strict'
import { describeAnswer } from '../src/engine/describe'
import { initialAnswer } from '../src/engine/check'
import { example } from '../src/engine/author'
import { lessons } from '../src/curriculum'

test('review explains every starter and authored answer without exposing storage encodings', () => {
  for (const lesson of lessons)
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      for (const answer of [initialAnswer(task), example(task)]) {
        const text = describeAnswer(task, answer)
        assert.ok(text.trim(), task.title)
        assert.doesNotMatch(
          text,
          /undefined|\{"focus"|\[object Object\]|NaN|incompatible format/i,
          task.title,
        )
      }
    }
})
test('old or malformed draft data never crashes the explanation', () => {
  const task = lessons.find((l) => l.id === 'claims')?.steps[0]
  assert.ok(task)
  assert.match(describeAnswer(task, '{}'), /earlier|unavailable|format/i)
})
