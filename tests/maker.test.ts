import test from 'node:test'
import assert from 'node:assert/strict'
import { deck } from '../src/engine/studio/device'
import {
  type Maker,
  makerStart,
  makerError,
  makerIssues,
  makerDraft,
  makerExample,
  withRules,
} from '../src/engine/maker'
const play: Maker = {
  kind: 'maker',
  mode: 'play',
  device: deck[0],
  limit: 5,
  end: 2,
  visit: 2,
  sample: 'AAAB',
}
test('a project can ask a learner to reach a state, then come back', () => {
  assert.match(makerError(play, 'AA') ?? '', /screen 2/i)
  assert.equal(makerError(play, 'AAAB'), undefined)
  assert.equal(makerError(play, 'BAAAB'), undefined)
  assert.ok(makerError(play, 'AAAAAB'))
  assert.deepEqual(makerIssues(play), [])
})
const tune: Maker = {
  kind: 'maker',
  mode: 'fix',
  device: deck[0],
  fields: [1, 3, 4],
  cases: [
    ['A', 2, 1],
    ['AA', 4, 2],
    ['AAB', 3, 1],
    ['AAA', 6, 2],
  ],
  sample: '0 plus2 minus atLeast 4 stop',
}
test('rule changes are bounded to available inputs and verified against multiple cases', () => {
  assert.equal(makerStart(tune), '0 plus minus atLeast 3 stop')
  assert.equal(withRules(tune.device, tune.sample).ops[0], 'plus2')
  assert.match(makerError(tune, makerStart(tune)) ?? '', /A.*1.*2/)
  assert.match(makerError(tune, '0 plus2 minus atLeast 3 stop') ?? '', /AAB.*screen 2.*screen 1/i)
  assert.ok(makerError(tune, '0 plus2 minus equal 4 stop'))
  assert.equal(makerError(tune, tune.sample), undefined)
  assert.ok(!makerDraft(tune, '0 plus2 minus atLeast 4 wrap'))
  assert.deepEqual(makerIssues(tune), [])
  assert.ok(
    makerIssues({
      ...tune,
      cases: [
        ['A', 2, 1],
        ['A', 2, 2],
      ],
    }).length,
  )
})
test('forecast includes screens on consecutive actions, with a fresh start between tests', () => {
  const forecast: Maker = {
    kind: 'maker',
    mode: 'forecast',
    device: deck[2],
    inputs: ['AA', 'AB', 'AAA'],
  }
  assert.equal(makerExample(forecast), '2 1 1')
  assert.equal(makerError(forecast, '2, 1, 1'), undefined)
  assert.match(makerError(forecast, '2 2 1') ?? '', /AB/)
  assert.ok(makerError(forecast, '2 1 1 1'))
  assert.ok(!makerDraft(forecast, '1'.repeat(101)))
  assert.deepEqual(makerIssues(forecast), [])
})
