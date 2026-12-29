import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  discoverCourses,
  generateIndexes,
  validateManifest,
  validateContent,
} from '../scripts/courseRegistry'
import { links, preview } from '../src/curriculum/generated/registry'
import { listedCourses, lessonOwner } from '../src/curriculum/courses'
import { courses } from '../src/curriculum/fullCourses'
import { paths } from '../src/curriculum'
import { origin } from '../scripts/discovery/site'
import type { CourseManifest, CourseContent } from '../src/curriculum/courseTypes'
import { topic } from '../src/curriculum/opening'
import { binary } from '../src/curriculum/signals'

const manifest: CourseManifest = {
  id: 'measurement',
  name: 'Measurement',
  edition: 'Measurement 1',
  status: 'published',
  source: 'https://example.org/measurement',
  first: 'p-angles',
}

function content(id: string): CourseContent {
  return {
    areas: [{ id: '0', title: 'Angles' }],
    units: [
      {
        concept: topic(
          '0',
          id,
          'Turns',
          [],
          'Measure a turn',
          'A long path means a larger turn',
          'Move a wheel',
          'Turn a dial',
          'Turn a gear',
        ),
        lesson: { ...binary, id },
        question: 'How far can a wheel turn?',
        keywords: 'degrees angle',
      },
    ],
  }
}

test('a third course has explicit ownership even when a lesson resembles a Python ID', () => {
  const owners = new Map([
    ['p-loops', 'cs50p'],
    ['bits', 'cs50x'],
  ])
  validateContent(manifest, content(manifest.first), owners)
  assert.equal(owners.get('p-angles'), 'measurement')
  assert.throws(
    () => validateContent(manifest, content(manifest.first), owners),
    /duplicate lesson p-angles/,
  )
  assert.throws(() => validateContent(manifest, content('other'), new Map()), /first/)
  const cross = content(manifest.first)
  cross.units[0].concept.requires = ['p-loops']
  assert.throws(
    () => validateContent(manifest, cross, new Map([['p-loops', 'cs50p']])),
    /earlier in the same course/,
  )
  const missing = content(manifest.first)
  missing.units[0].concept.area = 'absent'
  assert.throws(() => validateContent(manifest, missing, new Map()), /unknown area/)
  const unused = content(manifest.first)
  unused.areas.push({ id: 'extra', title: 'New chapter' })
  assert.throws(() => validateContent(manifest, unused, new Map()), /area extra has no lessons/)
  const long = content(manifest.first)
  long.units[0].question = `${'A'.repeat(78)}?`
  assert.throws(() => validateContent(manifest, long, new Map()), /at most 78/)
  assert.throws(
    () =>
      validateContent(
        { ...manifest, lessonTools: { absent: 'test' } },
        content(manifest.first),
        new Map(),
      ),
    /unknown lesson/,
  )
})

test('a malformed course reports its field before building routes and tools', () => {
  const darkTheme = {
    ...manifest,
    theme: '#196047',
    tools: [{ id: 'measure', label: 'Measure' }],
    lessonTools: { '*': 'measure' },
  }
  validateManifest(manifest.id, darkTheme)
  for (const id of [
    'constructor',
    '__proto__',
    'tools',
    'review',
    'home',
    'learn',
    'arrays/intro',
    'a'.repeat(102),
  ]) {
    assert.throws(() => validateManifest(id, { ...manifest, id }), /course id/)
  }
  assert.throws(() => validateManifest('other', manifest), /mismatched/)
  assert.throws(() => validateManifest(manifest.id, { ...manifest, source: 'not a link' }), /source/)
  assert.throws(
    () => validateManifest(manifest.id, { ...manifest, artwork: '../other/cover.svg' }),
    /artwork/,
  )
  assert.throws(() => validateManifest(manifest.id, { ...manifest, theme: '#eeeeee' }), /theme/)
  assert.throws(
    () =>
      validateManifest(manifest.id, { ...darkTheme, tools: [...darkTheme.tools, ...darkTheme.tools] }),
    /duplicate tool/,
  )
  assert.throws(() => validateManifest(manifest.id, { ...darkTheme, tools: [] }), /lessonTools/)
  assert.throws(
    () => validateManifest(manifest.id, { ...manifest, completion: { label: 'Test', href: 'invalid' } }),
    /completion/,
  )
})

test('optional settings reject malformed collections and URLs before indexing', () => {
  for (const value of [
    { tools: {} },
    { tools: null },
    { tools: [null] },
    { tools: [[]] },
    { tools: [{ id: 'test', label: 'Test', href: ['#/home'] }] },
    { lessonTools: [] },
    { labels: [] },
    { completion: [] },
    { completion: { label: 'Test', href: ['https://example.org'] } },
  ]) {
    assert.throws(() => validateManifest(manifest.id, { ...manifest, ...value } as CourseManifest))
  }
  for (const href of [
    'https:///missing-host',
    'https://example.org/bad path',
    'https://example.org/bad%zz',
    'https://example.org\\path',
    'https://example.org\n',
    'https://user:secret@example.org/',
    'http://example.org',
  ]) {
    assert.throws(() => validateManifest(manifest.id, { ...manifest, source: href }), /source/)
    assert.throws(
      () => validateManifest(manifest.id, { ...manifest, tools: [{ id: 'test', label: 'Test', href }] }),
      /link for tool test/,
    )
    assert.throws(
      () => validateManifest(manifest.id, { ...manifest, completion: { label: 'Test', href } }),
      /completion/,
    )
    const data = content(manifest.first)
    data.areas[0].url = href
    assert.throws(() => validateContent(manifest, data, new Map()), /URL for area/)
  }
  validateManifest(manifest.id, { ...manifest, source: 'https://example.org/a%20path?q=1#part' })
})

test('guest links resolve across folders and cannot expose withdrawn or less visible courses', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'cslearn-links-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'package.json'), '{"type":"module"}')
  const other = {
    ...manifest,
    id: 'rotations',
    first: 'spin',
    tools: [
      { id: 'dial', label: 'Dial' },
      { id: 'guide', label: 'Guide', href: 'https://example.org' },
    ],
  }
  for (const { id, first } of [manifest, other]) {
    mkdirSync(join(root, id))
    writeFileSync(join(root, id, 'content.ts'), `export default ${JSON.stringify(content(first))}`)
    writeFileSync(join(root, id, 'evidence.ts'), 'export default {}')
  }
  const set = (data: CourseManifest) =>
    writeFileSync(join(root, data.id, 'course.json'), JSON.stringify(data))
  const link = (href: string, status: CourseManifest['status'] = 'published') =>
    set({ ...manifest, status, tools: [{ id: 'next', label: 'Next', href }] })
  set(other)
  set({
    ...manifest,
    tools: [
      '#/rotations',
      '#/rotations/explore/0',
      '#/learn/spin',
      '#/practice/spin',
      '#/rotations/author/spin/beacon',
      '#/author/spin/battery',
      'https://example.org/#/other-app',
    ].map((href, i) => ({ id: `test-${i}`, label: 'Test', href })),
    completion: { label: 'Try the dial', href: '#/rotations/tools/dial' },
  })
  await assert.rejects(discoverCourses([root]), /rotations.*missing plugins.ts for tool dial/)
  writeFileSync(
    join(root, other.id, 'plugins.ts'),
    "export default [{id:'dial',version:1,workshop:{starter:'',valid:()=>true}}]",
  )
  await discoverCourses([root])
  for (const href of [
    '#/absent',
    '#/learn/missing',
    '#/measurement/learn/spin',
    '#/rotations/explore/missing',
    '#/author/spin/missing',
    '#/rotations/tools/absent',
    '#/rotations/tools/guide',
  ]) {
    link(href)
    await assert.rejects(discoverCourses([root]), /measurement.*tool next.*unknown/)
  }
  set({ ...other, status: 'unlisted' })
  for (const href of [
    '#/rotations',
    '#/learn/spin',
    '#/rotations/tools/dial',
    `${origin}/#/practice/spin`,
  ]) {
    link(href)
    await assert.rejects(discoverCourses([root]), /measurement.*tool next.*unlisted course rotations/)
  }
  set({ ...manifest, completion: { label: 'Next', href: '#/rotations/review' } })
  await assert.rejects(discoverCourses([root]), /measurement.*completion.*unlisted/)
  set({ ...manifest, source: `${origin}/#/rotations` })
  await assert.rejects(discoverCourses([root]), /measurement.*source.*unlisted/)
  link('#/rotations', 'unlisted')
  await discoverCourses([root])
  const sibling = { ...manifest, id: 'directions', first: 'turn' }
  const unit = content(sibling.first)
  unit.areas[0].url = `${origin}/#/rotations/explore`
  mkdirSync(join(root, sibling.id))
  writeFileSync(join(root, sibling.id, 'content.ts'), `export default ${JSON.stringify(unit)}`)
  writeFileSync(join(root, sibling.id, 'evidence.ts'), 'export default {}')
  set(sibling)
  await assert.rejects(discoverCourses([root]), /directions.*content.ts area 0.*unlisted/)
  rmSync(join(root, sibling.id), { recursive: true })
  set({ ...other, status: 'draft' })
  await assert.rejects(discoverCourses([root]), /measurement.*tool next.*unavailable/)
  await assert.rejects(discoverCourses([root], true), /measurement.*tool next.*draft course rotations/)
  link('#/rotations', 'draft')
  await discoverCourses([root], true)
})

test('preview and release indexes stay separate across status changes, adding and removing folders', async (t) => {
  const work = mkdtempSync(join(tmpdir(), 'cslearn-registration-'))
  t.after(() => rmSync(work, { recursive: true, force: true }))
  const root = join(work, 'courses')
  const draft = join(root, manifest.id)
  const other = join(root, 'unfinished')
  const release = join(work, 'release')
  const local = join(work, 'preview')
  mkdirSync(join(draft, 'assets'), { recursive: true })
  mkdirSync(other)
  writeFileSync(join(work, 'package.json'), '{"type":"module"}')
  writeFileSync(join(draft, 'assets', 'marker.svg'), '<svg />')
  writeFileSync(join(draft, 'content.ts'), `export default ${JSON.stringify(content(manifest.first))}`)
  writeFileSync(join(draft, 'plugins.ts'), 'export default []')
  writeFileSync(join(draft, 'journey.ts'), 'export default async () => {}')
  writeFileSync(join(draft, 'evidence.ts'), 'export default {}')
  const status = (status: CourseManifest['status']) =>
    writeFileSync(
      join(draft, 'course.json'),
      JSON.stringify({ ...manifest, status, artwork: 'assets/marker.svg' }),
    )
  const output = (dir: string) =>
    readdirSync(dir)
      .map((name) => readFileSync(join(dir, name), 'utf8'))
      .join('\n')
  // An unfinished draft must never be imported by the release generator.
  writeFileSync(
    join(other, 'course.json'),
    JSON.stringify({ ...manifest, id: 'unfinished', status: 'draft' }),
  )
  writeFileSync(join(other, 'evidence.ts'), 'export default {}')
  writeFileSync(join(other, 'content.ts'), 'throw new Error("draft code ran")')
  status('draft')
  generateIndexes(release, await discoverCourses([root]), false)
  assert.doesNotMatch(output(release), /measurement|unfinished|p-angles|marker\.svg/)
  await assert.rejects(discoverCourses([root], true), /unfinished.*draft code ran/)
  rmSync(other, { recursive: true })
  generateIndexes(local, await discoverCourses([root], true), true)
  const localPreview = output(local)
  assert.match(localPreview, /measurement\/plugins/)
  assert.match(localPreview, /measurement\/journey/)
  assert.match(localPreview, /marker\.svg/)
  status('unlisted')
  generateIndexes(release, await discoverCourses([root]), false)
  assert.match(output(release), /"status":"unlisted"/)
  assert.match(output(release), /measurement\/content/)
  for (const file of ['directory.ts', 'registry.ts'])
    assert.doesNotMatch(readFileSync(join(release, file), 'utf8'), /measurement|p-angles/)
  assert.match(readFileSync(join(release, 'unlisted.ts'), 'utf8'), /p-angles/)
  assert.equal(output(local), localPreview)
  status('published')
  const found = await discoverCourses([root])
  generateIndexes(release, found, false)
  const result = output(release)
  assert.match(result, /"status":"published"/)
  generateIndexes(release, await discoverCourses([root]), false)
  assert.equal(output(release), result)
  await assert.rejects(discoverCourses([root, root]), /measurement.*duplicate course/)
  rmSync(draft, { recursive: true })
  generateIndexes(release, await discoverCourses([root]), false)
  assert.doesNotMatch(output(release), /measurement|p-angles|marker\.svg/)
})

test('the opening registry matches full routes and excludes unpublished courses from public lists', () => {
  assert.equal(preview, false)
  assert.deepEqual(Object.keys(links), Object.keys(paths))
  assert.deepEqual(
    listedCourses,
    Object.keys(courses).filter((id) => courses[id].status === 'published'),
  )
  assert.equal(lessonOwner('missing-lesson'), undefined)
  for (const [id, course] of Object.entries(links)) {
    assert.equal(paths[id].lessons[0].id, course.first)
    assert.equal(courses[id].home, course.home)
    for (const lesson of paths[id].lessons) assert.equal(lessonOwner(lesson.id), id)
  }
})
