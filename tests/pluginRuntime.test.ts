import assert from 'node:assert/strict'
import test from 'node:test'
import { runPlugin } from '../src/engine/runPlugin'
import { accepts, draftLimit, type LiveCheck } from '../src/engine/plugin'
import { pythonCheck } from '../src/engine/python/grade'
import { pluginIssues } from '../src/engine/plugins'

test('standalone tools and graded plugins are checked against their own course', () => {
  const valid = (value: string) => value.length <= 20
  const workshop = { starter: '', valid }
  const check = (answer: string) => ({ ok: answer === 'one', message: 'Count the lamps.' })
  const exercises = { count: { starter: '', example: 'one', valid, check } }
  const graded = { id: 'quiz', version: 1, exercises }
  const free = { id: 'lab', version: 1, workshop }
  const both = { ...free, exercises }
  const view = { sample: { tools: [{ id: 'lab', label: 'Open the lab' }] } }
  assert.deepEqual(pluginIssues({ sample: [free, graded] }, view), [])
  assert.deepEqual(pluginIssues({ sample: [both] }, view), [])
  assert.deepEqual(pluginIssues({ sample: [graded] }, { sample: {} }), [])
  assert.match(pluginIssues({ sample: [graded] }, view).join(), /needs a workshop/)
  assert.match(pluginIssues({ sample: [free] }, { sample: {} }).join(), /matching tool/)
  assert.match(pluginIssues({ sample: [free, free] }, view).join(), /duplicate tool/)
  assert.match(pluginIssues({ sample: [{ ...free, version: 0 }] }, view).join(), /positive version/)
  const broken = { ...free, workshop: { ...workshop, valid: () => false } }
  assert.match(pluginIssues({ sample: [broken] }, view).join(), /workshop starter/)
  const repeated = { ...both, exercises: { count: { ...exercises.count, example: '' } } }
  assert.match(pluginIssues({ sample: [repeated] }, view).join(), /lab\/count/)
})

function session() {
  const controller = new AbortController()
  const mock = {
    onmessage: (_e: { data: unknown }) => {},
    stopped: 0,
    terminate() {
      this.stopped++
    },
    postMessage(answer: string) {
      assert.equal(answer, 'revision')
    },
  }
  const spec: LiveCheck = {
    worker: () => mock as unknown as Worker,
    request: (answer) => answer,
    feedback: (result) => ({ ok: result === true, message: 'Checked' }),
  }
  const submit = () => runPlugin(spec, 'revision', controller.signal)
  return { controller, mock, spec, submit, send: (data: unknown) => mock.onmessage({ data }) }
}

test('one live submission terminates on its first result and ignores late messages', async () => {
  for (const ok of [false, true]) {
    const { submit, send, mock } = session()
    const result = submit()
    send({ state: 'running' })
    send({ state: 'preview', output: 'a hint' })
    send({ state: 'done', result: ok })
    send({ state: 'done', result: !ok })
    assert.deepEqual(await result, { ok, message: 'Checked' })
    assert.equal(mock.stopped, 1)
  }
})

test('a live check needs a running worker and a result before grading', async () => {
  for (const messages of [
    [{ state: 'done', result: true }],
    [{ state: 'running' }, { state: 'done' }],
    [{ state: 'running' }, { state: 'running' }],
  ]) {
    const { submit, send, mock, spec } = session()
    let grades = 0
    spec.feedback = () => {
      grades++
      return { ok: true, message: 'Checked' }
    }
    const result = submit()
    for (const message of messages) send(message)
    await assert.rejects(result, /unavailable/)
    assert.equal(grades, 0)
    assert.equal(mock.stopped, 1)
  }
})

test('a failed launch, invalid response or aborted live check never returns a score', async () => {
  for (const mode of ['failed', 'abort', 'malformed', 'request', 'exception']) {
    const { submit, send, mock, spec, controller } = session()
    if (mode === 'request')
      spec.request = () => {
        throw new Error('request')
      }
    if (mode === 'malformed') spec.feedback = () => ({ ok: false, message: '' })
    if (mode === 'exception')
      spec.feedback = () => {
        throw new Error('response')
      }
    const result = submit()
    if (mode === 'abort') controller.abort()
    if (mode === 'failed') send({ state: 'failed' })
    if (mode === 'malformed' || mode === 'exception') send({ state: 'running' })
    send({ state: 'done', result: true })
    await assert.rejects(result, /unavailable/)
    assert.equal(mock.stopped, 1)
  }
})

test('live grading stops a hung worker, including a worker that never finishes loading', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const running of [true, false]) {
    const { submit, send, mock } = session()
    const result = submit()
    if (running) send({ state: 'running' })
    t.mock.timers.tick(running ? 4000 : 60000)
    await assert.rejects(result, /unavailable/)
    assert.equal(mock.stopped, 1)
  }
})

test('plugin drafts are bounded and Python grading cases never come from the learner', () => {
  const format = { starter: '', valid: () => true }
  assert.equal(accepts(format, 'x'.repeat(draftLimit)), true)
  assert.equal(accepts(format, 'x'.repeat(draftLimit + 1)), false)
  assert.equal(
    accepts(
      {
        ...format,
        valid: () => {
          throw new Error()
        },
      },
      'bad',
    ),
    false,
  )
  const grade = pythonCheck('fixed tests', 'yes', 'retry')
  assert.deepEqual(grade.request('code'), {
    mode: 'tests',
    draft: { code: 'code', tests: 'fixed tests', input: '', notes: '' },
  })
  assert.equal(grade.feedback({ ok: false, output: 'Passed' }).ok, false)
  assert.throws(() => grade.feedback({ ok: true }))
})

test('an interrupted Python test run never becomes a graded attempt', async () => {
  const { spec, submit, send, mock } = session()
  spec.feedback = pythonCheck('fixed tests', 'yes', 'retry').feedback
  const result = submit()
  send({ state: 'running' })
  send({
    state: 'done',
    result: { ok: false, output: 'partial', problem: 'Output stopped at 16 KB.' },
  })
  await assert.rejects(result, /unavailable/)
  assert.equal(mock.stopped, 1)
})
