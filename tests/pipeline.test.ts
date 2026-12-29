import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Pipeline,
  trail,
  pipelineError,
  pipelineIssues,
  pipelineDraft,
  pipelineExample,
  stages,
} from '../src/engine/pipeline'
const a: Pipeline = {
  kind: 'pipeline',
  mode: 'expose',
  fault: 'strict',
  unit: 'seats',
  labels: ['Port', 'Hill', 'Park', 'Bay'],
  stock: [1, 0, 2, 4],
  initial: '00 3',
  sample: '10 2 allow Yes',
}
test('a counterexample has to cross the boundary and identify the first observable difference', () => {
  assert.match(pipelineError(a, '10 1 allow Yes') ?? '', /agree/)
  assert.match(pipelineError(a, '10 2 shown 0') ?? '', /earlier|before/i)
  assert.match(pipelineError(a, '10 2 read 2') ?? '', /agrees/)
  assert.match(pipelineError(a, '10 2 allow No') ?? '', /Yes/)
  assert.equal(pipelineError(a, '10 2 allow yes'), undefined)
  assert.equal(pipelineError(a, '00 1 allow Yes'), undefined)
  assert.equal(pipelineError(a, '11 4 allow Yes'), undefined)
  assert.deepEqual(pipelineIssues(a), [])
  assert.ok(!pipelineDraft(a, '00 9 read 1'))
})
test('a stale screen and a missed write look identical until you inspect the stored value', () => {
  const stale: Pipeline = {
    ...a,
    mode: 'diagnose',
    fault: 'stale',
    limit: 7,
    initial: '01 3',
    sample: '01 3 shown 3',
  }
  const lost: Pipeline = { ...stale, fault: 'lost', sample: '01 3 stored 3' }
  assert.equal(trail(stale, '01 3').actual.shown, trail(lost, '01 3').actual.shown)
  assert.equal(trail(stale, '01 3').actual.stored, '3')
  assert.equal(trail(lost, '01 3').actual.stored, '0')
  assert.ok(!pipelineDraft(stale, '10 3 shown 5'))
  assert.equal(pipelineError(stale, pipelineExample(stale)), undefined)
  assert.equal(pipelineError(lost, pipelineExample(lost)), undefined)
})
test('exhaust every address and quantity for both taking stock and filling up', () => {
  for (const limit of [undefined, 5]) {
    for (const fault of ['reverse', 'next', 'strict', 'single', 'lost', 'stale'] as const) {
      const b: Pipeline = { ...a, limit, fault }
      let found = 0
      for (let slot = 0; slot < 4; slot++)
        for (let n = 1; n <= 4; n++) {
          const signal = slot.toString(2).padStart(2, '0')
          const { expected, actual, first } = trail(b, `${signal} ${n}`)
          const count: number = a.stock[slot]
          const left: number = limit !== undefined ? count + n : count - n
          const ok: boolean = left >= 0 && left <= (limit ?? 4)
          assert.equal(expected.shown, String(ok ? left : count))
          assert.equal(
            first,
            stages.find((s) => expected[s] !== actual[s]),
          )
          if (first) {
            found++
            assert.equal(pipelineError(b, `${signal} ${n} ${first} ${expected[first]}`), undefined)
          }
        }
      assert.ok(found > 0, fault)
    }
  }
})
test('a healthy run distinguishes an accepted action from a refusal with the same total', () => {
  const b: Pipeline = { ...a, mode: 'reach', fault: 'none', goal: { slot: 3, after: 2 }, sample: '11 2' }
  assert.match(pipelineError(b, '10 3') ?? '', /Bay/)
  assert.equal(pipelineError(b, '11 2'), undefined)
  const c: Pipeline = { ...a, mode: 'forecast', fault: 'none', initial: '01 3' }
  assert.equal(pipelineExample(c), '1 0 No 0 0 0')
  assert.equal(pipelineError(c, '1, 0, no, 0, 0, 0'), undefined)
  assert.match(pipelineError(c, '1 0 Yes -3 -3 -3') ?? '', /No/)
})
