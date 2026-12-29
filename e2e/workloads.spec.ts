import { test, expect } from '@playwright/test'
import { actions } from '../src/curriculum'
import { growth } from '../src/curriculum/algorithms/growth'
import { emptyBook, key } from '../src/progress/book'
import { example } from '../src/engine/author'

test('a replaced archive changes the best plan, keeps partial work and records the first bad choice', async ({
  page,
}) => {
  let book = emptyBook()
  const now = Date.now()
  for (const t of growth.steps.slice(0, -1)) {
    book = actions.apply(book, growth, { type: 'edit', answer: example(t) }, now)
    book = actions.apply(book, growth, { type: 'check' }, now)
    book = actions.apply(book, growth, { type: 'next' }, now)
  }
  await page.goto('/')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A busy archive')
  const plan = (batch: string, name: string) =>
    page.getByRole('group', { name: new RegExp(batch, 'i') }).getByRole('button', { name, exact: true })
  const check = page.getByRole('button', { name: 'Check decision' })
  const saved = page.getByRole('textbox', { name: /comparisons saved/i })
  await plan('first batch', 'Sort once').click()
  await page.reload()
  await expect(plan('first batch', 'Sort once')).toHaveAttribute('aria-pressed', 'true')
  await plan('second batch', 'Sort once').click()
  await saved.fill('72')
  await check.click()
  await expect(page.getByText(/second batch costs 64/)).toBeVisible()
  await page.reload()
  await expect(saved).toHaveValue('72')
  await plan('second batch', 'Scan').click()
  await check.click()
  await expect(page.getByText(/Both plans work/)).toBeVisible()
  await saved.fill('39')
  await check.click()
  await expect(page.getByText(/89.*48.*137/)).toBeVisible()
  await page.getByRole('button', { name: 'Finish lesson' }).click()
  await expect(page.getByText(/corrected your answer/)).toBeVisible()
  await page.getByRole('link', { name: 'Review history' }).click()
  await expect(page.getByText(/First.*Sort once.*Second.*Scan.*72/)).toBeVisible()
})

test('a tie permits either plan in the new review', async ({ page }) => {
  for (const label of ['Scan', 'Sort once']) {
    await page.goto('/#/author/growth/equal')
    await page.reload()
    await page
      .getByRole('group', { name: /first batch/i })
      .getByRole('button', { name: label, exact: true })
      .click()
    await page
      .getByRole('group', { name: /second batch/i })
      .getByRole('button', { name: 'Sort once', exact: true })
      .click()
    await page.getByRole('textbox', { name: /comparisons saved/i }).fill('6')
    await page.getByRole('button', { name: 'Check decision' }).click()
    await expect(page.getByText('A tie leaves room for choice')).toBeVisible()
  }
})
