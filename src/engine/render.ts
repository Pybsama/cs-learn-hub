import { validOptions } from './query'
type Pair = [title: string, room: string]
export type Render = {
  kind: 'render'
  rows: [Pair, Pair]
  id: 1 | 2
  submitted: string
  tag: 'h1' | 'p'
} & (
  | { mode: 'slot'; plan: string; starter: string; use: 'title' | 'room' }
  | {
      mode: 'wire'
      starter: string
      sample: string
      fields?: number[]
      goal: { saved: string; shown: string }
    }
  | { mode: 'inspect'; plan: string; question: 'html' | 'visible' | 'saved' }
)
export const renderChoices = [
  { label: 'Database action', options: ['Read only', 'Update this title'], codes: ['skip', 'save'] },
  {
    label: 'Pass as title',
    options: ['Earlier lookup', 'Current lookup', 'Trimmed draft'],
    codes: ['before', 'current', 'draft'],
  },
]

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&#34;',
}
export function escapeHTML(text: string) {
  return text.replace(/[&<>'"]/g, (c) => entities[c])
}
export function renderTrace(a: Render, s: string) {
  const [operation, source] = (a.mode === 'wire' ? s : a.plan).split(' ')
  const slot = a.mode === 'slot' ? s.trim() : '{{ title }}'
  const variable = /^\{\{\s*([A-Za-z_]\w*)\s*\}\}$/.exec(slot)?.[1]
  const draft = a.submitted.trim()
  const rows = a.rows.map(([title, room]): Pair => [title, room])
  const [before, room] = rows[a.id - 1]
  if (operation === 'save') rows[a.id - 1][0] = draft
  const saved = rows[a.id - 1][0]
  const title = source === 'before' ? before : source === 'draft' ? draft : saved
  const issue = variable
    ? variable === 'room' || variable === 'title'
      ? undefined
      : `No value named ${variable} was passed here. Compare the names in render_template.`
    : /^[A-Za-z0-9 ]+$/.test(slot)
      ? undefined
      : 'Use one template variable like {{ room }}. This lab models plain names only.'
  const shown = issue ? '' : variable === 'room' ? room : variable === 'title' ? title : slot
  const encoded = escapeHTML(shown)
  const markup = (text: string) => `<${a.tag}>${text}</${a.tag}>`
  const code = `before = read_title(${a.id})\ndraft = request.form["title"].strip()\n${operation === 'save' ? `save_title(${a.id}, draft)\n` : ''}return render_template("card.html",\n  title=${source === 'current' ? `read_title(${a.id})` : source},\n  room=read_room(${a.id}))`
  return {
    rows,
    saved,
    before,
    draft,
    shown,
    encoded,
    html: markup(encoded),
    issue,
    template: markup(slot),
    variable,
    code,
    title,
    room,
  }
}

export const renderStart = (a: Render) => (a.mode === 'inspect' ? '' : a.starter)
export function renderExample(a: Render) {
  if (a.mode === 'slot') return `{{ ${a.use} }}`
  if (a.mode === 'wire') return a.sample
  const trace = renderTrace(a, '')
  return a.question === 'html' ? trace.encoded : a.question === 'saved' ? trace.saved : trace.shown
}
export function renderDraft(a: Render, s: string) {
  return (
    s.length <= 100 &&
    !/[\r\n]/.test(s) &&
    (a.mode !== 'wire' || validOptions(renderChoices, a.starter, s, a.fields))
  )
}
export function renderError(a: Render, s: string) {
  if (!renderDraft(a, s)) return 'Use the view controls or enter one short line.'
  const trace = renderTrace(a, s)
  if (trace.issue) return trace.issue
  if (a.mode === 'wire') {
    if (trace.saved !== a.goal.saved)
      return `Row ${a.id} stored “${trace.saved}”. We need “${a.goal.saved}” after this request. Check whether the view wrote to the database.`
    if (trace.shown !== a.goal.shown)
      return `The page says “${trace.shown}”. We need “${a.goal.shown}”. The stored title is right. Which value went into render_template?`
  } else if (a.mode === 'slot') {
    if (!trace.variable)
      return `“${s}” is literal text. Use a template variable so it can change with each record.`
    if (trace.variable !== a.use)
      return `{{ ${trace.variable} }} displays “${trace.shown}”. Check which name holds the requested field.`
  } else if (s.trim() !== renderExample(a)) {
    if (a.question === 'saved')
      return `Row ${a.id} holds “${trace.saved}”. Only save_title changes the stored value. Check whether the function used it.`
    if (a.question === 'html')
      return `The response source contains “${trace.encoded}”. The browser reads that as “${trace.shown}”. Check which characters become references.`
    return `The browser displays “${trace.shown}”. Read the text inside the element after HTML character references are interpreted.`
  }
}
export function renderIssues(a: Render) {
  if (
    ![1, 2].includes(a.id) ||
    !['p', 'h1'].includes(a.tag) ||
    a.rows.length !== 2 ||
    a.rows.some((r) => r.length !== 2) ||
    ![...a.rows.flat(), a.submitted].every(
      (s) => s.trim() && /^[ -~]{1,28}$/.test(s) && !s.trim().includes('  '),
    )
  )
    return ['Invalid poster or form inputs']
  const valid = (plan: string) => validOptions(renderChoices, plan, plan)
  if (
    a.mode === 'wire'
      ? !valid(a.starter) || !valid(a.sample) || a.fields?.some((i) => !renderChoices[i])
      : !valid(a.plan)
  )
    return ['Invalid rendering plan']
  if (
    !renderDraft(a, renderStart(a)) ||
    !renderError(a, renderStart(a)) ||
    renderError(a, renderExample(a))
  )
    return ['Check the initial and final template states']
  return []
}
