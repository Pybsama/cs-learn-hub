import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import type { CourseManifest } from '../src/curriculum/courseTypes'
import { validateManifest } from './courseRegistry'

const usage = 'npm run course:new -- circuits "Circuit Lab" [--plugin] [--source https://example.org/]'

function createDraft() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      plugin: { type: 'boolean' },
      source: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) {
    console.log(usage)
    console.log(
      'Creates a draft with light switches. Add --plugin for a Python workshop and graded exercises.',
    )
    return
  }
  if (positionals.length !== 2) throw new Error('Provide a course ID and a quoted course name.')
  const [id, title] = positionals
  const name = title.trim()
  const example = values.plugin ? 'boundaries' : 'signals-demo'
  const folder = fileURLToPath(new URL(`../examples/courses/${example}/`, import.meta.url))
  const read = (file: string) => readFileSync(join(folder, file), 'utf8')
  const starter: CourseManifest = JSON.parse(read('course.json'))
  // Keep the starter question within Explore's 78 characters, even for long course IDs.
  const key =
    id.length <= 32
      ? id
      : `${id.slice(0, 23)}-${createHash('sha256').update(id).digest('hex').slice(0, 8)}`
  const suffix = values.plugin ? '-capacity' : '-weights'
  const first = (id.length + suffix.length <= 101 ? id : key) + suffix
  const draft: CourseManifest = {
    ...starter,
    id,
    name,
    title: name,
    edition: `${name} 1`,
    status: 'draft',
    first,
    source: values.source ?? starter.source,
  }
  if (draft.completion)
    draft.completion.href = draft.completion.href.replace(`#/${starter.id}/`, `#/${id}/`)
  validateManifest(id, draft)

  const label = key[0].toUpperCase() + key.slice(1).replaceAll('-', ' ')
  const rewrite = (file: string) =>
    read(file).replaceAll(`'${starter.first}'`, `'${first}'`).replaceAll(`'${starter.id}'`, `'${id}'`)
  const content = rewrite('content.ts').replace(/question: '([^']+)\?'/, `question: '$1 in ${label}?'`)
  const evidence = rewrite('evidence.ts')
  const target = join('src', 'courses', id)
  // Exclusive creation also rejects existing empty folders and dangling symlinks.
  try {
    mkdirSync(target)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new Error(`${target} already exists. Choose a different course ID.`)
    throw error
  }
  try {
    cpSync(folder, target, { recursive: true })
    writeFileSync(join(target, 'content.ts'), content)
    writeFileSync(join(target, 'evidence.ts'), evidence)
    writeFileSync(join(target, 'course.json'), `${JSON.stringify(draft, null, 2)}\n`)
  } catch (error) {
    rmSync(target, { recursive: true, force: true })
    throw error
  }
  console.log(`Created draft “${name}” in ${target}.`)
  console.log(`Start the preview with npm run dev, then open /#/${id} or /#/author/${first}.`)
  console.log(
    'Replace the example lesson and check the source before changing the status in course.json.',
  )
}

try {
  createDraft()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  console.error(usage)
  process.exitCode = 1
}
