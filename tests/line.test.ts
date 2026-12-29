import test from 'node:test'
import assert from 'node:assert/strict'
import { lineError, lineDraft, runLine, type Line } from '../src/engine/line'
const a: Line = {
  kind: 'line',
  arrivals: ['A', 'B', 'C'],
  goal: ['B', 'C', 'A'],
  space: 3,
  load: 2,
  sample: 'stack + + - + - -',
}
test('interleaving pushes and pops differs from draining in reverse', () => {
  assert.equal(lineError(a, a.sample), undefined)
  assert.match(lineError(a, 'queue + + - + - -') ?? '', /A.*B/)
  assert.match(lineError(a, 'stack + + + - - -') ?? '', /C.*B/)
  assert.match(lineError(a, 'queue -') ?? '', /empty/)
  assert.match(lineError(a, 'queue + -') ?? '', /at least 2|first 2/)
  assert.equal(lineDraft(a, 'stack + pick'), false)
  assert.deepEqual(runLine(a, 'stack + + - +').waiting, ['A', 'C'])
})
test('queues may drain in more than one valid order of operations and spare an overflow', () => {
  const b: Line = { ...a, goal: ['A', 'B', 'C'], space: 2, load: 1 }
  assert.equal(lineError(b, 'queue + + - + - -'), undefined)
  assert.equal(lineError(b, 'queue + - + - + -'), undefined)
  assert.match(lineError(b, 'queue + + +') ?? '', /space|capacity/)
  assert.match(lineError(b, 'queue + + - -') ?? '', /C|arrival/)
  assert.equal(runLine(b, 'queue + + - - -').output.length, 2)
})

test('the printer pause changes the schedule and preserves every workable choice of timing', async () => {
  const { queues } = await import('../src/curriculum/structures/queues')
  const { lineIssues } = await import('../src/engine/line')
  const printer = queues.reviews[0].activity
  assert.ok(printer.kind === 'line')
  const previous = 'queue + + - + - + - -'
  for (const start of ['stack + + -', 'stack + + + -']) {
    const message = lineError(printer, start) ?? ''
    assert.match(message, /Gold.*above Blue.*rule/)
    assert.doesNotMatch(message, /timing/)
  }
  assert.match(lineError(a, 'stack + + + -') ?? '', /timing/)
  const wait = runLine(printer, 'queue + + -')
  assert.equal(wait.paused, true)
  assert.deepEqual(wait.output, ['Blue'])
  assert.deepEqual(wait.waiting, ['Gold'])
  const stopped = runLine(printer, previous)
  assert.deepEqual(stopped.output, ['Blue'])
  assert.deepEqual(stopped.waiting, ['Gold', 'Pink'])
  assert.match(stopped.issue, /Move 5.*paused.*Mint/)
  assert.match(lineError(printer, 'queue + + - +') ?? '', /paused.*Mint/)
  assert.equal(runLine(printer, 'queue + + - + +').paused, false)
  const successes = []
  for (const mode of ['queue', 'stack'])
    for (let n = 0; n < 256; n++) {
      const moves = [...n.toString(2).padStart(8, '0')].map((c) => (c === '1' ? '+' : '-'))
      const input = [mode, ...moves].join(' ')
      if (!lineError(printer, input)) successes.push(input)
    }
  assert.deepEqual(successes, ['queue + + - + + - - -', 'queue + + + - + - - -'])
  assert.deepEqual(lineIssues(printer), [])
  for (const pauseAfter of [0, -2, 1.5, 4, 5]) assert.ok(lineIssues({ ...printer, pauseAfter }).length)
  assert.ok(lineIssues({ ...printer, space: 2 }).length)
})

test('rewind returns to the point immediately before the first wrong departure', () => {
  const moves = 'stack + + + - - -'
  const { divergence } = runLine(a, moves)
  assert.deepEqual(divergence, { removal: 1, prefix: 'stack + + +', removed: 'C', expected: 'B' })
  assert.equal(runLine(a, a.sample).divergence, undefined)
  assert.equal(runLine(a, 'stack + + - +').divergence, undefined)
  assert.equal(runLine(a, 'queue + + - + - -').divergence?.prefix, 'queue + +')
  const b = { ...a, load: 1, goal: ['A', 'C', 'B'] }
  const trial = 'queue + - + + - -'
  assert.deepEqual(runLine(b, trial).divergence, {
    removal: 2,
    prefix: 'queue + - + +',
    removed: 'B',
    expected: 'C',
  })
  assert.match(lineError(b, trial) ?? '', /Removal 2.*B.*C/)
  assert.match(lineError(b, 'queue + - + - -') ?? '', /Removal 2/)
})
