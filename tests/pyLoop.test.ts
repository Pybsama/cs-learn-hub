import test from 'node:test'
import assert from 'node:assert/strict'
import { type PyLoop, runPyLoop, pyLoopError } from '../src/engine/pyLoop'

const launch: PyLoop = {
  kind: 'pyLoop',
  mode: 'edit',
  body: 'end',
  starter: 'in 5, 0, 2',
  sample: 'out 5, 0, -2',
  output: '5 3 1 go',
}
test('negative steps exclude the stop, equivalent bounds work and indentation determines when go prints', () => {
  const trace = runPyLoop('end', 'out 5, 0, -2')
  assert.equal(trace.output, '5 3 1 go')
  assert.deepEqual(trace.values, [5, 3, 1])
  assert.equal(trace.frames.at(-1)?.line, 2)
  assert.equal(pyLoopError(launch, 'out 5, -1, -2'), undefined)
  assert.equal(runPyLoop('end', 'in 5,0,-2').output, '5 go 3 go 1 go')
  assert.match(pyLoopError(launch, 'in 5,0,-2') ?? '', /indent|inside/i)
  assert.match(pyLoopError(launch, 'out 5,0,2') ?? '', /step|direction/i)
})
test('a running total and a final total differ, even if the loop has no values', () => {
  assert.equal(runPyLoop('sum', 'in 4').output, '0 1 3 6')
  assert.equal(runPyLoop('sum', 'out 4').output, '6')
  assert.equal(runPyLoop('sum', 'out -2').output, '0')
  assert.equal(runPyLoop('end', 'in 4,4').output, '')
  assert.equal(runPyLoop('end', 'out 4,4').output, 'go')
  assert.match(runPyLoop('print', 'out 0,6,0').error ?? '', /zero/)
  for (const arg of ['XY', '1,,2', '1+1', '10000000', '5,2,1,1', '0x10', '01', '1.0'])
    assert.ok(runPyLoop('print', `out ${arg}`).error)
  assert.equal(runPyLoop('print', 'out -24, 24, 1').values.length, 48)
})
test('prediction feedback directs attention to the first printed difference', () => {
  const prediction: PyLoop = {
    ...launch,
    mode: 'predict',
    starter: launch.sample,
    sample: launch.output,
  }
  assert.match(pyLoopError(prediction, '5 3 0 go') ?? '', /print 3.*0.*1/)
  assert.equal(pyLoopError(prediction, '5, 3, 1, go'), undefined)
})
test('an author cannot accidentally publish a sample or starter from a different exercise', async () => {
  const { pyLoopIssues, pyLoopDraft } = await import('../src/engine/pyLoop')
  assert.deepEqual(pyLoopIssues(launch), [])
  assert.ok(pyLoopIssues({ ...launch, output: '5 3 1' }).length)
  assert.ok(pyLoopIssues({ ...launch, mode: 'predict', sample: '5 3 1 go' }).length)
  assert.ok(pyLoopIssues({ ...launch, starter: 'in 0, 3, 0' }).length)
  assert.equal(pyLoopDraft(launch, 'out '), true)
  assert.equal(pyLoopDraft(launch, 'sideways 3'), false)
  assert.equal(pyLoopDraft(launch, `in ${'0'.repeat(20000)}`), false)
})
test('a matching total from the wrong items cannot pass a price loop', () => {
  const receipt: PyLoop = {
    ...launch,
    body: 'sum',
    starter: 'in 2, 8, 2',
    sample: 'out 2, 8, 2',
    output: '12',
    items: [2, 4, 6],
  }
  assert.match(pyLoopError(receipt, 'out 12,13') ?? '', /visit.*2/i)
  assert.equal(pyLoopError(receipt, 'out 2,7,2'), undefined)
})
