import { expect, test } from '@playwright/test'
test('an incorrect by-position pairing survives reload, then several records can point to the same bay', async ({
  page,
}) => {
  await page.goto('/#/learn/sql-join')
  const match = (tag: string) => page.getByRole('combobox', { name: tag, exact: true })
  await match('ice · id 2').selectOption('2', { timeout: 2500 })
  await page.getByRole('button', { name: 'Check links' }).click()
  await expect(page.getByText(/ice.*points to bay 4.*Pine/)).toBeVisible()
  await page.reload()
  await expect(match('ice · id 2')).toHaveValue('2')
  await match('ice · id 2').selectOption('4')
  await match('oil · id 1').selectOption('2')
  await match('tea · id 3').selectOption('4')
  await expect(page.locator('.link-trail')).toContainText('tea → Pine')
  await page.getByRole('button', { name: 'Check links' }).click()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})
