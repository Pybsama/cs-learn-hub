import assert from 'node:assert/strict'
import test from 'node:test'
import { readWindow, fileError, fileExample, fileIssues, type File } from '../src/engine/file'
test('a narrow binary window excludes the header and footer and detects a short read', () => {
  const icon: File = { kind: 'file', format: 'icon', bytes: [71, 3, 6, 9, 6, 99], offset: 2, size: 3 }
  assert.deepEqual(readWindow(icon.bytes, 2, 3), { data: [6, 9, 6], short: 0 })
  assert.deepEqual(readWindow(icon.bytes, 4, 4), { data: [6, 99], short: 2 })
  assert.equal(fileExample(icon), '2 3')
  assert.match(fileError(icon, '1 3') ?? '', /start|offset/i)
  assert.match(fileError(icon, '2 4') ?? '', /extra|one more/)
  assert.match(fileError(icon, '4 4') ?? '', /only 2|short/)
  assert.equal(fileError(icon, '2 3'), undefined)
  assert.ok(fileIssues({ ...icon, size: 5 }).length)
})
test('the reader must report a truncated record without interpreting bytes it did not receive', () => {
  const short: File = { kind: 'file', format: 'record', bytes: [4, 66, 65], offset: 1, size: 4 }
  assert.equal(fileError(short, '1 4'), undefined)
  assert.match(fileError(short, '1 2') ?? '', /requested|length|declared/)
  assert.equal(fileIssues(short).length, 0)
})

test('identical bytes can belong to a whole name or to a longer unfinished record', async () => {
  const { files } = await import('../src/curriculum/memory/files')
  const { fileStart, guardView, fileDraft } = await import('../src/engine/file')
  const a = files.reviews[0].activity
  assert.ok(a.kind === 'file')
  assert.equal(a.question, 'guard')
  assert.equal(fileStart(a), '7 4 have > 0')
  const early = guardView(a, fileStart(a))
  assert.equal(early.text, 'LAND')
  assert.equal(early.print, true)
  assert.equal(early.need, 7)
  assert.equal(early.have, 4)
  assert.match(fileError(a, fileStart(a)) ?? '', /LAND.*4 of 7/)
  const fixed = guardView(a, '7 4 have == need')
  assert.equal(fixed.print, false)
  assert.equal(guardView(a, '4 4 have == need').print, true)
  assert.equal(guardView(a, '7 7 have == need').text, 'LANDING')
  assert.equal(guardView(a, '7 0 have == need').print, false)
  assert.equal(guardView(a, '7 0 have ==').print, undefined)
  assert.match(fileError(a, '7 4 have = need') ?? '', /assigns/)
  assert.match(fileError(a, '7 4 received == need') ?? '', /received/)
  assert.match(fileError(a, '7 4 have == need || (have == 0 && need / have)') ?? '', /zero/i)
  assert.match(fileError(a, '4 4 have == 4') ?? '', /7/)
  assert.match(fileError(a, '7 4 have == need && need > 1') ?? '', /1/)
  assert.equal(fileDraft(a, '4 4 '), true)
  assert.equal(fileDraft(a, '7 8 have > 0'), false)
  assert.equal(fileDraft(a, '6 4 have > 0'), false)
  assert.equal(fileDraft(a, '4 5 have > 0'), false)
  assert.equal(fileDraft(a, `7 4 ${'a'.repeat(101)}`), false)
  assert.deepEqual(fileIssues(a), [])
  for (const patch of [
    { shorter: 0 },
    { shorter: 7 },
    { shorter: 3.5 },
    { offset: 2 },
    { size: 6 },
    { bytes: [7, 0, 1, 2, 3, 4, 5, 6] },
  ])
    assert.ok(fileIssues({ ...a, ...patch }).length)
})

test('the reader checks all 35 complete and truncated counts and accepts equivalent conditions', async () => {
  const { files } = await import('../src/curriculum/memory/files')
  const a = files.reviews[0].activity
  assert.ok(a.kind === 'file')
  for (const rule of [
    'have == need',
    'need <= have',
    '!(need - have)',
    'have / need',
    'have == need && have > 0',
  ])
    assert.equal(fileError(a, `7 4 ${rule}`), undefined, rule)
  for (let need = 1; need <= 7; need++)
    for (let have = 0; have <= need; have++) {
      const rule = `(have == need) != (need == ${need} && have == ${have})`
      assert.ok(fileError(a, `7 7 ${rule}`), rule)
    }
})
