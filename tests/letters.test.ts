import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encodeName, showByte, sampleNames } from '../src/engine/letters'

function read(name: string, capacity = 6) {
  const result = encodeName(name, capacity)
  assert.ok(result.ok, name)
  return result
}

test('the same looking ferry sign can fit exactly or leave no room for the stop byte', () => {
  const combined = read('Café')
  const separate = read('Cafe\u0301')
  assert.equal(combined.groups.length, 4)
  assert.equal(separate.groups.length, 4)
  assert.equal(combined.points, 4)
  assert.equal(separate.points, 5)
  assert.equal(combined.length, 5)
  assert.equal(separate.length, 6)
  assert.equal(combined.spare, 0)
  assert.equal(separate.spare, -1)
  assert.equal(combined.alternate, 'Cafe\u0301')
  assert.equal(separate.alternate, 'Café')
  assert.deepEqual(combined.groups[3].points, [{ code: 'U+00E9', bytes: [195, 169] }])
  assert.deepEqual(separate.groups[3].points, [
    { code: 'U+0065', bytes: [101] },
    { code: 'U+0301', bytes: [204, 129] },
  ])
  assert.deepEqual(
    separate.cells.map((c) => c.group),
    [0, 1, 2, 3, 3, 3, null],
  )
  assert.equal(read('Cafe\u0301', 8).spare, 1)
})

test('the reader keeps the digit zero, counts spaces and includes a terminator even for an empty string', () => {
  assert.deepEqual(
    read('A0 ').cells.map((c) => c.byte),
    [65, 48, 32, 0],
  )
  assert.deepEqual(read('').cells, [{ byte: 0, group: null }])
  assert.equal(read('').length, 0)
  assert.equal(read('').spare, 5)
  assert.equal(read('A0').alternate, undefined)
  assert.deepEqual(
    [2, 10, 16].map((base) => showByte(65, base)),
    ['01000001', '65', '41'],
  )
  assert.equal(showByte(0, 16), '00')
  assert.equal(showByte(240, 16), 'F0')
})

test('clusters preserve every code point and byte of compound emoji, combining accents and non-Latin names', () => {
  const shipwright = read('👩🏽‍🔧', 16)
  assert.equal(shipwright.groups.length, 1)
  assert.equal(shipwright.points, 4)
  assert.equal(shipwright.spare, 0)
  assert.equal(shipwright.groups[0].points[0].code, 'U+1F469')
  const names = [
    ...sampleNames,
    '👩🏽‍🔧',
    '🌊',
    'Å',
    'A\u030A',
    '波',
    '港口',
    'دبي',
    '가',
    '~',
    '\u00A0',
    '\u07ff\u0800\ud7ff\ue000\uffff\u{10000}\u{10FFFF}',
    '🌊'.repeat(24),
  ]
  for (const name of names) {
    const sign = read(name)
    assert.equal(sign.groups.map((g) => g.text).join(''), name)
    assert.deepEqual(
      sign.cells.map((c) => c.byte),
      [...Buffer.from(name, 'utf8'), 0],
    )
    assert.equal(sign.length, Buffer.byteLength(name))
    if (sign.alternate !== undefined) assert.equal(sign.alternate.normalize(), name.normalize())
  }
})

test('a long name or invalid text is explained without silently shortening or replacing it', () => {
  for (const [name, why] of [
    ['a'.repeat(25), /24/],
    ['🌊'.repeat(25), /24/],
    ['x\0y', /stop/],
    ['\ud800', /incomplete/],
    ['\udc00', /incomplete/],
    ['\u202ecba', /control/],
    ['\nx', /control/],
  ] as const) {
    const result = encodeName(name, 6)
    assert.ok(!result.ok)
    assert.match(result.error, why)
  }
  const full = read('é'.repeat(24))
  assert.equal(full.alternate, undefined)
  assert.equal(full.length, 48)
  assert.equal(full.spare, -43)
})
