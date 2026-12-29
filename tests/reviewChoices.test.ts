import { submission } from './submitExample'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actions, lessons } from '../src/curriculum'
import { concepts } from '../src/curriculum/catalogue'
import { pixels } from '../src/curriculum/pixels'
import { example, auditCourse } from '../src/engine/author'
import type { Lesson } from '../src/engine/types'
import { emptyBook, nextReview, recommendation, type Book } from '../src/progress/book'
import { evidence } from '../src/progress/evidence'
import { recordFor } from '../src/progress/history'

const { apply, currentRun } = actions
function finish(lesson: Lesson, support: 'hint' | 'mistake' | 'none' = 'hint') {
  let b = emptyBook()
  for (const task of lesson.steps) {
    if (task.role === 'challenge' && support !== 'none') {
      b = apply(
        b,
        lesson,
        support === 'mistake' ? submission(b, lesson, task, false) : { type: 'hint' },
        1,
      )
    }
    b = apply(b, lesson, { type: 'edit', answer: example(task) }, 2)
    b = apply(b, lesson, submission(b, lesson, task), 3)
    b = apply(b, lesson, { type: 'next' }, 4)
  }
  return b
}
function solveReview(b: Book, id: string) {
  const chosen = pixels.reviews.find((t) => t.id === id)
  assert.ok(chosen)
  b = apply(b, pixels, { type: 'start', reviewId: id }, 11, 'review')
  b = apply(b, pixels, { type: 'edit', answer: example(chosen) }, 12, 'review')
  b = apply(b, pixels, { type: 'check' }, 13, 'review')
  return apply(b, pixels, { type: 'next' }, 14, 'review')
}

test('every supported final challenge offers a related unseen problem and an explanation', () => {
  for (const lesson of lessons) {
    const link = lesson.afterFeedback
    assert.ok(link, lesson.id)
    assert.ok(link.reason.trim().length > 10, lesson.id)
    for (const need of ['hint', 'mistake'] as const) {
      const book = finish(lesson, need)
      const choice = recommendation(book, lesson)
      assert.equal(choice.task.id, link.id, lesson.id)
      assert.equal(choice.reason, link.reason, lesson.id)
      assert.equal(recordFor(book, lesson, 6)?.next?.id, choice.task.id)
      assert.equal(nextReview(book, lesson), choice.task)
      assert.equal(currentRun(book, lesson, 'review').taskId, choice.task.id)
    }
    const direct = recommendation(finish(lesson, 'none'), lesson)
    assert.equal(direct.task.id, lesson.reviews[0].id, lesson.id)
    assert.equal(direct.reason, undefined)
  }
})

test('a wrong answer stays visible until first success elsewhere, and a completed variant leaves the fresh pool', () => {
  const guided = finish(pixels, 'mistake')
  assert.equal(nextReview(guided, pixels).id, 'frame')
  const result = solveReview(guided, 'frame')
  assert.equal(result.reviews?.pixels.complete, true)
  assert.equal(result.attempts.at(-1)?.independent, true)
  assert.ok(evidence(result, pixels, 20).recovered)
  assert.equal(recommendation(result, pixels).reason, undefined)
  assert.equal(nextReview(result, pixels).id, 'arrow')
  const earlier = solveReview(emptyBook(), 'frame')
  const alreadySeen = { ...guided, attempts: [...earlier.attempts, ...guided.attempts] }
  assert.equal(nextReview(alreadySeen, pixels).id, 'arrow')
  assert.equal(recommendation(alreadySeen, pixels).reason, undefined)
})

test('an explicit choice starts only that problem and cannot replace an unfinished review', () => {
  const book = finish(pixels)
  const start = apply(book, pixels, { type: 'start', reviewId: 'smile' }, 8, 'review')
  assert.equal(start.reviews?.pixels.taskId, 'smile')
  assert.equal(start.reviews?.pixels.started, 8)
  assert.equal(start.runs.pixels, book.runs.pixels)
  assert.equal(start.attempts, book.attempts)
  const partial = apply(start, pixels, { type: 'edit', answer: '1100' }, 9, 'review')
  const refused = apply(partial, pixels, { type: 'start', reviewId: 'frame' }, 10, 'review')
  assert.equal(refused, partial)
  assert.equal(recordFor(partial, pixels, 11)?.next?.id, 'smile')
  assert.equal(apply(book, pixels, { type: 'start', reviewId: 'missing' }, 12, 'review'), book)
  assert.equal(apply(book, pixels, { type: 'start', reviewId: 'patch' }, 12, 'review'), book)
  assert.equal(apply(book, pixels, { type: 'start', reviewId: 'frame' }, 12), book)
})

test('a familiar selection never counts as fresh or displaces a later recall opportunity', () => {
  const once = solveReview(finish(pixels, 'none'), 'smile')
  const day = 86400000
  const chosen = apply(once, pixels, { type: 'start', reviewId: 'smile' }, day + 9, 'review')
  const done = apply(chosen, pixels, { type: 'edit', answer: '11001110' }, day + 10, 'review')
  const replay = apply(done, pixels, { type: 'check' }, day + 11, 'review')
  assert.equal(replay.attempts.at(-1)?.ok, true)
  assert.equal(replay.attempts.at(-1)?.fresh, false)
  assert.equal(replay.attempts.at(-1)?.independent, false)
  assert.equal(evidence(replay, pixels, day + 20).due, 1)
  assert.equal(nextReview(replay, pixels).id, 'arrow')
})

test('a topic with a mix of new and familiar reviews can be found either way', () => {
  const initial = finish(pixels)
  const unseen = recordFor(initial, pixels, 10)
  assert.equal(unseen?.filters.familiar, false)
  const mix = solveReview(initial, 'smile')
  const view = recordFor(mix, pixels, 20)
  assert.equal(view?.filters.fresh, true)
  assert.equal(view?.filters.familiar, true)
  assert.equal(view?.next?.id, 'arrow')
  const familiar = recordFor(mix, pixels, 20, 'familiar')
  assert.equal(familiar?.next?.id, 'smile')
  assert.equal(familiar?.reason, undefined)
  const revision = {
    ...pixels,
    reviews: pixels.reviews.map((t) => (t.id === 'smile' ? { ...t, version: t.version + 1 } : t)),
  }
  assert.equal(recordFor(mix, revision, 20)?.filters.familiar, false)
  const started = apply(mix, pixels, { type: 'start' }, 21, 'review')
  assert.equal(recordFor(started, pixels, 22)?.filters.familiar, false)
})

test('a superseded challenge, unrelated issue and a later independent success cannot trigger old advice', () => {
  const b = finish(pixels)
  const old = b.attempts.map((a) => (a.role === 'challenge' ? { ...a, version: a.version - 1 } : a))
  assert.equal(recommendation({ ...b, attempts: old }, pixels).reason, undefined)
  assert.equal(recommendation(b, lessons[0]).reason, undefined)
  const another = solveReview(b, 'smile')
  assert.equal(recommendation(another, pixels).reason, undefined)
  assert.equal(nextReview(another, pixels).id, 'arrow')
})

test('each lesson needs a follow-up review with an explanation', () => {
  for (const link of [
    undefined,
    { id: 'patch', reason: 'Try a different image.' },
    { id: 'frame', reason: 'Try again.' },
    { id: 'frame', reason: ' ' },
  ]) {
    const altered = lessons.map((l) => (l.id === 'pixels' ? { ...l, afterFeedback: link } : l))
    assert.ok(
      auditCourse(concepts, altered).some((x) => x.includes('pixels') && x.includes('follow-up')),
    )
  }
})
