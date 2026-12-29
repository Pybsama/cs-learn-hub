import assert from 'node:assert/strict'
import test from 'node:test'
import {
  type Machine,
  actions,
  deck,
  runMachine,
  step,
  showState,
  validMachine,
  changePixel,
  swapBoard,
  codeForMachine,
} from '../src/engine/studio/device'
const base = deck[0]
test('a signal triggers one operation, then the output tests the new value', () => {
  const m: Machine = {
    ...base,
    start: 1,
    ops: ['plus2', 'minus'],
    gate: 'atLeast',
    target: 4,
    edge: 'stop',
  }
  assert.deepEqual(
    runMachine(m, 'AABBB').map((s) => s.value),
    [1, 3, 5, 4, 3, 2],
  )
  assert.deepEqual(
    runMachine(m, 'AABBB').map((s) => s.active),
    [false, false, true, true, false, false],
  )
  assert.equal(runMachine(m, 'AABBB')[2].message, m.messages[1])
  assert.equal(runMachine(m, 'AABBB')[3].picture, m.pictures[1])
  assert.equal(step(m, 0, 'B'), 0)
  assert.equal(step(m, 9, 'A'), 9)
  assert.equal(step({ ...m, edge: 'wrap' }, 9, 'A'), 1)
  assert.equal(step({ ...m, edge: 'wrap' }, 0, 'B'), 9)
  assert.deepEqual(
    runMachine({ ...m, ops: ['twice', 'reset'] }, 'AAAB').map((f) => f.value),
    [1, 2, 4, 8, 1],
  )
  assert.match(codeForMachine(m), /n >= 4/)
})
test('all built-in operations stay within ten states, including negative wraps and exact equality', () => {
  for (const op of actions)
    for (const edge of ['stop', 'wrap'] as const)
      for (let n = 0; n <= 9; n++) {
        const m: Machine = { ...base, ops: [op, op], edge }
        const next = step(m, n, 'A')
        assert.ok(Number.isInteger(next) && next >= 0 && next <= 9)
        assert.equal(next, step(m, n, 'B'))
      }
  for (let n = 0; n <= 9; n++) {
    assert.equal(showState({ ...base, gate: 'odd' }, n).active, n % 2 === 1)
    assert.equal(showState({ ...base, gate: 'equal', target: 3 }, n).active, n === 3)
    assert.equal(showState({ ...base, gate: 'below', target: 3 }, n).active, n < 3)
  }
})
test('pixel edits on either image are reversible and cannot leak across frames', () => {
  const m = changePixel(base, 0, 0, base.pictures[0][0] === '1' ? '2' : '1')
  assert.notEqual(m.pictures[0], base.pictures[0])
  assert.equal(m.pictures[1], base.pictures[1])
  assert.deepEqual(changePixel(m, 0, 0, base.pictures[0][0]), base)
  assert.deepEqual(swapBoard(swapBoard(m)), m)
  assert.deepEqual(changePixel(base, 1, 64, '1'), base)
  assert.deepEqual(changePixel(base, 1, 5, '9'), base)
})
test('machine input is bounded structured data, allowing unfinished custom labels', () => {
  assert.ok(deck.length >= 3)
  for (const m of deck) assert.ok(validMachine(m))
  for (const prop of [
    { pictures: ['1', '2'] },
    { theme: 'chrome' },
    { title: 'a'.repeat(51) },
    { ops: ['plus', 'more'] },
    { edge: 2 },
    { target: -1 },
    { buttons: ['a', 'b', 'c'] },
    { messages: [null, {}] },
    { instructions: 'custom' },
  ])
    assert.ok(!validMachine({ ...base, ...prop }))
  assert.ok(validMachine({ ...base, title: '', buttons: ['', ''] }))
  assert.ok(!validMachine(null))
})
