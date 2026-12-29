import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { hasPython } from '../scripts/runtimes'
import { pythonLessons } from '../src/curriculum/cs50p'
import results from '../src/curriculum/cs50p/results.json' with { type: 'json' }
import { example } from '../src/engine/author'
import { check, initialAnswer, validDraft } from '../src/engine/check'
import { describeAnswer } from '../src/engine/describe'
import {
  type PyLab,
  type PyLabResults,
  maxPrediction,
  pyLabCode,
  pyLabDraft,
  pyLabError,
  pyLabExample,
  pyLabIssues,
  pyLabKey,
  pyLabRun,
  pyLabStart,
  pyLabTrace,
  pyLabVariants,
} from '../src/engine/pyLab'

function activity(lessonId: string, taskId: string) {
  const lesson = pythonLessons.find((item) => item.id === lessonId)
  assert.ok(lesson)
  const task = [...lesson.steps, ...lesson.reviews].find((item) => item.id === taskId)
  assert.ok(task && task.activity.kind === 'pyLab')
  return task.activity
}

test('every authored combination reopens the right case results and accepts all valid solutions', (t) => {
  let combinations = 0
  for (const lesson of pythonLessons) {
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      const a = task.activity
      if (a.kind !== 'pyLab') continue
      const name = `${lesson.id}/${task.id}`
      assert.deepEqual(pyLabIssues(a), [], name)
      assert.ok(validDraft(task, initialAnswer(task)), name)
      assert.equal(check(task, initialAnswer(task)).ok, false, name)
      assert.equal(check(task, example(task)).ok, true, name)
      if (a.mode === 'predict') {
        assert.equal(example(task), JSON.stringify(a.cases.map((c) => c.output)), name)
        assert.ok(describeAnswer(task, example(task)).includes(a.cases[0].label))
        for (const [index, c] of a.cases.entries()) {
          const trace = pyLabTrace(a, index)
          assert.ok(trace?.frames.length, name)
          assert.equal(trace.output, c.output, name)
          const lines: string[] = `${a.code}\n${c.run}`.split('\n')
          for (const frame of trace.frames) {
            assert.ok(lines[frame.line]?.trim(), name)
            assert.ok(frame.note && frame.scope && c.output.startsWith(frame.output), name)
          }
        }
        continue
      }
      const { rows } = (results as unknown as PyLabResults)[pyLabKey(a)]
      for (const [i, choices] of pyLabVariants(a).entries()) {
        const answer = JSON.stringify(choices)
        assert.equal(validDraft(task, answer), true, name)
        assert.equal(describeAnswer(task, answer), pyLabCode(a, choices), name)
        assert.deepEqual(pyLabRun(a, choices), rows[i], name)
        const matches: boolean = a.cases.every((c, j) => c.output === rows[i][j])
        assert.equal(check(task, answer).ok, matches, name)
        combinations++
      }
    }
  }
  assert.ok(combinations > 0)
  t.diagnostic(`${combinations} code combinations checked`)
})

test('a partial match fails at the first different case, and multiple valid fixes work', () => {
  const board = activity('p-project', 'board')
  const chooseFirst = ['t >= now', 'left[0]']
  assert.deepEqual(pyLabRun(board, chooseFirst), ['20', '40', 'Closed'])
  assert.match(pyLabError(board, JSON.stringify(chooseFirst)) ?? '', /Extra sailing.*40.*25/)
  assert.equal(pyLabError(board, JSON.stringify(['t >= now', 'min(left)'])), undefined)

  const badge = activity('p-variables', 'badge')
  for (const option of ['name.strip().upper()', 'name.upper().strip()'])
    assert.equal(pyLabError(badge, JSON.stringify([option])), undefined)
})

test('a stopped program keeps its error class and source line separate from printed text', () => {
  const ribbon = activity('p-variables', 'ribbon')
  const integer = ['int(label)', 'length * 2']
  assert.deepEqual(pyLabRun(ribbon, integer), [{ error: 'ValueError', line: 2, output: '' }])
  assert.match(pyLabError(ribbon, JSON.stringify(integer)) ?? '', /Ribbon reel.*ValueError.*line 2/)
  assert.equal(pyLabRun(ribbon, ['float(label)', 'length * 2'])?.[0], '2.5 m')
})

test('a generator stops on return, and the replay preserves each separate yield', () => {
  const route = activity('p-generators', 'route')
  assert.match(pyLabError(route, pyLabStart(route)) ?? '', /line 2.*end.*Oak/)
  const trace = pyLabTrace(activity('p-generators', 'rest'), 0)
  assert.ok(trace)
  assert.equal(trace.frames[0].locals.stream, 'generator (created)')
  assert.equal(trace.frames.at(-1)?.locals.stream, 'generator (closed)')
  const pauses = trace.frames.filter((frame) => frame.note.startsWith('Yield'))
  assert.deepEqual(
    pauses.map((frame) => frame.locals.n),
    ['3', '5', '8'],
  )
  assert.equal(trace.output, '3 13 done')
})

test('recorded iterator labels leave the underlying data available to the program', () => {
  const csv = pyLabTrace(activity('p-csv', 'digits'), 0)
  assert.equal(csv?.frames[0].locals.rows, 'CSV reader')
  const filtered = pyLabTrace(activity('p-comprehensions', 'map'), 0)
  assert.equal(filtered?.frames[0].locals.items, 'filter iterator')
})

test('predictions preserve line breaks, case and spacing and explain the first mismatch', () => {
  const prediction: PyLab = {
    kind: 'pyLab',
    mode: 'predict',
    code: 'def show(n):\n    print("Go " * n, end="!")',
    cases: [
      { label: 'Once', run: 'show(1)', output: 'Go !' },
      { label: 'Again', run: 'show(1)\nprint()\nshow(2)', output: 'Go !\nGo Go !' },
    ],
  }
  const answer = (one: string, two = '') => pyLabError(prediction, JSON.stringify([one, two]))
  assert.equal(pyLabStart(prediction), '["",""]')
  assert.match(answer('') ?? '', /Once.*Enter/)
  assert.match(answer('go !') ?? '', /capital/)
  assert.match(answer('"Go !"') ?? '', /quotation/)
  assert.match(answer('Go!') ?? '', /spaces/)
  assert.match(answer('Go !', 'Go !\nGo !') ?? '', /Again.*line 2/)
  assert.equal(answer('Go !', 'Go !\nGo Go !'), undefined)
  assert.equal(pyLabDraft(prediction, JSON.stringify(['a\nb', ''])), false)
  assert.equal(pyLabDraft(prediction, JSON.stringify(['', 'a'.repeat(maxPrediction + 1)])), false)
})

test('corrupt drafts and arbitrary snippets cannot select or run a program', () => {
  const boat = activity('p-variables', 'boat')
  for (const answer of [
    '',
    '{}',
    '[]',
    '[0]',
    '[null]',
    '[["boat"]]',
    '["boat","boat"]',
    '["other()"]',
  ]) {
    assert.equal(pyLabDraft(boat, answer), false)
    assert.ok(pyLabError(boat, answer))
  }
  assert.equal(pyLabRun(boat, ['other()']), undefined)
  assert.equal(pyLabRun(boat, []), undefined)
  assert.equal(pyLabExample(boat), '["boat"]')
  assert.equal(pyLabCode(boat, ['"$&"']), 'boat = "Orca"\nprint("$&")')
})

test('bad settings, stale cases, impossible outputs and solved starters cannot ship', () => {
  const boat = activity('p-variables', 'boat')
  const original = boat.cases[0]
  const issues = (overrides: Partial<PyLab>) => pyLabIssues({ ...boat, ...overrides }).join(' ')
  assert.match(issues({ code: 'print({{1}})' }), /marker/)
  assert.match(issues({ slots: [] }), /slots/)
  assert.match(issues({ slots: [{ label: 'A', options: ['1', '1'] }] }), /slots/)
  assert.match(issues({ cases: [original, original] }), /cases/)
  assert.match(issues({ cases: [{ ...original, run: 'print(1)' }] }), /stale/)
  assert.match(issues({ cases: [{ ...original, output: 'missing' }] }), /expected output/)
  assert.match(issues({ cases: [{ ...original, output: 'boat' }] }), /starter/)
})

test('the bundled Python table agrees with a fresh run of every published case', {
  skip: !hasPython() && 'python3 unavailable',
}, (t) => {
  const comparison = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/pyLab.ts', '--check'], {
    encoding: 'utf8',
    timeout: 40000,
  })
  assert.equal(comparison.status, 0, comparison.error?.message ?? comparison.stderr)
  t.diagnostic(comparison.stdout.trim())
})
