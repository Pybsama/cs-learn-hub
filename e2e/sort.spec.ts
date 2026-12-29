import { expect, test } from '@playwright/test'
test('bad bubble step, reload, rewind to the first mistake and compare passes', async ({ page }) => {
  await page.goto('/#/learn/sorting')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Swap pair').click()
  await button('Keep').click()
  await button('Swap pair').click()
  await button('Check pass').click()
  await expect(page.getByText(/First difference at move 2/)).toBeVisible()
  await page.reload()
  await button('Rewind to move 2').click()
  await expect(page.locator('.sort-row').first()).toHaveAttribute('aria-label', 'Current row 1 4 3 2')
  await button('Swap pair').click()
  await button('Swap pair').click()
  await button('Check pass').click()
  await expect(page.locator('.sort-summary')).toContainText('Selection')
  await expect(page.locator('.sort-summary')).toContainText('1 4 3 2')
})
test('every ticket occupies its own space in a merge, including the output', async ({ page }) => {
  await page.goto('/#/author/sorting/stable')
  await page.getByRole('button', { name: 'Take left' }).click()
  const positions = await page
    .locator('.sort-row b')
    .evaluateAll((items) => items.map((e) => e.getBoundingClientRect().toJSON()))
  expect(positions).toHaveLength(6)
  for (const [i, a] of positions.entries())
    for (const b of positions.slice(i + 1)) {
      expect(
        a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
      ).toBeTruthy()
    }
})
