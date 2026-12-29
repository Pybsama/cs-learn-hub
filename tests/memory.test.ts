import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryError, runMemory, memoryDraft, type Memory } from '../src/engine/memory'
const cells: Memory = {
  kind: 'memory',
  mode: 'cells',
  start: { x: 3, y: 9, p: 'x', q: 'y' },
  goal: { x: 7, y: 9, q: 'x' },
  commands: ['q = p', '*p = 7', '*q = 7', 'p = &y', '*p = *q'],
  sample: ['q = p', '*q = 7'],
  limit: 3,
}
test('pointer copying shares a destination while a dereference copies one value', () => {
  assert.deepEqual(runMemory(cells, 'q = p | *q = 7').cells, { x: 7, y: 9, p: 'x', q: 'x' })
  assert.deepEqual(runMemory(cells, '*p = *q | *q = 7').cells, { x: 9, y: 7, p: 'x', q: 'y' })
  assert.equal(memoryError(cells, '*p = 7 | q = p'), undefined)
  assert.match(memoryError(cells, 'p = &y | *p = 7') ?? '', /x|y/)
  assert.equal(memoryDraft(cells, 'p = &z'), false)
  assert.equal(memoryDraft(cells, 'q = p | q = p | q = p | q = p'), false)
})

const heap: Memory = {
  kind: 'memory',
  mode: 'heap',
  expect: ['HI', 'BI'],
  commands: [
    'p = malloc(2)',
    'p = malloc(3)',
    'q = malloc(3)',
    'put(p, "HI")',
    'q = p',
    'copy(q, p)',
    "q[0] = 'B'",
    'print(p)',
    'print(q)',
    'free(p)',
    'free(q)',
  ],
  sample: [
    'p = malloc(3)',
    'put(p, "HI")',
    'q = malloc(3)',
    'copy(q, p)',
    "q[0] = 'B'",
    'print(p)',
    'print(q)',
    'free(p)',
    'free(q)',
  ],
  limit: 10,
}
const ready = 'p = malloc(3) | put(p, "HI") | q = p'
test('a deep copy can change independently, an alias loses its lifetime, and the original needs storage for its terminator', () => {
  const state = runMemory(heap, heap.sample.join(' | '))
  assert.deepEqual(state.output, ['HI', 'BI'])
  assert.equal(memoryError(heap, heap.sample.join(' | ')), undefined)
  assert.deepEqual(runMemory(heap, `${ready} | q[0] = 'B' | print(p)`).output, ['BI'])
  assert.match(memoryError(heap, `${ready} | free(p) | print(q)`) ?? '', /Step 5.*released/)
  assert.match(memoryError(heap, `${ready} | free(q) | free(p)`) ?? '', /Step 5.*already/)
  assert.match(memoryError(heap, 'p = malloc(2) | put(p, "HI")') ?? '', /3 bytes/)
  assert.match(memoryError(heap, 'q = malloc(3) | print(q)') ?? '', /initial|written/)
  assert.match(memoryError(heap, heap.sample.slice(0, -1).join(' | ')) ?? '', /still|free/)
  assert.match(memoryError(heap, 'p = malloc(3) | p = malloc(2)') ?? '', /lose|lost/)
})
test('a request for independent labels cannot be met by reusing one block and printing early', () => {
  const both: Memory = { ...heap, mode: 'heap', expect: ['HI', 'BI'], together: ['HI', 'BI'] }
  const shortcut = `${ready} | print(p) | q[0] = 'B' | print(q) | free(q)`
  assert.equal(memoryError(heap, shortcut), undefined)
  assert.match(memoryError(both, shortcut) ?? '', /separate|same time/)
  assert.equal(memoryError(both, heap.sample.join(' | ')), undefined)
})
