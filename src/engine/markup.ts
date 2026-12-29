/** A deliberately small language. Only these tag names and ordinary text reach
 * the preview. Never give the browser a string of learner-provided HTML. */
export const tags = [
  'main',
  'section',
  'h1',
  'h2',
  'p',
  'strong',
  'span',
  'div',
  'ul',
  'ol',
  'li',
  'button',
  'details',
  'summary',
] as const
export type Tag = (typeof tags)[number]
export const meaning: Record<Tag, string> = {
  main: 'main content',
  section: 'section',
  h1: 'level-one heading',
  h2: 'level-two heading',
  p: 'paragraph',
  strong: 'strong importance',
  span: 'inline group',
  div: 'block group',
  ul: 'unordered list',
  ol: 'ordered list',
  li: 'list item',
  button: 'button',
  details: 'disclosure',
  summary: 'disclosure label',
}
export type Markup = {
  kind: 'markup'
  starter: string
  sample: string
  alternatives?: string[]
  swap?: Tag[]
}
export type Piece = string | Hold
export type Hold = { tag: Tag; children: Piece[]; start: number; close: number; end: number }
type Page = { children: Piece[]; elements: Hold[]; error?: string }
const simple = (tag?: Tag) =>
  tag && ['h1', 'h2', 'p', 'strong', 'span', 'button', 'summary'].includes(tag)
const list = (tag?: Tag) => tag === 'ul' || tag === 'ol'
export const markupLimit = 700

function structure(parent: Hold | undefined, tag: Tag | undefined, hasSibling: boolean) {
  if (list(parent?.tag) && tag !== 'li') return `Group each item in <li> inside <${parent?.tag}>.`
  if (tag === 'li' && !list(parent?.tag)) return 'Put a list item inside <ul> or <ol>.'
  if (parent?.tag === 'details' && !hasSibling && tag !== 'summary')
    return 'Start the contents of <details> with its <summary> label.'
  if (tag === 'summary' && (parent?.tag !== 'details' || hasSibling))
    return 'Use <summary> once, at the start of <details>.'
  if (tag && simple(parent?.tag) && tag !== 'strong' && tag !== 'span')
    return `This lab allows only text, <span> and <strong> inside <${parent?.tag}>. Move <${tag}> outside.`
}

export function parseMarkup(source: string): Page {
  const children: Piece[] = []
  const elements: Hold[] = []
  const stack: Hold[] = []
  let at = 0
  const fail = (msg: string): Page => ({
    children: [],
    elements: [],
    error: `Line ${source.slice(0, at).split('\n').length} · ${msg}`,
  })
  if (source.length > markupLimit) return fail(`This lab has room for ${markupLimit} characters.`)
  while (at < source.length) {
    const parent = stack.at(-1)
    const siblings = parent?.children ?? children
    const hasSibling = siblings.some((child) => typeof child !== 'string' || child.trim())
    if (source[at] !== '<') {
      const edge = source.indexOf('<', at)
      const text = source.slice(at, edge < 0 ? undefined : edge)
      if (/&(?:#\w+|\w+);/.test(text))
        return fail('Use plain characters here. This lab skips HTML character references.')
      const error = text.trim() && structure(parent, undefined, hasSibling)
      if (error) return fail(error)
      siblings.push(text)
      at += text.length
      continue
    }
    const token = /^<(\/?)([A-Za-z][A-Za-z0-9]*)\s*>/.exec(source.slice(at))
    if (!token) return fail('Use a complete tag like <p> or </p>. Leave out attributes in this lab.')
    const tag = token[2].toLowerCase() as Tag
    if (!tags.includes(tag))
      return fail(`<${token[2]}> is outside this lab. See the tag list below the editor.`)
    const end = at + token[0].length
    if (token[1]) {
      if (!parent) return fail(`The closing </${tag}> has no opening tag.`)
      if (parent.tag !== tag)
        return fail(
          `Close <${parent.tag}> with </${parent.tag}> before </${tag}>. The last tag opened closes first.`,
        )
      if (tag === 'details' && !hasSibling) return fail('Give <details> a <summary> label.')
      parent.close = at
      parent.end = end
      stack.pop()
    } else {
      if (elements.length >= 30 || stack.length >= 6)
        return fail('Keep the page to 30 elements and six levels of nesting.')
      const error = structure(parent, tag, hasSibling)
      if (error) return fail(error)
      if (tag === 'main' && (parent || elements.some((e) => e.tag === 'main')))
        return fail('Use one <main> at the top level in this lab.')
      const element: Hold = { tag, children: [], start: at, close: end, end }
      elements.push(element)
      siblings.push(element)
      stack.push(element)
    }
    at = end
  }
  const last = stack.at(-1)
  if (last) return fail(`Still inside <${last.tag}>. Add </${last.tag}> where its contents end.`)
  return { children, elements }
}
export function retag(source: string, index: number, tag: Tag) {
  const node = parseMarkup(source).elements[index]
  if (!node) return source
  const body = source.slice(source.indexOf('>', node.start) + 1, node.close)
  const result = `${source.slice(0, node.start)}<${tag}>${body}</${tag}>${source.slice(node.end)}`
  return result.length <= markupLimit ? result : source
}
export const markupStart = (a: Markup) => a.starter
export const markupExample = (a: Markup) => a.sample
export const markupDraft = (_: Markup, answer: string) => answer.length <= markupLimit

function significant(pieces: Piece[], container?: Tag): Piece[] {
  const merged: Piece[] = []
  function visit(list: Piece[]) {
    for (const node of list) {
      if (typeof node !== 'string') {
        if (node.tag === 'span' && (simple(container) || container === 'li')) visit(node.children)
        else merged.push(node)
      } else {
        const previous = merged.at(-1)
        if (typeof previous === 'string') merged[merged.length - 1] = previous + node
        else merged.push(node)
      }
    }
  }
  visit(pieces)
  return merged.flatMap<Piece>((node) =>
    typeof node === 'string' ? (node.trim() ? [node.trim().replace(/\s+/g, ' ')] : []) : [node],
  )
}
function difference(actual: Piece[], goal: Piece[], container?: Tag): string | undefined {
  const got = significant(actual, container)
  const wanted = significant(goal, container)
  const where = container ? `inside <${container}>` : 'at the top level'
  for (const [i, expected] of wanted.entries()) {
    const item = got[i]
    if (typeof expected === 'string') {
      if (item !== expected)
        return `Keep “${expected}” together as text ${where}. Check its spelling and boundaries.`
      continue
    }
    if (!item)
      return `There is a ${meaning[expected.tag]} missing ${where}. Check where its parent closes.`
    if (typeof item === 'string')
      return `“${item}” is plain text ${where}. Give it the role of a ${meaning[expected.tag]}.`
    if (item.tag !== expected.tag)
      return `<${item.tag}> makes a ${meaning[item.tag]} ${where}. We need a ${meaning[expected.tag]} here.`
    const issue = difference(item.children, expected.children, expected.tag)
    if (issue) return issue
  }
  if (got.length > wanted.length)
    return `There is extra content ${where}. Check the closing tag of the previous element.`
}
export function markupError(a: Markup, answer: string) {
  const page = parseMarkup(answer)
  if (page.error) return page.error
  const errors = [a.sample, ...(a.alternatives ?? [])].map((sample) =>
    difference(page.children, parseMarkup(sample).children),
  )
  if (errors.every(Boolean)) return errors[0]
}
export function markupIssues(a: Markup) {
  const issues: string[] = []
  if ([a.sample, ...(a.alternatives ?? [])].some((s) => !s.trim() || parseMarkup(s).error))
    issues.push('Invalid HTML example')
  if (!markupDraft(a, a.starter) || !markupError(a, a.starter))
    issues.push('Invalid or already complete HTML draft')
  if (
    a.swap &&
    (!a.swap.length ||
      new Set(a.swap).size !== a.swap.length ||
      parseMarkup(a.starter).error ||
      a.swap.some((t) => !tags.includes(t)))
  )
    issues.push('Check the tag controls')
  return issues
}
