import assert from 'node:assert/strict'
import test from 'node:test'
import { type Aggregate, runAggregate, aggregateError } from '../src/engine/aggregate'

const club: Aggregate = {
  kind: 'aggregate',
  mode: 'edit',
  parent: 'clubs',
  child: 'events',
  link: 'club',
  left: [
    [3, 'Art'],
    [1, 'Film'],
    [2, 'Ski'],
  ],
  right: [
    [2, 'talk', 1],
    [4, null, 3],
    [6, 'talk', 1],
    [5, 'tour', 3],
  ],
  starter: 'left id star any',
  sample: 'left id match any',
  goal: [
    [1, 'Film', 2],
    [2, 'Ski', 0],
    [3, 'Art', 2],
  ],
}
test('each group distinguishes rows, matched keys, labels and distinct labels', () => {
  const result = runAggregate(club, club.sample)
  assert.deepEqual(result.rows, club.goal)
  assert.deepEqual(
    result.groups.map((g) => g.contributions),
    [[true, true], [false], [true, true]],
  )
  assert.deepEqual(runAggregate(club, 'left id star any').rows, [
    [1, 'Film', 2],
    [2, 'Ski', 1],
    [3, 'Art', 2],
  ])
  assert.deepEqual(runAggregate(club, 'left id tag any').rows, [
    [1, 'Film', 2],
    [2, 'Ski', 0],
    [3, 'Art', 1],
  ])
  assert.deepEqual(runAggregate(club, 'left id unique any').rows, [
    [1, 'Film', 1],
    [2, 'Ski', 0],
    [3, 'Art', 1],
  ])
  assert.match(aggregateError(club, club.starter) ?? '', /Ski.*placeholder/)
  assert.match(aggregateError(club, 'inner id match any') ?? '', /Ski.*LEFT/)
  assert.match(aggregateError(club, 'left id tag any') ?? '', /Art.*NULL/)
  assert.match(aggregateError(club, 'left id unique any') ?? '', /Film.*DISTINCT/)
  assert.equal(aggregateError(club, club.sample), undefined)
})
test('HAVING filters after counting and grouping by a repeated name combines people', () => {
  const q: Aggregate = {
    ...club,
    left: [
      [3, 'Film'],
      [1, 'Film'],
      [2, 'Ski'],
    ],
    sample: 'left name match many',
    goal: [['Film', 4]],
  }
  assert.deepEqual(runAggregate(q, q.sample).rows, q.goal)
  assert.deepEqual(runAggregate(q, 'left all match any').rows, [[4]])
  assert.deepEqual(runAggregate(q, 'left name match empty').rows, [['Ski', 0]])
  assert.match(aggregateError(q, 'left name match any') ?? '', /HAVING/)
  assert.equal(aggregateError(q, 'inner name match many'), undefined)
  const unique: Aggregate = {
    ...club,
    sample: 'left id unique any',
    goal: [
      [1, 'Film', 1],
      [2, 'Ski', 0],
      [3, 'Art', 1],
    ],
  }
  assert.match(aggregateError(unique, 'left id tag any') ?? '', /Film.*repeat/i)
})
test('prediction controls retain individual counts and absent groups separately', async () => {
  const { aggregateDraft, aggregateStart, aggregateIssues } = await import('../src/engine/aggregate')
  const pred: Aggregate = {
    ...club,
    mode: 'predict',
    starter: 'left id match many',
    sample: '2 - 2',
    goal: [
      [1, 'Film', 2],
      [3, 'Art', 2],
    ],
  }
  assert.equal(aggregateStart(pred), '? ? ?')
  assert.equal(aggregateError(pred, pred.sample), undefined)
  assert.match(aggregateError(pred, '2 0 2') ?? '', /Ski.*HAVING/)
  assert.match(aggregateError(pred, '1 - 2') ?? '', /Film.*2/)
  assert.ok(aggregateDraft(pred, '? - 1'))
  assert.equal(aggregateDraft(pred, '0 - - -'), false)
  assert.deepEqual(aggregateIssues(pred), [])
  assert.ok(aggregateIssues({ ...pred, sample: '1 - 2' }).length)
  assert.ok(aggregateIssues({ ...club, goal: [] }).length)
  assert.ok(aggregateIssues({ ...club, fields: [1] }).length)
})
test('the unused rooms exercise distinguishes absent bookings from missing tags', async () => {
  const { counts } = await import('../src/curriculum/sql/counts')
  const a = counts.reviews.find((t) => t.id === 'cleared')?.activity
  if (a?.kind !== 'aggregate') throw new Error('Missing room exercise')
  assert.match(aggregateError(a, 'left id tag empty') ?? '', /NULL/)
  assert.match(aggregateError(a, 'inner id star many') ?? '', /Sky.*LEFT/)
  assert.match(aggregateError(a, 'inner id tag many') ?? '', /Sky.*LEFT/)
})

test('the locker audit separates repeated tags, missing tags and empty groups', async () => {
  const { counts } = await import('../src/curriculum/sql/counts')
  const task = counts.steps.at(-1)
  assert.ok(task?.activity.kind === 'aggregate')
  const a = task.activity
  assert.deepEqual(runAggregate(a, a.sample).rows, [
    [4, 'East', 1],
    [5, 'West', 2],
    [7, 'Loft', 0],
  ])
  assert.match(aggregateError(a, 'left id match any') ?? '', /East.*no tag/)
  assert.match(aggregateError(a, 'left id tag any') ?? '', /West.*bag/)
  assert.match(aggregateError(a, 'inner id unique any') ?? '', /Loft/)
  assert.equal(aggregateError(a, 'left id unique any'), undefined)
})

test('every supported counting edit gives the right result or a concrete repair', async () => {
  const { counts } = await import('../src/curriculum/sql/counts')
  const { aggregateChoices, aggregateDraft } = await import('../src/engine/aggregate')
  let checked = 0
  for (const task of [...counts.steps, ...counts.reviews]) {
    const a = task.activity
    if (a.kind !== 'aggregate' || a.mode !== 'edit') continue
    const plans = aggregateChoices.reduce(
      (plans, { codes }) => plans.flatMap((plan) => codes.map((code) => [...plan, code])),
      [[]] as string[][],
    )
    for (const parts of plans) {
      const plan = parts.join(' ')
      if (!aggregateDraft(a, plan)) continue
      checked++
      const message = aggregateError(a, plan)
      const matches: boolean = JSON.stringify(runAggregate(a, plan).rows) === JSON.stringify(a.goal)
      assert.equal(!message, matches, `${task.id} ${plan}`)
      if (message) assert.doesNotMatch(message, /undefined|NaN|Row (\d+) repeats .* from row \1\./)
    }
  }
  assert.ok(checked >= 72)
})
