import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../src/curriculum'
import { example } from '../src/engine/author'
import { check, isLive, validDraft } from '../src/engine/check'

test('a worked answer from the lesson or one of its reviews cannot solve the final challenge', () => {
  const shortcuts: string[] = []
  for (const lesson of lessons) {
    const challenge = lesson.steps.at(-1)
    assert.ok(challenge)
    for (const task of [...lesson.steps.slice(0, -1), ...lesson.reviews]) {
      const tried = example(task)
      if (
        validDraft(challenge, tried) &&
        (isLive(challenge) ? tried === example(challenge) : check(challenge, tried).ok)
      )
        shortcuts.push(`${lesson.id}/${task.id} → ${challenge.id}`)
    }
  }
  assert.deepEqual(shortcuts, [])
})

test('updated transfer tasks keep previous answers in the archive and use the new starting point', async () => {
  const { actions, byId } = await import('../src/curriculum')
  const { emptyBook } = await import('../src/progress/book')
  const { initialAnswer } = await import('../src/engine/check')
  const { claims } = await import('../src/curriculum/ai/claims')
  const drafts = [
    ['events', 'cancel', 'B2'],
    ['loops', 'shuttle', 'C3'],
    ['loops', 'tail', 'D2'],
    ['arrays', 'stride', '4'],
    ['c-branch', 'safe', '0'],
    ['array-calls', 'repair', 'i < n'],
    ['array-calls', 'trailer', 'i < n - 1'],
    ['sql-group', 'tracking', 'left id match any'],
    ['templates', 'stale', 'save current'],
    ['lists', 'bypass', 'A:C'],
    ['queues', 'printer', 'queue + + - + - + - -'],
    ['files', 'short', '1 4'],
    ['claims', 'receipts', example(claims.steps[1])],
  ]
  for (const [topic, id, answer] of drafts) {
    const lesson = byId.get(topic)
    assert.ok(lesson)
    const task = [...lesson.steps, ...lesson.reviews].find((t) => t.id === id)
    assert.ok(task && task.version > 1)
    const field = task.role === 'review' ? 'reviews' : 'runs'
    const saved = {
      ...actions.currentRun(emptyBook(), lesson, task.role === 'review' ? 'review' : 'learn'),
      taskId: id,
      version: 1,
      updated: 72,
      answer,
    }
    const upgraded = actions.upgrade({ ...emptyBook(), [field]: { [topic]: saved } }, [lesson])
    const run = upgraded[field]?.[topic]
    assert.ok(run)
    assert.deepEqual(upgraded.archived, [saved])
    assert.equal(run.version, task.version)
    assert.equal(run.answer, initialAnswer(task))
    assert.equal(run.tries, 0)
    assert.deepEqual(actions.upgrade(upgraded, [lesson]), upgraded)
  }
})

test('all reviews reject complete worked answers from the same lesson and its other reviews', () => {
  const shortcuts: string[] = []
  for (const lesson of lessons) {
    for (const review of lesson.reviews) {
      for (const from of [...lesson.steps, ...lesson.reviews]) {
        if (from === review) continue
        const answer = example(from)
        if (
          validDraft(review, answer) &&
          (isLive(review) ? answer === example(review) : check(review, answer).ok)
        )
          shortcuts.push(`${lesson.id}/${from.id} → ${review.id}`)
      }
    }
  }
  assert.deepEqual(shortcuts, [])
})
