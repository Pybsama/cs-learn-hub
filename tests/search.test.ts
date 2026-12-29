import { search } from '../src/curriculum/algorithms/search'
import { check } from '../src/engine/check'
import { actions } from '../src/curriculum'
import { emptyBook } from '../src/progress/book'

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  type Search,
  probes,
  searchError,
  searchExample,
  searchIssues,
  searchDraft,
} from '../src/engine/search'
const sorted: Search = {
  kind: 'search',
  order: 'sorted',
  values: [2, 5, 8, 11, 13, 17, 23],
  target: 12,
  budget: 3,
  method: 'free',
}
test('negative evidence requires exhausting the live interval and preserves valid alternative probes', () => {
  assert.deepEqual(probes(sorted, '3').possible, [4, 5, 6])
  assert.deepEqual(probes(sorted, '3 5').possible, [4])
  assert.deepEqual(probes(sorted, '3 5 4').possible, [])
  assert.match(searchError(sorted, '3 5 absent') ?? '', /4/)
  assert.equal(searchError(sorted, '3 5 4 absent'), undefined)
  assert.equal(searchError(sorted, '4 3 absent'), undefined)
  assert.match(searchError(sorted, '0 1 2 3 4 absent') ?? '', /budget|limit/)
  assert.match(searchError(sorted, '3 5 4 found') ?? '', /12/)
  assert.equal(searchDraft(sorted, '3 5 3'), false)
  assert.equal(searchDraft(sorted, '7'), false)
  assert.equal(searchExample(sorted), '3 5 4 absent')
})
test('a disordered shelf cannot exclude untouched neighbours and a specified scan checks order', () => {
  const a: Search = { ...sorted, values: [11, 2, 15, 8, 4, 5, 3], order: 'mixed', budget: 7 }
  assert.deepEqual(probes(a, '3 5').possible, [0, 1, 2, 4, 6])
  assert.match(searchError(a, '3 5 4 absent') ?? '', /untested|unopened|unknown/)
  assert.equal(searchError(a, '0 1 2 3 4 5 6 absent'), undefined)
  assert.equal(searchError({ ...a, target: 15 }, '2 found'), undefined)
  assert.match(searchError({ ...a, target: 15, method: 'scan' }, '0 2 found') ?? '', /1/)
  assert.ok(searchIssues({ ...a, order: 'sorted' }).length)
})

test('a matching label can be provisional when the question asks for the first', () => {
  const a = search.reviews[1].activity
  assert.ok(a.kind === 'search')
  const one = probes(a, '3')
  assert.deepEqual(one.possible, [0, 1, 2])
  assert.equal(one.found, false)
  assert.equal(one.hit, 3)
  const earlier = probes(a, '3 2')
  assert.deepEqual(earlier.possible, [0, 1])
  assert.equal(earlier.hit, 2)
  assert.match(searchError(a, '3 found') ?? '', /2.*earlier/)
  assert.match(searchError(a, '3 2 absent') ?? '', /match/)
  assert.equal(searchError(a, '3 2 1 found'), undefined)
  assert.equal(searchError(a, '1 2 found'), undefined)
  assert.equal(searchError(a, '2 1 found'), undefined)
  assert.equal(searchError(a, '0 2 1 found'), undefined)
  assert.equal(probes(a, '3 2 1').found, true)
  assert.equal(probes(a, '3 2 1').hit, 2)
  assert.match(probes(a, '3 2 1').note, /first.*2|2.*first/)
  assert.match(searchError(a, '3 5 found') ?? '', /earlier/)
  assert.ok(searchIssues({ ...a, order: 'mixed' }).length)
  assert.equal(searchError(a, searchExample(a)), undefined)
})

test('an early match is enough only with a complete left boundary', () => {
  const a = search.reviews[1].activity
  assert.ok(a.kind === 'search')
  // Checking every reachable route avoids baking a particular binary search into the grader.
  let solutions = 0
  function visit(route: number[]) {
    if (a.kind !== 'search') throw Error()
    const state = probes(a, route.join(' '))
    const proved = route.includes(2) && route.includes(1)
    const trial = [...route, 'found'].join(' ')
    assert.equal(searchError(a, trial) === undefined, proved, trial)
    assert.equal(state.found, proved, trial)
    assert.ok(searchError(a, [...route, 'absent'].join(' ')))
    if (proved) {
      solutions++
      return
    }
    if (route.length < a.budget)
      for (const i of a.values.keys()) if (!route.includes(i)) visit([...route, i])
  }
  visit([])
  assert.ok(solutions > 2)
  const leading = { ...a, values: [8, 8, 9, 10] }
  assert.equal(searchError(leading, '0 found'), undefined)
  assert.match(searchError(leading, '1 found') ?? '', /0/)
  const absent = { ...a, values: [1, 2, 3, 4] }
  assert.equal(searchError(absent, '3 absent'), undefined)
  for (const values of [
    [8, 8, 8, 8],
    [1, 2, 3, 8],
    [1, 8, 8],
    [1, 4, 9, 10],
  ]) {
    const variant: Search = { ...a, values }
    assert.equal(searchError(variant, searchExample(variant)), undefined)
  }
})

test('a missing tool in a mixed rack requires every position in any order', () => {
  const task = search.reviews[2]
  assert.ok(check(task, '0 1 2 3 4 5 absent').ok)
  assert.ok(check(task, '4 5 3 1 2 0 absent').ok)
  assert.match(check(task, '0 1 2 4 5 absent').message, /Locker 3/)
  assert.equal(check(task, '0 1 2 3 4 found').ok, false)
  assert.equal(check(task, '3 1 0 found').ok, false)
})

test('updating the search question keeps the earlier guest reasoning in the archive', () => {
  for (const [taskId, answer] of [
    ['duplicate', '3 found'],
    ['unsorted', '0 found'],
  ]) {
    const old = {
      ...actions.currentRun(emptyBook(), search, 'review'),
      version: 1,
      taskId,
      answer,
      updated: 61,
    }
    const updated = actions.upgrade({ ...emptyBook(), reviews: { search: old } }, [search])
    assert.deepEqual(updated.archived, [old])
    const draft = updated.reviews?.search
    assert.ok(draft)
    assert.equal(draft.version, 2)
    assert.equal(draft.taskId, taskId)
    assert.equal(draft.answer, '')
  }
})

test('the suggested partition finds the first occurrence or proves absence for every boundary through eight slots', () => {
  for (let length = 3; length <= 8; length++)
    for (let before = 0; before <= length; before++)
      for (let hits = 0; hits <= length - before; hits++) {
        const values = Array.from({ length }, (_, i) => (i < before ? 3 : i < before + hits ? 5 : 7))
        const goal: Search = {
          kind: 'search',
          occurrence: 'first',
          method: 'middle',
          order: 'sorted',
          values,
          target: 5,
          budget: Math.ceil(Math.log2(length + 1)),
        }
        const answer = searchExample(goal)
        const info = probes(goal, answer)
        assert.equal(info.hit, hits ? before : undefined)
        assert.equal(info.found, hits > 0)
        assert.deepEqual(info.possible, [])
        assert.equal(searchError(goal, answer), undefined)
        assert.deepEqual(searchIssues(goal), [])
        if (hits && before) assert.ok(info.opened.includes(before - 1))
      }
})
