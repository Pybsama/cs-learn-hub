import { test, expect } from '@playwright/test'
import { emptyBook, key } from '../src/progress/book'
import { foundations } from '../src/curriculum/foundations'
import { binary } from '../src/curriculum/signals'
import { example } from '../src/engine/author'

test('a hidden lamp is also hidden in the text equivalent until solved, and the two possible repairs both work', async ({
  page,
}) => {
  let book = emptyBook()
  for (const task of binary.reviews) {
    if (task.id === 'altitude') break
    book = foundations.actions.apply(book, binary, { type: 'start' }, 10, 'review')
    book = foundations.actions.apply(book, binary, { type: 'edit', answer: example(task) }, 11, 'review')
    book = foundations.actions.apply(book, binary, { type: 'check' }, 12, 'review')
    book = foundations.actions.apply(book, binary, { type: 'next' }, 13, 'review')
  }
  book = foundations.actions.apply(book, binary, { type: 'start' }, 14, 'review')
  await page.addInitScript(
    ({ key, book }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(book))
    },
    { key, book },
  )
  await page.goto('/#/practice/bits')
  const display = page.getByRole('img', { name: /Display from left to right/ })
  await expect(display).toHaveAccessibleName('Display from left to right, 1, hidden, 0, 1, 0')
  await expect(display).toContainText('?')
  const answer = page.getByRole('textbox')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await answer.fill('18')
  await button('Check reading').click()
  await expect(page.locator('.response')).toContainText(/hidden|covered/)
  await page.reload()
  await expect(answer).toHaveValue('18')
  await button('Hint').click()
  await button('Guide me').click()
  await expect(display).toHaveAccessibleName(/8 place is hidden/)
  await answer.fill('26')
  await button('Check reading').click()
  await expect(display).toHaveAccessibleName(/8 place is 1/)
  await button('Finish review').click()
  await page.getByRole('link', { name: 'Try a fresh challenge' }).click()
  await button('Switch 1').click()
  await button('Check setting').click()
  await expect(page.locator('.response')).toContainText(/3.*5/)
  await button('Reset switches').click()
  await button('Switch 8').click()
  await button('Check setting').click()
  await expect(page.locator('.success')).toContainText('10')
  await page.goto('/#/author/bits/ice')
  await button('Switch 4').click()
  await button('Check setting').click()
  await expect(page.locator('.success')).toContainText('6')
})

test('try another lamp budget on a copy without overwriting a first independent signal', async ({
  page,
}) => {
  const { actions } = foundations
  const book = actions.apply(
    emptyBook(),
    binary,
    { type: 'start', reviewId: 'battery' },
    Date.now(),
    'review',
  )
  await page.addInitScript(
    ({ key, book }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(book))
    },
    { key, book },
  )
  await page.goto('/#/practice/bits')
  await page.route('**/assets/*.js', (r) => r.abort())
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const summary = page.getByText('Could one light be enough?', { exact: true })
  await expect(summary).toHaveCount(0)
  for (const key of ['Switch 8', 'Switch 1', 'Test signal']) await button(key).click()
  await expect(page.locator('.success')).toContainText('You sent 9')
  const saved = () => page.evaluate((k) => localStorage.getItem(k), key)
  const before = await saved()
  await summary.click()
  const lab = page.locator('.signal-lab')
  const status = lab.getByRole('status')
  await button('Test switch 1').press('Space')
  await expect(status).toContainText('1000 gives 8')
  await expect(status).toContainText('1 light on')
  await lab.getByText('Compare 4 patterns').click()
  await expect(lab.getByText(/None .*9/)).toBeVisible()
  await button('Test switch 2').click()
  await expect(status).toContainText('1010 gives 10')
  await expect(status).toContainText('Fits the original rule')
  await expect(lab.locator('.signal-peers button')).toHaveCount(6)
  await lab.getByRole('button', { name: /1100.*12/ }).click()
  await expect(status).toContainText('1100 gives 12')
  await expect(page.locator('.success')).toContainText('You sent 9')
  expect(await saved()).toBe(before)
  await page.unroute('**/assets/*.js')
  await page.reload()
  await summary.click()
  await expect(status).toContainText('1001 gives 9')
  await button('Finish review').click()
  await expect(page.locator('.evidence')).toContainText('first try without help')
})

test('a lit switch can be unchanged and a changed switch can be off', async ({ page }, info) => {
  await page.goto('/#/author/bits/ice')
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await press('Switch 4')
  await press('Check setting')
  const lab = page.locator('.signal-lab')
  await lab.getByText('How many switches changed?').click()
  const status = lab.getByRole('status')
  await expect(status).toContainText('0110 gives 6')
  await expect(status).toContainText('1 change')
  const two = page.getByRole('button', { name: 'Test switch 2' })
  if (info.project.use.hasTouch) await two.tap()
  else await two.click()
  await expect(status).toContainText('0100 gives 4')
  await expect(status).toContainText('2 changes')
  await press('Test switch 1')
  await expect(status).toContainText('0101 gives 5')
  await expect(status).toContainText('3 changes')
  await expect(status).not.toContainText('Fits the original rule')
  await lab.getByText('Compare 4 patterns').click()
  await expect(lab.locator('.signal-peers button')).toHaveCount(4)
  await press('Reset test switches')
  await expect(status).toContainText('0010 gives 2')
  await expect(status).toContainText('0 changes')
  await expect(page.locator('.success')).toContainText('gives 6')
})
