import { submission } from './submitExample'
import assert from 'node:assert/strict'
import test from 'node:test'
import { actions, lessons } from '../src/curriculum'
import { binary } from '../src/curriculum/signals'
import { example } from '../src/engine/author'
import { emptyBook, type Attempt } from '../src/progress/book'
import { savedTries, copyTry } from '../src/progress/revisit'

test('a copy uses only a matching activity, version and role and keeps duplicate times distinct', () => {
  let b = emptyBook()
  for (const answer of ['1000', '1100', '1101']) {
    b = actions.apply(b, binary, { type: 'edit', answer }, 5)
    b = actions.apply(b, binary, { type: 'check' }, 5)
  }
  const [first, second, third] = b.attempts
  const saved: Attempt[] = [
    { ...first, conceptId: 'elsewhere' },
    { ...first, taskId: 'removed' },
    { ...first, answer: '10xx' },
    { ...first, version: 15 },
    { ...first, role: 'review' },
    first,
    second,
    third,
  ]
  const tries = savedTries(binary, saved)
  assert.deepEqual(
    tries.map((t) => t.attempt),
    [third, second, first],
  )
  assert.equal(new Set(tries.map((t) => t.href)).size, 3)
  assert.ok(tries.every((t) => !t.href.includes(t.attempt.answer)))
  const later = savedTries(binary, [...saved, third])
  assert.deepEqual(
    later.slice(1).map((t) => t.href),
    tries.map((t) => t.href),
  )
  const updated = structuredClone(binary)
  updated.steps[0].version++
  assert.deepEqual(savedTries(updated, saved), [])
})

test('every current activity can be opened, edited, checked and reopened separately from the saved lesson', () => {
  for (const lesson of lessons) {
    let b = emptyBook()
    const all = [...lesson.steps, ...lesson.reviews]
    for (const task of all) {
      const mode = task.role === 'review' ? 'review' : 'learn'
      if (mode === 'review') b = actions.apply(b, lesson, { type: 'start', reviewId: task.id }, 11, mode)
      b = actions.apply(b, lesson, { type: 'edit', answer: example(task) }, 12, mode)
      b = actions.apply(b, lesson, submission(b, lesson, task, true, mode), 13, mode)
      b = actions.apply(b, lesson, { type: 'next' }, 14, mode)
    }
    const before = JSON.stringify(b)
    const saved = savedTries(lesson, b.attempts)
    assert.equal(saved.length, all.length, lesson.id)
    for (const trial of saved) {
      const { topic, book } = copyTry(lesson, trial, actions)
      assert.deepEqual(topic.steps, [trial.task])
      const current = actions.currentRun(book, topic)
      assert.equal(current.answer, trial.attempt.answer)
      assert.equal(current.help, 0)
      assert.equal(current.tries, 0)
      assert.equal(current.feedback, undefined)
      assert.notEqual(current, b.runs[lesson.id])
      assert.deepEqual(book.attempts, [])
      const helped = actions.apply(book, topic, { type: 'hint' }, 5)
      const checked = actions.apply(helped, topic, submission(helped, topic, trial.task), 6)
      assert.equal(checked.attempts.at(-1)?.ok, true, `${lesson.id}/${trial.task.id}`)
      assert.equal(copyTry(lesson, trial, actions).book.attempts.length, 0)
      assert.equal(JSON.stringify(b), before)
    }
  }
})
