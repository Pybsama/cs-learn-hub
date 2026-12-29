import { expect, test } from '@playwright/test'
test('a workload changes the winner when the sort setup is paid only once', async ({ page }) => {
  await page.goto('/#/author/growth/index')
  const control = page.getByRole('slider', { name: 'Trial searches' })
  await control.press('Home')
  await expect(page.locator('.bars')).toContainText('54')
  await control.press('End')
  await expect(page.locator('.bars')).toContainText('84')
  await page
    .getByRole('group', { name: /First batch/ })
    .getByRole('button', { name: 'Sort once', exact: true })
    .click()
  await page
    .getByRole('group', { name: /Second batch/ })
    .getByRole('button', { name: 'Scan', exact: true })
    .click()
  await page.getByRole('textbox').fill('88')
  await page.getByRole('button', { name: 'Check decision' }).click()
  await expect(page.getByText(/fresh sort costs 49/)).toBeVisible()
})
