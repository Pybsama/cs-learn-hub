import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { key, emptyBook } from '../src/progress/book'
import { actions, lessons } from '../src/curriculum'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function download(page: Page, label = 'Download backup') {
  const event = page.waitForEvent('download')
  await button(page, label).click()
  return readFile(await (await event).path(), 'utf8')
}
async function openData(page: Page) {
  await page.getByRole('link', { name: 'My data', exact: true }).last().click()
  await expect(page.locator('h1')).toHaveText('My data')
}
const signal = (page: Page, n: number) => page.getByText(`Your signal is ${n}.`, { exact: true })

test('a missing result cannot turn a saved challenge or review into a fresh success', async ({
  page,
}) => {
  const { binary } = await import('../src/curriculum/signals')
  let b = emptyBook()
  let now = Date.now() - 10000
  for (const [answer, mode] of [
    ['1101', 'learn'],
    ['1000', 'learn'],
    ['22', 'learn'],
    ['1010', 'review'],
  ] as const) {
    b = actions.apply(b, binary, { type: 'edit', answer }, now++, mode)
    b = actions.apply(b, binary, { type: 'check' }, now++, mode)
    b = actions.apply(b, binary, { type: 'next' }, now++, mode)
  }
  const raw = JSON.stringify({ ...b, attempts: [...b.attempts.slice(0, 2), null, null] })
  await page.goto('/#/about')
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw })
  await page.reload()
  const review = page.getByRole('link', { name: 'Review', exact: true })
  await review.click()
  await expect(page.getByText(/first result is missing/)).toBeVisible()
  await expect(page.locator('.next-problem')).toContainText('Check the tide')
  await page.locator('.choose-review summary').click()
  await button(page, 'A low battery Replay').click()
  for (const n of [8, 2]) await button(page, `Switch ${n}`).click()
  await button(page, 'Test signal').click()
  await button(page, 'Finish review').click()
  await expect(page.locator('.evidence')).toContainText('familiar task')
  await openData(page)
  await page.locator('.local-report summary').click()
  await expect(page.locator('.local-report')).toContainText('Some earlier results are missing')
  await expect(page.locator('.local-report dd').nth(2)).toHaveText('0')
  const record = actions.parseBook(await download(page), lessons)
  expect(record.attempts).toHaveLength(3)
  expect(record.attempts.at(-1)).toMatchObject({ fresh: false, independent: false, ok: true })
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw)
})

test('a quota failure leaves a downloadable attempt and keeps the last saved copy', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Switch 8').click()
  await page.evaluate(() => {
    Object.defineProperty(Storage.prototype, 'setItem', {
      configurable: true,
      value: () => {
        throw new DOMException('Storage full', 'QuotaExceededError')
      },
    })
  })
  await button(page, 'Switch 4').click()
  await button(page, 'Send signal').click()
  await expect(page.getByText(/Saving is unavailable/)).toBeVisible()
  await openData(page)
  const local = JSON.parse(await download(page))
  expect(local.runs.bits.answer).toBe('1100')
  expect(local.attempts[0].ok).toBe(false)
  await page.reload()
  await page.goto('/#/learn/bits')
  await expect(signal(page, 8)).toBeVisible()
})

test('saving resumes when space returns and My data remains available if the full path is offline', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = (...args) => {
      Storage.prototype.setItem = write
      throw Error(String(args[0]))
    }
  })
  await button(page, 'Switch 4').click()
  await page.route('**/assets/*.js', (route) => route.abort())
  await openData(page)
  await expect(page.getByText(/Saving is unavailable/)).toBeVisible()
  expect(JSON.parse(await download(page)).runs.bits.answer).toBe('0100')
  await button(page, 'Try saving again').click()
  await expect(page.getByText(/Saving is unavailable/)).toHaveCount(0)
  await page.unroute('**/assets/*.js')
  await page.goto('/#/learn/bits')
  await page.reload()
  await expect(signal(page, 4)).toBeVisible()
})

test('unreadable later work cannot erase a healthy earlier draft', async ({ page }) => {
  const later = lessons.find((l) => l.id === 'strings')
  if (!later) throw Error('Strings lesson missing')
  let book = actions.apply(emptyBook(), lessons[0], { type: 'edit', answer: '1010' }, 50)
  book = actions.apply(book, later, { type: 'edit', answer: 'impossible byte edit' }, 51)
  const original = JSON.stringify(book)
  await page.goto('/')
  await page.evaluate(({ key, original }) => localStorage.setItem(key, original), { key, original })
  await page.goto('/#/learn/bits')
  await page.reload()
  await expect(signal(page, 10)).toBeVisible()
  await openData(page)
  await expect(page.getByText(/saved work could not be read/i)).toBeVisible()
  expect(await download(page, 'Download previous save')).toBe(original)
  const recovered = JSON.parse(await download(page))
  expect(recovered.runs.bits.answer).toBe('1010')
  expect(recovered.runs.strings).toBeUndefined()
  await page.goto('/#/learn/bits')
  await button(page, 'Switch 1').click()
  await expect(signal(page, 11)).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(original)
})

test('a separate tab with unsaved work keeps its own copy without overwriting another tab', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await button(page, 'Switch 8').click()
  const other = await context.newPage()
  await other.goto('/')
  await expect(signal(other, 8)).toBeVisible()
  await button(page, 'Switch 1').click()
  await expect(signal(other, 9)).toBeVisible()
  await other.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      Storage.prototype.setItem = write
      throw Error('full')
    }
  })
  await button(other, 'Switch 2').click()
  await expect(other.getByText(/Saving is unavailable/)).toBeVisible()
  await button(page, 'Switch 4').click()
  await expect(other.getByText(/Another tab changed/)).toBeVisible()
  await button(other, 'Switch 8').click()
  await expect(signal(other, 3)).toBeVisible()
  await expect(signal(page, 13)).toBeVisible()
  await openData(other)
  expect(JSON.parse(await download(other)).runs.bits.answer).toBe('0011')
  expect(JSON.parse(await download(other, 'Download browser copy')).runs.bits.answer).toBe('1101')
  await other.reload()
  await other.goto('/#/learn/bits')
  await expect(signal(other, 13)).toBeVisible()
})

test('with storage unavailable a temporary backup is restorable and can be forgotten', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('unavailable')
      },
    }),
  )
  await page.goto('/')
  await button(page, 'Switch 8').click()
  await openData(page)
  const copy = await download(page)
  await button(page, 'Clear work in this tab').click()
  await button(page, 'Clear this tab').click()
  await expect(page.getByRole('status').last()).toContainText('cleared from this tab')
  await page.goto('/#/learn/bits')
  await expect(signal(page, 0)).toBeVisible()
  await openData(page)
  await page
    .getByLabel('Choose a backup')
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(copy) })
  await button(page, 'Use in this tab').click()
  await page.goto('/#/learn/bits')
  await expect(signal(page, 8)).toBeVisible()
})

test('an open deletion confirmation expires when a second tab saves new work', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await button(page, 'Switch 4').click()
  await openData(page)
  await button(page, 'Clear saved work').click()
  await expect(button(page, 'Clear this browser')).toBeVisible()
  const second = await context.newPage()
  await second.goto('/')
  await expect(signal(second, 4)).toBeVisible()
  await button(second, 'Switch 2').click()
  await expect(button(page, 'Clear this browser')).toHaveCount(0)
  await page.goto('/#/learn/bits')
  await expect(signal(page, 6)).toBeVisible()
})

test('one damaged entry leaves the healthy draft editable and a checked backup restores it', async ({
  page,
}) => {
  const lesson = lessons[0]
  let book = actions.apply(emptyBook(), lesson, { type: 'edit', answer: '1100' }, Date.now())
  book = actions.apply(book, lesson, { type: 'check' }, Date.now())
  const original = JSON.stringify({ ...book, attempts: [null, ...book.attempts] })
  await page.goto('/')
  await page.evaluate(({ key, original }) => localStorage.setItem(key, original), { key, original })
  await page.reload()
  await expect(page.getByText(/saved work could not be read/i)).toBeVisible()
  await expect(signal(page, 12)).toBeVisible()
  await expect(page.locator('.response')).toContainText('1 more')
  await button(page, 'Switch 1').click()
  await expect(signal(page, 13)).toBeVisible()
  await openData(page)
  const input = page.getByLabel('Choose a backup')
  await expect(input).toBeVisible()
  expect(await download(page, 'Download previous save')).toBe(original)
  const copy = await download(page)
  expect(JSON.parse(copy).attempts).toEqual(book.attempts)
  expect(JSON.parse(copy).runs.bits.answer).toBe('1101')
  await input.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from(original),
  })
  await expect(page.getByRole('alert')).toContainText('Some entries in this backup could not be read')
  await expect(page.getByRole('alert')).toContainText('1 attempt')
  await expect(page.getByRole('alert')).toContainText('1 lesson record')
  await expect(button(page, 'Restore this backup')).toHaveCount(0)
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(original)
  await input.setInputFiles({
    name: 'recovered.json',
    mimeType: 'application/json',
    buffer: Buffer.from(copy),
  })
  await button(page, 'Restore this backup').click()
  await page.goto('/#/learn/bits')
  await page.reload()
  await expect(page.getByText(/saved work could not be read/i)).toHaveCount(0)
  await expect(signal(page, 13)).toBeVisible()
  await button(page, 'Send signal').click()
  await expect(page.locator('.success')).toContainText('boat spotted')
  const stored = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? 'null')
  expect(stored.attempts.map((a: { ok: boolean }) => a.ok)).toEqual([false, true])
})

test('another tab can invalidate a pending restore without discarding the new draft', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await button(page, 'Switch 4').click()
  await openData(page)
  const copy = await download(page)
  const input = page.getByLabel('Choose a backup')
  const pick = () =>
    input.setInputFiles({ name: 'guest.json', mimeType: 'application/json', buffer: Buffer.from(copy) })
  await pick()
  await expect(button(page, 'Restore this backup')).toBeVisible()
  const second = await context.newPage()
  await second.goto('/')
  await expect(signal(second, 4)).toBeVisible()
  await button(second, 'Switch 2').click()
  await expect(button(page, 'Restore this backup')).toHaveCount(0)
  await expect(input).toBeFocused()
  expect(JSON.parse(await download(page)).runs.bits.answer).toBe('0110')
  await pick()
  await button(page, 'Restore this backup').click()
  await expect(signal(second, 4)).toBeVisible()
  await page.goto('/#/learn/bits')
  await page.reload()
  await expect(signal(page, 4)).toBeVisible()
})
