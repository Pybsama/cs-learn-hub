import { actions } from '../src/curriculum'
import assert from 'node:assert/strict'
import test from 'node:test'
import { binary } from '../src/curriculum/signals'
import { emptyBook, recommendation, type Book } from '../src/progress/book'
import { example } from '../src/engine/author'

const { apply, currentRun } = actions

const day = 86400000
const start = Date.UTC(2026, 11, 19)
export function finish(assisted = false) {
  let b = emptyBook()
  for (const answer of ['1101', '1000', '22']) {
    if (assisted && answer === '22')
      for (let h = 0; h < 3; h++) b = apply(b, binary, { type: 'hint' }, start)
    b = apply(b, binary, { type: 'edit', answer }, start)
    b = apply(b, binary, { type: 'check' }, start)
    b = apply(b, binary, { type: 'next' }, start)
  }
  return b
}

function review(b: Book, after: number, hint = false) {
  const at = start + day * after
  b = apply(b, binary, { type: 'start' }, at, 'review')
  if (hint) b = apply(b, binary, { type: 'hint' }, at, 'review')
  const task = binary.reviews.find((t) => t.id === currentRun(b, binary, 'review').taskId)
  assert.ok(task)
  b = apply(b, binary, { type: 'edit', answer: example(task) }, at, 'review')
  b = apply(b, binary, { type: 'check' }, at, 'review')
  return apply(b, binary, { type: 'next' }, at, 'review')
}

test('a revealed transfer answer is assisted, a new variation can demonstrate recovery', () => {
  let b = finish(true)
  assert.ok(b.runs.bits.complete)
  assert.equal(b.attempts.at(-1)?.independent, false)
  b = review(b, 0)
  assert.equal(b.attempts.at(-1)?.taskId, 'battery')
  assert.equal(b.attempts.at(-1)?.independent, true)
  assert.equal(b.runs.bits.taskId, 'rain')
  assert.ok(b.runs.bits.complete)
  b = review(b, 1, true)
  assert.equal(b.attempts.at(-1)?.independent, false)
  b = review(b, 7)
  b = review(b, 30)
  const unique = new Set(b.attempts.filter((a) => a.role === 'review').map((a) => a.taskId))
  assert.equal(unique.size, 4)
  for (let i = 0; i < binary.reviews.length; i++) b = review(b, 31 + i)
  assert.equal(b.attempts.at(-1)?.independent, false, 'a seen task cannot supply fresh evidence')
})

import { choose } from '../src/progress/navigation'
import { evidence, summary } from '../src/progress/evidence'

test('delayed recall is separate from immediate repair and missed windows do not remove progress', () => {
  let b = finish(true)
  b = review(b, 0)
  assert.equal(evidence(b, binary, start).recovered, true)
  assert.equal(evidence(b, binary, start).transfer, 'supported')
  assert.equal(evidence(b, binary, start + day).due, 1)
  b = review(b, 1, true)
  b = review(b, 30)
  const later = evidence(b, binary, start + day * 500)
  assert.equal(later.complete, true)
  assert.equal(later.due, undefined)
  assert.deepEqual(
    later.windows.map((w) => w.state),
    ['supported', 'missed', 'independent'],
  )
  assert.equal(summary(b, [binary], start + day * 500).transferSuccess, 0)
})

test('only a voluntary choice at a fresh stopping point counts once', () => {
  const b = finish()
  assert.equal(summary(b, [binary], start).continued, 0)
  assert.equal(summary(b, [binary], start).reached, 1)
  assert.equal(summary(b, [binary], start).transferSuccess, 1)
  assert.equal(
    summary(choose(b, 'bits', 'learn', 'codes', start + 1000), [binary], start + 2000).continued,
    1,
  )
  assert.equal(
    summary(choose(b, 'bits', 'learn', 'codes', start + day), [binary], start + day).continued,
    0,
  )
  const stopped = choose(b, 'bits', 'learn', 'stop', start + 100)
  assert.equal(
    summary(choose(stopped, 'bits', 'learn', 'codes', start + 190), [binary], start + 200).continued,
    0,
  )
})

test('a replay preserves past completion and cannot award a second first success', () => {
  let b = finish()
  b = apply(b, binary, { type: 'replay' }, start + day)
  assert.equal(currentRun(b, binary).taskId, 'beacon')
  assert.equal(evidence(b, binary, start + day).complete, true)
  for (const answer of ['1101', '1000', '22']) {
    b = apply(b, binary, { type: 'edit', answer }, start + day)
    b = apply(b, binary, { type: 'check' }, start + day)
    b = apply(b, binary, { type: 'next' }, start + day)
  }
  assert.equal(b.attempts.at(-1)?.independent, false)
  assert.equal(summary(b, [binary], start + day).transferSuccess, 1)
})

test('exhaustion before a review window is neither a missed visit nor fresh recall', () => {
  let book = finish()
  for (const _ of binary.reviews) book = review(book, 0)
  const tomorrow = evidence(book, binary, start + day)
  assert.equal(tomorrow.freshAvailable, false)
  assert.equal(tomorrow.due, undefined)
  assert.equal(tomorrow.windows[0].state, 'unavailable')
  book = review(book, 1)
  const report = summary(book, [binary], start + day * 50)
  for (const window of report.recall) {
    assert.equal(window.missed, 0)
    assert.equal(window.unavailable, 1)
    assert.equal(window.returned, 0)
  }
  const previous = binary.reviews[0]
  const updated = {
    ...binary,
    reviews: [{ ...previous, version: previous.version + 1 }, ...binary.reviews.slice(1)],
  }
  assert.equal(evidence(book, updated, start + day).freshAvailable, true)
})

test('a later burst of practice cannot erase a previously missed window', () => {
  let book = finish()
  for (const _ of binary.reviews) book = review(book, 7)
  assert.deepEqual(
    evidence(book, binary, start + 50 * day).windows.map((w) => w.state),
    ['missed', 'independent', 'unavailable'],
  )
})

test('a fresh task opened before the window needs a different follow-up', () => {
  let book = finish()
  for (const _ of binary.reviews.slice(1)) book = review(book, 0)
  assert.equal(evidence(book, binary, start).freshAvailable, true)
  book = apply(book, binary, { type: 'start' }, start, 'review')
  assert.equal(evidence(book, binary, start + day).windows[0].state, 'unavailable')
  book = review(book, 1)
  assert.equal(evidence(book, binary, start + day).windows[0].state, 'unavailable')
})

function rainDraft() {
  let b = emptyBook()
  let t = start - 100
  for (const answer of ['1101', '1000']) {
    b = apply(b, binary, { type: 'edit', answer }, t++)
    b = apply(b, binary, { type: 'check' }, t++)
    b = apply(b, binary, { type: 'next' }, t++)
  }
  return apply(b, binary, { type: 'edit', answer: '22' }, start - 1)
}

test('submitting an earlier draft after feedback keeps independent work separate from recovery', () => {
  let b = rainDraft()
  b = apply(b, binary, { type: 'start' }, start, 'review')
  b = apply(b, binary, { type: 'check' }, start + 1, 'review')
  b = apply(b, binary, { type: 'check' }, start + 2)
  const data = evidence(b, binary, start + 3)
  assert.equal(data.transfer, 'independent')
  assert.equal(data.recovered, false)
  assert.equal(data.needsPractice, true)
  assert.equal(summary(b, [binary], start + 3).recovered, 0)
  b = apply(b, binary, { type: 'next' }, start + 3)
  b = review(b, 1)
  assert.equal(
    evidence(b, binary, start + day).recovered,
    false,
    'correcting the same review is practice',
  )
  b = review(b, 2)
  assert.equal(evidence(b, binary, start + 2 * day).recovered, true)
})

test('an open hint counts as support without inventing a submission or crediting an existing draft', () => {
  let b = apply(rainDraft(), binary, { type: 'hint' }, start)
  const report = summary(b, [binary], start)
  assert.equal(report.reached, 1)
  assert.equal(report.hadIssue, 1)
  assert.equal(report.attempted, 0)
  assert.equal(report.recovered, 0)
  assert.equal(evidence(b, binary, start).needsPractice, true)
  b = review(b, 1)
  assert.equal(summary(b, [binary], start + day).recovered, 1)
  b = apply(b, binary, { type: 'check' }, start + day + 10)
  assert.equal(
    evidence(b, binary, start + day + 10).needsPractice,
    false,
    'submitting the helped draft adds no new hint',
  )
  assert.equal(evidence(b, binary, start + day + 10).recovered, true)
  assert.equal(evidence(b, binary, start + day + 10).transfer, 'supported')
})

test('a replacement review has no start date until the new version actually opens', () => {
  const old = { ...binary, reviews: binary.reviews.slice(0, 1) }
  const next = structuredClone(old)
  next.reviews[0].version++
  const b = apply(finish(), old, { type: 'start' }, start, 'review')
  const replaced = actions.upgrade(b, [next])
  assert.equal(replaced.reviews?.bits.started, 0)
  assert.equal(evidence(replaced, next, start + day).windows[0].state, 'due')
  const open = apply(replaced, next, { type: 'start' }, start + day, 'review')
  const solved = apply(
    open,
    next,
    { type: 'edit', answer: example(next.reviews[0]) },
    start + day + 1,
    'review',
  )
  const saved = apply(solved, next, { type: 'check' }, start + day + 2, 'review')
  assert.equal(evidence(saved, next, start + day + 3).windows[0].state, 'independent')
})

test('a completed destination cannot be counted as a voluntary start by rereading notes', () => {
  const finished = finish()
  const b = {
    ...finished,
    runs: { ...finished.runs, codes: { ...finished.runs.bits, conceptId: 'codes' } },
  }
  assert.equal(choose(b, 'bits', 'learn', 'codes', start + 50), b)
})

test('an archived draft no longer blocks a different explicit review or looks in progress', () => {
  const b = apply(finish(), binary, { type: 'start' }, start)
  const pending = apply(b, binary, { type: 'start' }, start + 90, 'review')
  const next = structuredClone(binary)
  next.reviews[0].version++
  const updated = actions.upgrade(pending, [next])
  const dayOne = evidence(updated, next, start + day)
  assert.equal(dayOne.reviewInProgress, false)
  assert.equal(dayOne.due, 1)
  const alternative = next.reviews[2]
  const opened = apply(updated, next, { type: 'start', reviewId: alternative.id }, start + day, 'review')
  assert.equal(opened.reviews?.bits.taskId, alternative.id)
  assert.equal(opened.reviews?.bits.started, start + day)
  assert.deepEqual(opened.archived, [pending.reviews?.bits])
})

test('an existing review draft cannot resolve advice about a more recent challenge', () => {
  const first = binary.reviews[2]
  let b = apply(rainDraft(), binary, { type: 'start', reviewId: first.id }, start, 'review')
  b = apply(b, binary, { type: 'edit', answer: example(first) }, start + 1, 'review')
  b = apply(b, binary, { type: 'edit', answer: '21' }, start + 2)
  b = apply(b, binary, { type: 'check' }, start + 3)
  b = apply(b, binary, { type: 'check' }, start + 4, 'review')
  assert.equal(b.attempts.at(-1)?.independent, true)
  const data = evidence(b, binary, start + 5)
  assert.equal(data.needsPractice, true)
  assert.equal(data.recovered, false)
  assert.equal(recommendation(b, binary).reason, binary.afterFeedback?.reason)
})

test('a later mistake can call for more practice without erasing earlier recovery', () => {
  const once = review(finish(true), 1)
  const newer = apply(once, binary, { type: 'start' }, start + 2 * day, 'review')
  const edited = apply(newer, binary, { type: 'hint' }, start + 2 * day + 1, 'review')
  const twice = evidence(edited, binary, start + 2 * day + 2)
  assert.equal(twice.recovered, true)
  assert.equal(twice.needsPractice, true)
  assert.equal(summary(edited, [binary], start + 2 * day + 2).hadIssue, 1)
})

test('legacy and current assisted work survive backup but invalid hint dates do not', () => {
  const b = apply(rainDraft(), binary, { type: 'hint' }, start)
  const current = actions.parseBook(JSON.stringify(b), [binary])
  assert.deepEqual(current, b)
  assert.equal(current.runs.bits.hintAt, start)
  const legacy = structuredClone(b)
  delete legacy.runs.bits.hintAt
  const old = actions.parseBook(JSON.stringify(legacy), [binary])
  assert.equal(evidence(old, binary, start + 1).needsPractice, true)
  for (const invalid of [-1, 0.5, '2026', null]) {
    const bad = { ...b, runs: { bits: { ...b.runs.bits, hintAt: invalid } } }
    assert.throws(() => actions.parseBook(JSON.stringify(bad), [binary]))
  }
})

test('the report separates feedback, an attempted follow-up and a successful follow-up', () => {
  const initial = finish(true)
  const wrong = apply(initial, binary, { type: 'check' }, start + day, 'review')
  const correction = review(wrong, 1)
  const success = review(correction, 2)
  const counts = (b: Book) => {
    const { hadIssue, followedUp, recovered } = summary(b, [binary], start + 2 * day)
    return [hadIssue, followedUp, recovered]
  }
  assert.deepEqual(counts(initial), [1, 0, 0])
  assert.deepEqual(counts(wrong), [1, 1, 0])
  assert.deepEqual(counts(correction), [1, 1, 0])
  assert.deepEqual(counts(success), [1, 1, 1])
})

test('a pre-existing assisted review has no new trial until a fresh task starts', () => {
  let b = apply(rainDraft(), binary, { type: 'start' }, start, 'review')
  b = apply(b, binary, { type: 'hint' }, start + 1)
  b = apply(b, binary, { type: 'check' }, start + 2, 'review')
  assert.equal(summary(b, [binary], start + 3).followedUp, 0)
})
