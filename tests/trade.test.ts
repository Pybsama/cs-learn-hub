import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Trade,
  type Argument,
  comparePlans,
  restart,
  tradeDraft,
  tradeIssues,
  tradeExample,
  tradeError,
  tradeStart,
  encodeArgument,
  decodeArgument,
  writing,
} from '../src/engine/trade'
const edits = [1, 2, 1, -1, 2, 2]
const a: Trade = {
  kind: 'trade',
  mode: 'argue',
  edits,
  limits: { slots: 4, reads: 1, undo: 2 },
  opponent: 'log',
  test: 2,
  sample: { plan: 'recent', keep: 2, benefit: 'reads', cost: 'writes', proof: '3' },
}
test('an undo request must be supported after saving and reopening the counter', () => {
  assert.deepEqual(restart(edits, 'total', 2).metrics, { slots: 1, reads: 1, writes: 6, undo: 0 })
  assert.deepEqual(restart(edits, 'log', 2).metrics, { slots: 6, reads: 6, writes: 6, undo: 6 })
  const recent = restart(edits, 'recent', 2)
  assert.deepEqual(recent.metrics, { slots: 3, reads: 1, writes: 12, undo: 2 })
  assert.deepEqual(recent.history, [2, 2])
  assert.deepEqual(recent.values, [7, 5, 3])
  assert.deepEqual(restart(edits, 'log', 3).values, [7, 5, 3, 4, 3, 1, 0])
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const states = restart(edits, 'recent', n)
    for (const [i, value] of states.values.entries())
      assert.equal(
        value,
        edits.slice(0, edits.length - i).reduce((a, b) => a + b, 0),
      )
  }
})
test('evidence must satisfy a broken constraint and identify a real competing cost', () => {
  const attempt = (changes: Partial<Argument>) => encodeArgument({ ...a.sample, ...changes })
  assert.match(tradeError(a, tradeStart(a)) ?? '', /limit|undo/i)
  assert.match(tradeError(a, attempt({ benefit: 'writes' })) ?? '', /writes/i)
  assert.match(tradeError(a, attempt({ cost: 'slots' })) ?? '', /slot/i)
  assert.match(tradeError(a, attempt({ keep: 4 })) ?? '', /slot/i)
  assert.match(tradeError(a, attempt({ keep: 1 })) ?? '', /undo/i)
  assert.match(tradeError(a, attempt({ proof: '5' })) ?? '', /3/)
  assert.equal(tradeError(a, attempt({ keep: 3, benefit: 'slots', cost: 'undo' })), undefined)
  assert.equal(tradeError(a, tradeExample(a)), undefined)
  assert.deepEqual(tradeIssues(a), [])
  assert.equal(comparePlans(a, a.sample).rival.metrics.reads, 6)
  assert.match(writing(a, a.sample), /1.*6.*12.*6/)
  assert.deepEqual(decodeArgument(attempt({ note: 'Keep one extra edit' })).note, 'Keep one extra edit')
  assert.ok(!tradeDraft(a, attempt({ keep: -1 })))
  assert.ok(!tradeDraft(a, '{}'))
  assert.ok(!tradeDraft(a, attempt({ note: 'n'.repeat(401) })))
  assert.ok(tradeIssues({ ...a, limits: { slots: 2, undo: 3 } }).length)
})
test('two histories must agree now but demand different outputs on undo', () => {
  const c: Trade = {
    kind: 'trade',
    mode: 'pair',
    edits: [2, 1],
    commands: ['+1', '+2', '-1'],
    sample: ['+1', '+2'],
    limit: 3,
  }
  assert.ok(tradeError(c, '+2 | +1'))
  assert.ok(tradeError(c, '+1 | +1'))
  assert.equal(tradeError(c, '+1 | +1 | +1')?.includes('undo'), true)
  assert.equal(tradeError(c, '+1 | +2'), undefined)
  assert.equal(tradeError(c, '+2 | +2 | -1'), undefined)
  assert.deepEqual(tradeIssues(c), [])
})
