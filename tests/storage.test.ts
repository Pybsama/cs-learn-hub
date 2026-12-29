import { actions } from '../src/curriculum'
import assert from 'node:assert/strict'
import test from 'node:test'
import { binary } from '../src/curriculum/signals'
import { emptyBook, nextReview } from '../src/progress/book'
import { recordFor } from '../src/progress/history'
import { evidence, summary } from '../src/progress/evidence'
import { saveBook } from '../src/progress/storage'

const { apply, currentRun, loadBook, upgrade } = actions

const local = (raw: string) => ({
  getItem: () => raw,
  setItem: () => {
    throw new Error('full')
  },
})

test('a recovered review with a lost submission stays familiar without inventing the answer or a result', () => {
  const b = apply(emptyBook(), binary, { type: 'edit', answer: '1010' }, 11, 'review')
  const done = apply(
    apply(b, binary, { type: 'check' }, 12, 'review'),
    binary,
    { type: 'next' },
    13,
    'review',
  )
  for (const attempts of [[null], []]) {
    const raw = JSON.stringify({ ...done, attempts })
    const read = loadBook(local(raw), [binary])
    assert.equal(read.raw, raw)
    assert.deepEqual(read.book.attempts, [])
    assert.equal(nextReview(read.book, binary).id, 'tide')
    const replay = recordFor(read.book, binary, 14, 'familiar')
    assert.equal(replay?.next?.id, 'battery')
    assert.equal(replay?.filters.familiar, true)
    const onlyBattery = { ...binary, reviews: binary.reviews.slice(0, 1) }
    assert.equal(evidence(read.book, onlyBattery, 14).freshAvailable, false)
    let work = apply(read.book, binary, { type: 'start' }, 15, 'review')
    assert.equal(work.reviews?.bits.taskId, 'tide')
    work = apply(work, binary, { type: 'edit', answer: '11' }, 16, 'review')
    work = apply(work, binary, { type: 'check' }, 17, 'review')
    assert.equal(work.attempts[0].independent, true)
    work = apply(work, binary, { type: 'next' }, 18, 'review')
    const restored = actions.parseBook(JSON.stringify(work), [binary])
    const repeated = apply(restored, binary, { type: 'start', reviewId: 'battery' }, 19, 'review')
    const edit = apply(repeated, binary, { type: 'edit', answer: '1010' }, 20, 'review')
    const checked = apply(edit, binary, { type: 'check' }, 21, 'review')
    assert.equal(checked.attempts.length, 2)
    assert.equal(checked.attempts[1].fresh, false)
    assert.equal(checked.attempts[1].independent, false)
    const revised = structuredClone(onlyBattery)
    revised.reviews[0].version++
    assert.equal(evidence(read.book, revised, 22).freshAvailable, true)
  }
})

test('a missing first challenge result is unknown, even when a later replay succeeds', () => {
  let book = emptyBook()
  let time = 100
  function finish() {
    for (const answer of ['1101', '1000', '22']) {
      book = apply(book, binary, { type: 'edit', answer }, time++)
      book = apply(book, binary, { type: 'check' }, time++)
      book = apply(book, binary, { type: 'next' }, time++)
    }
  }
  finish()
  const previous = [...book.attempts.slice(0, 2), null]
  book = loadBook(local(JSON.stringify({ ...book, attempts: previous })), [binary]).book
  assert.equal(evidence(book, binary, time).transfer, 'unknown')
  book = apply(book, binary, { type: 'replay' }, time++)
  finish()
  assert.equal(book.attempts.at(-1)?.fresh, false)
  assert.equal(evidence(book, binary, time).transfer, 'unknown')
  assert.equal(summary(book, [binary], time).transferSuccess, 0)
  assert.equal(summary(book, [binary], time).attempted, 0)
  // A surviving correction says nothing about how the missing first try went.
  const correction = book.attempts.at(-1)
  const fragment = { ...book, priorUse: undefined, attempts: [null, { ...correction, first: false }] }
  const recovered = loadBook(local(JSON.stringify(fragment)), [binary]).book
  assert.equal(evidence(recovered, binary, time).transfer, 'unknown')
  assert.equal(summary(recovered, [binary], time).attempted, 0)
})
test('incompatible or malformed data cannot replace progress or break a lesson', () => {
  const b = apply(emptyBook(), binary, { type: 'edit', answer: '0100' }, 100)
  for (const raw of [
    '{',
    'null',
    '{}',
    JSON.stringify({ ...b, schema: 2 }),
    JSON.stringify({ ...b, runs: { bits: null } }),
    JSON.stringify({ ...b, runs: { bits: { ...b.runs.bits, answer: 'not bits' } } }),
  ]) {
    const read = loadBook(local(raw), [binary])
    assert.ok(read.warning, raw)
    assert.throws(() => actions.parseBook(raw, [binary]))
    assert.deepEqual(read.book, emptyBook())
  }
  assert.ok(loadBook(undefined, [binary]).warning)
  assert.equal(saveBook(local(''), b), false)
  assert.deepEqual(loadBook(local(JSON.stringify(b)), [binary]).book, b)
})

test('a changed task keeps old attempts and a recoverable copy of an incompatible draft', () => {
  let b = apply(emptyBook(), binary, { type: 'edit', answer: '1100' }, 100)
  b = apply(b, binary, { type: 'check' }, 101)
  const lesson = structuredClone(binary)
  lesson.version++
  assert.equal(currentRun(upgrade(b, [lesson]), lesson).answer, '1100')
  lesson.steps[0].version++
  const updated = upgrade(b, [lesson])
  assert.equal(updated.archived?.[0].answer, '1100')
  assert.equal(currentRun(updated, lesson).answer, '0000')
  assert.equal(updated.attempts[0].version, 1)
  assert.deepEqual(upgrade(updated, [lesson]), updated)
  const kept = upgrade({ ...b, runs: { bits: { ...b.runs.bits, complete: true } } }, [lesson])
  assert.equal(currentRun(kept, lesson).complete, true)
})
test('one incompatible draft can be set aside without losing healthy local work or changing the original', () => {
  let book = apply(emptyBook(), binary, { type: 'edit', answer: '0110' }, 10)
  book = apply(book, binary, { type: 'check' }, 11)
  const raw = JSON.stringify({
    ...book,
    postcard: '0'.repeat(25),
    runs: { bits: { ...book.runs.bits, answer: 'broken' } },
  })
  assert.throws(() => actions.parseBook(raw, [binary]))
  const read = loadBook(local(raw), [binary])
  assert.equal(read.issue, 'invalid')
  assert.equal(read.raw, raw)
  assert.equal(read.book.postcard, '0'.repeat(25))
  assert.deepEqual(read.book.attempts, book.attempts)
  assert.equal(read.book.runs.bits, undefined)
  assert.equal(currentRun(read.book, binary).answer, '0000')
})

test('writes detect a changed or cleared save and preserve the other copy', async () => {
  const { writeIfCurrent } = await import('../src/progress/storage')
  let raw: string | null = null
  const area = {
    getItem: () => raw,
    setItem: (_k: string, next: string) => {
      raw = next
    },
  }
  const a = apply(emptyBook(), binary, { type: 'edit', answer: '0010' }, 10)
  const b = apply(a, binary, { type: 'edit', answer: '0011' }, 11)
  const first = writeIfCurrent(area, a, null)
  assert.equal(first.issue, undefined)
  assert.equal(first.raw, JSON.stringify(a))
  assert.equal(writeIfCurrent(area, b, null).issue, 'conflict')
  assert.equal(raw, first.raw)
  raw = null
  assert.equal(writeIfCurrent(area, b, first.raw).issue, 'conflict')
  assert.equal(raw, null)
  assert.equal(writeIfCurrent(local(''), b, '').issue, 'write')
  assert.equal(writeIfCurrent(undefined, b, null).issue, 'write')
  assert.equal(
    loadBook({
      ...area,
      getItem: () => {
        throw Error('blocked')
      },
    }).issue,
    'blocked',
  )
})

test('a drawing survives incompatible lesson recovery even when nothing else remains', () => {
  const book = apply(emptyBook(), binary, { type: 'edit', answer: '1100' }, 10)
  const pattern = { rule: 'x +', kept: 'x == y' }
  const raw = JSON.stringify({
    ...book,
    pattern,
    runs: { bits: { ...book.runs.bits, answer: 'broken' } },
  })
  assert.throws(() => actions.parseBook(raw, [binary]))
  const read = loadBook(local(raw), [binary])
  assert.equal(read.issue, 'invalid')
  assert.equal(read.raw, raw)
  assert.equal(read.book.last, undefined)
  assert.deepEqual(read.book.pattern, pattern)
})

test('the new two-batch archive keeps a previous single workload attempt and completion', async () => {
  const { growth } = await import('../src/curriculum/algorithms/growth')
  const prior = {
    ...currentRun(emptyBook(), growth),
    taskId: 'index',
    version: 1,
    answer: 'prepare 39',
    updated: 37,
  }
  for (const complete of [false, true]) {
    const old = { ...prior, complete }
    const book = upgrade({ ...emptyBook(), last: 'growth', runs: { growth: old } }, [growth])
    assert.deepEqual(book.archived, [old])
    assert.equal(book.runs.growth.complete, complete)
    assert.equal(book.runs.growth.version, 2)
    assert.equal(book.runs.growth.answer, '')
    assert.deepEqual(upgrade(book, [growth]), book)
  }
})

test('local data with damaged entries preserves compatible records while strict imports reject it', async () => {
  const { starterProject, encodeProject } = await import('../src/engine/studio/project')
  const { loops } = await import('../src/curriculum/blocks')
  const lessons = [binary, loops]
  let book = apply(emptyBook(), binary, { type: 'edit', answer: '1000' }, 10)
  book = apply(book, binary, { type: 'check' }, 11)
  book = apply(book, loops, { type: 'edit', answer: 'D4' }, 12, 'review')
  const work = { id: 'p-1', updated: 22, answer: encodeProject(starterProject()) }
  const earlier = book.runs.bits
  const stop = { conceptId: 'bits', mode: 'learn', at: 6 }
  const pattern = { rule: 'x' }
  const postcard = '0'.repeat(25)
  const unsupported = { ...book, schema: 2 }
  assert.deepEqual(loadBook(local(JSON.stringify(unsupported)), lessons).book, emptyBook())
  for (const damaged of [
    { attempts: [null, ...book.attempts] },
    { runs: { ...book.runs, loops: null } },
    { runs: { ...book.runs, loops: earlier } },
    { reviews: { ...book.reviews, bits: { ...earlier, answer: 42 } } },
    { stops: [{}, stop] },
    { archived: [earlier, null] },
    { projects: [null, work, { ...work, id: 'p-2', updated: -1 }] },
    { projects: [work, { ...work, id: 'p-2' }, { ...work, id: 'p-2' }] },
    { projects: [work, { ...work, id: 'p-2', answer: '{}' }], attempts: [...book.attempts, null] },
  ]) {
    const expected = { ...book, projects: [work], archived: [earlier], stops: [stop], pattern, postcard }
    const raw = JSON.stringify({ ...expected, ...damaged })
    assert.throws(() => actions.parseBook(raw, lessons))
    const loaded = loadBook(local(raw), lessons)
    assert.equal(loaded.raw, raw)
    assert.equal(loaded.issue, 'invalid')
    assert.deepEqual(loaded.book, expected)
    assert.deepEqual(actions.parseBook(JSON.stringify(loaded.book), lessons), expected)
  }
})
test('whole damaged sections do not hide other work or leave a broken resume link', () => {
  const b = apply(emptyBook(), binary, { type: 'edit', answer: '0100' }, 100)
  for (const broken of [
    { reviews: 42 },
    { priorUse: true },
    { attempts: [null] },
    { projects: {} },
    { stops: 'invalid' },
    { archived: 7 },
    { pattern: { rule: 1 } },
    { postcard: 'bad' },
    { attempts: null },
  ]) {
    const raw = JSON.stringify({ ...b, ...broken })
    assert.throws(() => actions.parseBook(raw, [binary]))
    const read = loadBook(local(raw), [binary])
    assert.equal(read.issue, 'invalid')
    assert.deepEqual(read.book, b)
  }
  const stale = JSON.stringify({ ...b, lastMode: false })
  assert.equal(loadBook(local(stale), [binary]).book.last, undefined)
  const raw = JSON.stringify({ ...b, runs: null, postcard: '1'.repeat(25) })
  assert.deepEqual(loadBook(local(raw), [binary]).book, { ...emptyBook(), postcard: '1'.repeat(25) })
})
