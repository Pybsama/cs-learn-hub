import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { lessons } from '../src/curriculum'
import { concepts } from '../src/curriculum/catalogue'
import { evidence, registerIssues, recordLinks } from '../scripts/verification'

test('the register points to real source and check files for every verified topic', () => {
  assert.deepEqual(registerIssues(concepts, lessons, evidence), [])
  const record = readFileSync('COVERAGE.md', 'utf8')
  for (const lesson of lessons) {
    const item = evidence[lesson.id]
    assert.ok(item)
    const links = recordLinks(item)
    for (const path of Object.values(links).flat()) {
      assert.ok(existsSync(path), path)
      assert.ok(record.includes(`](${path})`), path)
    }
    const rows = record
      .split('\n')
      .filter((row) => row.includes(`(\`${lesson.id}\` v${lesson.version})`))
    assert.equal(rows.length, 1)
    const challenge = lesson.steps.at(-1)
    assert.ok(challenge)
    assert.ok(rows[0].includes(`\`${challenge.id}\` v${challenge.version}`))
    assert.ok(rows[0].includes(`${lesson.reviews.length} variations`))
  }
})

test('stale links, missing records and unobserved learner-tested claims cannot count as evidence', () => {
  const records = structuredClone(evidence)
  delete records.codes
  records.ghost = records.hash
  records.search.unit = ['does-not-exist']
  records.queues.status = 'learner-tested'
  records.lists.unit = []
  records.lists.browser = []
  records.pixels.source = 'missing/pixels'
  const errors = registerIssues(concepts, lessons, records).join('\n')
  for (const pattern of [
    /codes.*record/,
    /ghost.*lesson/,
    /search.*does-not-exist/,
    /queues.*observ/,
    /lists.*test/,
    /pixels.*missing/,
  ])
    assert.match(errors, pattern)
})

test('contributors can follow the local links in the handoff, guides and evidence register', () => {
  for (const folder of ['.', 'docs']) {
    for (const file of readdirSync(folder).filter((name) => name.endsWith('.md'))) {
      const path = resolve(folder, file)
      const text = readFileSync(path, 'utf8')
      for (const [, url] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (url.startsWith('#') || /^https?:/.test(url)) continue
        const target = resolve(dirname(path), url.split('#')[0])
        assert.ok(existsSync(target), `${file} links to missing ${url}`)
      }
    }
  }
})
