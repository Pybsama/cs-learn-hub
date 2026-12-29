import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Visits,
  type Stop,
  visitTrace,
  visitsError,
  visitsIssues,
  visitsExample,
  visitsDraft,
} from '../src/engine/visits'
const fields = [
  { name: 'Shade', initial: 'Day' },
  { name: 'Shop', initial: 'Open' },
]
const trips: Stop[] = [
  [0, 0, 'Night'],
  [1, 0],
  [0, 0],
  [1, 1, 'Shut'],
  [0, 1],
  [0, 0, undefined, true],
  [0, 1],
]
const a: Visits = {
  kind: 'visits',
  fields,
  trips,
  mode: 'place',
  starter: 'local session',
  sample: 'session shared',
  expect: ['Day', 'Night', 'Shut', 'Day', 'Shut'],
}
test('each timeline records what this request can see and the state left for two browsers', () => {
  const trace = visitTrace(fields, trips, 'session shared')
  assert.deepEqual(
    trace.map((row) => row.reply),
    ['Night', 'Day', 'Night', 'Shut', 'Shut', 'Day', 'Shut'],
  )
  assert.deepEqual(trace[0].next, [
    ['Night', 'Open'],
    ['Day', 'Open'],
  ])
  assert.deepEqual(trace[3].next, [
    ['Night', 'Shut'],
    ['Day', 'Shut'],
  ])
  assert.deepEqual(trace.at(-1)?.next, [
    ['Day', 'Shut'],
    ['Day', 'Shut'],
  ])
  const local = visitTrace(fields, trips, 'local local')
  assert.equal(local[0].reply, 'Night')
  assert.equal(local[0].next[0][0], 'Day')
  assert.equal(local[2].reply, 'Day')
})
test('a plan must work for the owner and the other browser before and after a fresh session', () => {
  assert.deepEqual(visitsIssues(a), [])
  assert.equal(visitsError(a, a.sample), undefined)
  assert.match(visitsError(a, 'shared shared') ?? '', /Night.*Day/)
  assert.match(visitsError(a, 'local shared') ?? '', /Day.*Night/)
  assert.ok(!visitsDraft(a, 'session'))
  assert.ok(visitsIssues({ ...a, expect: ['Day'] }).length)
  const p: Visits = { kind: 'visits', mode: 'predict', fields, trips, plan: 'session shared' }
  assert.equal(visitsExample(p), 'Day Night Shut Day Shut')
  assert.equal(visitsError(p, 'day, Night shut Day SHUT'), undefined)
  assert.match(visitsError(p, 'Day Night') ?? '', /Shut/)
})
test('a freely chosen experiment must expose a different reply on a later visit', () => {
  const probe: Visits = {
    kind: 'visits',
    mode: 'probe',
    fields: [fields[0]],
    compare: ['session', 'shared'],
    commands: ['Mira sets Night', 'Mira reads', 'Jo sets Dusk', 'Jo reads'],
    sample: ['Mira sets Night', 'Jo reads'],
    limit: 3,
  }
  assert.deepEqual(visitsIssues(probe), [])
  assert.match(visitsError(probe, 'Mira sets Night | Mira reads') ?? '', /same/i)
  assert.equal(visitsError(probe, 'Jo sets Dusk | Mira reads'), undefined)
  assert.ok(!visitsDraft(probe, 'Mira reads | Mira reads | Jo reads | Jo reads'))
  assert.ok(visitsIssues({ ...probe, commands: ['Jo reads', 'Mira sets Night', 'unknown'] }).length)
})
