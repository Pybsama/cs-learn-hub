import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { guidePath, origin } from '../scripts/discovery/site'
import { renderPage } from '../scripts/discovery/pages'
import { puzzles } from '../scripts/discovery/puzzles'
import { courses } from '../src/curriculum/courses'

const source = readFileSync('public/visits.js', 'utf8')
function counts(navigator = {}, referrer = '', site = origin, path = '/practice/python-range/') {
  const window: { vaq?: [string, unknown][] } = {}
  const scripts: unknown[] = []
  runInNewContext(source, {
    window,
    navigator,
    URL,
    location: { origin: site, pathname: path, hash: '#private', search: '?work=private' },
    document: {
      currentScript: { dataset: { page: path } },
      referrer,
      createElement: () => ({ dataset: {} }),
      head: { append: (script: unknown) => scripts.push(script) },
    },
  })
  return { queue: window.vaq, scripts }
}

test('practice counts respect opt-outs, nonproduction hosts and referrers with paths', () => {
  for (const test of [
    counts({ doNotTrack: '1' }),
    counts({ globalPrivacyControl: true }),
    counts({ webdriver: true }),
    counts({}, 'https://example.org/private'),
    counts({}, 'https://example.org/?work=personal'),
    counts({}, '', 'http://localhost:5173'),
  ]) {
    assert.equal(test.queue, undefined)
    assert.equal(test.scripts.length, 0)
  }
})

test('one public page view with a fixed path excludes events, answers and URL parameters', () => {
  const { queue, scripts } = counts()
  assert.equal(scripts.length, 1)
  assert.equal(queue?.[0][0], 'beforeSend')
  const filter = queue?.[0][1] as (event: object) => unknown
  assert.equal(filter({ type: 'event', payload: 'private' }), null)
  const view = { type: 'pageview', url: 'https://example.org/?name=private#/review', payload: 'private' }
  assert.equal(
    JSON.stringify(filter(view)),
    JSON.stringify({ type: 'pageview', url: `${origin}/practice/python-range/` }),
  )
  assert.equal(filter(view), null)
})

test('CS50P publication controls its own practice links independently of CS50x Python', () => {
  const directory = renderPage()
  const linked = (slug: string) => directory.includes(`href="${guidePath(slug)}"`)
  assert(linked('python-range'))
  assert(linked('python-input-int'))
  const published = courses.cs50p.status === 'published'
  assert.equal(linked('python-print-vs-return'), published)
  assert.equal(linked('python-assert'), published)
})

test('each public puzzle contains readable, distinct structured content and one valid choice', () => {
  const urls = new Set()
  for (const p of puzzles) {
    const html = renderPage(p)
    const json = JSON.parse(
      html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1] ?? '',
    )
    assert.equal(json['@type'], 'LearningResource')
    assert.equal(json.description, p.description)
    assert.equal(json.url, `${origin}/practice/${p.slug}/`)
    assert.equal(html.match(/data-answer="yes"/g)?.length, 1)
    assert(html.includes(`href="/play/${p.slug}/"`))
    urls.add(json.url)
  }
  assert.equal(urls.size, puzzles.length)
})
