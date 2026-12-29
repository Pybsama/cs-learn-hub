import test from 'node:test'
import assert from 'node:assert/strict'
import { type PyData, runLedger, pyDataError } from '../src/engine/pyData'
const count: PyData = {
  kind: 'pyData',
  mode: 'ledger',
  columns: ['bay', 'fish', 'n'],
  rows: [
    ['A', 'cod', 2],
    ['B', 'ray', 3],
    ['B', 'cod', 2],
  ],
  goal: { cod: 2, ray: 1 },
  starter: '0 get 1',
  sample: '1 get 1',
}
test('a dictionary can count visits or sum quantities, with different feedback for first and repeated keys', () => {
  const result = runLedger(count, '1 get 1')
  assert.deepEqual(
    [...result.totals],
    [
      ['cod', 2],
      ['ray', 1],
    ],
  )
  assert.equal(result.frames.at(-1)?.previous, 1)
  assert.equal(result.frames[1].dict.get('cod'), 1)
  assert.equal(pyDataError(count, '1 get 1'), undefined)
  assert.match(pyDataError(count, '1 read 1') ?? '', /KeyError.*cod/)
  assert.match(pyDataError(count, '1 zero 1') ?? '', /row 3.*cod.*reset/i)
  assert.match(pyDataError(count, '1 get n') ?? '', /cod.*4.*2/)
  assert.match(pyDataError(count, '0 get 1') ?? '', /A.*key/)
  assert.equal(pyDataError({ ...count, goal: { A: 2, B: 5 }, sample: '0 get n' }, '0 get n'), undefined)
})
test('start is included, stop excluded and the reverse default stop differs from an explicit -1', async () => {
  const { slicePositions, runList } = await import('../src/engine/pyData')
  assert.deepEqual(slicePositions(4, '1:3').indices, [1, 2])
  assert.deepEqual(slicePositions(4, '-99:99:2').indices, [0, 2])
  assert.deepEqual(slicePositions(4, '::-1').indices, [3, 2, 1, 0])
  assert.deepEqual(slicePositions(4, '3:-1:-1').indices, [])
  assert.deepEqual(slicePositions(4, '-2:').indices, [2, 3])
  assert.deepEqual(slicePositions(4, ':2:-2').indices, [3])
  for (const bad of ['::0', '-1', '0::a', ':1:2:', '0x4:']) assert.ok(slicePositions(4, bad).error)
  const list: PyData = {
    kind: 'pyData',
    mode: 'slice',
    values: ['red', 'oak', 'tea', 'sun'],
    starter: '0:2',
    sample: '1:3',
    goal: 'oak tea',
  }
  assert.equal(pyDataError(list, '-3:-1'), undefined)
  assert.equal(runList(list, '1:4').output, 'oak tea sun')
  assert.match(pyDataError(list, '1:2') ?? '', /stop/)
})
test('a list can supply dictionary keys, ordered by a slice', async () => {
  const { runList, pyDataIssues, pyDataDraft } = await import('../src/engine/pyData')
  const lookup: PyData = {
    kind: 'pyData',
    mode: 'lookup',
    values: ['A', 'B', 'B', 'A'],
    prices: { A: 3, B: 7 },
    starter: '1:',
    sample: '7 7 3',
  }
  assert.equal(runList(lookup).output, '7 7 3')
  assert.equal(pyDataError(lookup, '7,7,3'), undefined)
  assert.match(pyDataError(lookup, 'B B A') ?? '', /B.*7/)
  assert.match(pyDataError(lookup, '7 3') ?? '', /2.*B/)
  assert.equal(pyDataIssues(lookup).length, 0)
  assert.ok(pyDataIssues({ ...lookup, prices: { B: 3 } }).length)
  assert.ok(pyDataIssues({ ...lookup, sample: '3' }).length)
  assert.ok(pyDataIssues({ ...count, rows: [] }).length)
  assert.equal(pyDataDraft(count, '1 zero 1'), true)
  assert.equal(pyDataDraft(count, '2 reset 0'), false)
})
