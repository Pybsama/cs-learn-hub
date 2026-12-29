import { expect, test } from '@playwright/test'

test('a guest can open the first experiment directly', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Light the lighthouse')
  await expect(page.getByRole('button', { name: /Switch 8/ })).toBeVisible()
})

test('each switch adds its own weight and a second tap reverses it', async ({ page }) => {
  await page.goto('/')
  const toggle = page.getByRole('button', { name: /Switch 8/ })
  await toggle.click()
  await expect(page.getByText('Your signal is 8.', { exact: true })).toBeVisible()
  await toggle.click()
  await expect(page.getByText('Your signal is 0.', { exact: true })).toBeVisible()
  await expect(page.getByRole('main')).toBeInViewport()
})
