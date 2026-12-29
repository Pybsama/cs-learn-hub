import assert from 'node:assert/strict'
import test from 'node:test'
import { calculate, scalar } from '../src/engine/code/expression'

const vars = new Map([
  ['cargo', scalar(7)],
  ['boxes', scalar(2)],
])
test('evaluate just the numeric expression, retaining the type at each division', () => {
  assert.deepEqual(calculate('cargo / boxes', vars), { type: 'int', value: 3 })
  assert.deepEqual(calculate('cargo / 2.0', vars), { type: 'double', value: 3.5 })
  assert.deepEqual(calculate('(double) (cargo / boxes)', vars), { type: 'double', value: 3 })
  assert.equal(calculate('cargo + boxes * 4', vars).value, 15)
  assert.equal(calculate('(cargo + boxes) * 4', vars).value, 36)
  assert.equal(calculate('-7 % 2', vars).value, -1)
  assert.equal(calculate('-7 / 2', vars).value, -3)
  assert.throws(() => calculate('cargo / 0', vars), /zero/)
  assert.throws(() => calculate('7.0 % 2', vars), /integers/)
})

test('conditions short-circuit, respect precedence and reject unsafe or unsupported syntax', () => {
  assert.equal(calculate('cargo >= 7 && boxes < 3', vars).value, 1)
  assert.equal(calculate('cargo != 7 || boxes == 2 && !0', vars).value, 1)
  assert.equal(calculate('0 && (cargo / 0)', vars).value, 0)
  assert.equal(calculate('1 || (cargo / 0)', vars).value, 1)
  assert.throws(() => calculate('cargo = 7', vars), /==/)
  assert.throws(() => calculate('2147483647 + 1', vars), /32-bit/)
  for (const incorrect of [
    '',
    'cargo /',
    '(2 + 3',
    '(2 + 3))',
    'foo(4)',
    ';',
    '0x10',
    '__proto__',
    '2..5',
    '-'.repeat(400),
    'console.log(42)',
    '0 && missing',
  ])
    assert.throws(() => calculate(incorrect, vars), incorrect)
})

test('calls receive evaluated arguments and do not mutate the caller', () => {
  const fn = new Map([
    [
      'twice',
      { params: 1, type: 'int' as const, run: ([x]: { value: number }[]) => scalar(2 * x.value) },
    ],
  ])
  assert.equal(calculate('twice(cargo - twice(boxes))', vars, fn).value, 6)
  assert.equal(vars.get('cargo')?.value, 7)
  assert.throws(() => calculate('twice(cargo, boxes)', vars, fn), /expects 1/)
})

test('short-circuited casts and negation still parse without performing unsafe conversions', () => {
  const vars = new Map([['low', scalar(-2147483648)]])
  assert.equal(calculate('1 || (int) 3000000000.0', vars).value, 1)
  assert.equal(calculate('0 && -low', vars).value, 0)
  assert.throws(() => calculate('0 || (int) 3000000000.0', vars), /32-bit/)
  assert.throws(() => calculate('1 && -low', vars), /32-bit/)
  assert.throws(() => calculate('1 || ((double) low % 2)', vars), /integers/)
  assert.throws(() => calculate('1 || (int) typo', vars), /typo/)
})
