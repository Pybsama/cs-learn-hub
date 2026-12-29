import assert from 'node:assert/strict'
import test from 'node:test'
import {
  counts,
  measure,
  growthError,
  growthExample,
  growthDraft,
  growthIssues,
  type Growth,
} from '../src/engine/growth'
test('actual swaps depend on order while selection comparisons depend only on n', () => {
  assert.deepEqual(measure([4, 3, 2, 1], 1), { scan: 4, swaps: 6, bubble: 6, selection: 6 })
  assert.deepEqual(measure([1, 2, 3, 4], 1), { scan: 1, swaps: 0, bubble: 3, selection: 6 })
  const a: Growth = { kind: 'growth', mode: 'arrange', values: [4, 1, 2, 3], target: 1, goal: 'scan' }
  assert.equal(growthError(a, '4231'), undefined)
  assert.equal(growthError(a, '3421'), undefined)
  assert.match(growthError(a, '4322') ?? '', /once/)
  assert.equal(growthExample({ ...a, goal: 'swaps' }), '4321')
})
test('worst-case comparison counts include preparation once and change with scale', () => {
  assert.deepEqual(counts(8, 5), { scan: 40, binary: 4, merge: 17, selection: 28, prepared: 37 })
  assert.equal(counts(15).binary, 4)
  assert.equal(counts(16).binary, 5)
  assert.equal(counts(16).merge, 49)
  assert.equal(counts(1).merge, 0)
  assert.equal(counts(10).merge, 25)
  const large: Growth = { kind: 'growth', mode: 'plan', n: 16, queries: 8 }
  assert.equal(growthExample(large), 'prepare 39')
  assert.match(growthError(large, 'prepare 88') ?? '', /49|sort/)
  assert.match(growthError(large, 'scan 39') ?? '', /more|larger|costs/)
  assert.equal(growthExample({ ...large, queries: 2 }), 'scan 27')
})

test('merge and binary worst-case costs match actual traces on small inputs', () => {
  function merge(a: number[]): { items: number[]; cost: number } {
    if (a.length < 2) return { items: a.slice(), cost: 0 }
    const mid = Math.floor(a.length / 2)
    const left = merge(a.slice(0, mid))
    const right = merge(a.slice(mid))
    const items: number[] = []
    let cost = left.cost + right.cost
    while (left.items.length && right.items.length) {
      cost++
      const from = left.items[0] < right.items[0] ? left.items : right.items
      items.push(from[0])
      from.shift()
    }
    return { items: items.concat(left.items, right.items), cost }
  }
  function worst(items: number[], rest: number[]): number {
    if (!rest.length) return merge(items).cost
    return Math.max(
      ...rest.map((n, i) =>
        worst(
          [...items, n],
          rest.filter((_, j) => i !== j),
        ),
      ),
    )
  }
  for (let n = 1; n <= 7; n++)
    assert.equal(
      worst(
        [],
        Array.from({ length: n }, (_, i) => i),
      ),
      counts(n).merge,
    )
  for (let n = 1; n <= 64; n++) {
    let most = 0
    for (let x = -1; x <= n; x++) {
      let lo = 0,
        hi = n - 1,
        probes = 0
      while (lo <= hi) {
        probes++
        const mid = Math.floor((hi + lo) / 2)
        if (mid === x) break
        if (mid < x) lo = mid + 1
        else hi = mid - 1
      }
      most = Math.max(most, probes)
    }
    assert.equal(counts(n).binary, most)
  }
})

test('each new unsorted batch needs its own setup cost and the first poor choice drives the feedback', () => {
  const a: Growth = { kind: 'growth', mode: 'batches', n: 16, queries: 8, after: 3 }
  // Before lunch 128 vs 89. After lunch 48 vs 64. Best = 137 against 176.
  assert.equal(growthExample(a), 'prepare scan 39')
  assert.match(growthError(a, 'scan prepare 39') ?? '', /first.*128/i)
  assert.match(growthError(a, 'prepare prepare 39') ?? '', /second.*64.*sort/i)
  assert.match(growthError(a, 'prepare choose 39') ?? '', /second/i)
  assert.match(growthError(a, 'prepare scan 88') ?? '', /both plans|49/i)
  assert.match(growthError(a, 'prepare scan ') ?? '', /saving|saved/i)
  assert.equal(growthError(a, 'prepare scan 39'), undefined)
  assert.equal(growthExample({ ...a, queries: 3, after: 8 }), 'scan prepare 39')
  assert.equal(growthDraft(a, 'choose prepare '), true)
  assert.equal(growthDraft(a, 'prepare 39'), false)
  assert.equal(growthDraft(a, 'prepare scan -39'), false)
  assert.deepEqual(growthIssues(a), [])
  assert.ok(growthIssues({ ...a, after: 9 }).length)
  assert.ok(growthIssues({ ...a, after: 0 }).length)
  assert.ok(growthIssues({ ...a, n: Number.NaN }).length)
})

test('when both plans tie on the short batch either is valid, and only real savings count', () => {
  // Five records. Four scans cost 20. Merge costs 8 and four binary searches cost 12.
  const a: Growth = { kind: 'growth', mode: 'batches', n: 5, queries: 4, after: 7 }
  assert.deepEqual(growthIssues(a), [])
  for (const plan of ['scan', 'prepare']) assert.equal(growthError(a, `${plan} prepare 6`), undefined)
  assert.match(growthError(a, 'prepare scan 6') ?? '', /second/i)
  assert.ok(growthIssues({ ...a, after: 4 }).length)
})
