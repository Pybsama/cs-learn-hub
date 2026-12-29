import test from 'node:test'
import assert from 'node:assert/strict'
import { type PyInput, runPyInput, pyInputError } from '../src/engine/pyInput'

const tickets: PyInput = {
  kind: 'pyInput',
  mode: 'edit',
  action: 'double',
  starter: 'raw none any',
  sample: 'int ValueError small',
  cases: [
    ['2', '4'],
    ['y', 'retry'],
    ['0', 'range'],
    ['-3', 'range'],
    ['4', '8'],
    ['5', 'range'],
  ],
}
test('text repetition, conversion and a rejected quantity have distinct traces', () => {
  assert.equal(runPyInput('double', tickets.starter, '02').output, '0202')
  assert.equal(runPyInput('double', tickets.sample, '02').output, '4')
  assert.equal(runPyInput('double', tickets.sample, '5').output, 'range')
  assert.equal(runPyInput('double', tickets.sample, '-1').output, 'range')
  const invalid = runPyInput('double', tickets.sample, '')
  assert.equal(invalid.output, 'retry')
  assert.equal(invalid.fault, undefined)
  assert.match(invalid.frames.at(-2)?.note ?? '', /ValueError/)
  assert.equal(runPyInput('double', 'int TypeError small', '3.0').fault, 'ValueError')
  assert.equal(runPyInput('next', 'raw none any', '2').fault, 'TypeError')
  assert.equal(runPyInput('next', 'raw TypeError any', '2').output, 'retry')
  assert.equal(pyInputError(tickets, tickets.sample), undefined)
  assert.match(pyInputError(tickets, tickets.starter) ?? '', /22.*text/i)
  assert.match(pyInputError(tickets, 'int none any') ?? '', /y.*ValueError/)
  assert.match(pyInputError(tickets, 'int ValueError any') ?? '', /0.*range/i)
  assert.match(pyInputError(tickets, 'int ValueError positive') ?? '', /5.*range/i)
})
test('the sandbox handles spacing, internal digit separators and malformed cases', () => {
  for (const s of ['  +007  ', '7', '0_7'])
    assert.equal(runPyInput('next', 'int none any', s).output, '8')
  for (const s of ['7.0', '7_', '_7', '7__0', '3 4', '0x10', '', '--2'])
    assert.equal(runPyInput('next', 'int none any', s).fault, 'ValueError')
  assert.ok(runPyInput('next', 'int none any', '1234567890123').fault)
  assert.equal(runPyInput('echo', 'raw none any', '007').output, '007')
})
test('author checks enforce the visible controls and a real case for each target', async () => {
  const { pyInputDraft, pyInputIssues } = await import('../src/engine/pyInput')
  assert.deepEqual(pyInputIssues(tickets), [])
  assert.ok(pyInputIssues({ ...tickets, cases: [] }).length)
  assert.ok(pyInputIssues({ ...tickets, cases: [['3', '7']] }).length)
  assert.ok(pyInputIssues({ ...tickets, fields: [1] }).length)
  assert.equal(pyInputDraft(tickets, 'raw none sideways'), false)
  assert.equal(pyInputDraft({ ...tickets, fields: [0] }, 'raw ValueError any'), false)
  assert.equal(pyInputDraft({ ...tickets, fields: [0] }, 'int none any'), true)
})
