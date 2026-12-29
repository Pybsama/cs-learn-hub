import { test } from 'node:test'
import assert from 'node:assert/strict'
import { actions } from '../src/curriculum'
import { binary } from '../src/curriculum/signals'
import { emptyBook } from '../src/progress/book'
import { feedbackHistory, recordFor } from '../src/progress/history'

test('each past mistake finds its own correction, without crossing task versions', () => {
  let book = emptyBook()
  let n = 1
  for (const answer of ['1000', '1100', '1101']) {
    book = actions.apply(book, binary, { type: 'edit', answer }, n++)
    book = actions.apply(book, binary, { type: 'check' }, n++)
  }
  book = actions.apply(book, binary, { type: 'next' }, n++)
  book = actions.apply(book, binary, { type: 'hint' }, n++)
  book = actions.apply(book, binary, { type: 'edit', answer: '1000' }, n++)
  book = actions.apply(book, binary, { type: 'check' }, n++)
  const [first, second, fixed, guided] = book.attempts
  const old = { ...first, version: first.version + 1 }
  const history = feedbackHistory([old, ...book.attempts], binary)
  assert.equal(history.length, 4)
  assert.deepEqual(
    history.map((h) => h.attempt),
    [guided, second, first, old],
  )
  assert.equal(history[0].task?.id, 'next')
  assert.equal(history[0].correction, undefined)
  assert.equal(history[1].task?.id, 'beacon')
  assert.equal(history[1].correction, fixed)
  assert.equal(history[2].correction, fixed)
  assert.equal(history[3].task, undefined)
  assert.equal(history[3].correction, undefined)
  assert.equal(feedbackHistory([fixed], binary).length, 0)
})

test('a set-aside lesson keeps its feedback and correction without offering to resume a missing draft', () => {
  let b = actions.apply(emptyBook(), binary, { type: 'edit', answer: '1000' }, 10)
  b = actions.apply(b, binary, { type: 'check' }, 11)
  b = actions.apply(b, binary, { type: 'edit', answer: '1101' }, 12)
  b = actions.apply(b, binary, { type: 'check' }, 13)
  b = actions.apply(b, binary, { type: 'next' }, 14)
  const raw = JSON.stringify({ ...b, runs: { bits: { ...b.runs.bits, answer: 'damaged' } } })
  const loaded = actions.loadBook(
    { getItem: () => raw, setItem: () => assert.fail('local recovery must not write') },
    [binary],
  )
  assert.equal(loaded.issue, 'invalid')
  const record = recordFor(loaded.book, binary, 50)
  assert.ok(record)
  assert.equal(record.data.run, undefined)
  assert.equal(record.filters.unfinished, false)
  assert.equal(record.filters.feedback, true)
  assert.equal(record.filters.fresh, true)
  assert.deepEqual(record.titles, ['Light the lighthouse'])
  assert.equal(record.at, 13)
  assert.equal(record.history[0].correction?.answer, '1101')
  assert.deepEqual(
    recordFor(actions.parseBook(JSON.stringify(loaded.book), [binary]), binary, 50),
    record,
  )
})

test('a completed lesson stays due after the lesson draft is lost, even with only a completion saved', () => {
  const day = 86_400_000
  const b = { ...emptyBook(), stops: [{ conceptId: 'bits', mode: 'learn' as const, at: 20 }] }
  const record = recordFor(b, binary, 20 + day)
  assert.ok(record)
  assert.equal(record.data.complete, true)
  assert.equal(record.filters.recall, true)
  assert.equal(record.filters.unfinished, false)
  assert.equal(record.filters.feedback, false)
  assert.equal(record.filters.fresh, true)
  assert.equal(record.at, 20)
  assert.equal(record.next?.id, 'battery')
  assert.equal(
    recordFor({ ...b, stops: [{ conceptId: 'codes', mode: 'learn', at: 10 }] }, binary, 50),
    undefined,
  )
  assert.equal(recordFor(emptyBook(), binary, 20), undefined)
})

test('a missing review keeps its familiar tasks separate from new versions and from lesson completion', () => {
  let b = actions.apply(emptyBook(), binary, { type: 'edit', answer: '1001' }, 10, 'review')
  b = actions.apply(b, binary, { type: 'check' }, 11, 'review')
  b = actions.apply(b, binary, { type: 'next' }, 12, 'review')
  delete b.reviews
  const record = recordFor(b, binary, 20)
  assert.ok(record)
  assert.equal(record.data.complete, false)
  assert.equal(record.filters.unfinished, false)
  assert.equal(record.filters.familiar, true)
  assert.equal(record.filters.fresh, true)
  assert.equal(record.at, 12)
  assert.equal(record.next?.id, 'tide')
  assert.equal(recordFor(b, binary, 20, 'familiar')?.next?.id, 'battery')
  const updated = structuredClone(binary)
  updated.reviews[0].version++
  assert.equal(recordFor(b, updated, 20)?.filters.familiar, false)
  assert.deepEqual(recordFor(b, updated, 20)?.titles, [])
  assert.equal(recordFor({ ...b, attempts: [] }, binary, 20)?.next?.id, 'battery')
  assert.equal(recordFor({ ...b, stops: [] }, binary, 20)?.at, 11)
})

test('older hints remain in feedback history without borrowing a newer problem or implying new work', () => {
  let b = actions.apply(emptyBook(), binary, { type: 'hint' }, 1)
  b = actions.apply(b, binary, { type: 'edit', answer: '1101' }, 2)
  b = actions.apply(b, binary, { type: 'check' }, 3)
  delete b.attempts[0].first
  const updated = structuredClone(binary)
  updated.steps[0].version++
  const record = recordFor({ ...emptyBook(), attempts: b.attempts }, updated, 20)
  assert.ok(record)
  assert.equal(record.filters.feedback, true)
  assert.equal(record.history[0].task, undefined)
  assert.equal(record.history[0].attempt.help, 1)
  assert.equal(record.filters.unfinished, false)
  assert.deepEqual(record.titles, [])
})
