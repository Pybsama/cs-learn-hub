import test from 'node:test'
import assert from 'node:assert/strict'
import { type Query, queryError, runQuery } from '../src/engine/query'

const boats: Query = {
  kind: 'query',
  mode: 'edit',
  table: 'boats',
  label: 'boat',
  measure: 'seats',
  rows: [
    [1, 'Jet', 4],
    [2, 'Fin', 2],
    [3, 'Kite', 6],
    [4, 'Ada', 4],
  ],
  starter: 'all * 4 none',
  sample: 'pair >= 4 highAz',
  columns: 'pair',
  ordered: true,
  ids: [3, 4, 1],
}
test('a query keeps the filter and projection separate and resolves ties using the next column', () => {
  const result = runQuery(boats, boats.sample)
  assert.deepEqual(result.columns, ['boat', 'seats'])
  assert.deepEqual(result.records, [
    ['Kite', 6],
    ['Ada', 4],
    ['Jet', 4],
  ])
  assert.deepEqual(result.kept, [1, 3, 4])
  assert.match(result.code, /WHERE seats >= 4/)
  assert.match(result.code, /ORDER BY seats DESC, boat ASC/)
  assert.equal(queryError(boats, 'pair > 3 highAz'), undefined)
  assert.match(queryError(boats, 'pair > 4 highAz') ?? '', /Jet.*4.*WHERE/)
  assert.match(queryError(boats, 'pair * 4 highAz') ?? '', /Fin.*WHERE/)
  assert.match(queryError(boats, 'pair >= 4 high') ?? '', /tie/i)
  assert.match(queryError(boats, 'pair >= 4 none') ?? '', /ORDER BY/)
  assert.match(queryError(boats, 'name >= 4 highAz') ?? '', /SELECT/)
  assert.match(queryError(boats, 'pair >= 4 az') ?? '', /position 1.*Ada.*Kite/)
})
test('a valid example generalizes beyond the visible rows and protects a complete ordering', () => {
  assert.match(queryError(boats, 'pair > 2 highAz') ?? '', /new row.*3/)
  const lucky: Query = {
    ...boats,
    ids: [1, 2, 3],
    rows: [
      [1, 'Ada', 8],
      [2, 'Fin', 7],
      [3, 'Jet', 5],
    ],
  }
  assert.match(queryError(lucky, 'pair >= 4 id') ?? '', /different|new|future/)
  assert.match(queryError(lucky, 'pair >= 4 high') ?? '', /tie/)
  assert.equal(queryError(lucky, lucky.sample), undefined)
})
test('a prediction needs every matching row exactly once and the first incorrect order is explained', async () => {
  const q: Query = { ...boats, mode: 'predict', starter: boats.sample, sample: '3 4 1' }
  const { queryDraft, queryIssues } = await import('../src/engine/query')
  assert.equal(queryError(q, '3 4 1'), undefined)
  assert.match(queryError(q, '3 2') ?? '', /Fin.*WHERE/)
  assert.match(queryError(q, '1 3 4') ?? '', /position 1.*Jet.*Kite/)
  assert.match(queryError(q, '3 4') ?? '', /Jet/)
  assert.equal(queryDraft(q, '3 3'), false)
  assert.equal(queryDraft(q, '3 8'), false)
  assert.deepEqual(queryIssues(q), [])
  assert.ok(queryIssues({ ...q, starter: 'pair >= 4 high' }).length)
  assert.ok(queryIssues({ ...q, rows: [q.rows[0], q.rows[0]] }).length)
  assert.ok(queryIssues({ ...boats, fields: [0] }).length)
})
