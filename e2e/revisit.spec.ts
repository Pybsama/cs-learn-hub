import { test, expect, type Page } from '@playwright/test'
import { openReviewSample } from '../journeys/reviewSample'
import { key, emptyBook, type Book } from '../src/progress/book'
import { actions } from '../src/curriculum'
import { binary } from '../src/curriculum/signals'

const read = (page: Page) => page.evaluate((k) => localStorage.getItem(k), key)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })

test('change a copy of a mistake, compare the correction and return to the untouched draft', async ({
  page,
}) => {
  await page.goto('/')
  for (const name of [
    'Switch 8',
    'Send signal',
    'Switch 4',
    'Send signal',
    'Switch 1',
    'Send signal',
    'Continue',
    'Switch 8',
  ])
    await button(page, name).click()
  const before = await read(page)
  await link(page, 'Review').click()
  const history = page.locator('.review-mistake')
  await button(page, 'Earlier try').click()
  await expect(history.locator('code').first()).toHaveText('1000')
  const copy = link(page, 'Try a copy of this attempt')
  await expect(copy).toBeVisible()
  await copy.press('Enter')
  await expect(page.locator('h1')).toHaveText('Light the lighthouse')
  await expect(page.locator('.copy-tools')).toContainText('Changes stay here')
  await expect(page.getByText('Your signal is 8.', { exact: true })).toBeVisible()
  await button(page, 'Switch 1').click()
  await button(page, 'Send signal').click()
  await expect(page.locator('.response')).toContainText('4 more')
  await button(page, 'Hint').click()
  await button(page, 'Switch 4').click()
  await button(page, 'Send signal').click()
  await expect(page.locator('.success')).toContainText('boat spotted')
  await page.getByText('Compare with the saved attempt').click()
  await expect(page.locator('.copy-original')).toContainText('1000')
  await expect(page.locator('.copy-original')).toContainText('5 more')
  await button(page, 'Reset copy').click()
  await expect(page.getByText('Your signal is 8.', { exact: true })).toBeVisible()
  await expect(page.locator('.response')).toBeEmpty()
  expect(await read(page)).toBe(before)
  await link(page, 'Back to Review').click()
  await link(page, 'Resume lesson').click()
  await expect(page.getByText('Your signal is 15.', { exact: true })).toBeVisible()
  expect(await read(page)).toBe(before)
})

test('an independent solution can be reopened, changed and discarded with the filters intact', async ({
  page,
}) => {
  await openReviewSample(page)
  const before = await read(page)
  const search = page.getByRole('searchbox')
  await search.fill('Back and forth')
  const jump = link(page, 'Open saved work in Repeating patterns')
  await expect(jump).toBeVisible()
  await jump.click()
  await expect(page.locator('h1')).toHaveText('Back and forth')
  await expect(page.locator('.picked')).toContainText('D2 → C2 → C3')
  await button(page, 'Undo last move').click()
  await button(page, 'Choose B2').click()
  await button(page, 'Check route').click()
  await expect(page.locator('.response')).toContainText('Move 7 starts at C2')
  await page.reload()
  await expect(page.locator('.picked')).toContainText('D2 → C2 → C3')
  await button(page, 'Check route').click()
  await expect(page.locator('.success')).toContainText('You traced')
  await button(page, 'Try again').click()
  await expect(page.locator('.picked')).toContainText('Choose each landing')
  await expect(page.locator('h1')).toBeFocused()
  await page.getByText('Open another attempt').click()
  await link(page, 'Past the last step · Try 1 · Solved').click()
  await expect(page.locator('h1')).toHaveText('Past the last step')
  await expect(page.locator('.picked')).toContainText('A4 → B4')
  await page.goBack()
  await expect(page.locator('h1')).toHaveText('Back and forth')
  expect(await read(page)).toBe(before)
  await link(page, 'Back to Review').click()
  await search.fill('Back and forth')
  await jump.click()
  await link(page, 'Back to Review').click()
  await expect(search).toHaveValue('Back and forth')
  expect(await read(page)).toBe(before)
})

test('an older version, missing copy or cleared history cannot become a different puzzle', async ({
  page,
  context,
}) => {
  let book: Book = actions.apply(emptyBook(), binary, { type: 'edit', answer: '1101' }, 8)
  book = actions.apply(book, binary, { type: 'check' }, 9)
  await page.goto('/#/about')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  await page.goto('/#/review/bits/beacon/2/1')
  await expect(page.locator('h1')).toHaveText('This attempt is unavailable')
  await expect(button(page, 'Send signal')).toHaveCount(0)
  await link(page, 'Back to Review').click()
  await link(page, 'Open saved work in Binary numbers').click()
  await expect(page.getByText('Your signal is 13.', { exact: true })).toBeVisible()
  const other = await context.newPage()
  await other.goto('/#/data')
  await button(other, 'Clear saved work').click()
  await button(other, 'Clear this browser').click()
  await expect(page.locator('h1')).toHaveText('This attempt is unavailable')
  await expect(page.locator('.copy-original')).toHaveCount(0)
  expect(await read(page)).toBeNull()
})
