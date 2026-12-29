import test from 'node:test'
import assert from 'node:assert/strict'
import { drawRule, targets, starters, compareRule } from '../src/engine/code/pattern'
import { emptyBook } from '../src/progress/book'
import { foundations } from '../src/curriculum/foundations'
import { actions, lessons } from '../src/curriculum'

test('one rule covers 25 points in row order and the selected pixel has a reversible calculation', () => {
  const diagonal = drawRule('x == y')
  assert.equal(diagonal.bits, '1000001000001000001000001')
  assert.equal(diagonal.cells.length, 25)
  assert.deepEqual(diagonal.cells[7], { x: 2, y: 1, value: 0, steps: ['2 == 1 → 0'] })
  assert.equal(drawRule('x - y').bits, '0111110111110111110111110')
  const division = drawRule('x / 2 == y')
  assert.deepEqual(division.cells[7].steps, ['2 / 2 → 1', '1 == 1 → 1'])
  assert.equal(division.cells[7].value, 1)
  assert.deepEqual(drawRule('!(x < y)').cells[7].steps, ['2 < 1 → 0', '!0 → 1'])
  assert.equal(drawRule('0.5').bits, '1'.repeat(25))
})

test('the trace keeps integer and floating division distinct and separates two minus signs', () => {
  assert.deepEqual(drawRule('x / 2').cells[1].steps, ['1 / 2 → 0'])
  assert.deepEqual(drawRule('(double)x / 2').cells[1].steps, ['(double) 1 → 1.0', '1.0 / 2 → 0.5'])
  assert.deepEqual(drawRule('-(-x)').cells[1].steps, ['-1 → -1', '-(-1) → 1'])
  assert.deepEqual(drawRule('-0.0 == y').cells[1].steps, ['-0.0 → -0.0', '-0.0 == 0 → 1'])
})

test('one faulty column stays inspectable and cannot be exported, while a guard skips division by zero', () => {
  const broken = drawRule('y / x')
  assert.equal(broken.bits, undefined)
  assert.equal(broken.cells.filter((cell) => cell.error).length, 5)
  assert.match(broken.cells[5].error ?? '', /zero/)
  assert.deepEqual(broken.cells[5].steps, ['1 / 0 → stopped'])
  assert.deepEqual(drawRule('3 % (x - 2)').cells[2].steps, ['2 - 2 → 0', '3 % 0 → stopped'])
  assert.equal(broken.cells[6].value, 1)
  const guarded = drawRule('x != 0 && y / x')
  assert.equal(guarded.bits?.length, 25)
  assert.match(guarded.cells[0].steps.at(-1) ?? '', /skipped/i)
  assert.equal(guarded.cells[0].value, 0)
  assert.match(drawRule('   ').cells[0].error ?? '', /rule/)
  for (const input of [
    '',
    'x = y',
    'mist',
    'x++',
    'x();',
    'document.cookie',
    `${'1+'.repeat(40)}0`,
    '1'.repeat(101),
  ])
    assert.ok(drawRule(input).cells.every((cell) => cell.error))
})

test('optional patterns are solved by behaviour and include an independently checked alternative', () => {
  for (const t of targets) {
    assert.ok(/^[01]{25}$/.test(t.bits))
    assert.equal(drawRule(t.solution).bits, t.bits)
    assert.ok(t.hint && t.guide)
    for (const start of starters) assert.notEqual(drawRule(start.rule).bits, t.bits)
  }
  assert.ok(starters.every((s) => drawRule(s.rule).bits))
  const cross = targets.find((t) => t.id === 'cross')
  assert.ok(cross)
  const start = drawRule('x == y')
  assert.deepEqual(compareRule(start, cross.bits), [4, 8, 16, 20])
  assert.deepEqual(compareRule(drawRule('4 - y == x || y == x'), cross.bits), [])
  assert.equal(compareRule(drawRule('y/x'), cross.bits).length >= 5, true)
})

test('the pattern and one kept version survive both catalogues including an unfinished expression', () => {
  const book = { ...emptyBook(), pattern: { rule: 'x == ', kept: 'x == y', goal: 'cross' } }
  const raw = JSON.stringify(book)
  assert.deepEqual(actions.parseBook(raw, lessons), book)
  assert.deepEqual(foundations.actions.parseBook(raw, foundations.lessons), book)
  assert.deepEqual(actions.parseBook(JSON.stringify(emptyBook()), lessons), emptyBook())
  for (const pattern of [
    null,
    {},
    'text',
    { rule: 42 },
    { rule: 'x', kept: [] },
    { rule: 'x'.repeat(101) },
    { rule: 'x', goal: 'big' },
    { rule: 'x\n==' },
  ]) {
    assert.throws(() => actions.parseBook(JSON.stringify({ ...book, pattern }), lessons))
  }
})
