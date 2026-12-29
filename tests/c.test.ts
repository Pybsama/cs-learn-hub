import assert from 'node:assert/strict'
import test from 'node:test'
import { runC } from '../src/engine/code/machine'

test('a line trace records the value at assignment, not a live link to the source', () => {
  const code = 'int boats = $n;\nint copy = boats;\nboats = ?;\nprintf("%d", copy);'
  const result = runC(code, { n: 5 }, 'boats + 2')
  assert.equal(result.output, '5')
  assert.equal(result.error, undefined)
  assert.deepEqual(result.frames[1].locals, { boats: 5, copy: 5 })
  assert.deepEqual(result.frames[2].locals, { boats: 7, copy: 5 })
  assert.equal(result.frames[3].line, 3)
  assert.match(runC(code, { n: 5 }, 'boats; printf("hi")').error ?? '', /expression/)
  assert.match(runC(code, { n: 5 }, 'ships + 1').error ?? '', /ships/)
})

test('branch and loop traces show bounds checks and stop non-terminating conditions', () => {
  const loop =
    'int end = $n;\nfor (int i = 0; ?; i++) {\n  if (i % 2 == 0) {\n    printf("%d ", i);\n  } else {\n    printf("%d ", -i);\n  }\n}'
  const trace = runC(loop, { n: 4 }, 'i < end')
  assert.equal(trace.output, '0 -1 2 -3')
  assert.deepEqual(
    trace.frames.filter((f) => f.line === 2).map((f) => f.locals.i),
    [0, 1, 2, 3],
  )
  assert.equal(runC(loop, { n: 0 }, 'i < end').output, '')
  assert.match(runC(loop, { n: 4 }, '1').error ?? '', /120 steps/)
  assert.equal(runC('double mean = ?;\nprintf("%.2f", mean);', {}, '(double) 7 / 2').output, '3.50')
  assert.equal(runC('double mean = ?;\nprintf("%.2f", mean);', {}, '7 / 2').output, '3.00')
})

test('local parameters belong to one call and recursive input cannot run unbounded', () => {
  const code =
    'int bump(int value) {\n  value = ?;\n  return value;\n}\n\nint value = 3;\nint n = bump(value);\nprintf("%d ", value);\nprintf("%d", n);'
  const run = runC(code, {}, 'value + 1')
  assert.equal(run.output, '3 4')
  assert.equal(
    run.frames.some((f) => f.scope === 'bump' && f.locals.value === 4),
    true,
  )
  assert.deepEqual(run.frames.at(-1)?.locals, { value: 3, n: 4 })
  assert.match(runC(code, {}, 'bump(value)').error ?? '', /calls|depth/)
  assert.match(runC(code, {}, 'value + n').error ?? '', /not a value/)
})

import { cValues } from '../src/curriculum/c/values'
import { check, initialAnswer } from '../src/engine/check'

test('C tasks mark an exact mismatch, reject a lucky constant, accept different expressions and identify a copied value', () => {
  const [read, fix, copy] = cValues.steps
  assert.equal(check(read, '5').ok, true)
  assert.match(check(read, '2').message, /update|change/)
  assert.equal(initialAnswer(fix), 'seats + 2')
  assert.ok(check(fix, 'seats - 2').ok)
  assert.ok(check(fix, '-2 + seats').ok)
  assert.match(check(fix, '6').message, /seats = 3/)
  assert.match(check(fix, 'seats = seats - 2').message, /assign/)
  assert.equal(check(copy, '4 7').ok, true)
  assert.match(check(copy, '7 7').message, /copy/)
})

test('floating output follows ties-to-even, including negative exact halves', () => {
  const print = 'double result = ?;\nprintf("%.2f", result);'
  assert.equal(runC(print, {}, '1.0 / 8').output, '0.12')
  assert.equal(runC(print, {}, '-3.0 / 8').output, '-0.38')
  assert.equal(runC(print, {}, '-5.0 / 8').output, '-0.62')
  assert.equal(runC(print, {}, '2.675').output, '2.67')
})

import { byId } from '../src/curriculum'
test('ratios must retain the fraction and negative division follows the sign of the dividend for remainder', () => {
  const lesson = byId.get('c-math')
  assert.ok(lesson)
  const ratio = lesson.steps.at(-1)
  assert.ok(ratio)
  assert.ok(check(ratio, 'lit / (double) total').ok)
  assert.match(check(ratio, '(double)(lit / total)').message, /0.00/)
  assert.ok(check(lesson.reviews.find((t) => t.id === 'negative') ?? ratio, '-2 -1').ok)
})

test('C range rule rejects missing endpoints and accepts an equivalent negation', () => {
  const lesson = byId.get('c-branch')
  assert.ok(lesson)
  const rule = lesson.steps.at(-1)
  assert.ok(rule)
  assert.match(check(rule, 'depth > 2 && depth <= 6').message, /depth = 2/)
  assert.match(check(rule, 'depth >= 2 || depth <= 6').message, /depth = 1/)
  assert.ok(check(rule, '!(depth < 2 || depth > 6)').ok)
})

test('moving countdown bound rejects an extra zero, checks the empty case and diagnoses runaway loops', () => {
  const rule = byId.get('c-loop')?.steps.at(-1)
  assert.ok(rule)
  assert.match(check(rule, 'i >= 0').message, /0/)
  assert.ok(check(rule, 'i != 0').ok)
  assert.match(check(rule, 'start > 0').message, /120 steps/)
  assert.match(check(rule, 'i > 1').message, /goal/)
})

test('the relay task checks that the reusable function actually runs at both stages', () => {
  const task = byId.get('functions')?.steps.at(-1)
  assert.ok(task)
  assert.match(check(task, '4 * seeds + 3').message, /call|grow/i)
  assert.equal(check(task, 'grow( grow(seeds) )').ok, true)
  assert.equal(check(task, 'grow(seeds)').ok, false)
  assert.equal(check(task, 'grow(grow(n))').ok, false)
})

test('a relay must carry the first return into the next call, even when two separate calls print the target', () => {
  const relay = byId.get('functions')?.steps.at(-1)
  assert.ok(relay)
  const separate = check(relay, 'grow(seeds) + grow(seeds) + 1')
  assert.equal(separate.ok, false)
  assert.match(separate.message, /grow\(2\).*5.*2/)
  assert.equal(check(relay, '0*grow(seeds) + grow(2*seeds + 1)').ok, false)
  assert.equal(check(relay, 'grow(grow(seeds)+1)-2').ok, false)
  assert.equal(check(relay, 'grow(grow(seeds+0) * 1)').ok, true)
  const fare = byId.get('functions')?.steps.find((t) => t.id === 'change')
  assert.ok(fare)
  assert.match(check(fare, '-change(price, cash)').message, /paid.*6.*10/)
  assert.ok(check(fare, 'change(cash, 0 + price)').ok)
})

test('a printed negative zero keeps its sign only for doubles and a return shows the converted value', () => {
  const code =
    'int small(double v) {\n  return v;\n}\n\nint n = small(-2.7);\nprintf("%d ", n);\nprintf("%.2f ", -0.0);\nprintf("%d", -0);'
  const trace = runC(code)
  assert.equal(trace.output, '-2 -0.00 0')
  assert.match(trace.frames.find((f) => f.line === 1)?.note ?? '', /Return -2 to the caller/)
})
