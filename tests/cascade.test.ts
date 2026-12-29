import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cascadeError,
  cascadeExample,
  cascadeDraft,
  cascadeIssues,
  type Cascade,
  styleSheet,
  rule,
} from '../src/engine/cascade'
const a: Cascade = {
  kind: 'cascade',
  mode: 'edit',
  group: 'card',
  inside: 2,
  rows: [
    { tag: 'h1', text: 'A' },
    { tag: 'p', text: 'B', cls: 'new', id: 'here' },
    { tag: 'p', text: 'C', cls: 'new' },
  ],
  rules: ['#card { color: indigo }', 'p {color:teal;}'],
  starter: 'section {color:navy;}',
  sample: 'p.new { color: maroon; }',
  goal: ['indigo', 'maroon', 'maroon'],
}

test('specificity compares IDs, classes and types in that order before source order', () => {
  const result = styleSheet(
    { ...a, rules: ['#here {color:navy}', 'section p.new {color:maroon}', '.new {color:teal}'] },
    'p.new {color:indigo}',
  )
  assert.deepEqual(
    result.rows.map((r) => r.color),
    ['ink', 'navy', 'indigo'],
  )
  assert.equal(result.rows[1].winner?.selector, '#here')
  assert.deepEqual(
    result.rows[1].matched.map((r) => r.score),
    [
      [1, 0, 0],
      [0, 1, 2],
      [0, 1, 0],
      [0, 1, 1],
    ],
  )
  assert.equal(styleSheet(a, 'p {color:navy}').rows[2].color, 'navy')
})
test('a child only inherits if no declaration applies directly', () => {
  const result = styleSheet(a, '#card .new {color: navy;}')
  assert.deepEqual(
    result.rows.map((r) => [r.color, r.inherited]),
    [
      ['indigo', true],
      ['navy', false],
      ['teal', false],
    ],
  )
  assert.equal(result.rows[0].winner?.selector, '#card')
  assert.ok(cascadeError(a, '#card {color:maroon}'))
  assert.equal(cascadeError(a, '.new {color: MAROON;}'), undefined)
  assert.equal(cascadeError(a, 'p { color: maroon }'), undefined)
  assert.match(cascadeError(a, '#here {color:maroon}') ?? '', /C.*teal/)
  assert.deepEqual(cascadeIssues(a), [])
})
test('distinguishes matching from inheriting and accepts partial predictions only as drafts', () => {
  const match: Cascade = { ...a, mode: 'match', rules: ['#card p {color:teal}'] }
  assert.equal(cascadeExample(match), '2')
  assert.equal(cascadeError(match, '2'), undefined)
  assert.ok(cascadeError(match, '23'))
  assert.ok(!cascadeDraft(match, '22'))
  const predict: Cascade = { ...a, mode: 'predict' }
  assert.equal(cascadeExample(predict), 'indigo teal teal')
  assert.ok(cascadeDraft(predict, '? ? teal'))
  assert.ok(cascadeError(predict, '? ? teal'))
  assert.ok(!cascadeDraft(predict, 'red red red'))
  assert.deepEqual(cascadeIssues(predict), [])
})
test('one bounded colour rule only and no accepting malformed input that leaves the page unchanged', () => {
  for (const bad of [
    'p {background:indigo}',
    '.x{color:orange;}',
    'p {color: #123;}',
    'p{color:teal}p{color:navy}',
    'p{color:ink}',
    '.{color: teal}',
    'h3{color:navy}',
    'p+q {color:indigo}',
    'p .x .x {color:navy}',
    'p'.repeat(101),
  ])
    assert.ok(rule(bad).error, bad)
  assert.ok(cascadeDraft(a, 'p {color:'))
  assert.ok(!cascadeDraft(a, 'x'.repeat(101)))
  assert.ok(cascadeIssues({ ...a, goal: ['ink'] }).length)
  assert.ok(cascadeIssues({ ...a, rows: [a.rows[1], a.rows[1]] }).length)
})
