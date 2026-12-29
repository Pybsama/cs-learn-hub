import { runC } from '../src/engine/code/machine'
import { check } from '../src/engine/check'
import { byId } from '../src/curriculum'
import assert from 'node:assert/strict'
import test from 'node:test'
test('suspended calls retain their arguments as deeper calls return', () => {
  const result = runC(
    'int levels(int n) {\n  if (n == 0) {\n    return 0;\n  }\n  return 1 + levels(n - 1);\n}\n\nint count = levels(3);\nprintf("%d", count);',
  )
  assert.equal(result.output, '3')
  const returns = result.frames.filter((f) => f.note.startsWith('Return '))
  assert.deepEqual(
    returns.map((f) => f.stack?.length),
    [4, 3, 2, 1],
  )
  assert.deepEqual(returns[0].stack, ['levels(3)', 'levels(2)', 'levels(1)', 'levels(0)'])
  assert.deepEqual(result.frames.at(-1)?.stack, [])
})
test('the independent base case handles two possible stopping inputs', () => {
  const challenge = byId.get('recursion')?.steps.at(-1)
  assert.ok(challenge)
  assert.ok(check(challenge, 'n <= 1').ok)
  assert.ok(check(challenge, 'n == 0 || n == 1').ok)
  assert.match(check(challenge, 'n == 0').message, /8 nested calls/)
  assert.match(check(challenge, 'n == 1').message, /8 nested calls/)
  assert.match(check(challenge, 'n < 3').message, /goal/)
})
