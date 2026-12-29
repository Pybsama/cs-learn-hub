import assert from 'node:assert/strict'
import test from 'node:test'
import { postcard, asWord, asNumbers } from '../src/engine/postcard'

test('editing five letters or 25 pixels describes the same picture', () => {
  assert.deepEqual(asNumbers(postcard('ABCDE')), [0, 1, 2, 3, 4])
  assert.equal(postcard('AAAA7'), `${'0'.repeat(20)}11111`)
  assert.equal(asWord('11111' + '00001' + '01110' + '10101' + '11000'), '7BOVY')
  assert.equal(asWord(postcard('light')), 'LIGHT')
  assert.throws(() => postcard('01234'))
  assert.throws(() => postcard('ABCDE<'))
  assert.throws(() => asWord('1111'))
})

test('validate the whole postcard code before turning ASCII letters into capitals', () => {
  for (const invalid of ['LIGHTS', 'LABß', 'ABCDß', 'AſAAA', 'SEA10']) {
    assert.throws(() => postcard(invalid), /five characters from A–Z or 2–7/)
  }
  assert.equal(asWord(postcard('sea27')), 'SEA27')
})

test('each distinct picture is reversible, returning to a fork drops only the abandoned future', async () => {
  const { startDrawing, draw, stepDrawing } = await import('../src/engine/postcard')
  const list = ['ABCDE', 'LIGHT', 'HHHHH', 'SEA22'].map(postcard)
  const start = startDrawing(list[0])
  assert.equal(stepDrawing(start, -1), start)
  const end = list.slice(1).reduce(draw, start)
  assert.equal(stepDrawing(end, 1), end)
  assert.deepEqual(end.pictures, list)
  const back = stepDrawing(stepDrawing(end, -1), -1)
  assert.equal(back.pictures[back.at], list[1])
  assert.equal(draw(back, list[1]), back)
  const fork = draw(back, list[3])
  assert.deepEqual(fork.pictures, [list[0], list[1], list[3]])
  assert.equal(stepDrawing(fork, 1), fork)
  assert.deepEqual(stepDrawing(stepDrawing(back, 1), 1), end)
  assert.deepEqual(end.pictures, list)
})
