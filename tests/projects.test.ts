import test from 'node:test'
import assert from 'node:assert/strict'
import { actions, lessons } from '../src/curriculum'
import { foundations } from '../src/curriculum/foundations'
import { emptyBook, type Book } from '../src/progress/book'
import {
  changeProjects,
  projectId,
  collection,
  copyProject,
  importProject,
} from '../src/progress/projects'
import { encodeProject, starterProject, tryTests, freezeFirst } from '../src/engine/studio/project'
import { studio } from '../src/curriculum/synthesis/studio'
import { example } from '../src/engine/author'

const first = encodeProject(starterProject())
const saved = { id: 'p-1', updated: 1, answer: first }

test('a shelf survives old books, foundation edits and a full restore without changing course evidence', () => {
  const book = emptyBook()
  assert.deepEqual(collection(book), [])
  const b = { ...book, projects: changeProjects([], { type: 'add', project: saved }) }
  assert.notEqual(projectId(b.projects, 1), saved.id)
  const early = foundations.actions.parseBook(JSON.stringify(b), foundations.lessons)
  const withEdit = foundations.actions.apply(
    early,
    foundations.lessons[0],
    { type: 'edit', answer: '1101' },
    52,
  )
  const restored = actions.parseBook(JSON.stringify(withEdit), lessons)
  assert.deepEqual(restored.projects, [saved])
  assert.equal(restored.runs.bits.answer, '1101')
  assert.equal(restored.attempts.length, 0)
  const latest = {
    ...saved,
    answer: encodeProject({ ...starterProject(), goal: 'For a friend' }),
    updated: 120,
  }
  assert.deepEqual(changeProjects([saved], { type: 'edit', project: latest }), [latest])
  assert.deepEqual(changeProjects([saved], { type: 'add', project: latest }), [saved])
  const empty = changeProjects([saved], { type: 'remove', id: saved.id })
  assert.deepEqual(changeProjects(empty, { type: 'edit', project: latest }), [])
  assert.deepEqual(
    collection(restored).map((p) => p.id),
    [saved.id],
  )
})
test('an accepted lesson version remains available even after replay and making an editable copy', () => {
  let b: Book = emptyBook()
  let at = 1
  for (const step of studio.steps) {
    b = actions.apply(b, studio, { type: 'edit', answer: example(step) }, at++)
    b = actions.apply(b, studio, { type: 'check' }, at++)
    b = actions.apply(b, studio, { type: 'next' }, at++)
  }
  const replay = actions.apply(b, studio, { type: 'replay' }, at++)
  const [original] = collection(replay)
  assert.equal(original.locked, true)
  assert.equal(original.project.device.title, 'Can we launch?')
  const copy = copyProject(original.project)
  assert.deepEqual(copy.device, original.project.device)
  assert.deepEqual(copy.tests, original.project.tests)
  assert.equal(copy.first, undefined)
  assert.equal(copy.result, undefined)
  assert.equal(copy.reason, '')
  copy.device.title = 'New idea'
  assert.equal(original.project.device.title, 'Can we launch?')
  const editable = { ...saved, answer: encodeProject(copy), updated: at++ }
  const all = collection({ ...replay, projects: [editable] })
  assert.equal(all[0].locked, false)
  assert.equal(all[1].id, original.id)
  assert.equal(all.length, 2)
})
test('reject malformed project work before rendering and preserve older valid books', () => {
  for (const projects of [
    false,
    [null],
    [saved, saved],
    [{ ...saved, updated: -1 }],
    [{ ...saved, id: 'lesson-4' }],
    [{ ...saved, answer: 42 }],
    [{ ...saved, answer: '{}' }],
  ]) {
    assert.throws(() => actions.parseBook(JSON.stringify({ ...emptyBook(), projects }), lessons))
  }
  const corrupted = { ...emptyBook(), projects: [{ ...saved, answer: '{' }] }
  assert.throws(() => actions.upgrade(corrupted, lessons))
  const b = actions.parseBook(JSON.stringify(emptyBook()), lessons)
  assert.deepEqual(b, emptyBook())
  const sample = freezeFirst(
    tryTests({
      ...starterProject(),
      tests: [
        { keys: 'A', expect: 1, screen: 1 },
        { keys: 'ABA', expect: 1, screen: 1 },
      ],
    }),
  )
  assert.deepEqual(importProject(encodeProject(sample)), sample)
  for (const bad of [
    '',
    '{',
    '[]',
    'null',
    '{"version":2}',
    JSON.stringify(corrupted),
    ' '.repeat(15001) + first,
  ])
    assert.throws(() => importProject(bad))
})

test('an imported first version without predictions would trap the maker, so the importer refuses it', () => {
  const blank = starterProject()
  const invalid = { ...blank, first: { device: blank.device, tests: blank.tests } }
  assert.throws(() => importProject(encodeProject(invalid)))
  assert.throws(() => importProject(encodeProject(tryTests(blank))))
})

test('a new creation has its own labels, rules and artwork even if a caller edits it in place', () => {
  const draft = starterProject()
  const untouched = starterProject()
  draft.device.title = 'Local draft'
  draft.device.buttons[0] = 'Only here'
  draft.device.ops[0] = 'flip'
  draft.device.pictures[0] = '0'.repeat(64)
  assert.equal(encodeProject(untouched), first)
  assert.equal(encodeProject(starterProject()), first)
})
