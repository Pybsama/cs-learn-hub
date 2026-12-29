import test from 'node:test'
import assert from 'node:assert/strict'
import { deck, step, showState } from '../src/engine/studio/device'
import { offlinePage } from '../src/engine/studio/offline'

test('the standalone file only includes labelled states, local destinations and escaped user text', () => {
  const m = { ...deck[0], title: 'My "day" <sun> & rain' }
  const s = offlinePage(m, '')
  assert.match(s, /My &quot;day&quot; &lt;sun&gt; &amp; rain/)
  assert.doesNotMatch(s, /<script|<\/?sun>|<link|<iframe|src=|srcdoc=|https?:/i)
  assert.equal(s.match(/<section/g)?.length, 10)
  for (let n = 0; n < 10; n++) {
    const part = s.split(`id="s${n}"`)[1]?.split('</section>')[0]
    assert.ok(part)
    const links = [...part.matchAll(/href="#s(\d)"/g)].map((hit) => Number(hit[1]))
    assert.deepEqual(links, [step(m, n, 'A'), step(m, n, 'B'), m.start])
    assert.ok(part.includes(showState(m, n).message))
  }
  assert.throws(() => offlinePage({ ...m, title: 'x'.repeat(90) }, ''))
})
