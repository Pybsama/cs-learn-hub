import { expect, test } from '@playwright/test'
test('probe order, undo, evidence and comparing strategies', async ({ page }) => {
  await page.goto('/#/learn/search')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Open locker 2').click()
  await button('Absent').click()
  await button('Check search').click()
  await expect(page.getByText(/scan visits 0 next/)).toBeVisible()
  await button('Undo probe').click()
  for (const i of [0, 1, 2, 3, 4]) await button(`Open locker ${i}`).click()
  await page.reload()
  await button('Found').click()
  await button('Check search').click()
  await button('Continue').click()
  await button('Open locker 3').click()
  await expect(page.getByText(/Only 4, 5, 6 remain/)).toBeVisible()
  await button('Open locker 5').click()
  await button('Found').click()
  await button('Check search').click()
  await expect(page.locator('.search-compare')).toContainText('Scan 6')
  await expect(page.locator('.search-compare')).toContainText('Halve 2')
})

test('compare two matches, resume after a premature conclusion and show why the earlier hit is first', async ({
  page,
}) => {
  const { search } = await import('../src/curriculum/algorithms/search')
  const { actions } = await import('../src/curriculum')
  const { emptyBook, key } = await import('../src/progress/book')
  const { example } = await import('../src/engine/author')
  let book = emptyBook()
  for (const action of [
    { type: 'edit', answer: example(search.reviews[0]) },
    { type: 'check' },
    { type: 'next' },
    { type: 'start' },
  ] as const)
    book = actions.apply(book, search, action, Date.now(), 'review')
  await page.goto('/#/about')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.goto('/#/practice/search')
  await page.reload()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('h1')).toHaveText('The first matching locker')
  await button('Open locker 3').click()
  await button('Found').click()
  await button('Check evidence').click()
  await expect(page.locator('.response')).toContainText('Locker 2 could still hold an earlier 8')
  await page.reload()
  await expect(page.locator('.search-ticker')).toContainText('Possible earlier matches at 0, 1, 2')
  await button('Open locker 2').click()
  await expect(page.locator('.search-ticker')).toContainText(
    'Locker 2 is the earliest match seen so far',
  )
  await button('Undo probe').click()
  await expect(page.locator('.search-ticker')).toContainText(
    'Locker 3 is the earliest match seen so far',
  )
  await button('Open locker 2').click()
  await button('Open locker 1').click()
  await expect(page.locator('.search-ticker')).toContainText('Locker 2 is the first 8')
  await button('Found').click()
  await button('Check evidence').click()
  await expect(page.locator('.response')).toContainText('You located the first match')
  await button('Finish review').click()
  await expect(page.locator('.evidence')).toContainText('corrected')
  await page.getByRole('link', { name: 'Try a fresh challenge' }).click()
  for (const n of [5, 3, 0, 4, 2]) await button(`Open locker ${n}`).click()
  await button('Absent').click()
  await button('Check evidence').click()
  await expect(page.locator('.response')).toContainText('Locker 1 is still possible')
  await button('Open locker 1').click()
  await button('Absent').click()
  await button('Check evidence').click()
  await expect(page.locator('.response')).toContainText('The order promise matters')
})
