import test from 'node:test'
import assert from 'node:assert/strict'
import { chainDraft, chainError, chainIssues, walkLinks, type Chain } from '../src/engine/chain'
const insert: Chain = {
  kind: 'chain',
  mode: 'link',
  slots: 'BACX',
  start: 'ABC',
  goal: 'ABXC',
  limit: 3,
  sample: 'X:C B:X',
}
test('insert a node without losing access to the tail even temporarily', () => {
  assert.deepEqual(walkLinks(insert, '').order, ['A', 'B', 'C'])
  assert.equal(chainError(insert, 'X:C B:X'), undefined)
  assert.match(chainError(insert, 'B:X X:C') ?? '', /first|Step 1/)
  assert.match(chainError(insert, 'B:X') ?? '', /C/)
  assert.equal(chainDraft(insert, 'Y:C'), false)
  assert.equal(chainDraft(insert, 'A:X X:Q'), false)
  assert.equal(chainIssues(insert).length, 0)
})
test('cycles are finite in the model, deleting the first or last link preserves the remaining order', () => {
  assert.match(chainError(insert, 'B:A') ?? '', /cycle/i)
  assert.equal(chainError({ ...insert, goal: 'BC' }, 'head:B'), undefined)
  assert.equal(chainError({ ...insert, goal: 'AB' }, 'B:end'), undefined)
  assert.equal(chainError({ ...insert, goal: 'AB' }, 'C:end') === undefined, false)
  assert.ok(chainIssues({ ...insert, goal: 'AACC' }).length)
})

test('two closures can be bypassed in either order but both open stops must stay reachable', async () => {
  const { lists } = await import('../src/curriculum/structures/lists')
  const a = lists.reviews[0].activity
  assert.ok(a.kind === 'chain')
  assert.deepEqual(walkLinks(a, '').order, ['C', 'A', 'B', 'E', 'D'])
  const partial = walkLinks(a, 'C:B')
  assert.deepEqual(partial.outside, ['A'])
  assert.equal(partial.links.get('A'), 'B')
  const done = walkLinks(a, 'C:B B:D')
  assert.deepEqual(done.outside, ['A', 'E'])
  assert.equal(done.links.get('E'), 'D')
  assert.deepEqual(done.order, ['C', 'B', 'D'])
  assert.equal(done.issue, '')
  assert.match(chainError(a, 'C:D') ?? '', /Step 1.*B/)
  assert.ok(chainError(a, 'A:C'))
  const all = ['head', ...a.slots].flatMap((from) => ['end', ...a.slots].map((to) => `${from}:${to}`))
  const correct: string[] = []
  for (const x of all) {
    assert.ok(chainError(a, x))
    for (const y of all) {
      if (!chainError(a, `${x} ${y}`)) correct.push(`${x} ${y}`)
    }
  }
  assert.deepEqual(correct.sort(), ['B:D C:B', 'C:B B:D'])
})
test('a loop on a card outside the list does not make the main route appear cyclic', () => {
  const self = walkLinks(insert, 'X:X')
  assert.equal(self.cycle, '')
  assert.deepEqual(self.order, ['A', 'B', 'C'])
  assert.match(self.issue, /Step 1.*cycle.*X/)
  const two = { ...insert, slots: 'XCABY', goal: 'AXYBC' }
  assert.match(chainError(two, 'X:Y Y:X') ?? '', /Step 2.*cycle/)
  assert.equal(chainError(two, 'X:Y Y:B A:X'), undefined)
})
