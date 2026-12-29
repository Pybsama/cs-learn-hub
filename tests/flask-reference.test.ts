import { findFlask } from '../scripts/runtimes'
import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { type Endpoint, type Visit, dispatchView, respond, verbs } from '../src/engine/dispatch'
import { lessons } from '../src/curriculum'

const python = findFlask()
const needsFlask = { skip: !python && 'Flask reference fixture unavailable. See docs/TESTING.md.' }
function reference(kind: string, cases: unknown[]) {
  const run = spawnSync(python ?? 'python3', ['-I', 'tests/support/flask_reference.py'], {
    input: JSON.stringify({ kind, cases }),
    encoding: 'utf8',
    timeout: 20000,
  })
  assert.equal(run.status, 0, run.error?.message ?? run.stderr)
  return JSON.parse(run.stdout)
}
const tasks = lessons.flatMap((l) => [...l.steps, ...l.reviews])
test(
  'the route model matches Flask routing, conversions, method errors and data sources',
  needsFlask,
  (t) => {
    const cases: { routes: Endpoint[]; requests: Visit[] }[] = []
    function add(routes: Endpoint[], extra: Visit[] = []) {
      const paths = new Set([
        '/other',
        '/a/1',
        '/a/0',
        '/a/012',
        '/a/1/',
        '/a/-2',
        '/a/x',
        '/A/1',
        ...routes.map((r) => r.path.replace('<int:n>', '6')),
      ])
      const requests = [...paths].flatMap((path) =>
        verbs.flatMap((method) =>
          [undefined, 'Ray'].flatMap((query) =>
            (method === 'GET' ? [undefined] : [undefined, 'Fox']).map((form) => ({
              method,
              path,
              query,
              form,
            })),
          ),
        ),
      )
      cases.push({ routes, requests: [...requests, ...extra] })
    }
    add([
      { name: 'static_one', method: 'GET', path: '/a/1', read: 'fixed', reply: 'One' },
      { name: 'numeric', method: 'GET', path: '/a/<int:n>', read: 'number', reply: 'Number' },
      { name: 'data', method: 'POST', path: '/a/1', read: 'form', reply: 'Tag' },
    ])
    for (const { activity: a } of tasks) {
      if (a.kind !== 'dispatch') continue
      if (a.mode === 'predict') add(a.routes, [a.request])
      else
        for (const s of [a.starter, a.sample]) {
          const { request, routes } = dispatchView(a, s)
          add(routes, [request])
        }
    }
    const expected = cases.map(({ routes, requests }) =>
      requests.map((req) => {
        const { status, name, body } = respond(routes, req)
        return [status, name, body]
      }),
    )
    assert.deepEqual(reference('dispatch', cases), expected)
    t.diagnostic(`${expected.flat().length} requests compared with the Flask test client`)
  },
)

test(
  'separate Flask clients and a shared SQLite table reproduce visits and session resets',
  needsFlask,
  async (t) => {
    const { scopes, visitTrace, stopsFromCommands } = await import('../src/engine/visits')
    const cases: {
      fields: { name: string; initial: string }[]
      trips: import('../src/engine/visits').Stop[]
      plan: string
    }[] = []
    for (const { activity: a } of tasks) {
      if (a.kind !== 'visits') continue
      const plans = a.fields.reduce<string[]>(
        (arr) => arr.flatMap((p) => scopes.map((s) => `${p} ${s}`.trim())),
        [''],
      )
      const trips = a.mode === 'probe' ? stopsFromCommands(a.sample) : a.trips
      for (const plan of plans) cases.push({ fields: a.fields, trips, plan })
    }
    assert.ok(cases.length)
    const expected = cases.map(({ fields, trips, plan }) =>
      visitTrace(fields, trips, plan).map((f) => f.reply),
    )
    assert.deepEqual(reference('visits', cases), expected)
    t.diagnostic(`${expected.flat().length} replies in ${cases.length} two-browser timelines`)
  },
)
test(
  'HTML source and committed rows match Flask, Jinja and SQLite for each view configuration',
  needsFlask,
  async (t) => {
    const { renderTrace } = await import('../src/engine/render')
    const cases: unknown[] = []
    const expected: unknown[] = []
    for (const { activity: a } of tasks) {
      if (a.kind !== 'render') continue
      for (const write of ['save', 'skip'])
        for (const source of ['before', 'current', 'draft'])
          for (const use of ['title', 'room']) {
            const plan = `${write} ${source}`
            const { id, rows, submitted, tag } = a
            const item = renderTrace(
              { ...a, mode: 'slot', plan, use: 'title', starter: 'literal' },
              `{{ ${use} }}`,
            )
            cases.push({ id, rows, submitted, template: `<${tag}>{{ ${use} }}</${tag}>`, plan })
            expected.push([item.html, item.rows])
          }
    }
    assert.ok(cases.length)
    assert.deepEqual(reference('render', cases), expected)
    t.diagnostic(`${cases.length} local template responses and resulting tables`)
  },
)
