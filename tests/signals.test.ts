import assert from 'node:assert/strict'
import test from 'node:test'
import { check, initialAnswer } from '../src/engine/check'
import { binary } from '../src/curriculum/signals'

test('the first wrong switch matters more than a generic score', () => {
  const task = binary.steps[0]
  assert.equal(initialAnswer(task), '0000')
  const short = check(task, '1100')
  assert.equal(short.ok, false)
  assert.match(short.message, /12/)
  assert.match(short.message, /1 more/)
  const extra = check(task, '1111')
  assert.match(extra.message, /2 too many/)
  assert.equal(check(task, '1101').ok, true)
  assert.equal(check(task, '013').ok, false)
})

test('going from seven to eight and reading a wider rain gauge require different reasoning', () => {
  const [, carry, rain] = binary.steps
  assert.equal(initialAnswer(carry), '0111')
  assert.match(check(carry, '1111').message, /smaller|7 too many/)
  assert.ok(check(carry, '1000').ok)
  assert.match(check(rain, '3').message, /count|lights|places/i)
  assert.match(check(rain, '6').message, /16/)
  assert.ok(check(rain, '22').ok)
  for (const input of ['', '-1', '2.2', '22n', '0x16', '10110'])
    assert.equal(check(rain, input).ok, false)
  assert.equal(new Set(binary.reviews.map((r) => r.id)).size >= 4, true)
})

test('a battery constraint accepts every valid construction and diagnoses either broken rule', () => {
  const task = binary.reviews.find((candidate) => candidate.id === 'battery')
  assert.ok(task)
  const winners = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, '0')).filter(
    (attempt) => check(task, attempt).ok,
  )
  assert.deepEqual(winners, ['1001', '1010', '1100'])
  assert.match(check(task, '0110').message, /at least 9/)
  assert.match(check(task, '1101').message, /3 lights/)
})

test('double a load, infer a covered lamp and repair a reading with one changed switch', () => {
  const task = (id: string) => {
    const task = binary.reviews.find((t) => t.id === id)
    assert.ok(task)
    return task
  }
  const cargo = task('cargo')
  assert.equal(initialAnswer(cargo), '01100')
  assert.equal(check(cargo, '11000').ok, true)
  assert.equal(check(cargo, '00110').ok, false)
  const altitude = task('altitude')
  assert.match(check(altitude, '18').message, /hidden|covered/)
  assert.equal(check(altitude, '26').ok, true)
  assert.equal(check(altitude, '8').ok, false)
  const ice = task('ice')
  assert.equal(initialAnswer(ice), '0010')
  const answers = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, '0'))
  assert.deepEqual(
    answers.filter((v) => check(ice, v).ok),
    ['0110', '1010'],
  )
  assert.match(check(ice, '0101').message, /3 switches/)
  assert.match(check(ice, '0011').message, /3.*5/)
})

test('a covered light must have one possible value consistent with the clue', async () => {
  const { auditCourse } = await import('../src/engine/author')
  const { concepts } = await import('../src/curriculum/catalogue')
  const draft = structuredClone(binary)
  const a = draft.reviews.find((t) => t.id === 'altitude')?.activity
  assert.ok(a?.kind === 'read' && a.cover)
  a.cover.above = 10
  assert.match(auditCourse(concepts, [draft]).join('\n'), /covered lamp/)
  a.cover.above = 26
  assert.match(auditCourse(concepts, [draft]).join('\n'), /covered lamp/)
})

test('a second setting costs either lit lamps or changes from the initial pattern', async () => {
  const { inspectSignal } = await import('../src/engine/signal')
  const patterns = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, '0'))
  for (const id of ['battery', 'ice']) {
    const task = binary.reviews.find((t) => t.id === id)
    assert.ok(task && task.activity.kind === 'switches')
    const { target, start } = task.activity
    assert.ok(typeof target !== 'number')
    const cost = (s: string) =>
      [...s].filter((v, i) => (id === 'ice' ? v !== start[i] : v === '1')).length
    for (const bits of patterns) {
      const trial = inspectSignal(target, start, bits)
      assert.equal(trial.value, Number.parseInt(bits, 2))
      assert.equal(trial.count, cost(bits))
      assert.equal(trial.works, check(task, bits).ok, bits)
      assert.deepEqual(
        trial.peers.map((p) => p.bits),
        patterns.filter((p) => cost(p) === cost(bits)),
      )
      for (const p of trial.peers) {
        const value = Number.parseInt(p.bits, 2)
        assert.equal(p.value, value)
        assert.equal(p.fits, id === 'battery' ? value >= 9 : value >= 5 && value <= 10)
      }
    }
  }
})

test('a short counter reports when the lit switches must be traded for a larger place', () => {
  const [beacon, carry] = binary.steps
  const seven = check(carry, '0111')
  assert.match(seven.message, /1 more/)
  assert.match(seven.message, /1 switch is already on/)
  assert.match(seven.message, /carry/i)
  assert.match(check(beacon, '1011').message, /2 switch is already on/)
  for (const task of [beacon, carry, ...binary.reviews]) {
    const a = task.activity
    if (a.kind !== 'switches' || typeof a.target !== 'number') continue
    for (let n = 0; n < 2 ** a.start.length; n++) {
      const bits = n.toString(2).padStart(a.start.length, '0')
      const feedback = check(task, bits)
      if (n === a.target) {
        assert.ok(feedback.ok)
        continue
      }
      const target = a.target.toString(2).padStart(bits.length, '0')
      const remove = [...bits].some((d, i) => d === '1' && target[i] === '0')
      const add = [...bits].some((d, i) => d === '0' && target[i] === '1')
      assert.equal(feedback.ok, false)
      assert.equal(/\boff\b/.test(feedback.message), remove, `${task.id} ${bits}`)
      assert.equal(/\bon\b/.test(feedback.message), add, `${task.id} ${bits}`)
    }
  }
})
