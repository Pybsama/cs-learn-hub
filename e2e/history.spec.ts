import { openReviewSample } from '../journeys/reviewSample'
import { test, expect, type Page } from '@playwright/test'
import { actions } from '../src/curriculum'
import { codes } from '../src/curriculum/codes'
import { binary } from '../src/curriculum/signals'
import { emptyBook, key, type Book } from '../src/progress/book'

test('walk back through earlier tries, inspect their corrections and preserve the unfinished challenge', async ({
  page,
}) => {
  await page.goto('/')
  const press = (name: string) => page.getByRole('button', { name, exact: true })
  for (const n of [8, 4, 1]) {
    await press(`Switch ${n}`).click()
    await press('Send signal').click()
  }
  await press('Continue').click()
  await press('Hint').click()
  for (const n of [8, 4, 2, 1]) await press(`Switch ${n}`).click()
  await press('Check counter').click()
  await press('Continue').click()
  await page.getByRole('textbox').fill('21')
  const saved = () => page.evaluate((k) => localStorage.getItem(k), key)
  const before = await saved()
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  const feedback = page.locator('.review-mistake')
  await expect(feedback.getByRole('heading')).toHaveText('One more than seven')
  await expect(feedback).toContainText('You used a hint')
  await expect(press('Later try')).toBeDisabled()
  await press('Earlier try').click()
  await expect(feedback.getByRole('heading')).toHaveText('Light the lighthouse')
  await expect(feedback.locator('code').first()).toHaveText('1100')
  await feedback.getByText('Compare your correction').click()
  await expect(feedback.locator('code').last()).toHaveText('1101')
  await press('Earlier try').click()
  await expect(feedback.locator('code').first()).toHaveText('1000')
  await expect(feedback.locator('details')).not.toHaveAttribute('open', '')
  await expect(press('Earlier try')).toBeDisabled()
  await press('Later try').click()
  await expect(feedback.locator('code').first()).toHaveText('1100')
  expect(await saved()).toEqual(before)
  await page.getByRole('link', { name: 'Resume lesson' }).click()
  await expect(page.getByRole('textbox')).toHaveValue('21')
})

test('find a particular mistake, an unseen challenge and a delayed review across topics', async ({
  page,
}) => {
  await openReviewSample(page)
  const query = page.getByRole('searchbox', { name: 'Find a topic or task' })
  const show = page.getByRole('combobox', { name: 'Review focus' })
  const titles = page.locator('.review-list h2')
  const saved = () => page.evaluate((k) => localStorage.getItem(k), key)
  const before = await saved()
  await expect(titles).toHaveCount(5)
  await expect(titles.first()).toHaveText('Pixel pictures')
  await show.selectOption('unfinished')
  await expect(titles).toHaveText(['Pixel pictures', 'Secret messages'])
  await show.selectOption('feedback')
  await expect(titles).toHaveText(['Binary numbers'])
  await show.selectOption('recall')
  await expect(titles).toHaveText(['Binary numbers'])
  await expect(page.locator('.proof p')).toHaveCount(1)
  await expect(page.locator('.proof')).toContainText('Read the rain gauge')
  await expect(page.locator('.review-top')).toContainText('2 days')
  await show.selectOption('fresh')
  await expect(titles).toHaveCount(2)
  await query.fill('lighthouse')
  await expect(titles).toHaveText(['Binary numbers'])
  await expect(page.getByText('A low battery', { exact: false })).toBeVisible()
  await page.getByRole('link', { name: 'Lesson notes' }).click()
  await page.goBack()
  await expect(query).toHaveValue('lighthouse')
  await expect(show).toHaveValue('fresh')
  await query.fill('sea monster')
  await expect(titles).toHaveCount(0)
  await expect(page.getByText(/No topics match/)).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(query).toBeFocused()
  await expect(titles).toHaveCount(5)
  await show.selectOption('familiar')
  await expect(page.getByRole('link', { name: 'Replay a challenge' })).toBeVisible()
  await expect(titles).toHaveCount(1)
  expect(await saved()).toEqual(before)
  await page.getByRole('link', { name: 'My data', exact: true }).last().click()
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Review', exact: true })
    .click()
  await expect(show).toHaveValue('')
  await expect(titles).toHaveCount(5)
})

async function openHistory(page: Page, book: Book) {
  await page.goto('/#/about')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.goto('/#/review')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Binary numbers', exact: true })).toBeVisible()
}

test('a damaged draft leaves a correction to compare, restore and restart from', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const link = (name: string) => page.getByRole('link', { name, exact: true }).last()
  let book = emptyBook()
  let at = 10
  for (const answer of ['1000', '1101']) {
    book = actions.apply(book, binary, { type: 'edit', answer }, at++)
    book = actions.apply(book, binary, { type: 'check' }, at++)
  }
  book = actions.apply(book, binary, { type: 'next' }, at++)
  book.runs.bits.answer = 'damaged'
  await openHistory(page, book)
  await expect(page.getByText(/Some saved work could not be read/)).toBeVisible()
  await expect(link('Resume lesson')).toHaveCount(0)
  await expect(link('Restart lesson')).toBeVisible()
  await page.getByText('Compare your correction').click()
  await expect(page.locator('.review-mistake code')).toHaveText(['1000', '1101'])
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toEqual(JSON.stringify(book))
  await link('My data').click()
  const download = page.waitForEvent('download')
  await button('Download backup').click()
  await page.getByLabel('Choose a backup').setInputFiles(await (await download).path())
  await button('Restore this backup').click()
  await expect(page.getByText(/Backup restored/)).toBeVisible()
  await link('Review').click()
  await page.reload()
  await expect(page.getByText('Compare your correction')).toBeVisible()
  await link('Restart lesson').press('Enter')
  await expect(page.locator('h1')).toHaveText('Light the lighthouse')
  await button('Switch 4').click()
  await page.reload()
  await link('Review').click()
  await expect(link('Restart lesson')).toHaveCount(0)
  await link('Resume lesson').click()
  await expect(button('Switch 4')).toHaveAttribute('aria-pressed', 'true')
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), key)
  expect(saved.attempts).toEqual(book.attempts)
})

test('completion and assistance survive a lost final draft, and a replay starts with the first experiment', async ({
  page,
}) => {
  let book = emptyBook()
  let at = Date.now() - 2 * 86_400_000
  for (const answer of ['1101', '1000', '22']) {
    if (answer === '22') book = actions.apply(book, binary, { type: 'hint' }, at++)
    book = actions.apply(book, binary, { type: 'edit', answer }, at++)
    book = actions.apply(book, binary, { type: 'check' }, at++)
    book = actions.apply(book, binary, { type: 'next' }, at++)
  }
  book.runs.bits.answer = 'x'.repeat(101)
  await openHistory(page, book)
  await expect(page.locator('.proof')).toContainText('You used help on the first challenge')
  await expect(page.locator('.review-top')).toContainText('2 days')
  await expect(page.locator('.review-mistake')).toContainText('You used a hint')
  await expect(page.getByRole('link', { name: 'Lesson notes' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Start review' })).toBeVisible()
  await page.getByRole('link', { name: 'Replay lesson' }).click()
  await expect(page.locator('h1')).toHaveText('Light the lighthouse')
  await page.getByRole('button', { name: 'Switch 4', exact: true }).click()
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Resume replay' })).toBeVisible()
  await expect(page.locator('.review-mistake')).toContainText('You used a hint')
})

test('only a real draft can resume alongside a recovered review, and a prior challenge stays familiar', async ({
  page,
}) => {
  let book = actions.apply(emptyBook(), codes, { type: 'start' }, 10)
  book = actions.apply(book, binary, { type: 'edit', answer: '1001' }, 11, 'review')
  book = actions.apply(book, binary, { type: 'check' }, 12, 'review')
  book = actions.apply(book, binary, { type: 'next' }, 13, 'review')
  if (!book.reviews) throw new Error('Missing the completed review')
  book.reviews.bits.answer = 'damaged'
  await openHistory(page, book)
  const focus = page.getByRole('combobox', { name: 'Review focus' })
  const titles = page.locator('.review-list h2')
  await expect(titles).toHaveText(['Binary numbers', 'Secret messages'])
  await focus.selectOption('unfinished')
  await expect(titles).toHaveText(['Secret messages'])
  await expect(page.getByRole('link', { name: 'Resume lesson' })).toBeVisible()
  await focus.selectOption('fresh')
  await expect(titles).toHaveText(['Binary numbers'])
  await expect(page.locator('.next-problem b')).toHaveText('Check the tide')
  await expect(page.getByRole('link', { name: 'Try the lesson' })).toBeVisible()
  await focus.selectOption('familiar')
  await expect(page.locator('.next-problem b')).toHaveText('A low battery')
  await page.getByRole('link', { name: 'Replay a challenge' }).click()
  await expect(page.locator('h1')).toHaveText('A low battery')
  await expect(page.getByRole('button', { name: 'Switch 8', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('Home, Explore and Review agree on a finish when only the final draft is damaged', async ({
  page,
}) => {
  let at = Date.now() - 2 * 86_400_000
  let book = emptyBook()
  for (const answer of ['1101', '1000', '22']) {
    book = actions.apply(book, binary, { type: 'edit', answer }, at++)
    book = actions.apply(book, binary, { type: 'check' }, at++)
    book = actions.apply(book, binary, { type: 'next' }, at++)
  }
  book.runs.bits.answer = 'x'.repeat(101)
  await openHistory(page, book)
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page.locator('h1')).toHaveText('Send a call sign', { timeout: 1500 })
  await expect(page.locator('.path-part[href="#/learn/bits"]')).toContainText('Complete')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Explore' }).click()
  const filter = page.getByRole('combobox', { name: 'Show lessons' })
  const card = page.locator('.path-part[href="#/learn/bits"]')
  await filter.selectOption('complete')
  await expect(card).toBeVisible()
  await filter.selectOption('new')
  await expect(card).toHaveCount(0)
  await page.getByRole('link', { name: 'Review', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Replay lesson' })).toBeVisible()
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), key)).toEqual(book)
})
