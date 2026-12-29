import test from 'node:test'
import assert from 'node:assert/strict'
import { treeState, treeError, treeExample, treeIssues, treeDraft, type Tree } from '../src/engine/tree'
const a: Tree = { kind: 'tree', mode: 'insert', keys: [50, 20, 70, 35], target: 40 }
test('a target must meet every ancestor bound, not just its immediate parent', () => {
  assert.equal(treeExample(a), 'LRR')
  assert.equal(treeError(a, 'LRR'), undefined)
  assert.match(treeError(a, 'RL') ?? '', /50.*left/)
  assert.deepEqual(treeState(a, 'LR').route, [50, 20, 35])
  assert.equal(treeState(a, 'LRR').nodes.get('LRR'), 40)
  assert.equal(treeState(a, 'RL').nodes.has('RL'), false)
  assert.equal(treeDraft(a, 'LRRRL'), false)
  assert.ok(treeIssues({ ...a, target: 35 }).length)
})
test('a failed search ends at a missing child and balanced insertions admit different orders', () => {
  const missing: Tree = { ...a, mode: 'search' }
  assert.equal(treeExample(missing), 'LRR-')
  assert.match(treeError(missing, 'LR-') ?? '', /empty|still|follow/i)
  assert.equal(treeError({ ...missing, target: 35 }, 'LR+'), undefined)
  const plan: Tree = {
    kind: 'tree',
    mode: 'build',
    keys: [1, 2, 3, 4, 5],
    levels: 3,
    sample: '3 2 4 1 5',
  }
  assert.equal(treeState(plan, '1 2 3 4 5').height, 5)
  assert.match(treeError(plan, '1 2 3 4 5') ?? '', /5 levels/)
  assert.equal(treeError(plan, '3 1 2 5 4'), undefined)
  assert.equal(treeError(plan, '4 2 1 3 5'), undefined)
  assert.equal(treeDraft(plan, '1 2 1'), false)
})
