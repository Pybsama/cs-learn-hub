import { test, expect } from '@playwright/test'
test('a new training example moves the prediction but leaves the recorded label alone', async ({
  page,
}) => {
  await page.goto('/#/learn/examples')
  const choice = (name: string) => page.getByRole('button', { name: new RegExp(`^${name} · `) })
  await expect(page.locator('.map-vote')).toContainText('Predicts Pip', { timeout: 3000 })
  await expect(page.locator('.map-vote')).toContainText('Recorded Moss')
  await expect(page.locator('.map-dot[data-voter=true]')).toHaveText('A')
  await choice('E').click()
  await page.getByRole('button', { name: 'Test examples' }).click()
  await expect(page.getByText(/Case 1 uses E/)).toBeVisible()
  await page.reload()
  await expect(choice('E')).toHaveAttribute('aria-pressed', 'true')
  await choice('E').click()
  await choice('D').click()
  await expect(page.locator('.map-dot[data-voter=true]')).toHaveText('D')
  await expect(page.locator('.map-vote')).toContainText('Predicts Moss')
  await expect(page.locator('.map-vote')).toContainText('Recorded Moss')
  await page.getByRole('combobox', { name: 'Inspect case' }).selectOption('1')
  await expect(page.locator('.map-vote')).toContainText('Predicts Pip')
  await page.getByRole('button', { name: 'Test examples' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
