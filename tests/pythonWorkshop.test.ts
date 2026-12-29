import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pythonLessons } from '../src/curriculum/cs50p'
import { pyLabExample, pyLabVariants, pyLabRun } from '../src/engine/pyLab'
import { executePython, limitMemory, outputLimit } from '../src/engine/python/runtime'
import { lessonFiles, starters } from '../src/engine/python/examples'
import { validPythonEntry } from '../src/engine/python/draft'
import { diagnostic } from '../src/engine/python/diagnostic'

const bytes = new Uint8Array(readFileSync('node_modules/@antonz/python-wasi/dist/python.wasm'))
const compiled = WebAssembly.compile(limitMemory(bytes))

test('error links select the last editable frame and ignore out-of-range lines', () => {
  const draft = { ...starters.board.draft, code: 'def count():\r\n    return 1 / 0' }
  const error =
    '  File "/test_project.py", line 2, in test_count\n  File "//project.py", line 2, in count\n  File "extra.py", line 8, in divide'
  assert.deepEqual(diagnostic(draft, error), { file: 'code', line: 2, start: 17, end: 29 })
  assert.equal(diagnostic(draft, '  File "extra.py", line 2'), undefined)
  assert.equal(diagnostic(draft, '  File "project.py", line 3'), undefined)
})

async function program(code: string, input = '') {
  return executePython(await compiled, {
    mode: 'program',
    draft: { ...starters.blank.draft, code, input },
  })
}

test('the standard runner accepts the sample, detects a boundary error and accepts the repair', async () => {
  const module = await compiled
  const board = starters.board.draft
  const { draft } = starters.project
  assert.equal(
    (await executePython(module, { mode: 'program', draft: board })).output,
    'Next ferry: Tern\n',
  )
  assert.equal((await executePython(module, { mode: 'tests', draft: board })).ok, true)
  const bug = await executePython(module, { mode: 'tests', draft })
  assert.equal(bug.ok, false)
  assert.match(bug.output, /Failed test_can_board/)
  assert.match(bug.output, /2 of 3 tests passed/)
  for (const faulty of ['count == capacity', 'count <= 20']) {
    const code = draft.code.replace('count < capacity', faulty)
    const attempt = await executePython(module, { mode: 'tests', draft: { ...draft, code } })
    assert.equal(attempt.ok, false)
    assert.match(attempt.output, /Failed test_can_board/)
  }
  const fixed = { ...draft, code: draft.code.replace('count < capacity', 'count <= capacity') }
  assert.equal(
    (await executePython(module, { mode: 'program', draft: fixed })).output,
    'All aboard!\nFree seats: 0\n',
  )
  assert.equal((await executePython(module, { mode: 'tests', draft: fixed })).ok, true)
  const noTests = await executePython(module, { mode: 'tests', draft: starters.blank.draft })
  assert.equal(noTests.ok, false)
  assert.match(noTests.output, /Add a function/)
})

test('test failures in the standard library still identify the editable call site', async () => {
  const draft = {
    ...starters.blank.draft,
    code: 'import json\n\ndef board(data):\n    return json.loads(data)',
    tests: 'from project import board\n\ndef test_board():\n    board("bad data")',
  }
  const result = await executePython(await compiled, { mode: 'tests', draft })
  assert.equal(result.ok, false)
  assert.match(result.output, /JSONDecodeError/)
  const link = diagnostic(draft, result.output)
  assert.equal(link?.file, 'code')
  assert.equal(link?.line, 4)
})

test('a premature exit or a test that returns instead of asserting cannot report success', async () => {
  const module = await compiled
  for (const [code, tests] of [
    ['raise SystemExit(0)', 'import project\ndef test_broken(): assert False'],
    ['', 'def test_first(): raise SystemExit(0)\ndef test_next(): assert False'],
    ['', 'def test_false(): return False'],
    ['', 'def test_iterator(): yield False'],
    ['', 'async def test_async(): assert False'],
  ]) {
    const result = await executePython(module, {
      mode: 'tests',
      draft: { ...starters.blank.draft, code, tests },
    })
    assert.equal(result.ok, false, tests)
    assert.match(result.output, /exited during import|Failed test_/)
  }
})

test('programs support UTF-8, several input lines and errors with source lines', async () => {
  const result = await program('print(input(), input())', 'Ferry 🐙\n海')
  assert.deepEqual(result, { ok: true, output: 'Ferry 🐙 海\n' })
  const error = await program('print("first")\nprint(1 / 0)')
  assert.equal(error.ok, false)
  assert.match(error.output, /^first\nTraceback/)
  assert.match(error.output, /project.py", line 2/)
  assert.match(error.output, /ZeroDivisionError/)
  assert.match((await program('print(input())')).output, /EOFError/)
})

test('the scratch folder is fresh for every run and has no host environment', async () => {
  const created = await program(
    'with open("log.txt","x") as log:\n    log.write("four")\nprint(open("log.txt").read())',
  )
  assert.deepEqual(created, { ok: true, output: 'four\n' })
  assert.match((await program('open("log.txt")')).output, /FileNotFoundError/)
  assert.equal((await program('import os\nprint(os.getenv("HOME"))')).output, 'None\n')
  assert.equal((await program('open("/etc/hosts")')).ok, false)
  assert.equal((await program('open("project.py","w")')).ok, false)
  assert.equal((await program('with open("log.txt","w") as f:\n    f.write("a"*65537)')).ok, false)
})
test('interpreter limits are enforced and a fresh run works after an overflow', async () => {
  assert.throws(() => limitMemory(new Uint8Array(10)), /memory declaration/)
  const result = await program('print("x"*20000)')
  assert.equal(result.ok, false)
  assert.match(result.problem ?? '', /16 KB/)
  assert.equal(result.output.length, outputLimit)
  assert.equal((await program('print(len(bytes(70*1024*1024)))')).ok, false)
  assert.equal((await program('print(42)')).output, '42\n')
})

test('every accepted Python exercise can run as an editable program with independent test cases', async () => {
  const module = await compiled
  let checked = 0
  for (const lesson of pythonLessons) {
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      const a = task.activity
      if (a.kind !== 'pyLab') continue
      const answers =
        a.mode === 'predict'
          ? [pyLabExample(a)]
          : pyLabVariants(a)
              .filter((values) => pyLabRun(a, values)?.every((value, i) => value === a.cases[i].output))
              .map((values) => JSON.stringify(values))
      const key = `${lesson.id}/${task.id}`
      assert.ok(answers.length, key)
      for (const answer of answers) {
        const draft = lessonFiles(a, answer)
        assert.ok(draft && validPythonEntry([key, draft]), key)
        const executed = await executePython(module, { mode: 'program', draft })
        assert.ok(executed.ok, `${key} ${executed.output}`)
        assert.equal(executed.output.replace(/\n$/, ''), a.cases[0].output, key)
        const result = await executePython(module, { mode: 'tests', draft })
        assert.ok(result.ok, `${key} ${result.output}`)
        assert.ok(result.output.endsWith(`${a.cases.length} of ${a.cases.length} tests passed\n`), key)
        checked++
      }
    }
  }
  assert.ok(checked >= 159)
})
