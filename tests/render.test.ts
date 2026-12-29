import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Render,
  renderTrace,
  renderError,
  renderExample,
  renderIssues,
  escapeHTML,
  renderDraft,
} from '../src/engine/render'

const a: Render = {
  kind: 'render',
  mode: 'wire',
  rows: [
    ['A', 'Dome'],
    ['B', 'Pier'],
  ],
  id: 2,
  submitted: ' A & B ',
  tag: 'h1',
  starter: 'save before',
  sample: 'save current',
  goal: { saved: 'A & B', shown: 'A & B' },
}
test('rendering and saving are different steps and an old lookup stays stale', () => {
  const before = renderTrace(a, a.starter)
  assert.equal(before.saved, 'A & B')
  assert.equal(before.shown, 'B')
  assert.equal(before.rows[0][0], 'A')
  assert.equal(a.rows[1][0], 'B')
  assert.match(renderError(a, a.starter) ?? '', /B.*A & B/)
  assert.match(renderError(a, 'skip draft') ?? '', /stored/)
  assert.equal(renderError(a, 'save current'), undefined)
  assert.equal(renderError(a, 'save draft'), undefined)
  assert.deepEqual(renderIssues(a), [])
  assert.ok(!renderDraft({ ...a, fields: [1] }, 'skip current'))
})
test('the template lab accepts equivalent whitespace but requires a binding that works with another record', () => {
  const b: Render = { ...a, mode: 'slot', plan: 'skip current', starter: 'title', use: 'title' }
  assert.ok(renderError(b, 'B'))
  assert.equal(renderError(b, ' {{title}} '), undefined)
  assert.match(renderError(b, '{{room}}') ?? '', /Pier/)
  assert.match(renderError(b, '{{ name }}') ?? '', /name/)
  assert.ok(renderError(b, '{{ title.upper() }}'))
  assert.equal(renderTrace(b, '{{ room }}').shown, 'Pier')
  assert.deepEqual(renderIssues(b), [])
})
test('HTML text escaping is single pass, separate from storage and from visible text', () => {
  const c: Render = {
    ...a,
    mode: 'inspect',
    plan: 'skip draft',
    question: 'html',
    submitted: 'Ink <3 & "Tea"',
  }
  assert.equal(renderExample(c), 'Ink &lt;3 &amp; &#34;Tea&#34;')
  assert.equal(renderExample({ ...c, question: 'visible' }), 'Ink <3 & "Tea"')
  assert.equal(renderExample({ ...c, question: 'saved' }), 'B')
  assert.equal(escapeHTML("it's &lt; >"), 'it&#39;s &amp;lt; &gt;')
  assert.equal(renderError(c, 'Ink &lt;3 &amp; &#34;Tea&#34;'), undefined)
  assert.match(renderError(c, 'Ink <3 & "Tea"') ?? '', /source/i)
  assert.ok(renderIssues({ ...c, id: 3 as 1 }).length)
  assert.ok(!renderDraft(c, 'x'.repeat(101)))
})

test('the earlier title on a replacement receipt is the wrong value on a public poster', async () => {
  const { templates } = await import('../src/curriculum/flask/templates')
  const guide = templates.steps.find((t) => t.id === 'stale')?.activity
  const challenge = templates.steps.at(-1)?.activity
  assert.ok(guide?.kind === 'render' && guide.mode === 'wire')
  assert.ok(challenge?.kind === 'render' && challenge.mode === 'wire')
  assert.equal(renderError(guide, 'save before'), undefined)
  assert.match(renderError(guide, 'save current') ?? '', /Drift/)
  assert.equal(renderTrace(guide, 'save before').saved, 'Tide')
  assert.match(renderError(challenge, 'save before') ?? '', /Winter/)
  assert.equal(renderError(challenge, 'save current'), undefined)
  assert.equal(renderError(challenge, 'save draft'), undefined)
})
