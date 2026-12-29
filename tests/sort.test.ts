import test from 'node:test'
import assert from 'node:assert/strict'
import { type Sort, pass, sortError, sortExample, sortDraft, sortIssues } from '../src/engine/sort'
const bubble: Sort = { kind: 'sort', method: 'bubble', values: [4, 1, 3, 2] }
const select: Sort = { ...bubble, method: 'selection' }
const merge: Sort = { kind: 'sort', method: 'merge', left: [2, 4, 9], right: [2, 3, 8], stable: true }
test('a single bubble or selection pass fixes a boundary with different intermediate states', () => {
  assert.deepEqual(pass(bubble, 'swap swap swap').row, [1, 3, 2, 4])
  assert.equal(pass(bubble, 'swap swap swap').swaps, 3)
  assert.deepEqual(pass(select, 'take keep keep').row, [1, 4, 3, 2])
  assert.deepEqual(pass(select, 'take keep').row, [4, 1, 3, 2])
  assert.equal(pass(select, 'take keep keep').swaps, 1)
  assert.match(sortError(bubble, 'swap keep swap') ?? '', /second|2/)
  assert.match(sortError(select, 'keep') ?? '', /4.*1|1.*4/)
  assert.equal(sortExample(bubble), 'swap swap swap')
})
test('merging compares only heads, distinguishes provenance and keeps duplicates', () => {
  const answer = 'left right right left right left'
  assert.equal(sortError(merge, answer), undefined)
  assert.deepEqual(pass(merge, answer).row, [2, 2, 3, 4, 8, 9])
  assert.match(sortError(merge, 'right left right left right left') ?? '', /tie|equal/)
  assert.equal(sortError({ ...merge, stable: false }, 'right left right left right left'), undefined)
  assert.match(sortError(merge, 'left right left') ?? '', /4.*3|3.*4/)
  assert.ok(!sortDraft(merge, 'left left left left'))
  assert.ok(sortIssues({ ...merge, left: [7, 2] }).length)
})
