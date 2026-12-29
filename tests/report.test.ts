import assert from 'node:assert/strict'
import test from 'node:test'
import {
  type Report,
  reportError,
  reportExample,
  reportStart,
  readReport,
  writeReport,
  revision,
} from '../src/engine/report'
const a: Report = {
  kind: 'report',
  sheet: 'Trip log',
  records: ['A sold 3.', 'B sold 4.', 'A and B together sold 7.', 'Doors at 9.'],
  sources: ['A dated forecast', 'The order receipts', 'A door schedule'],
  claims: [
    {
      line: ['Doors open at ', '9', '.'],
      status: 'Supported',
      proof: ['D'],
      clue: 'Check the schedule.',
    },
    {
      line: ['A and B sold ', '8', ' in total.'],
      status: 'Contradicted',
      proof: ['AB', 'C'],
      fixes: ['7', 'seven'],
      clue: 'Look at the combined count.',
    },
    {
      line: ['Tomorrow will be ', 'warm', '.'],
      status: 'Unverified',
      source: 0,
      clue: 'Look for weather evidence.',
    },
  ],
}
test('two individual receipts and a combined record both justify the same correction', () => {
  const correct = reportExample(a)
  assert.equal(reportError(a, correct), undefined)
  const alternative = writeReport(correct, 1, { evidence: 'BA', edit: ' Seven ' })
  assert.equal(reportError(a, alternative), undefined)
  assert.deepEqual(revision(a, readReport(alternative)), [
    'Doors open at 9. [D]',
    'A and B sold 7 in total. [AB]',
  ])
  assert.match(reportError(a, writeReport(correct, 1, { evidence: 'A' })) ?? '', /Claim 2.*incomplete/)
  assert.match(reportError(a, writeReport(correct, 1, { evidence: 'CD' })) ?? '', /D.*relevant/)
  assert.match(reportError(a, writeReport(correct, 1, { edit: '8' })) ?? '', /8.*combined/)
  assert.match(reportError(a, reportStart(a)) ?? '', /Claim 1/)
})
test('missing evidence is different from an incompatible record and needs an actionable check', async () => {
  const answer = reportExample(a)
  assert.match(
    reportError(a, writeReport(answer, 2, { status: 'Contradicted' })) ?? '',
    /Missing evidence/,
  )
  assert.match(reportError(a, writeReport(answer, 2, { source: 2 })) ?? '', /weather/)
  const { reportDraft, reportIssues } = await import('../src/engine/report')
  assert.equal(reportDraft(a, writeReport(answer, 0, { evidence: 'AA' })), false)
  assert.equal(reportDraft(a, '{"items":null}'), false)
  assert.equal(reportDraft(a, 'oops'), false)
  assert.equal(reportDraft(a, writeReport(answer, 2, { source: 7 })), false)
  assert.ok(reportDraft(a, reportStart(a)))
  assert.deepEqual(reportIssues(a), [])
  assert.ok(reportIssues({ ...a, records: a.records.slice(0, 2) }).length)
})

test('the receipt needs a correction, with exactly two sufficient sets of supporting records', async () => {
  const { claims } = await import('../src/curriculum/ai/claims')
  const task = claims.reviews.at(-1)?.activity
  const earlier = claims.steps[1].activity
  assert.ok(task?.kind === 'report' && earlier.kind === 'report')
  const sample = reportExample(task)
  assert.ok(reportError(task, reportExample(earlier)))
  assert.equal(reportError(task, sample), undefined)
  const accepted = []
  for (let mask = 0; mask < 16; mask++) {
    const evidence = [...'ABCD'].filter((_, i) => mask & (1 << i)).join('')
    const alt = writeReport(sample, 0, { evidence, edit: 'nine' })
    if (!reportError(task, alt)) accepted.push(evidence)
  }
  assert.deepEqual(accepted, ['AC', 'D'])
  const correction = writeReport(sample, 0, { evidence: 'CA', edit: 'nine' })
  assert.equal(reportError(task, correction), undefined)
  assert.deepEqual(revision(task, readReport(correction)), ['The garden desk sold 9 kits. [AC]'])
  assert.match(reportError(task, writeReport(sample, 0, { evidence: 'B' })) ?? '', /B.*display/)
  assert.match(reportError(task, writeReport(sample, 0, { evidence: 'ACD' })) ?? '', /redundant/)
  assert.match(reportError(task, writeReport(sample, 0, { evidence: 'C' })) ?? '', /incomplete/)
  assert.match(reportError(task, writeReport(sample, 0, { edit: '12' })) ?? '', /12.*conflicts/)
  assert.match(reportError(task, writeReport(sample, 1, { source: 0 })) ?? '', /source/i)
})

test('losing a citation preserves a correction only if a complete alternative remains', async () => {
  const { remainingEvidence } = await import('../src/engine/report')
  const sheet = readReport(reportExample(a))
  const before = structuredClone(sheet)
  assert.deepEqual(remainingEvidence(a, sheet, ''), ['D', 'AB', null])
  assert.deepEqual(remainingEvidence(a, sheet, 'B'), ['D', 'C', null])
  assert.deepEqual(remainingEvidence(a, sheet, 'BC'), ['D', '', null])
  assert.deepEqual(remainingEvidence(a, sheet, 'DC'), ['', 'AB', null])
  assert.deepEqual(remainingEvidence(a, sheet, 'ABCD'), ['', '', null])
  assert.deepEqual(revision(a, sheet, 'B'), ['Doors open at 9. [D]', 'A and B sold 7 in total. [C]'])
  assert.deepEqual(revision(a, sheet, 'BC'), ['Doors open at 9. [D]', 'Claim 2 needs more evidence.'])
  assert.deepEqual(sheet, before)
  const alt = readReport(writeReport(reportExample(a), 1, { evidence: 'C' }))
  assert.deepEqual(remainingEvidence(a, alt, 'D'), ['', 'C', null])
  assert.deepEqual(remainingEvidence(a, alt, 'C'), ['D', 'AB', null])
})

test('the catalogue cannot treat a reordered duplicate or a superset as a second minimal proof', async () => {
  const { reportIssues } = await import('../src/engine/report')
  for (const proof of [
    ['BA', 'AB'],
    ['AB', 'A'],
    ['C', 'ABC'],
  ]) {
    const altered = structuredClone(a)
    const claim = altered.claims[1]
    assert.ok(claim.status === 'Contradicted')
    claim.proof = proof
    assert.match(reportIssues(altered).join(' '), /minimal|redundant/)
  }
})

test('all subsets of the evidence desk agree with an independent check of which sentences survive', async () => {
  const { claims } = await import('../src/curriculum/ai/claims')
  const { remainingEvidence } = await import('../src/engine/report')
  for (const t of [...claims.steps, ...claims.reviews]) {
    const a = t.activity
    assert.ok(a.kind === 'report')
    const sample = readReport(reportExample(a))
    for (let mask = 0; mask < 2 ** a.records.length; mask++) {
      const missing = a.records
        .map((_, i) => (mask & (1 << i) ? String.fromCharCode(65 + i) : ''))
        .join('')
      const available = remainingEvidence(a, sample, missing)
      for (const [i, c] of a.claims.entries()) {
        if (c.status === 'Unverified') assert.equal(available[i], null)
        else {
          const options: string[] = c.proof.filter(
            (proof) => ![...missing].some((id) => proof.includes(id)),
          )
          if (!options.length) assert.equal(available[i], '')
          else assert.ok(options.includes(available[i] ?? ''))
        }
      }
    }
  }
})
