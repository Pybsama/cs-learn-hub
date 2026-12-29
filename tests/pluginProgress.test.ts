import assert from 'node:assert/strict'
import test from 'node:test'
import { binary } from '../src/curriculum/signals'
import type { Checks, Lesson } from '../src/engine/types'
import { actionsFor, emptyBook, type Book, type Mode, type WorkshopDraft } from '../src/progress/book'
import { hasWork, storageFor } from '../src/progress/storage'
import { workshopsFor } from '../src/progress/workshops'

const activity = { kind: 'plugin', course: 'sample', tool: 'queries', exercise: 'books' } as const
const lesson: Lesson = {
  ...binary,
  id: 'sample-filter',
  steps: [{ ...binary.steps[2], id: 'filter', role: 'challenge', activity }],
  reviews: [{ ...binary.reviews[0], id: 'repeat', activity }],
}
const checks: Checks = {
  initialAnswer: () => '',
  validDraft: (_, answer) => answer !== 'unreadable',
  isLive: () => true,
  check: () => assert.fail('A live task must wait for its worker'),
}
const actions = actionsFor(checks)
const { apply, currentRun } = actions
const { parseBook, readBook } = storageFor(checks, actions)
const feedback = { ok: true, message: 'The results match.' }

function result(book: Book, mode: Mode = 'learn') {
  return { type: 'checked' as const, snapshot: currentRun(book, lesson, mode), book, feedback }
}

test('only a completed check of the same plugin answer counts towards progress', () => {
  const original = emptyBook()
  assert.equal(apply(original, lesson, { type: 'check' }, 1), original)
  const start = apply(original, lesson, { type: 'edit', answer: 'select' }, 2)
  const pending = result(start)
  const hint = apply(start, lesson, { type: 'hint' }, 2)
  const edited = apply(start, lesson, { type: 'edit', answer: '' }, 2)
  const undo = apply(edited, lesson, { type: 'edit', answer: 'select' }, 2)
  const restored = parseBook(JSON.stringify(start), [lesson])
  for (const other of [hint, edited, undo, restored, emptyBook()])
    assert.equal(apply(other, lesson, pending, 3), other)
  assert.equal(apply(start, lesson, pending, 3, 'review'), start)
  assert.equal(apply(start, binary, pending, 3), start)
  const changed = { ...pending, snapshot: { ...pending.snapshot, answer: 'another answer' } }
  assert.equal(apply(start, lesson, changed, 3), start)
  for (const message of ['', 'x'.repeat(20001)]) {
    assert.equal(apply(start, lesson, { ...pending, feedback: { ok: true, message } }, 3), start)
  }
  const solved = apply(hint, lesson, result(hint), 4)
  assert.equal(solved.attempts.length, 1)
  assert.equal(solved.attempts[0].help, 1)
  assert.equal(solved.attempts[0].independent, false)
  assert.equal(solved.attempts[0].answer, 'select')
  assert.equal(solved.runs[lesson.id].feedback?.ok, true)
  const done = apply(solved, lesson, { type: 'next' }, 5)
  assert.equal(done.runs[lesson.id].complete, true)
})

test('a wrong result records exactly one attempt, and an independent review can still pass', () => {
  const original = emptyBook()
  const pending = { ...result(original), feedback: { ok: false, message: 'Try again.' } }
  const wrong = apply(original, lesson, pending, 1)
  assert.equal(wrong.attempts.length, 1)
  assert.equal(apply(wrong, lesson, pending, 2), wrong)
  assert.equal(apply(wrong, lesson, { type: 'next' }, 2), wrong)
  const corrected = apply(wrong, lesson, { type: 'edit', answer: 'new' }, 3)
  const solved = apply(corrected, lesson, result(corrected), 4)
  assert.equal(solved.attempts[1].independent, false)
  const reviewed = apply(solved, lesson, result(solved, 'review'), 5, 'review')
  assert.equal(reviewed.attempts[2].role, 'review')
  assert.equal(reviewed.attempts[2].independent, true)
  assert.equal(reviewed.reviews?.[lesson.id].tries, 1)
  assert.equal(reviewed.runs[lesson.id].tries, 2)
  assert.deepEqual(parseBook(JSON.stringify(reviewed), [lesson]), reviewed)
})

test('an instant plugin can use the same submission or the immediate checker', () => {
  const instant = actionsFor({ ...checks, isLive: () => false, check: () => feedback })
  const before = emptyBook()
  const checked = instant.apply(before, lesson, { type: 'check' }, 1)
  assert.equal(checked.attempts[0].independent, true)
  assert.deepEqual(instant.apply(before, lesson, result(before), 1), checked)
})

function tools(release?: number) {
  return workshopsFor({
    pluginVersion: (course, tool) =>
      ['sample', 'another'].includes(course) && tool === 'queries' ? release : undefined,
    validPluginDraft: (_course, _tool, answer) => answer !== 'unreadable',
  })
}

const sample: WorkshopDraft = { course: 'sample', tool: 'queries', version: 1, answer: 'query' }

test('withdrawing a course keeps its lesson, review and drafts available for a later release', () => {
  const both = tools(1)
  const first = both.edit(emptyBook(), 'sample', 'queries', 1, 'query')
  assert.ok(hasWork(first))
  assert.equal(both.restoredLink(first), '#/sample/tools/queries')
  assert.deepEqual(first.attempts, [])
  const second = both.edit(first, 'another', 'queries', 1, '')
  assert.equal(both.read(second, 'sample', 'queries', 1), 'query')
  assert.equal(both.read(second, 'another', 'queries', 1), '')
  const learn = apply(second, lesson, { type: 'edit', answer: 'draft' }, 1)
  const review = apply(learn, lesson, { type: 'hint' }, 2, 'review')
  const unavailable = tools()
  const restored = parseBook(JSON.stringify(review), [])
  assert.equal(unavailable.read(restored, 'sample', 'queries', 1), undefined)
  assert.equal(unavailable.restoredLink(restored), undefined)
  assert.match(unavailable.unavailable(restored, new Set()) ?? '', /3 saved items/)
  assert.equal(unavailable.edit(restored, 'sample', 'queries', 1), restored)
  const back = parseBook(JSON.stringify(restored), [lesson])
  assert.deepEqual(back, review)
  assert.equal(both.unavailable(back, new Set([lesson.id])), undefined)
  assert.equal(both.read(back, 'sample', 'queries', 1), 'query')
  assert.equal(currentRun(back, lesson).answer, 'draft')
  assert.equal(currentRun(back, lesson, 'review').help, 1)
})

test('an incompatible editor or task archives the old answer without hiding other work', () => {
  const initial = { ...emptyBook(), plugins: [sample] }
  const later = tools(2)
  assert.equal(later.restoredLink(initial), undefined)
  const edited = later.edit(initial, 'sample', 'queries', 2, 'using new editor')
  const back = parseBook(JSON.stringify(edited), [])
  assert.equal(later.read(back, 'sample', 'queries', 2), 'using new editor')
  assert.equal(tools(1).read(back, 'sample', 'queries', 1), 'query')
  assert.deepEqual(later.edit(back, 'sample', 'queries', 2), initial)
  const unreadable = { ...emptyBook(), plugins: [{ ...sample, answer: 'unreadable' }] }
  assert.equal(tools(1).restoredLink(unreadable), undefined)
  const old = { ...currentRun(initial, lesson), answer: 'unreadable', complete: true }
  const next = parseBook(JSON.stringify({ ...initial, runs: { [lesson.id]: old } }), [lesson])
  assert.deepEqual(next.archived, [old])
  assert.equal(next.runs[lesson.id].complete, true)
  assert.equal(next.runs[lesson.id].answer, '')
  assert.deepEqual(next.plugins, [sample])
})

test('unknown workshops survive backup and damaged-record recovery without executing code', () => {
  const original = { ...emptyBook(), plugins: [sample] }
  assert.deepEqual(parseBook(JSON.stringify(original), []), original)
  for (const malformed of [
    null,
    { ...sample, course: 'constructor' },
    { ...sample, tool: 'queries/other' },
    { ...sample, version: 0 },
    { ...sample, version: 1.5 },
    { ...sample, answer: 3 },
    { ...sample, answer: 'x'.repeat(20001) },
  ]) {
    const raw = JSON.stringify({ ...original, plugins: [sample, malformed] })
    assert.throws(() => parseBook(raw, []))
    const recovered = readBook(raw, [])
    assert.equal(recovered.issue, 'invalid')
    assert.equal(recovered.raw, raw)
    assert.deepEqual(recovered.book, original)
  }
  assert.equal(tools(1).edit(original, 'sample', 'queries', 1, 'x'.repeat(20001)), original)
  assert.equal(tools(1).edit(original, 'sample', 'queries', 1, 'unreadable'), original)
})
