import assert from 'node:assert/strict'
import test from 'node:test'
import { concepts } from '../src/curriculum/catalogue'
import { lessons } from '../src/curriculum'
import { auditCourse, example } from '../src/engine/author'
import { check, initialAnswer, isLive, validDraft } from '../src/engine/check'

test('every published variation is reachable with a non-default solution', () => {
  assert.deepEqual(auditCourse(concepts, lessons), [])
  for (const lesson of lessons)
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      if (isLive(task)) {
        // Real worker grading runs in the browser course journey.
        assert.notEqual(initialAnswer(task), example(task))
        assert.ok(validDraft(task, example(task)))
        assert.throws(() => check(task, example(task)), /worker result/)
      } else {
        assert.equal(check(task, initialAnswer(task)).ok, false, task.id)
        assert.equal(check(task, example(task)).ok, true, task.id)
      }
      assert.equal(example(task), example(structuredClone(task)), task.id)
    }
})

test('task IDs must fit the saved progress format', () => {
  const lesson = structuredClone(lessons[0])
  const task = lesson.steps[0]
  task.id = 'a'.repeat(101)
  assert.deepEqual(auditCourse([concepts[0]], [lesson]), [])
  task.id += 'a'
  assert.ok(
    auditCourse([concepts[0]], [lesson]).includes(
      `invalid or duplicate activity ${lesson.id}/${task.id}`,
    ),
  )
})

test('an author gets actionable failures for incomplete, duplicated or impossible material', () => {
  const drafts = structuredClone(lessons)
  const topics = structuredClone(concepts)
  const [binary, codes, pixels] = drafts
  topics[0].requires = ['unknown', 'codes']
  binary.steps[0].prompt = ' '
  binary.steps[0].id = binary.steps[1].id
  binary.steps[1].hints.pop()
  binary.reviews[0].activity = {
    kind: 'switches',
    target: { min: 15, lit: 1 },
    start: '0000',
    showTotal: false,
  }
  codes.steps[0].activity = {
    kind: 'code',
    mode: 'decode',
    alphabet: 'AAB',
    word: 'CD',
    live: false,
    grouped: false,
  }
  pixels.steps[1].activity = { kind: 'pixel', mode: 'row', rows: ['010', '11'], light: '0', row: 4 }
  pixels.reviews.length = 1
  const errors = auditCourse(topics, drafts).join('\n')
  for (const issue of [
    /prerequisite.*unknown/,
    /order|cycle/,
    /prompt/,
    /duplicate.*next/,
    /three hints/,
    /no valid answer/,
    /alphabet/,
    /rows/,
    /four review/,
  ])
    assert.match(errors, issue)
})

test('variants with reordered fields, a second transfer and a missing invitation are identified before publication', () => {
  const copy = structuredClone(lessons[0])
  copy.reviews[1].activity = {
    kind: 'switches',
    target: { min: 9, lit: 2 },
    showTotal: false,
    start: '0000',
  }
  const extra = {
    ...copy.steps[2],
    id: 'another',
    activity: { kind: 'read' as const, pattern: '10101', placeLabels: true },
  }
  copy.steps.push(extra)
  const draft = { ...copy, id: 'new-bits' }
  const errors = auditCourse([...concepts, { ...concepts[0], id: 'new-bits' }], [copy, draft]).join('\n')
  assert.match(errors, /bits\/tide repeats/)
  assert.match(errors, /one final independent challenge/)
  assert.match(errors, /new-bits.*question/)
})
