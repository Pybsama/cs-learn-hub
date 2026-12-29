import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bucketsError,
  bucketsExample,
  bucketsIssues,
  bucketsDraft,
  chains,
  lookup,
  type Buckets,
} from '../src/engine/buckets'
const index: Buckets = { kind: 'buckets', mode: 'place', slots: 3, keys: [2, 8, 9, 14] }
const get: Buckets = { ...index, mode: 'lookup', target: 14 }
test('one shelf can hold several different keys and resizing requires new remainders', () => {
  assert.deepEqual(chains(index), [[9], [], [2, 8, 14]])
  assert.equal(bucketsExample(index), '2202')
  assert.equal(bucketsError(index, '2202'), undefined)
  assert.match(bucketsError(index, '2102') ?? '', /8.*1/)
  assert.equal(bucketsExample({ ...index, slots: 4 }), '2012')
  assert.equal(bucketsDraft(index, '2302'), false)
  assert.ok(bucketsIssues({ ...index, keys: [8, 8] }).length)
})
test('a lookup follows every link until a full key matches or the chain ends', () => {
  assert.equal(bucketsExample(get), '2>>+')
  assert.match(bucketsError(get, '2+') ?? '', /2.*14/)
  assert.equal(lookup(get, '2>').current, 8)
  assert.equal(bucketsError(get, '2>>+'), undefined)
  assert.match(bucketsError(get, '0-') ?? '', /bucket 0/)
  const missing: Buckets = { ...get, target: 11 }
  assert.match(bucketsError(missing, '2>>-') ?? '', /end|next/)
  assert.equal(bucketsError(missing, '2>>>-'), undefined)
  assert.equal(bucketsError({ ...get, target: 4 }, '1-'), undefined)
  assert.equal(bucketsDraft(missing, '2>>>>'), false)
})

test('rebuild the index with the fewest buckets that keep every chain within the budget', () => {
  const resize: Buckets = {
    kind: 'buckets',
    mode: 'resize',
    keys: [2, 8, 9, 14, 7],
    slots: 3,
    limit: 2,
    target: 14,
  }
  assert.deepEqual(bucketsIssues(resize), [])
  assert.equal(bucketsExample(resize), '4:2>+')
  assert.equal(bucketsError(resize, '4:2>+'), undefined)
  assert.equal(bucketsDraft(resize, '4:'), true)
  assert.equal(bucketsDraft(resize, '5:4>'), true)
  for (const bad of ['2', '2:0', '4:4', '3:2>>>>', '4:2>++', '4:2+>', '5:3::+', '04:2'])
    assert.equal(bucketsDraft(resize, bad), false, bad)
  assert.match(bucketsError(resize, '') ?? '', /number of buckets/)
  assert.match(bucketsError(resize, '3:2>>+') ?? '', /bucket 2.*3 keys/i)
  assert.match(bucketsError(resize, '5:4>+') ?? '', /fewer|smaller/i)
  assert.match(bucketsError(resize, '4:') ?? '', /Choose the bucket for 14/)
  assert.match(bucketsError(resize, '4:2+') ?? '', /current key is 2/)
  assert.match(bucketsError(resize, '4:0-') ?? '', /divided by 4/)
  assert.ok(bucketsIssues({ ...resize, limit: 1 }).length)
  assert.ok(bucketsIssues({ ...resize, limit: 5 }).length)
  assert.ok(bucketsIssues({ ...resize, limit: 1.5 }).length)
})

test('a longer table can be worse and a missing key needs the entire selected chain', () => {
  const resize: Buckets = {
    kind: 'buckets',
    mode: 'resize',
    keys: [1, 6, 11, 16],
    slots: 3,
    limit: 1,
    target: 21,
  }
  assert.deepEqual(bucketsIssues(resize), [])
  assert.equal(bucketsExample(resize), '4:1>-')
  assert.match(bucketsError(resize, '5:1>>>>-') ?? '', /4 keys/)
  assert.match(bucketsError(resize, '4:1-') ?? '', /chain/)
  assert.equal(bucketsError(resize, '4:1>-'), undefined)
})
