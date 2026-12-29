import test from 'node:test'
import assert from 'node:assert/strict'
import { type Neighbor, neighborError, forecast, mistakes } from '../src/engine/neighbor'
const points: Neighbor = {
  kind: 'neighbor',
  mode: 'train',
  k: 1,
  fixed: 3,
  limit: 1,
  axes: ['Dots', 'Stripes'],
  labels: ['Pip', 'Moss'],
  data: [
    [1, 1, 0],
    [5, 1, 0],
    [5, 4, 1],
    [1, 5, 1],
    [1, 4, 0],
  ],
  queries: [
    [0, 5, 1],
    [2, 2, 0],
    [4, 5, 1],
  ],
  sample: 'D',
}
test('an unrepresented region looks perfect on the training rows and still misses a held-out point', () => {
  assert.deepEqual(mistakes(points, ''), [1])
  assert.deepEqual(mistakes(points, 'D'), [])
  const base = forecast(points, '', 0)
  assert.equal(base.vote, 0)
  assert.equal(base.voters[0].letter, 'A')
  assert.equal(base.voters[0].distance, 5)
  assert.equal(forecast(points, 'D', 0).vote, 1)
  assert.match(neighborError(points, 'E') ?? '', /1.*Pip.*Moss/)
  assert.match(neighborError(points, 'DE') ?? '', /at most 1/i)
  assert.equal(neighborError(points, 'D'), undefined)
})
test('the nearest record can be outvoted and a predicted label need not be correct', async () => {
  const { neighborIssues, neighborDraft } = await import('../src/engine/neighbor')
  const vote: Neighbor = {
    ...points,
    mode: 'vote',
    k: 3,
    data: [
      [2, 2, 0],
      [4, 3, 1],
      [1, 4, 1],
      [6, 0, 0],
      [3, 2, 0],
    ],
    queries: [[2, 3, 0]],
    sample: 'ABC:1',
  }
  assert.equal(forecast(vote, '', 0).vote, 1)
  assert.equal(forecast({ ...vote, k: 1 }, '', 0).vote, 0)
  assert.deepEqual(mistakes(vote, 'ABC:1'), [1])
  assert.equal(neighborError(vote, 'CAB:1'), undefined)
  assert.match(neighborError(vote, 'ABC:0') ?? '', /2.*Moss/)
  assert.match(neighborError(vote, 'ABE:1') ?? '', /C.*tie/i)
  assert.equal(neighborDraft(vote, 'AAC:0'), false)
  assert.equal(neighborDraft(vote, 'A:-'), true)
  assert.equal(neighborDraft(vote, 'ABCD:1'), false)
  assert.deepEqual(neighborIssues(vote), [])
  assert.ok(neighborIssues({ ...vote, queries: [[2, 2, 0]] }).length)
  assert.ok(neighborIssues({ ...vote, sample: 'ABC:0' }).length)
})
test('the audit counts prediction errors only on the examples set aside', async () => {
  const { neighborIssues } = await import('../src/engine/neighbor')
  const audit: Neighbor = { ...points, mode: 'audit', data: points.data.slice(0, 3), sample: '1' }
  assert.deepEqual(neighborIssues(audit), [])
  assert.equal(neighborError(audit, '1'), undefined)
  assert.match(neighborError(audit, '12') ?? '', /2.*agree/)
  assert.match(neighborError(audit, '3') ?? '', /1.*Pip.*Moss/)
})
test('guide lines take a shortest path which avoids unused points or defer to the labelled endpoint', async () => {
  const { guidePath } = await import('../src/engine/neighbor')
  const [a, , , d, e] = forecast(points, '', 0).examples
  const path = guidePath(0, 5, a, [a, d, e])
  assert.deepEqual(path, [
    [0, 5],
    [0, 4],
    [0, 3],
    [0, 2],
    [0, 1],
    [1, 1],
  ])
  assert.deepEqual(guidePath(1, 6, a, [a, d, e]), [])
})
