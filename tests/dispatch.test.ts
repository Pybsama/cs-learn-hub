import test from 'node:test'
import assert from 'node:assert/strict'
import {
  type Dispatch,
  type Endpoint,
  dispatchDraft,
  dispatchError,
  dispatchExample,
  dispatchIssues,
  respond,
  dispatchView,
} from '../src/engine/dispatch'
const routes: Endpoint[] = [
  { method: 'GET', path: '/kit/<int:n>', name: 'kit', read: 'number', reply: 'Kit' },
  { method: 'POST', path: '/kit/3', name: 'rename', read: 'form', reply: 'New' },
  { method: 'GET', path: '/kit/2', name: 'special', read: 'fixed', reply: 'Last' },
]
test('match method and path, preferring a matching static route to an integer route', () => {
  const read = (path: string, method = 'GET' as 'GET' | 'POST') =>
    respond(routes, { method, path, query: 'Tin', form: 'Leaf' })
  assert.equal(read('/kit/3').body, 'Kit 3')
  assert.equal(read('/kit/3', 'POST').body, 'New Leaf')
  assert.equal(read('/kit/02').body, 'Kit 2')
  assert.equal(read('/kit/2').body, 'Last')
  assert.equal(read('/kit/2', 'POST').status, 405)
  for (const path of ['/kit/3/', '/kit/-1', '/Kit/3', '/kit/three']) assert.equal(read(path).status, 404)
  assert.equal(read('/kit/03', 'POST').status, 405)
})
const send: Dispatch = {
  kind: 'dispatch',
  mode: 'send',
  routes,
  starter: 'GET /kit/3 none',
  sample: 'POST /kit/3 form',
  word: 'Bay',
  goal: { name: 'rename', body: 'New Bay' },
}
test('a POST may have a query, but request.form and request.args read different values', () => {
  assert.equal(dispatchView(send, 'POST /kit/3 args').result.body, 'New missing')
  assert.match(dispatchError(send, 'POST /kit/3 args') ?? '', /form/)
  assert.equal(dispatchError(send, send.sample), undefined)
  assert.match(dispatchError(send, 'GET /kit/3 none') ?? '', /kit.*rename/)
  assert.ok(dispatchDraft(send, 'GET /kit/ none'))
  assert.ok(dispatchDraft(send, 'GET  none'))
  assert.ok(dispatchDraft(send, 'GET /bad path none'))
  assert.match(dispatchError(send, 'GET /bad path none') ?? '', /Enter a path/)
  assert.ok(dispatchError(send, 'POST /kit/3?item=Bay form'))
  assert.deepEqual(dispatchIssues(send), [])
})
const edit: Dispatch = {
  kind: 'dispatch',
  mode: 'repair',
  routes: [{ method: 'GET', path: '/read', name: 'buy', read: 'args', reply: 'Booked' }],
  starter: 'GET /read args',
  sample: 'POST /book form',
  request: { method: 'POST', path: '/book', query: 'Tin', form: 'Clay' },
  goal: { name: 'buy', body: 'Booked Clay' },
}
test('a repaired endpoint handles a fixed incoming request without silently changing it', () => {
  assert.match(dispatchError(edit, edit.starter) ?? '', /404/)
  assert.match(dispatchError(edit, 'GET /book args') ?? '', /405/)
  assert.doesNotMatch(dispatchError(edit, 'GET /book args') ?? '', /Try GET/)
  assert.match(dispatchError(edit, 'POST /book args') ?? '', /Tin.*Clay/)
  assert.equal(dispatchError(edit, edit.sample), undefined)
  assert.deepEqual(dispatchIssues(edit), [])
  assert.ok(dispatchIssues({ ...edit, starter: 'GET /x args' }).length)
})
test('predict the actual status and successful response text', () => {
  const p: Dispatch = {
    kind: 'dispatch',
    mode: 'predict',
    routes,
    request: { method: 'GET', path: '/kit/12' },
  }
  assert.equal(dispatchExample(p), '200 Kit 12')
  assert.equal(dispatchError(p, ' 200  Kit 12 '), undefined)
  assert.match(dispatchError(p, '405') ?? '', /200/)
  assert.match(dispatchError(p, '200 Kit 2') ?? '', /Kit 12/)
  assert.equal(dispatchExample({ ...p, request: { method: 'POST', path: '/kit/12' } }), '405')
})
