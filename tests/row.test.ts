import test from 'node:test'
import assert from 'node:assert/strict'
import { check, initialAnswer, validDraft } from '../src/engine/check'
import { byId } from '../src/curriculum'
import { indexed } from '../src/curriculum/arrays/indexed'
import { indexAt, rowIssues, type Row } from '../src/engine/row'
import { example } from '../src/engine/author'
import { describeAnswer } from '../src/engine/describe'
test('a value, its position and a position past the array are distinct', () => {
  const lesson = byId.get('arrays')
  assert.ok(lesson)
  const [third, outside] = lesson.steps
  assert.ok(check(third, '2').ok)
  assert.match(check(third, '3').message, /one|zero|right/i)
  assert.ok(check(outside, '4').ok)
  assert.match(check(outside, '3').message, /valid|inside/)
  const edge = lesson.steps.at(-1)
  assert.ok(edge)
  assert.match(check(edge, 'n').message, /outside|past/)
  assert.match(check(edge, '3').message, /n = 1/)
  assert.ok(check(edge, 'n + (0 - 1)').ok)
  assert.match(check(edge, 'n - 1.0').message, /int/)
  assert.ok(check(lesson.reviews[0], 'n - i - 1').ok)
  for (let n = 1; n <= 8; n++) {
    for (let i = 0; i < n; i++) assert.equal(indexAt('n - 1 - i', n, i).index, n - i - 1)
    assert.ok(indexAt('-1', n).error)
    assert.ok(indexAt('n', n).error)
  }
})

test('a stride follows every read in order and stops before crossing the boundary', () => {
  const task = indexed.reviews.find((t) => t.id === 'stride')
  assert.ok(task)
  const verdict = (answer: string) => check(task, answer)
  assert.equal(initialAnswer(task), '')
  assert.equal(verdict(example(indexed.steps[1])).ok, false)
  assert.match(verdict('').message, /first/i)
  assert.match(verdict('4').message, /read 1.*flag\[4\].*i = 0/)
  assert.match(verdict('0 1 4 6').message, /read 2.*flag\[1\].*0 \+ 2 = 2/)
  assert.match(verdict('0 2 2 4').message, /read 3.*flag\[2\].*2 \+ 2 = 4/)
  assert.match(verdict('0 2').message, /stopped.*4 < 6/)
  assert.match(verdict('0 2 4 5').message, /flag\[5\].*6 < 6.*false/)
  assert.match(verdict('0 2 4 6').message, /flag\[6\].*6 < 6.*false/)
  assert.equal(example(task), '0 2 4')
  assert.ok(verdict('0 2 4').ok)
  assert.equal(describeAnswer(task, '0 2 4'), 'flag[0] → flag[2] → flag[4]')
  for (const answer of ['', '4', '0 2', '0 2 2', '0 2 4', '0 2 4 6', '0 1 2 3 4 5 6'])
    assert.ok(validDraft(task, answer), answer)
  for (const answer of ['7', '00', '0 02', '0 2 ', '0  2', '-1', '0 1 2 3 4 5 6 6', '0 2 4\n']) {
    assert.equal(validDraft(task, answer), false, answer)
    assert.equal(verdict(answer).ok, false, answer)
  }
})

test('every bounded stride has a unique ordered solution and no single read suffices', () => {
  for (let n = 2; n <= 6; n++) {
    const values = Array.from({ length: n }, () => 5)
    for (let start = 0; start < n; start++) {
      for (let step = 1; step <= n; step++) {
        const activity: Row = { kind: 'row', mode: 'stride', name: 'flag', values, start, step }
        if (start + step >= n) {
          assert.ok(rowIssues(activity).length)
          continue
        }
        assert.deepEqual(rowIssues(activity), [])
        const task = { ...indexed.reviews[0], activity }
        const expected: number[] = []
        for (let i = start; i < n; i += step) expected.push(i)
        assert.equal(example(task), expected.join(' '))
        assert.ok(check(task, expected.join(' ')).ok)
        for (let k = 0; k <= expected.length; k++) {
          const prefix = expected.slice(0, k)
          if (k < expected.length) assert.equal(check(task, prefix.join(' ')).ok, false)
          for (let i = 0; i <= n; i++) {
            if (i === expected[k]) continue
            const changed = [...prefix, i, ...expected.slice(k + 1)].join(' ')
            assert.ok(validDraft(task, changed))
            assert.equal(check(task, changed).ok, false)
          }
        }
      }
    }
  }
  for (const [start, step] of [
    [-1, 2],
    [0.5, 1],
    [0, 0],
    [1, -1],
    [0, 1.5],
    [0, NaN],
  ]) {
    assert.ok(
      rowIssues({ kind: 'row', mode: 'stride', name: 'flag', values: [5, 3, 8], start, step }).length,
    )
  }
})
