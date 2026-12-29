import { expect, test } from '@playwright/test'
test('a shared write changes one visible cell, and rewind restores it', async ({ page }) => {
  await page.goto('/#/learn/array-calls')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const item = page.getByRole('img', { name: 'Index 1, value 5', exact: true })
  await expect(item).toBeVisible()
  await button('Run to end').click()
  await expect(page.getByRole('img', { name: 'Index 1, value 8', exact: true })).toBeVisible()
  await expect(page.locator('.trace-vars')).toContainText('score = 7')
  await button('Rewind').click()
  await expect(item).toBeVisible()
})
test('the question leads a long interactive trace on a small screen and in reading order', async ({
  page,
}) => {
  await page.goto('/#/learn/array-calls')
  await expect(page.locator('.lab-scene')).toBeVisible()
  const order = await page.evaluate(() => {
    const title = document.querySelector('h1')
    const lab = document.querySelector('.lab-scene')
    if (!title || !lab) throw new Error('Missing question or lab')
    return {
      first: !!(title.compareDocumentPosition(lab) & Node.DOCUMENT_POSITION_FOLLOWING),
      y: title.getBoundingClientRect().top,
      lab: lab.getBoundingClientRect().top,
    }
  })
  expect(order.first).toBe(true)
  if ((page.viewportSize()?.width ?? 0) < 800) expect(order.y).toBeLessThan(order.lab)
})

test('an almost-correct pairing rule leads to the exact row it skipped and the draft survives', async ({
  page,
}) => {
  const { actions, byId } = await import('../src/curriculum')
  const { example } = await import('../src/engine/author')
  const { key, emptyBook } = await import('../src/progress/book')
  const lesson = byId.get('array-calls')
  if (!lesson) throw Error('Missing shared array lesson')
  let book = emptyBook()
  for (const t of lesson.steps.slice(0, -1)) {
    for (const type of ['edit', 'check', 'next'] as const)
      book = actions.apply(book, lesson, { type, answer: example(t) }, Date.now())
  }
  await page.goto('/')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.goto('/#/learn/array-calls')
  await page.reload()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const rule = page.getByRole('textbox', { name: 'Keep looping while…' })
  const row = page.getByRole('combobox', { name: 'Preview row' })
  await expect(rule).toHaveValue('i < n')
  await expect(page.getByText(/Index 2 has no partner/)).toBeVisible()
  await button('Test all rows').click()
  await expect(page.getByText(/partner would be at index 3/)).toBeVisible()
  await rule.fill('n % 2 && i + 1 < n')
  await button('Test all rows').click()
  await page.reload()
  await expect(rule).toHaveValue('n % 2 && i + 1 < n')
  await button('Inspect n = 2').click()
  await expect(row).toBeFocused()
  await expect(row.locator('option:checked')).toHaveText('n = 2')
  await button('Run to end').click()
  await expect(page.locator('.trace-out')).toHaveText('3 9')
  await rule.fill('i <= n - 2')
  await button('Run to end').click()
  await expect(page.locator('.trace-out')).toHaveText('4 9')
  await button('Test all rows').click()
  await expect(button('Finish lesson')).toBeVisible()
  await button('Finish lesson').click()
  await expect(page.getByText(/You corrected your answer/)).toBeVisible()
})
