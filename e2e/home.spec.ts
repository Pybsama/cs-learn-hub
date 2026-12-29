import { expect, test } from '@playwright/test'

test('the return page recommends the actual unfinished draft with a reason', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-19T08:00:00Z'))
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch 8' }).click()
  await page.getByRole('button', { name: 'Send signal' }).click()
  await page.clock.setFixedTime(new Date('2026-12-26T08:00:00Z'))
  await page.reload()
  await expect(page.getByText(/last signal|Your switches|last attempt/i).first()).toBeVisible()
  await page.getByRole('link', { name: 'Resume lesson', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Switch 8' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/5 more/)).toBeVisible()
})
