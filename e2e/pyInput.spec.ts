import { test, expect } from '@playwright/test'
test('the input sandbox separates a private trial from saved settings and authored cases', async ({
  page,
}) => {
  await page.goto('/#/learn/py-input')
  const probe = page.getByRole('textbox', { name: 'Try your own text' })
  await probe.fill('09', { timeout: 2700 })
  await expect(page.locator('.input-run')).toContainText('0909')
  await page.getByRole('button', { name: 'int(raw)' }).click()
  await expect(page.locator('.input-run')).toContainText('18')
  await probe.fill('trialCookie')
  await expect(page.locator('.input-run')).toContainText('ValueError')
  await page.getByRole('button', { name: 'Run to end' }).click()
  await expect(page.locator('.trace-error')).toContainText('ValueError')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('trialCookie')
  await page.reload()
  await expect(page.getByRole('button', { name: 'int(raw)' })).toHaveAttribute('aria-pressed', 'true')
  await expect(probe).toHaveValue('')
  await page.getByRole('button', { name: 'Test numbers' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
