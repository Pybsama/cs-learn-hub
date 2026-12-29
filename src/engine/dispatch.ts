type Method = 'GET' | 'POST'
export interface Endpoint {
  method: Method
  path: string
  name: string
  read: 'fixed' | 'number' | 'args' | 'form'
  reply: string
}
export interface Visit {
  method: Method
  path: string
  query?: string
  form?: string
}
type Goal = { name: string; body: string }
type Editor = { starter: string; sample: string; goal: Goal; fields?: number[] }
export type Dispatch = { kind: 'dispatch'; routes: Endpoint[] } & (
  | ({ mode: 'send'; word: string } & Editor)
  | ({ mode: 'repair'; request: Visit } & Editor)
  | { mode: 'predict'; request: Visit }
)
export const verbs = ['GET', 'POST'] as const
const url = /^\/[a-zA-Z0-9-]+(?:\/[a-zA-Z0-9-]+)?\/?$/
const outPattern = /^\/[a-zA-Z0-9-]+(?:\/[a-zA-Z0-9-]+)?$/
const integerPattern = /^\/[a-zA-Z0-9-]+\/<int:n>$/

export function respond(routes: Endpoint[], request: Visit) {
  const { method, path, query, form } = request
  const match = routes.filter(
    (r) =>
      r.path === path ||
      (integerPattern.test(r.path) &&
        path.startsWith(r.path.split('<')[0]) &&
        /^\d+$/.test(path.slice(r.path.indexOf('<')))),
  )
  const allowed = match.filter((r) => r.method === method)
  const handler = allowed.find((r) => r.path === path) ?? allowed[0]
  if (!handler)
    return {
      status: match.length ? 405 : 404,
      body: '',
      name: '',
      detail: match.length
        ? `Path found. The server currently accepts ${match[0].method} here.`
        : 'No route pattern fits this path.',
    }
  const { read, reply, name } = handler
  const value =
    read === 'number'
      ? path.slice(path.lastIndexOf('/') + 1).replace(/^0+(?=\d)/, '')
      : read === 'args'
        ? query
        : form
  const detail =
    read === 'number'
      ? `n = ${value}`
      : read === 'fixed'
        ? 'Uses a fixed reply'
        : `request.${read} · item = ${value ?? 'missing'}`
  const body = read === 'fixed' ? reply : `${reply} ${value ?? 'missing'}`
  return { status: 200, body, name, detail }
}
export function handlerCode(e: Endpoint) {
  const n = e.read === 'number'
  const get = ['form', 'args'].includes(e.read)
    ? `  item = request.${e.read}.get("item", "missing")\n`
    : ''
  const suffix = n ? ' + str(n)' : get ? ' + item' : ''
  return `@app.${e.method.toLowerCase()}("${e.path}")\ndef ${e.name}(${n ? 'n' : ''}):\n${get}  return "${e.reply}${suffix ? ' ' : ''}"${suffix}`
}
export function visitLines({ method, path, query, form }: Visit) {
  return `${method} ${path}${query ? `?item=${query}` : ''}${form ? `\nForm body · item=${form}` : ''}`
}

export function dispatchParts(s: string) {
  const pieces = s.split(' ')
  return { method: pieces[0] as Method, path: pieces.slice(1, -1).join(' '), data: pieces.at(-1) ?? '' }
}
export function dispatchView(a: Dispatch, s: string) {
  const { method, path, data } = dispatchParts(s)
  const request =
    a.mode !== 'send'
      ? a.request
      : {
          method,
          path,
          query: data === 'args' ? a.word : undefined,
          form: data === 'form' ? a.word : undefined,
        }
  const routes =
    a.mode !== 'repair'
      ? a.routes
      : [{ ...a.routes[0], method, path, read: data as Endpoint['read'] }, ...a.routes.slice(1)]
  const result = respond(routes, request)
  const issue =
    a.mode === 'repair' &&
    (!outPattern.test(path) || routes.slice(1).some((r) => r.method === method && r.path === path))
      ? 'Give this handler a unique method and path such as /book, without a trailing slash.'
      : !url.test(request.path)
        ? 'Enter a path like /song or /song/4. Put data in the separate item control.'
        : request.method === 'GET' && request.form
          ? 'This lab sends form bodies with POST. For GET use the query in the URL.'
          : undefined
  return { request, routes, result, issue }
}
export function dispatchStart(a: Dispatch) {
  return a.mode === 'predict' ? '' : a.starter
}
export function dispatchExample(a: Dispatch) {
  if (a.mode !== 'predict') return a.sample
  const { status, body } = respond(a.routes, a.request)
  return `${status} ${body}`.trim()
}
export function dispatchDraft(a: Dispatch, s: string) {
  if (s.length > 100 || /[\r\n]/.test(s)) return false
  if (a.mode === 'predict') return true
  const { method, path, data } = dispatchParts(s)
  const options = a.mode === 'repair' ? ['args', 'form'] : ['args', 'form', 'none']
  return (
    s.split(' ').length >= 3 &&
    path.length <= 32 &&
    verbs.includes(method) &&
    options.includes(data) &&
    (!a.fields ||
      [method, path, data].every((part, i) => a.fields?.includes(i) || part === a.starter.split(' ')[i]))
  )
}
export function dispatchError(a: Dispatch, s: string) {
  if (!dispatchDraft(a, s)) return 'Check the controls and path format.'
  const { result, issue } = dispatchView(a, s)
  if (issue) return issue
  const { status, body, name, detail } = result
  if (a.mode === 'predict') {
    const guess = s.trim().replace(/\s+/g, ' ')
    if (!guess) return 'Follow the method and path first. Enter a status and any successful reply.'
    if (guess.split(' ')[0] !== String(status))
      return `This request gets ${status}. ${name ? `It reaches ${name}().` : detail}`
    if (guess !== dispatchExample(a))
      return status === 200
        ? `${detail}. The returned text is “${body}”.`
        : 'Only enter the error status here.'
    return
  }
  if (status !== 200)
    return `${status} · ${detail} ${a.mode === 'repair' ? 'Compare the decorator with the fixed request.' : 'Check how the browser addresses the server.'}`
  if (name !== a.goal.name)
    return `This reaches ${name}(). Aim for ${a.goal.name}(). Compare the method and path together.`
  if (body !== a.goal.body)
    return `The response says “${body}” and the goal is “${a.goal.body}”. ${detail}. Check which value the handler reads.`
}
export function dispatchIssues(a: Dispatch) {
  const routes = a.routes
  const validValue = (s: string) => /^[a-zA-Z0-9-]{1,14}$/.test(s)
  if (
    !routes.length ||
    routes.length > 3 ||
    new Set(routes.map((r) => r.name)).size !== routes.length ||
    new Set(routes.map((r) => r.method + r.path)).size !== routes.length ||
    routes.some(
      (e) =>
        !verbs.includes(e.method) ||
        !/^[a-z][a-z0-9_]*$/.test(e.name) ||
        !validValue(e.reply) ||
        !['fixed', 'args', 'form', 'number'].includes(e.read) ||
        !(e.read === 'number' ? integerPattern : outPattern).test(e.path),
    )
  )
    return ['Invalid Flask route table']
  if (
    a.mode === 'send'
      ? !validValue(a.word)
      : !verbs.includes(a.request.method) ||
        !url.test(a.request.path) ||
        [a.request.query, a.request.form].some((v) => v !== undefined && !validValue(v))
  )
    return ['Check the request']
  if (a.mode === 'repair' && a.starter !== [routes[0].method, routes[0].path, routes[0].read].join(' '))
    return ['Starter diverges from the handler']
  if (
    a.mode !== 'predict' &&
    (!dispatchDraft(a, a.starter) ||
      dispatchView(a, a.starter).issue ||
      a.fields?.some((i) => ![0, 1, 2].includes(i)))
  )
    return ['Invalid request controls']
  if (!dispatchError(a, dispatchStart(a)) || dispatchError(a, dispatchExample(a)))
    return ['Route task unreachable or already solved']
  return []
}
