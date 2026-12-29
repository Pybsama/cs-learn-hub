import assert from 'node:assert/strict'
import test from 'node:test'
import { pixels } from '../src/curriculum/pixels'
import { check, initialAnswer } from '../src/engine/check'
import { auditCourse, example } from '../src/engine/author'
import { concepts } from '../src/curriculum/catalogue'
import { lessons, actions } from '../src/curriculum'
import { emptyBook } from '../src/progress/book'
import { printed } from '../src/engine/representations'

test('painting and reading rows respect ordering, polarity and leading zeros', () => {
  const [sign, negative, row] = pixels.steps
  assert.equal(initialAnswer(sign), '000000000')
  assert.ok(check(sign, '010111010').ok)
  assert.match(check(sign, '010101010').message, /row 2, column 2/i)
  assert.equal(check(negative, '1001011001101001').ok, false)
  assert.ok(check(negative, '0110100110010110').ok)
  assert.ok(check(row, '00111').ok)
  assert.equal(check(row, '111').ok, false)
  assert.match(check(row, '11100').message, /other direction/)
  assert.match(check(row, '11111').message, /column 1/i)
  assert.equal(check(row, '01110').ok, false)
})

test('a reversed scanner starts at the right edge and reports physical column numbers', () => {
  const frame = pixels.reviews[2]
  assert.equal(example(frame), '00110')
  assert.ok(check(frame, '00110').ok)
  assert.match(check(frame, '01100').message, /other direction/)
  assert.match(check(frame, '10110').message, /Row 3, column 5 is lit/)
  assert.match(check(frame, '00010').message, /column 3 is dark/)
  assert.match(frame.hints[2], /00110/)
})

test('two passes turn at the edge, and the second row has its own direction', () => {
  const ribbon = pixels.reviews[3]
  assert.ok(ribbon.activity.kind === 'pixel')
  assert.equal(example(ribbon), '11001110')
  assert.ok(check(ribbon, '11001110').ok)
  assert.match(check(ribbon, '1100').message, /two rows|second row/i)
  assert.match(check(ribbon, '11000111').message, /other direction/)
  assert.match(check(ribbon, '11000111').message, /Row 3, column 4/)
  assert.match(check(ribbon, '11001111').message, /Row 3, column 1/)
  assert.match(ribbon.hints[2], /11001110/)
  for (let n = 0; n < 256; n++) {
    const bits = n.toString(2).padStart(8, '0')
    assert.equal(check(ribbon, bits).ok, bits === '11001110', bits)
    assert.deepEqual(printed(ribbon.activity, bits), [
      { row: 1, lights: bits.slice(0, 4) },
      { row: 2, lights: bits[7] + bits[6] + bits[5] + bits[4] },
    ])
  }
  assert.deepEqual(printed(ribbon.activity, '1100'), [])
  assert.deepEqual(printed(ribbon.activity, '1100x110'), [])
})

test('the preview applies the direction and light rule independently', () => {
  const frame = pixels.reviews[2].activity
  assert.ok(frame.kind === 'pixel')
  for (let n = 0; n < 32; n++) {
    const bits = n.toString(2).padStart(5, '0')
    const lights = Array.from({ length: 5 }, (_, i) => (((n >> i) & 1) === 0 ? '1' : '0')).join('')
    assert.deepEqual(printed(frame, bits), [{ row: 2, lights }])
    assert.equal(check(pixels.reviews[2], bits).ok, lights === '10011')
  }
})

test('author checks reject impossible passes and directions attached to a paint task', () => {
  for (const [id, scan, row] of [
    ['patch', 'turn', 4],
    ['sign', 'reverse', 0],
    ['patch', 'other', 0],
  ] as const) {
    const altered = structuredClone(lessons)
    const picture = altered.find((l) => l.id === 'pixels')?.steps.find((t) => t.id === id)
    assert.ok(picture)
    Object.assign(picture.activity, { scan, row })
    assert.ok(auditCourse(concepts, altered).some((s) => s.includes(id) && s.includes('scan')))
  }
})

test('prior heart, frame and face answers are archived before changing direction or picture', () => {
  for (const [id, answer] of [
    ['patch', '01110'],
    ['frame', '01110'],
    ['smile', '10001'],
  ]) {
    const field = id === 'patch' ? 'runs' : 'reviews'
    const saved = {
      ...actions.currentRun(emptyBook(), pixels),
      taskId: id,
      version: 1,
      answer,
      updated: 42,
    }
    const next = actions.upgrade({ ...emptyBook(), [field]: { pixels: saved } }, [pixels])
    assert.deepEqual(next.archived, [saved])
    const start = next[field]?.pixels
    assert.ok(start)
    assert.equal(start.answer, '')
    assert.equal(start.version, 2)
    assert.equal(start.taskId, id)
  }
})

test('spacing in the printer input changes neither the image nor the physical error location', () => {
  for (const task of [...pixels.steps, ...pixels.reviews]) {
    const a = task.activity
    if (a.kind !== 'pixel' || a.mode !== 'row') continue
    const answer = example(task)
    for (let i = 1; i < answer.length; i++) {
      const spaced = `${answer.slice(0, i)} ${answer.slice(i)}`
      assert.ok(check(task, spaced).ok)
      assert.deepEqual(printed(a, spaced), printed(a, answer))
      const wrong = [...answer].with(i, answer[i] === '1' ? '0' : '1')
      assert.deepEqual(check(task, wrong.join(' ')), check(task, wrong.join('')))
      assert.deepEqual(printed(a, wrong.join(' ')), printed(a, wrong.join('')))
    }
    assert.equal(check(task, `${answer.slice(0, 1)}?${answer.slice(1)}`).ok, false)
    assert.equal(check(task, answer.slice(1)).ok, false)
  }
})
