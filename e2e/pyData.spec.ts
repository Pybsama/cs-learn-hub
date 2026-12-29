import { test, expect } from '@playwright/test'
test('a tally can be replayed by row, and the cause of a lost total survives a refresh', async ({
  page,
}) => {
  await page.goto('/#/learn/py-data')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Row 3').click({ timeout: 2600 })
  await expect(page.locator('.ledger-readout')).toContainText('Reset from 1')
  await button('Check tally').click()
  await expect(page.getByText(/Starting from zero resets/)).toBeVisible()
  await page.reload()
  await expect(button('0')).toHaveAttribute('aria-pressed', 'true')
  await button('d[key]').click()
  await expect(page.locator('.ledger-readout')).toContainText('KeyError on row 1')
  await button('d.get(key, 0)').click()
  await button('Row 3').click()
  await expect(page.locator('.ledger-readout')).toContainText('1 + 1 = 2')
  await button('Row 1').click()
  await expect(page.locator('.ledger-readout')).toContainText('0 + 1 = 1')
  await button('Check tally').click()
  await expect(button('Continue')).toBeVisible()
})
