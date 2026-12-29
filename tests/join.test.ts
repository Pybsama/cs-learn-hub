import test from 'node:test'
import assert from 'node:assert/strict'
import { type Join, runJoin, joinError } from '../src/engine/join'
const docks: Join = {
  kind: 'join',
  mode: 'build',
  parent: 'bays',
  child: 'loads',
  link: 'bay',
  left: [
    [4, 'Pine'],
    [2, 'Sea'],
    [6, 'Oak'],
  ],
  right: [
    [2, 'ice', 4],
    [1, 'oil', 2],
    [3, 'oil', 4],
    [4, 'ice', null],
  ],
  target: [
    [2, 1],
    [4, 2],
    [4, 3],
    [6, null],
  ],
  starter: 'inner id all',
  sample: 'left link all',
}
test('foreign keys, rather than row IDs, drive a one-to-many join and unmatched parents get a single null', () => {
  const r = runJoin(docks, docks.sample)
  assert.deepEqual(r.pairs, docks.target)
  assert.deepEqual(r.rows, [
    ['Sea', 'oil'],
    ['Pine', 'ice'],
    ['Pine', 'oil'],
    ['Oak', null],
  ])
  assert.match(joinError(docks, 'left id all') ?? '', /Sea.*id.*bay/)
  assert.match(joinError(docks, 'inner link all') ?? '', /Oak.*LEFT JOIN/)
  assert.equal(joinError(docks, docks.sample), undefined)
})
test('a right-side condition in WHERE can remove a left-hand row, unlike an ON condition', () => {
  const all: Join = {
    ...docks,
    filter: 'ice',
    target: [
      [2, null],
      [4, 2],
      [6, null],
    ],
    sample: 'left link on',
  }
  assert.deepEqual(runJoin(all, 'left link where').pairs, [[4, 2]])
  assert.deepEqual(runJoin(all, all.sample).pairs, all.target)
  assert.match(joinError(all, 'left link where') ?? '', /WHERE.*ON/)
  assert.match(joinError(all, 'left link all') ?? '', /oil.*ice/)
  assert.equal(joinError(all, all.sample), undefined)
})
test('each foreign key is checked independently, including repeated and empty links', async () => {
  const { joinDraft, joinIssues, joinStart } = await import('../src/engine/join')
  const pairs: Join = { ...docks, mode: 'pairs', sample: '4 2 4 -' }
  assert.equal(joinStart(pairs), '? ? ? ?')
  assert.match(joinError(pairs, '2 2 4 -') ?? '', /ice.*4.*Pine/)
  assert.match(joinError(pairs, '4 2 4 4') ?? '', /NULL/)
  assert.equal(joinError(pairs, pairs.sample), undefined)
  assert.deepEqual(joinIssues(pairs), [])
  assert.equal(joinDraft(pairs, '4 2 ? -'), true)
  assert.equal(joinDraft(pairs, '4 19 ? -'), false)
  assert.ok(joinIssues({ ...docks, right: [[1, 'ice', 12]] }).length)
})
test('zero rows, one placeholder, and two matches produce three different predictions', async () => {
  const { joinDraft } = await import('../src/engine/join')
  const q: Join = { ...docks, mode: 'trace', starter: 'left link all', focus: 4, sample: '2 3' }
  assert.match(joinError(q, '2') ?? '', /oil/)
  assert.equal(joinError(q, '3 2'), undefined)
  assert.equal(joinDraft(q, '2 2'), false)
  assert.equal(joinDraft(q, '0 2'), false)
  const empty = { ...q, focus: 6 }
  assert.match(joinError(empty, '-') ?? '', /NULL/)
  assert.equal(joinError(empty, '0'), undefined)
  const inner = { ...empty, starter: 'inner link all' }
  assert.match(joinError(inner, '0') ?? '', /INNER/)
  assert.equal(joinError(inner, '-'), undefined)
})
