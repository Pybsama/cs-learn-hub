import assert from 'node:assert/strict'
import test from 'node:test'
import { type Decision, traceDecision, decisionError, firstDifference } from '../src/engine/decision'

const park: Decision = {
  kind: 'decision',
  mode: 'repair',
  features: ['Rain', 'Wind'],
  leaves: ['Tunnel', 'Kite', 'Garden'],
  rule: '0 4 3',
  starter: '1 4 3',
  sample: '0 4 3',
  probe: [3, 4],
}
test('priority changes a prediction only when both conditions hold', () => {
  const both = traceDecision(park, '0 4 3', [4, 3])
  assert.equal(both.outcome, 'Tunnel')
  assert.deepEqual(both.path, 'Y')
  assert.equal(traceDecision(park, '1 4 3', [4, 3]).outcome, 'Kite')
  assert.equal(traceDecision(park, '0 4 3', [3, 3]).path, 'NY')
  assert.equal(traceDecision(park, '0 4 3', [2, 2]).path, 'NN')
  assert.deepEqual(firstDifference(park, park.starter)?.point, [4, 3])
  assert.match(decisionError(park, park.starter) ?? '', /Rain 4.*Wind 3.*Kite.*Tunnel/)
  assert.equal(decisionError(park, park.sample), undefined)
})
test('a counterexample or a requested outcome can be reached by many different inputs', async () => {
  const { decisionDraft, decisionIssues } = await import('../src/engine/decision')
  const contrast: Decision = {
    ...park,
    mode: 'contrast',
    starter: '2 2',
    second: '1 4 3',
    sample: '4 3',
  }
  assert.match(decisionError(contrast, '2 2') ?? '', /both.*Garden/i)
  for (const answer of ['4 3', '5 6', '6 3']) assert.equal(decisionError(contrast, answer), undefined)
  const find: Decision = {
    ...park,
    mode: 'find',
    starter: '6 0',
    target: 'Kite',
    total: 6,
    sample: '2 4',
  }
  assert.match(decisionError(find, '2 3') ?? '', /total.*6/)
  assert.match(decisionError(find, '4 2') ?? '', /Rain.*4.*Tunnel/)
  assert.equal(decisionError(find, '3 3'), undefined)
  assert.deepEqual(decisionIssues(find), [])
  assert.ok(decisionIssues({ ...find, total: 2 }).length)
  assert.ok(decisionIssues({ ...contrast, second: contrast.rule }).length)
  assert.equal(decisionDraft(find, '0 7'), false)
  assert.equal(decisionDraft({ ...park, fields: [1] }, '0 4 3'), false)
})
test('tracing catches the first wrong decision and never prompts for a skipped node', async () => {
  const { decisionDraft, decisionIssues } = await import('../src/engine/decision')
  const trace: Decision = { ...park, mode: 'predict', starter: '', sample: 'NY' }
  assert.equal(decisionError(trace, 'NY'), undefined)
  assert.match(decisionError(trace, 'Y') ?? '', /Rain.*3.*4/)
  assert.match(decisionError(trace, 'NN') ?? '', /Wind.*4.*3/)
  assert.match(decisionError(trace, 'N') ?? '', /next|second/)
  assert.equal(decisionDraft(trace, 'YN'), false)
  assert.deepEqual(decisionIssues(trace), [])
})
