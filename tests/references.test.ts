import assert from 'node:assert/strict'
import { test } from 'node:test'
import { referenceRequirements } from '../scripts/runtimes'

test('a full check names unavailable reference tools before reporting any verification', () => {
  const missing = referenceRequirements({ python: false })
  assert.equal(missing.length, 3)
  for (const name of ['C compiler', 'python3', 'Flask'])
    assert.ok(missing.some((message) => message.includes(name)))
  assert.equal(referenceRequirements({ cc: 'clang', python: true }).length, 1)
  assert.deepEqual(referenceRequirements({ cc: 'cc', python: true, flask: 'python3' }), [])
})
