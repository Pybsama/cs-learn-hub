// Run against isolated builds. Never add the examples to the actual release or use a learner profile.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, expect, type Page } from '@playwright/test'
import { createServer, preview } from 'vite'
import type { Book } from '../src/progress/book'

const root = process.cwd()
const work = mkdtempSync(join(tmpdir(), 'cslearnhub-registration-'))
const active = join(work, 'dist')
const statuses = ['draft', 'unlisted', 'published', 'updated'] as const
// Authors can have their own copies of either starter, even with the original
// labels. Only look for content that belongs to this run of the proof.
const token = work.slice(-6).toLowerCase()
const id = `ferry-${token}`
const basicId = `signals-${token}`
const title = `Boundary Lab ${token}`
const basicTitle = `Lamp Lab ${token}`
const workshop = 'Capacity workshop'
const challenge = 'Fix the boarding rule'
const editorLabel = 'Number of seats or passengers'
const mark = (label: string) => `${label} ${token}`
const courseRoot = join(work, 'src/courses')
const example = join(courseRoot, id)
const lesson = `${id}-capacity`
const home = `#/${id}`
const widget = `${home}/tools/capacity`
const key = 'cslearnhub.guest.v1'
const text = (file: string) => readFileSync(file, 'utf8')

function setup() {
  const skip = new Set([
    resolve('src/curriculum/generated'),
    resolve('src/curriculum/generated-preview'),
  ])
  for (const entry of [
    'src',
    'examples',
    'scripts',
    'tests',
    'e2e',
    'journeys',
    'public',
    'docs',
    'index.html',
    'LICENSE',
    'package.json',
    'package-lock.json',
    'vite.config.ts',
    'tsconfig.json',
    'vercel.json',
  ])
    cpSync(entry, join(work, entry), { recursive: true, filter: (path) => !skip.has(resolve(path)) })
  symlinkSync(join(root, 'node_modules'), join(work, 'node_modules'), 'junction')
  script('course:new', '--', id, title, '--plugin')
  for (const [filename, label] of [
    ['course.json', workshop],
    ['content.ts', challenge],
    ['Editor.tsx', editorLabel],
  ]) {
    const path = join(example, filename)
    const source = text(path)
    assert(source.includes(label), `Missing starter text in ${filename}: ${label}`)
    writeFileSync(path, source.replace(label, mark(label)))
  }
  mkdirSync(join(example, 'assets'), { recursive: true })
  cpSync('public/harbour.png', join(example, 'assets/proof-artwork.png'))
}

function script(name: string, ...args: string[]) {
  return execFileSync(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['run', '--silent', name, ...args],
    {
      cwd: work,
      encoding: 'utf8',
      env: { ...process.env, CSLEARN_COURSE_ROOT: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
}

async function testPreview(page: Page) {
  script('courses', '--', '--preview')
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (entry) => {
    if (entry.type() === 'error') errors.push(entry.text())
  })
  const server = await createServer({
    configFile: join(work, 'vite.config.ts'),
    cacheDir: join(work, '.vite'),
    server: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  })
  try {
    await server.listen()
    const address = server.httpServer?.address()
    assert(address && typeof address === 'object')
    const base = `http://127.0.0.1:${address.port}/`
    await page.goto(`${base}#/author/${lesson}/fits`)
    await page.getByRole('button', { name: 'Load example' }).click()
    await expect(page.locator('[data-plugin-answer]')).toHaveValue(/people <= capacity/)
    await page.getByRole('button', { name: 'Check answer' }).click()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 30000 })
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), null)
    const picker = page.getByLabel('Course', { exact: true })
    await expect(page.locator('.course-switch')).not.toContainText(basicTitle)
    script('course:new', '--', basicId, basicTitle)
    await expect(picker).toContainText(basicTitle, { timeout: 15000 })
    await picker.selectOption(basicId)
    await expect(page.locator('h1').first()).toHaveText(basicTitle)
    const file = join(courseRoot, basicId, 'course.json')
    const manifest = JSON.parse(text(file))
    writeFileSync(file, JSON.stringify({ ...manifest, title: 'Try the switches' }))
    await expect(page.locator('h1').first()).toHaveText('Try the switches', { timeout: 15000 })
    assert.deepEqual(errors, [])
    console.log('Draft preview, isolated author check and live folder discovery passed.')
  } finally {
    await page.close()
    await server.close()
  }
}

function build(label: (typeof statuses)[number]) {
  const manifest = join(example, 'course.json')
  const status = label === 'updated' ? 'published' : label
  writeFileSync(
    manifest,
    JSON.stringify({ ...JSON.parse(text(manifest)), status, artwork: 'assets/proof-artwork.png' }),
  )
  if (label === 'updated') {
    const plugin = join(example, 'plugins.ts')
    const source = text(plugin)
    assert(source.includes('version: 1'))
    writeFileSync(plugin, source.replace('version: 1', 'version: 2'))
  }
  script('coverage')
  script('build')
  script('discovery:manifest')
  const files = readdirSync(active, { recursive: true, encoding: 'utf8' }).filter((f) =>
    /\.(js|html|css|svg|xml)$/.test(f),
  )
  const payload = files.map((f) => text(join(active, f))).join('\n')
  const entry = text(join(active, 'index.html')).match(
    /<script[^>]+src="\/(assets\/index-[^"]+\.js)"/,
  )?.[1]
  assert(entry, 'Missing app entry script')
  assert(!text(join(active, entry)).includes(lesson), 'Extra lesson ID in the initial JavaScript')
  assert.equal(
    readdirSync(join(active, 'assets')).some((name) => name.startsWith('proof-artwork-')),
    status !== 'draft',
  )
  assert(!payload.includes(`${basicId}-weights`), 'Starter draft leaked into public build')
  for (const marker of [lesson, mark(workshop), mark(challenge), mark(editorLabel)])
    assert.equal(
      payload.includes(marker),
      status !== 'draft',
      `${status} output contains unexpected content for ${marker}`,
    )
  for (const file of files.filter((f) => /\.(html|xml)$/.test(f))) {
    const html = text(join(active, file))
    if (file === 'practice/index.html') assert.equal(html.includes(title), status === 'published')
    if (status !== 'published') {
      assert(!html.includes(home), file)
      assert(!html.includes(title), file)
      assert(!html.includes(lesson), file)
    }
    if (file === 'index.html' || file.startsWith('play/')) {
      const index = html.match(/<script[^>]*id="course-directory"[^>]*>(.*?)<\/script>/s)?.[1]
      assert(index, `Missing navigation in ${file}`)
      const { links, lessonGroups } = JSON.parse(index)
      assert.equal(Object.hasOwn(links, id), status === 'published')
      assert.equal(lessonGroups[id], status === 'published' ? lesson : undefined)
      assert(!Object.hasOwn(links, basicId))
    }
  }
  renameSync(active, join(work, label))
  console.log(`Checked ${label} files, pages and release manifest.`)
}

async function testDelayedReturn(page: Page, base: string) {
  const other = await page.context().newPage()
  const chunk = '**/assets/Advanced-*.js'
  let release = () => {}
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(chunk, async (route) => {
    await hold
    await route.continue()
  })
  try {
    await page.goto(`${base}/?slow=unlisted`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Opening the full path…')).toBeVisible()
    await other.goto(`${base}/#/learn/codes`)
    await other.getByRole('button', { name: 'Hint', exact: true }).click()
    // The other tab's edit has arrived while the original lesson is loading.
    await expect(page.locator('.available-lessons .actions a[href="#/learn/codes"]')).toBeVisible()
  } finally {
    release()
    await other.close()
  }
  await expect(page.locator('h1').first()).toHaveText('Find the last seat')
  await page.unroute(chunk)
}

async function testCourse(page: Page, base: string) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const book = async (): Promise<Book> =>
    JSON.parse(await page.evaluate((k) => localStorage.getItem(k) ?? '{}', key))
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const answer = page.locator('[data-plugin-answer]')
  const heading = page.locator('h1').first()
  let generation = 0
  let status = 'unlisted'
  async function switchTo(next: string, hash: string) {
    renameSync(active, join(work, status))
    renameSync(join(work, next), active)
    status = next
    await page.goto(`${base}/?build=${++generation}${hash}`)
  }
  const visit = async (hash: string) => {
    await page.evaluate((h) => {
      location.hash = h
    }, hash)
  }
  await page.goto(base)
  await button('Switch 8').click()
  await expect(button('Switch 8')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.course-switch')).not.toContainText(title)
  await visit(home)
  await expect(heading).toHaveText(title)
  await expect
    .poll(() =>
      page
        .locator('img[src*="proof-artwork-"]')
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0)
  const beforeLoad = await book()
  await page.route('**/assets/Editor-*.js', (route) => route.abort())
  await page.getByRole('link', { name: 'Start lesson', exact: true }).first().click()
  await expect(page.getByText(/editor couldn’t open/)).toBeVisible()
  await expect(button('Check answer')).toHaveCount(0)
  assert.deepEqual(await book(), beforeLoad)
  await page.unroute('**/assets/Editor-*.js')
  await page.reload()
  await button('3 seats').click()
  await button('Check answer').click()
  await button('Continue').click()
  await expect(heading).toHaveText('Find the last seat')
  await page.goto(`${base}/?resume=unlisted`)
  await expect(heading).toHaveText('Find the last seat')
  await testDelayedReturn(page, base)
  assert.equal((await book()).runs.codes.help, 1)
  await page.goto(`${base}/?link=unlisted#/learn/${lesson}`)
  await expect(heading).toHaveText('Find the last seat')
  await switchTo('published', home)
  await expect(heading).toHaveText('Find the last seat')
  const picker = page.getByLabel('Course', { exact: true })
  if (await picker.count()) await expect(picker).toHaveValue(id)
  else
    await expect(page.locator(`.course-switch a[href="${home}"]`)).toHaveAttribute(
      'aria-current',
      'true',
    )
  await page.getByRole('link', { name: 'Resume lesson', exact: true }).first().click()
  await expect(heading).toHaveText('Find the last seat')
  await answer.fill('8')
  await button('Check answer').click()
  await button('Continue').click()
  await expect(heading).toHaveText(mark(challenge))
  const count = async () => (await book()).attempts.length
  const before = await count()
  await page.route('**/*.wasm', (route) => route.abort())
  await button('Check answer').click()
  await expect(page.getByText(/check couldn’t finish/i)).toBeVisible()
  await page.unroute('**/*.wasm')
  assert.equal(await count(), before)
  const starter = await answer.inputValue()
  await answer.fill('while True: pass')
  await button('Check answer').click()
  await button('Stop check').click()
  assert.equal(await count(), before)
  await answer.fill('print("x" * 20000)')
  await button('Check answer').click()
  await expect(page.getByText(/check couldn’t finish/i)).toBeVisible({ timeout: 30000 })
  assert.equal(await count(), before)
  await answer.fill(starter)
  await button('Check answer').click()
  await expect(page.getByText('Try a change')).toBeVisible({ timeout: 30000 })
  assert.equal(await count(), before + 1)
  await answer.fill(starter.replace(' < ', ' <= '))
  await button('Check answer').click()
  await button('Finish lesson').click({ timeout: 30000 })
  assert.equal(await count(), before + 2)
  await page.getByRole('link', { name: 'Try a fresh challenge' }).click()
  await answer.fill('5')
  await button('Check answer').click()
  await button('Finish review').click()
  const completed = await book()
  assert(completed.runs[lesson].complete && completed.reviews?.[lesson].complete)
  await visit(`${home}/explore`)
  await page.getByPlaceholder('Search lessons or ideas').fill('inequality')
  await expect(page.getByText('Ferry capacity', { exact: true }).first()).toBeVisible()
  await page
    .getByRole('link', { name: mark(workshop) })
    .first()
    .click()
  const draft = 'print(7 + 8)'
  await answer.fill(draft)
  await button('Run program').click()
  await expect(page.locator('pre[role=status]')).toHaveText('15', { timeout: 30000 })
  assert.equal(await count(), completed.attempts.length)
  console.log('Unlisted to published, resume, lesson, real Python checks, review and workshop passed.')
  await switchTo('draft', widget)
  await expect(heading).toContainText('unavailable')
  await visit('#/learn/p-variables')
  await button('Hint').click()
  await visit('#/data')
  await expect(page.getByText(/saved items are unavailable/)).toBeVisible()
  const download = page.waitForEvent('download')
  await button('Download backup').click()
  const backup = await (await download).path()
  assert.equal(JSON.parse(text(backup)).plugins[0].answer, draft)
  await page.getByLabel('Choose a backup').setInputFiles(backup)
  await button('Restore this backup').click()
  await expect(page.getByText('Backup restored.', { exact: false })).toBeVisible()
  await switchTo('published', widget)
  await expect(answer).toHaveValue(draft)
  await expect(page.locator('pre[role=status]')).toBeEmpty()
  const restored = await book()
  assert.deepEqual(restored.runs[lesson], completed.runs[lesson])
  assert.deepEqual(restored.reviews?.[lesson], completed.reviews?.[lesson])
  assert.equal(restored.runs.bits.answer, '1000')
  assert.equal(restored.runs['p-variables'].help, 1)
  console.log('Withdrawal, backup restore, compatible return and legacy progress passed.')
  await switchTo('updated', widget)
  await expect(answer).toHaveValue(/def fits/)
  await answer.fill('print(23)')
  assert.deepEqual(
    (await book()).plugins?.map(({ version, answer }) => [version, answer]),
    [
      [1, draft],
      [2, 'print(23)'],
    ],
  )
  await switchTo('published', widget)
  await expect(answer).toHaveValue(draft)
  assert.deepEqual((await book()).runs[lesson], completed.runs[lesson])
  assert.deepEqual(errors, [])
  console.log('Incompatible workshop versions remain separate and recover when compatible.')
}

async function main() {
  setup()
  process.chdir(work)
  delete process.env.CSLEARN_COURSE_ROOT
  const browser = await chromium.launch({
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  })
  try {
    await testPreview(await browser.newPage())
    for (const status of statuses) build(status)
    renameSync(join(work, 'unlisted'), active)
    const server = await preview({
      root: work,
      configFile: false,
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    })
    try {
      const address = server.httpServer.address()
      assert(address && typeof address === 'object')
      const context = await browser.newContext({ viewport: { width: 375, height: 812 } })
      const page = await context.newPage()
      page.setDefaultTimeout(10_000)
      await testCourse(page, `http://127.0.0.1:${address.port}`)
    } finally {
      await server.close()
    }
  } finally {
    await browser.close()
  }
}

try {
  await main()
} finally {
  process.chdir(root)
  rmSync(work, { recursive: true, force: true })
}
