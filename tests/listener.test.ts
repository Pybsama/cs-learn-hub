import assert from 'node:assert/strict'
import test from 'node:test'
import {
  type Listener,
  listenerError,
  listenerExample,
  listenerIssues,
  listenerDraft,
  eventsRun,
  listenerCode,
} from '../src/engine/listener'

const a: Listener = {
  kind: 'listener',
  mode: 'wire',
  starter: 'bell click call one',
  sample: 'bell click pass one',
  start: 0,
  fields: [2],
  events: 'BBT',
}
test('immediate invocation happens once at registration while a passed function waits for each match', () => {
  assert.deepEqual(
    eventsRun(a, a.starter).map((r) => r.value),
    [1, 1, 1, 1],
  )
  assert.deepEqual(
    eventsRun(a, a.sample).map((r) => r.value),
    [0, 1, 2, 2],
  )
  assert.match(listenerCode(a, a.starter), /count\(\)\);/)
  assert.match(listenerCode(a, a.sample), /count\);/)
  assert.match(listenerError(a, a.starter) ?? '', /load.*count\(\)/)
  assert.equal(listenerError(a, a.sample), undefined)
  assert.ok(!listenerDraft(a, 'note input pass one'))
  assert.deepEqual(listenerIssues(a), [])
})
test('target, event, operation and intermediary state all matter', () => {
  const b: Listener = {
    ...a,
    starter: 'bell input pass two',
    sample: 'note input pass one',
    events: 'BFTTCTCB',
    fields: [0, 1, 3],
  }
  assert.deepEqual(
    eventsRun(b, b.sample).map((f) => f.value),
    [0, 0, 0, 1, 2, 2, 3, 3, 3],
  )
  assert.match(listenerError(b, 'note change pass one') ?? '', /input.*0.*1/)
  assert.match(listenerError(b, 'note input pass two') ?? '', /input.*2.*1/)
  assert.match(listenerError(b, 'note click pass one') ?? '', /click.*1.*0/)
  assert.equal(listenerError(b, b.sample), undefined)
  assert.ok(listenerIssues({ ...b, events: 'BBB' }).length)
})
test('separate listeners run in registration order even if their results cancel', () => {
  const options = {
    kind: 'listener',
    mode: 'predict',
    starter: 'bell click pass clear',
    extra: 'bell click pass two',
    start: 4,
    events: 'BB',
  } as const
  assert.equal(listenerExample(options), '4 2 2')
  assert.deepEqual(eventsRun(options, options.starter)[1].calls, ['count → 0', 'also → 2'])
  assert.equal(listenerError(options, '4, 2, 2'), undefined)
  assert.match(listenerError(options, '4 0 2') ?? '', /0.*2/)
  assert.ok(listenerError(options, '4 2'))
  assert.ok(!listenerDraft(options, 'x'.repeat(101)))
  assert.equal(listenerExample({ ...options, starter: options.extra, extra: options.starter }), '4 0 0')
})
