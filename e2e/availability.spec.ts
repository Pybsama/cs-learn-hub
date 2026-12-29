import { expect, test } from '@playwright/test'
import { actions } from '../src/curriculum'
import { binary } from '../src/curriculum/signals'
import { emptyBook, key } from '../src/progress/book'
import { example } from '../src/engine/author'

function workedThrough() {
  let book = emptyBook()
  let now = Date.UTC(2026, 11, 17, 10)
  for (const t of [...binary.steps, ...binary.reviews]) {
    const mode = t.role === 'review' ? 'review' : 'learn'
    if (mode === 'review') book = actions.apply(book, binary, { type: 'start' }, now++, mode)
    book = actions.apply(book, binary, { type: 'edit', answer: example(t) }, now++, mode)
    book = actions.apply(book, binary, { type: 'check' }, now++, mode)
    book = actions.apply(book, binary, { type: 'next' }, now++, mode)
  }
  return book
}

test('a replay is still welcome but never a new problem or a missed chance', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-19T08:00:00Z'))
  const book = workedThrough()
  await page.goto('/')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Send a call sign')
  await expect(page.getByText(/familiar problem/i)).toBeVisible()
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.getByText(/tried every review/i)).toBeVisible()
  await page.getByRole('link', { name: 'Replay a challenge' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A low battery')
  for (const n of [8, 2]) await page.getByRole('button', { name: `Switch ${n}`, exact: true }).click()
  await page.getByRole('button', { name: 'Test signal' }).click()
  await page.getByRole('button', { name: 'Finish review' }).click()
  await expect(page.getByText(/revisited a familiar task/)).toBeVisible()
  await page.clock.setFixedTime(new Date('2027-02-10T08:00:00Z'))
  await page.getByRole('link', { name: 'My data', exact: true }).last().click()
  await page.locator('.local-report summary').click()
  await expect(page.locator('.local-report tbody td')).toHaveText(Array(9).fill('0'))
  await expect(page.getByText(/3 windows had no unseen review/)).toBeVisible()
})

test('resume a replay without losing the evidence of a previous finish', async ({ page }) => {
  const now = Date.UTC(2026, 11, 19, 10)
  const book = actions.apply(workedThrough(), binary, { type: 'replay' }, now)
  await page.goto('/')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.getByText(/solved the transfer task independently/)).toBeVisible()
  const replay = page.getByRole('link', { name: 'Resume replay', exact: true })
  await expect(replay).toBeVisible()
  await expect(page.getByRole('link', { name: 'Lesson notes' })).toHaveCount(0)
  await replay.click()
  await expect(page.locator('h1')).toHaveText('Light the lighthouse')
})
