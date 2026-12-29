import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test, type TestContext } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { discoverCourses } from '../scripts/courseRegistry'
import type { CourseContent, CourseManifest } from '../src/curriculum/courseTypes'
import type { CoursePlugin } from '../src/engine/plugin'

function workspace(t: TestContext) {
  const cwd = mkdtempSync(join(tmpdir(), 'cslearn-new-course-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const courses = join(cwd, 'src', 'courses')
  mkdirSync(courses, { recursive: true })
  writeFileSync(join(cwd, 'package.json'), '{"type":"module"}')
  for (const dir of ['curriculum', 'engine'])
    symlinkSync(resolve('src', dir), join(cwd, 'src', dir), 'junction')
  const command = fileURLToPath(new URL('../scripts/newCourse.ts', import.meta.url))
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), command, ...args], {
      cwd,
      encoding: 'utf8',
    })
  return { courses, run }
}

test('the CLI creates working, distinct drafts with both kinds of starter', async (t) => {
  const { courses, run } = workspace(t)
  const title = `Sam's "Circuit Lab"`
  const source = 'https://example.org/lessons/#angles'
  const basic = run('circuits', title)
  assert.equal(basic.status, 0, basic.stderr)
  assert.match(basic.stdout, /#\/author\/circuits-weights/)
  const custom = run('turns', 'Turning Lab', '--plugin', '--source', source)
  assert.equal(custom.status, 0, custom.stderr)
  assert.match(custom.stdout, /#\/turns/)
  const longer = run('c'.repeat(101), title)
  assert.equal(longer.status, 0, longer.stderr)

  assert.deepEqual((await discoverCourses([courses])).entries, [])
  const preview = await discoverCourses([courses], true)
  assert.equal(preview.entries.length, 3)
  const questions = new Set<string>()
  for (const { folder, data } of preview.entries) {
    const load = async (module: string) =>
      (await import(pathToFileURL(join(folder, module)).href)).default
    const content: CourseContent = await load('content.ts')
    const { lesson, question } = content.units[0]
    assert.equal(data.status, 'draft')
    assert.equal(data.name, data.id === 'turns' ? 'Turning Lab' : title)
    assert.equal(data.title, data.name)
    assert.equal(data.edition, `${data.name} 1`)
    assert.equal(lesson.id, data.first)
    assert.equal(preview.owners.get(lesson.id), data.id)
    assert.deepEqual(Object.keys(await load('evidence.ts')), [lesson.id])
    assert.match(question, /\?$/)
    assert.ok(question.length <= 78)
    questions.add(question)
    if (data.id === 'turns') {
      assert.equal(data.source, source)
      assert.equal(data.first, 'turns-capacity')
      assert.equal(data.completion?.href, '#/turns/tools/capacity')
      assert.ok(existsSync(join(folder, 'Editor.tsx')))
      assert.equal(typeof (await load('journey.ts')), 'function')
      const [plugin]: CoursePlugin[] = await load('plugins.ts')
      assert.ok(plugin.workshop)
      for (const { activity } of [...lesson.steps, ...lesson.reviews]) {
        assert.equal(activity.kind, 'plugin')
        assert.equal(activity.course, data.id)
        assert.equal(activity.tool, plugin.id)
        assert.ok(plugin.exercises?.[activity.exercise])
      }
    } else {
      const starter: CourseManifest = JSON.parse(
        readFileSync('examples/courses/signals-demo/course.json', 'utf8'),
      )
      assert.equal(data.source, starter.source)
      assert.equal(lesson.steps[0].activity.kind, 'switches')
      assert.ok(!existsSync(join(folder, 'plugins.ts')))
    }
  }
  assert.equal(questions.size, 3)
})

test('invalid arguments and colliding folders leave the workspace untouched', (t) => {
  const { courses, run } = workspace(t)
  const taken = join(courses, 'taken')
  mkdirSync(taken)
  const file = join(taken, 'content.ts')
  writeFileSync(file, 'keep my edits')
  const collision = run('taken', 'Existing course', '--plugin')
  assert.notEqual(collision.status, 0)
  assert.match(collision.stderr, /already exists/)
  assert.deepEqual(readdirSync(taken), ['content.ts'])
  assert.equal(readFileSync(file, 'utf8'), 'keep my edits')
  for (const args of [
    ['../escape', 'Escape'],
    ['review', 'Reserved'],
    ['broken', 'Broken', '--source', 'http://example.org'],
    ['empty', '  '],
    ['extra', 'Extra', '--unknown'],
    ['noname'],
  ]) {
    const result = run(...args)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /npm run course:new/)
  }
  assert.equal(run('--help').status, 0)
  assert.deepEqual(readdirSync(courses), ['taken'])
  assert.ok(!existsSync(join(courses, '..', 'escape')))
})
