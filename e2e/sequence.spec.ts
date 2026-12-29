import { expect, test } from '@playwright/test'

test('leave after decoding a message, return and fix an inverted picture', async ({ page }) => {
  await page.goto('/#/learn/codes')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const input = page.getByRole('textbox')
  await button('Bit 4, 0').click()
  await button('Send message').click()
  await expect(page.getByText(/pair 3/)).toBeVisible()
  await button('Bit 5, 0').click()
  await button('Send message').click()
  await button('Continue').click()
  await input.fill('LEß')
  await button('Check message').click()
  await expect(page.locator('.response')).toContainText('Check group 3')
  await input.fill('LESS')
  await button('Check message').click()
  await button('Continue').click()
  await input.fill('DOCK')
  await button('Check message').click()
  await button('Finish lesson').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Secret messages' })).toBeVisible()
  await page
    .getByRole('link', { name: /Pixel pictures/ })
    .first()
    .click()
  const pixel = (row: number, col: number) => button(`Row ${row}, column ${col}`)
  for (const [r, c] of [
    [1, 2],
    [2, 1],
    [2, 2],
    [2, 3],
    [3, 2],
  ])
    await pixel(r, c).click()
  await button('Check picture').click()
  await button('Continue').click()
  await pixel(1, 1).click()
  await button('Check picture').click()
  await expect(page.getByText(/Row 1, column 1 has/)).toBeVisible()
  await page.getByRole('link', { name: 'Explore', exact: true }).click()
  await page.reload()
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(pixel(1, 1)).toHaveAttribute('aria-pressed', 'true')
  await pixel(1, 1).click()
  for (const [r, c] of [
    [1, 2],
    [1, 3],
    [2, 1],
    [2, 4],
    [3, 1],
    [3, 4],
    [4, 2],
    [4, 3],
  ])
    await pixel(r, c).click()
  await button('Check picture').click()
  await button('Continue').click()
  await input.fill('11100')
  await button('Send row').click()
  await expect(page.getByText(/other direction/)).toBeVisible()
  await expect(page.locator('.print-proof')).toContainText('lit, lit, lit, dark, dark')
  await page.reload()
  await expect(input).toHaveValue('11100')
  await expect(page.locator('.print-proof')).toContainText('lit, lit, lit, dark, dark')
  await input.fill('00111')
  await expect(page.locator('.print-proof')).toContainText('dark, dark, lit, lit, lit')
  await button('Send row').click()
  await button('Finish lesson').click()
  await expect(page.getByText(/recover a missing row/)).toBeVisible()
})

test('turn with the printer, compare the first mismatch and see the physical row', async ({ page }) => {
  await page.goto('/#/author/pixels/smile')
  const bits = page.getByRole('textbox', { name: 'Bits for rows 2 and 3' })
  const send = page.getByRole('button', { name: 'Send rows' })
  await expect(page.locator('.read-row .marked')).toHaveCount(2)
  await expect(page.locator('.read-row .marked').nth(1)).toContainText('Read from right to left')
  await bits.fill('11000111')
  await expect(page.locator('.print-proof')).toHaveCount(0)
  await send.click()
  await expect(page.getByText(/Row 3, column 4 is lit/)).toBeVisible()
  const proof = page.locator('.print-proof')
  await expect(proof).toContainText('lit, lit, lit, dark')
  const target = await page.locator('.read-row .marked .dots').first().boundingBox()
  const printed = await proof.locator('.dots').first().boundingBox()
  expect(target && printed && Math.abs(target.x - printed.x)).toBeLessThan(1)
  await bits.fill('1100')
  await expect(proof).toHaveCount(0)
  await send.click()
  await expect(page.getByText(/Add the second row/)).toBeVisible()
  await bits.fill('11001110')
  await expect(proof).toContainText('dark, lit, lit, lit')
  await send.click()
  await expect(page.getByText('You followed the turn')).toBeVisible()
  await page.goto('/#/author/pixels/frame')
  const window = page.getByRole('textbox', { name: 'Bits for row 3' })
  await window.fill('01100')
  await page.getByRole('button', { name: 'Send row' }).click()
  await expect(page.getByText(/other direction/)).toBeVisible()
  await expect(proof).toContainText('lit, lit, dark, dark, lit')
  await window.fill('00110')
  await page.getByRole('button', { name: 'Send row' }).click()
  await expect(page.getByText('You sent a piece of a picture')).toBeVisible()
})

test('spaced letters and pixel groups count as unaided transfer on a fresh task', async ({ page }) => {
  const { actions } = await import('../src/curriculum')
  const { emptyBook, key } = await import('../src/progress/book')
  const { example } = await import('../src/engine/author')
  const { codes } = await import('../src/curriculum/codes')
  const { pixels } = await import('../src/curriculum/pixels')
  let book = emptyBook()
  let at = Date.now() - 100
  for (const lesson of [codes, pixels])
    for (const task of lesson.steps.slice(0, -1)) {
      book = actions.apply(book, lesson, { type: 'edit', answer: example(task) }, at++)
      book = actions.apply(book, lesson, { type: 'check' }, at++)
      book = actions.apply(book, lesson, { type: 'next' }, at++)
    }
  await page.goto('/#/about')
  await page.evaluate(({ key, book }) => localStorage.setItem(key, JSON.stringify(book)), { key, book })
  await page.reload()
  for (const [lesson, answer, action] of [
    ['codes', 'd o c k', 'Check message'],
    ['pixels', '0 0 1 1 1', 'Send row'],
  ]) {
    await page.goto(`/#/learn/${lesson}`)
    await page.getByRole('textbox').fill(answer)
    await page.reload()
    await expect(page.getByRole('textbox')).toHaveValue(answer)
    await page.getByRole('button', { name: action }).click()
    await expect(page.locator('.response .success')).toBeVisible()
    if (lesson === 'pixels')
      await expect(page.locator('.print-proof')).toContainText('dark, dark, lit, lit, lit')
    await page.getByRole('button', { name: 'Finish lesson' }).click()
    await expect(page.locator('.evidence')).toContainText('first try without help')
  }
})
