import { test, expect } from '@playwright/test'
test('after a locally plausible move the checker names the ancestor that was crossed', async ({
  page,
}) => {
  await page.goto('/#/author/trees/ancestor')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Right')
  await click('Left')
  await click('Check all bounds')
  await expect(page.getByText(/At 50 the target 40 belongs on the left/)).toBeVisible()
  await click('Start over')
  for (const m of ['Left', 'Right', 'Right']) await click(m)
  await expect(page.getByText('40', { exact: true })).toBeVisible()
  await click('Check all bounds')
  await expect(page.getByText('All ancestor bounds hold')).toBeVisible()
})
