import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Markup,
  markupDraft,
  markupError,
  markupIssues,
  parseMarkup,
  retag,
} from '../src/engine/markup'

const a: Markup = {
  kind: 'markup',
  starter: '<h1>Club</h1><span>Play it</span>',
  sample: '<h1>Club</h1><button>Play it</button>',
}

test('checks the element and its accessible name, allowing formatting and inline spans', () => {
  assert.equal(
    markupError(a, '\n <H1> Club </h1> \n <Button  ><span> Play  it </span></BUTTON>'),
    undefined,
  )
  assert.match(markupError(a, a.starter) ?? '', /span.*button/i)
  assert.match(markupError(a, '<h1>Club</h1><button>Play</button>') ?? '', /Play it/)
  assert.match(markupError(a, '<h1>Club</h1><button></button>Play it') ?? '', /Play it/)
  assert.match(markupError(a, '<h1>Club</h1><button>Play it</button><h2>Extra</h2>') ?? '', /extra/i)
  assert.ok(markupError(a, '<h1>Club</h1><button><span>Play</span>it</button>'))
  assert.equal(
    markupError(
      { ...a, alternatives: ['<main><h1>Club</h1><button>Play it</button></main>'] },
      '<main>  <h1>Club</h1><button>Play it</button> </main>',
    ),
    undefined,
  )
})

test('reports the first unfinished pair, list, disclosure or nested control and saves partial work', () => {
  assert.match(parseMarkup('<main>\n  <p>Go</main></p>').error ?? '', /Line 2.*<\/p>/)
  assert.match(parseMarkup('<h1>Go').error ?? '', /<\/h1>/)
  assert.match(parseMarkup('<ol><p>Go</p></ol>').error ?? '', /li/)
  assert.match(parseMarkup('<details><p>Go</p><summary>Hi</summary></details>').error ?? '', /summary/)
  assert.match(parseMarkup('<button><span><button>Hi</button></span></button>').error ?? '', /button/)
  assert.match(parseMarkup('<p><ul>').error ?? '', /p/)
  assert.ok(markupDraft(a, '<main>\n<butt'))
  assert.ok(!markupDraft(a, 'x'.repeat(701)))
  assert.deepEqual(markupIssues(a), [])
  assert.ok(markupIssues({ ...a, sample: '<unsupported>' }).length)
  assert.ok(markupIssues({ ...a, alternatives: [a.starter] }).length)
})

test('swaps both ends of an exact pair even with nested equal tags', () => {
  const input = '<div>\n<div>Road</div><div>Rail</div></div>'
  assert.equal(retag(input, 1, 'h1'), '<div>\n<h1>Road</h1><div>Rail</div></div>')
  assert.equal(retag(input, 0, 'main'), '<main>\n<div>Road</div><div>Rail</div></main>')
  assert.equal(retag('<div>', 0, 'h1'), '<div>')
})

test('a small tag language with no attributes, entities or unbounded trees', () => {
  for (const s of [
    '<img>',
    '<p id="a">Hello</p>',
    '<script>1</script>',
    '<svg></svg>',
    '<constructor></constructor>',
    '&lt;',
    '<div>'.repeat(10) + '</div>'.repeat(10),
    '<p></p>'.repeat(40),
    'x'.repeat(701),
  ]) {
    assert.ok(parseMarkup(s).error, s)
  }
  assert.equal(parseMarkup('<h1>Day & night</h1>').error, undefined)
})
