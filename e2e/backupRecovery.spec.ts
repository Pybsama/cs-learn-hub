import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { actions, lessons } from '../src/curriculum'
import { key, emptyBook } from '../src/progress/book'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const current = (page: Page) => page.evaluate((id) => localStorage.getItem(id), key)
const choose = (page: Page, contents: string) =>
  page.getByLabel('Choose a backup').setInputFiles({
    name: 'guest.json',
    mimeType: 'application/json',
    buffer: Buffer.from(contents),
  })
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await button(page, name).click()
  return readFile(await (await event).path(), 'utf8')
}

test('an interrupted backup can be rescued without replacing the original or automatically restoring it', async ({
  page,
}) => {
  const later = lessons.find((lesson) => lesson.id === 'strings')
  if (!later) throw Error('Missing strings activity')
  let book = actions.apply(emptyBook(), later, { type: 'edit', answer: 'impossible byte edit' }, 1)
  book = actions.apply(book, lessons[0], { type: 'edit', answer: '1100' }, 2)
  const original = JSON.stringify({
    ...book,
    attempts: [null],
    projects: [{ id: 'p-1', updated: 3, answer: '{}' }],
  })
  await page.goto('/#/learn/bits')
  await page.evaluate(({ key, original }) => localStorage.setItem(key, original), { key, original })
  await page.reload()
  await expect(button(page, 'Switch 8')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Switch 1').click()
  const late = /\/(?:assets\/[^/]+\.js|src\/(?:ui\/Advanced\.tsx|curriculum\/index\.ts))/
  await page.route(late, (r) => r.abort())
  await page.getByRole('link', { name: 'My data', exact: true }).last().click()
  await expect(page.getByText(/Download a copy before reloading/)).toBeVisible()
  await expect(page.getByText(/lessons and projects haven’t been checked/i)).toBeVisible()
  const offline = await download(page, 'Download backup')
  expect(JSON.parse(offline).runs.bits.answer).toBe('1101')
  expect(() => actions.parseBook(offline, lessons)).toThrow()
  expect(await download(page, 'Download previous save')).toBe(original)
  await page.unroute(late)
  await page.reload()
  const restore = button(page, 'Restore this backup')
  await choose(page, offline)
  await expect(page.getByRole('alert')).toContainText(/project could not be opened/i)
  await expect(restore).toHaveCount(0)
  const rescued = await download(page, 'Download recovered copy')
  const checked = actions.parseBook(rescued, lessons)
  expect(checked.runs.bits.answer).toBe('1101')
  expect(checked.runs.strings).toBeUndefined()
  expect(checked.projects).toHaveLength(0)
  await expect(restore).toHaveCount(0)
  expect(await current(page)).toBe(original)
  expect(await download(page, 'Download previous save')).toBe(original)
  await choose(page, rescued)
  await expect(restore).toBeVisible()
  await expect(button(page, 'Download recovered copy')).toHaveCount(0)
  await button(page, 'Cancel').click()
  expect(await current(page)).toBe(original)
  await choose(page, rescued)
  await restore.click()
  await page.goto('/#/learn/bits')
  await page.reload()
  await expect(page.getByText('Your signal is 13.', { exact: true })).toBeVisible()
  await button(page, 'Send signal').click()
  await expect(page.locator('.success')).toContainText('boat spotted')
})

test('a rejected file never offers a stale copy or a restore action', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Switch 4').click()
  const original = await current(page)
  await page.getByRole('link', { name: 'My data', exact: true }).last().click()
  const recoverable = JSON.stringify({ ...emptyBook(), attempts: [null], postcard: '1'.repeat(25) })
  const recover = button(page, 'Download recovered copy')
  const restore = button(page, 'Restore this backup')
  for (const text of [
    '{',
    JSON.stringify({ ...emptyBook(), schema: 2, postcard: '1'.repeat(25) }),
    JSON.stringify({ ...emptyBook(), attempts: [null] }),
  ]) {
    await choose(page, recoverable)
    await expect(recover).toBeVisible()
    await choose(page, text)
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(recover).toHaveCount(0)
    await expect(restore).toHaveCount(0)
  }
  await choose(page, recoverable)
  await expect(recover).toBeVisible()
  await button(page, 'Clear saved work').click()
  await expect(recover).toHaveCount(0)
  await button(page, 'Cancel').click()
  await expect(recover).toHaveCount(0)
  expect(await current(page)).toBe(original)
})

test('a recovery offer expires when another tab changes the active guest record', async ({
  page,
  context,
}) => {
  await page.goto('/#/data')
  await choose(page, JSON.stringify({ ...emptyBook(), attempts: [null], postcard: '0'.repeat(25) }))
  const recover = button(page, 'Download recovered copy')
  await expect(recover).toBeVisible()
  const second = await context.newPage()
  await second.goto('/')
  await button(second, 'Switch 8').click()
  await expect(recover).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(button(page, 'Restore this backup')).toHaveCount(0)
  const checked = actions.parseBook(await download(page, 'Download backup'), lessons)
  expect(checked.runs.bits.answer).toBe('1000')
  expect(checked.postcard).toBeUndefined()
})

test('a withdrawn workshop can be restored, backed up, and cleared without a broken resume link', async ({
  page,
  context,
}) => {
  const plugins = [{ course: 'withdrawn', tool: 'notebook', version: 1, answer: 'unfinished work' }]
  await page.goto('/#/data')
  await choose(page, JSON.stringify({ ...emptyBook(), plugins }))
  const restore = button(page, 'Restore this backup')
  await expect(restore).toHaveAccessibleDescription(/1 workshop draft/)
  await restore.click()
  const unavailable = page.getByText(/1 saved item is unavailable/)
  await expect(unavailable).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open restored work' })).toHaveCount(0)

  const second = await context.newPage()
  await second.goto('/#/learn/bits')
  await button(second, 'Switch 8').click()
  await expect(page.getByText('Backup restored.')).toHaveCount(0)
  const saved = actions.parseBook(await download(page, 'Download backup'), lessons)
  expect(saved.runs.bits.answer).toBe('1000')
  expect(saved.plugins).toEqual(plugins)
  await button(page, 'Clear saved work').click()
  await button(page, 'Clear this browser').click()
  await expect(unavailable).toHaveCount(0)
  expect(await current(page)).toBeNull()
})
